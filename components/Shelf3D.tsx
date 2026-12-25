"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildBook, bookSize, type Book3DInput, type BookObject } from "@/lib/book3d";
import { ORNAMENTS, brass, buildFireflies, buildIvy, buildLights, buildOrnament, buildPin, freeObject, type Ornament } from "@/lib/ornaments";
import type { ShelfStyle } from "@/lib/shelfStyle";
import { LIGHTS, WALLS, WOODS, buildWall, photo as sharedPhoto, reflections, washTexture } from "@/lib/surfaces";

const ROW_H = 0.3;
const BOARD = 0.022;
const PITCH = ROW_H + BOARD;
const DEPTH = 0.21;
const GAP = 0.0025;
const PROP_PAD = 0.03;
const FOOT = 0.03; // space under the bottom shelf

type Placed = { book: Book3DInput; x: number; face?: boolean; lean?: number };
type Row = { books: Placed[]; props: { id: string; x: number; side: number }[]; gap: [number, number] };

const propWidth = (id: string) => ORNAMENTS[id].width + PROP_PAD;

function layout(all: Book3DInput[], onShow: Book3DInput[], ornaments: string[], innerW: number, minRows: number) {
  const books = all.filter((b) => !onShow.includes(b));
  const props = ornaments.filter((id) => ORNAMENTS[id]);
  const rows: Row[] = [];
  const left = -innerW / 2 + 0.014;
  const right = innerW / 2 - 0.014;
  let i = 0;
  while (i < books.length || rows.length < minRows) {
    const r = rows.length;
    const row: Row = { books: [], props: [], gap: [0, 0] };
    let start = left;
    let end = right;
    // one ornament per shelf, alternating ends
    const id = props.shift();
    if (id) {
      const w = propWidth(id);
      if (r % 2) {
        row.props.push({ id, x: left + w / 2, side: 1 });
        start += w;
      } else {
        row.props.push({ id, x: right - w / 2, side: -1 });
        end -= w;
      }
    }
    // what they're reading now stands facing out at the front of the top shelf
    if (r === 0)
      for (const book of onShow) {
        const { d } = bookSize(book);
        if (start + d > end) break;
        row.books.push({ book, x: start + d / 2, face: true });
        start += d + 0.02;
      }
    let x = start;
    while (i < books.length) {
      const { t } = bookSize(books[i]);
      if (x + t > end && row.books.length > 0) break;
      row.books.push({ book: books[i], x: x + t / 2 });
      x += t + GAP;
      i++;
    }
    // with room to spare, the last book leans on its neighbour
    const last = row.books.at(-1);
    const before = row.books.at(-2);
    if (last && before && !last.face && !before.face && end - x > 0.075) {
      const a = bookSize(last.book);
      const lean = 0.17;
      const push = Math.min(a.h * Math.sin(lean), bookSize(before.book).h * Math.tan(lean));
      last.lean = lean;
      last.x += push - (a.t / 2) * (1 - Math.cos(lean));
      x += push + 0.006;
    }
    row.gap = [x + 0.015, end];
    rows.push(row);
  }
  // Leftover ornaments go wherever there's the most free shelf, spread out rather than piled up.
  const free = (r: Row) => r.gap[1] - r.gap[0];
  while (props.length) {
    const id = props.shift()!;
    const w = propWidth(id);
    const row = rows.reduce((a, b) => (free(b) > free(a) ? b : a));
    if (free(row) < w) continue; // a smaller one may still fit
    const share = Math.max(w, Math.min(free(row) / 2, w * 1.6));
    row.props.push({ id, x: row.gap[0] + share / 2, side: 1 });
    row.gap[0] += share;
  }
  // The pin goes on the wall in the biggest clear space.
  let best = 0;
  rows.forEach((r, k) => free(r) > free(rows[best]) && (best = k));
  const pin =
    free(rows[best]) > 0.09 ? { row: best, x: (rows[best].gap[0] + rows[best].gap[1]) / 2 } : { row: 0, x: rows[0].props[0]?.x ?? 0 };
  return { rows, pin };
}

type Drawer = { renderer: THREE.WebGLRenderer; shine: THREE.WebGLRenderTarget };

export default function Shelf3D({
  books,
  reading,
  style,
  photo,
  paused,
  onOpen,
  onTap,
}: {
  books: Book3DInput[];
  reading: number[]; // ids of the books in progress, latest first
  style: ShelfStyle;
  photo: string | null;
  paused: boolean; // something is covering the shelf, so don't bother drawing it
  onOpen: (b: Book3DInput) => void;
  onTap: (what: "letter" | "frame") => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const drawer = useRef<Drawer | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const handlers = useRef({ onOpen, onTap });
  handlers.current = { onOpen, onTap };
  const covered = useRef(paused);
  covered.current = paused;
  // Books are slow to bind, so they're kept and reshelved when only the decoration changes.
  const bound = useRef(new Map<number, { of: string; obj: BookObject }>());

  useEffect(() => {
    const el = wrap.current!;
    // Rebuild only on real changes in size, once they settle. The keyboard opening isn't one.
    let timer = 0;
    const read = () => {
      if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "")) return;
      const w = el.clientWidth;
      const tabs = document.querySelector<HTMLElement>(".tabbar")?.offsetHeight ?? 0;
      const h = Math.round(window.innerHeight - tabs - (el.getBoundingClientRect().top + document.body.scrollTop));
      setSize((prev) => (Math.abs(prev.w - w) < 4 && Math.abs(prev.h - h) < 8 ? prev : { w, h }));
    };
    const measure = () => {
      clearTimeout(timer);
      timer = window.setTimeout(read, 200);
    };
    read();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("orientationchange", measure);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", measure);
      ro.disconnect();
      window.removeEventListener("orientationchange", measure);
      bound.current.forEach((b) => b.obj.dispose());
      bound.current.clear();
      const d = drawer.current;
      drawer.current = null;
      if (d) {
        d.shine.dispose();
        d.renderer.dispose();
        d.renderer.forceContextLoss();
        d.renderer.domElement.remove();
      }
    };
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el || !size.w) return;

    // One canvas for the life of the page, so redecorating swaps the scene without a flash.
    if (!drawer.current) {
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.autoUpdate = false; // shadows are redrawn only when a book moves
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.domElement.setAttribute("role", "img");
      renderer.domElement.setAttribute("aria-label", "Your bookshelf. Every book is also listed under Books.");
      el.appendChild(renderer.domElement);
      drawer.current = { renderer, shine: reflections(renderer) };
    }
    const { renderer, shine } = drawer.current;
    const canvas = renderer.domElement;

    const width = size.w;
    // Zoom so a whole number of shelves exactly fills the screen height.
    const baseW = width < 640 ? 0.66 : width < 1000 ? 1.0 : 1.35;
    const viewH = Math.max(420, size.h);
    const fitRows = Math.max(2, Math.round(viewH / (width / (baseW + 0.06)) / PITCH));
    const innerW = THREE.MathUtils.clamp((width * (fitRows * PITCH + FOOT + 0.05)) / viewH - 0.06, baseW * 0.75, baseW * 1.35);
    const viewW = innerW + 0.06;
    const pxPerM = width / viewW;
    const extras = new Set(style.extras);
    const faceOut = extras.has("faceout") ? reading.slice(0, innerW > 0.95 ? 2 : 1) : [];
    const L = layout(books, books.filter((b) => faceOut.includes(b.id)), style.ornaments, innerW, fitRows);
    const totalH = L.rows.length * PITCH + FOOT + Math.max(0.05, viewH / pxPerM - L.rows.length * PITCH - FOOT);
    const pxHeight = Math.round(Math.max(viewH, totalH * pxPerM));
    el.style.height = `${pxHeight}px`;
    renderer.setSize(width, pxHeight);
    const caseH = pxHeight / pxPerM;
    const boardLen = viewW * 2.2;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color((WALLS[style.wall] ?? WALLS.green).behind);
    const camera = new THREE.PerspectiveCamera(28, width / pxHeight, 0.05, 30);
    const dist = viewW / 2 / (Math.tan(THREE.MathUtils.degToRad(14)) * camera.aspect) + DEPTH / 2;
    const centre = new THREE.Vector3(0, caseH / 2, 0);

    // Lighting
    const mood = LIGHTS[style.light] ?? LIGHTS.lamplight;
    scene.environment = shine.texture;
    scene.environmentIntensity = mood.shine;
    scene.add(new THREE.HemisphereLight(mood.sky, mood.ground, mood.ambient));
    const key = new THREE.DirectionalLight(mood.key, mood.keyPower);
    key.position.set(viewW * mood.from[0], caseH / 2 + (caseH / 2) * Math.min(1, mood.from[1]) + 0.5 * mood.from[1], 1.7);
    key.target.position.copy(centre);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.01;
    key.shadow.radius = 5;
    Object.assign(key.shadow.camera, { left: -viewW, right: viewW, top: caseH, bottom: -caseH, near: 0.1, far: 8 + caseH });
    const fill = new THREE.DirectionalLight(mood.sky, mood.fill);
    fill.position.set(-1.5, caseH * 0.6, 2.5);
    fill.target.position.copy(centre);
    scene.add(key, key.target, fill, fill.target);

    // The wall, and shelves that run off both edges of the screen on slim brass rails
    const wall = buildWall(style.wall, viewW * 1.1, caseH * 1.06);
    wall.mesh.position.set(0, caseH / 2, -DEPTH / 2 - 0.006);
    scene.add(wall.mesh);
    const tone = WOODS[style.wood] ?? WOODS.walnut;
    const grain = sharedPhoto("/textures/wood.jpg");
    grain.repeat.set(boardLen / 0.6, 1);
    const wood = new THREE.MeshStandardMaterial({ map: grain, color: tone.color, roughness: tone.roughness });
    const metal = brass();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };
    const boardY = (r: number) => FOOT + (L.rows.length - 1 - r) * PITCH + BOARD / 2;
    const shelfY = (r: number) => boardY(r) + BOARD / 2;
    const railX = innerW / 2 + 0.016;
    const wash = new THREE.MeshBasicMaterial({ map: washTexture(), color: new THREE.Color(mood.glow).multiplyScalar(mood.glowPower), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(mood.glow).lerp(new THREE.Color("#ffffff"), 0.45) });
    for (let r = 0; r < L.rows.length; r++) {
      const y = boardY(r);
      add(new THREE.BoxGeometry(boardLen, BOARD, DEPTH), wood, 0, y, 0);
      const nose = add(new THREE.CylinderGeometry(BOARD / 2, BOARD / 2, boardLen, 20, 1), wood, 0, y, DEPTH / 2);
      nose.rotation.z = Math.PI / 2;
      add(new THREE.BoxGeometry(boardLen, 0.0022, 0.002), metal, 0, y, DEPTH / 2 + BOARD / 2);
      for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.0072, 18, 14), metal, s * railX, y, DEPTH / 2 + 0.012);
    }
    for (const s of [-1, 1]) {
      const rail = add(new THREE.CylinderGeometry(0.0032, 0.0032, caseH * 1.4, 14), metal, s * railX, caseH / 2, DEPTH / 2 + 0.012);
      rail.castShadow = false;
    }
    if (extras.has("striplight"))
      for (let r = 0; r < L.rows.length; r++) {
        // light spilling down the wall from under the shelf above
        const top = shelfY(r) + ROW_H;
        const spill = add(new THREE.PlaneGeometry(boardLen, ROW_H), wash, 0, top - ROW_H / 2, -DEPTH / 2 - 0.004);
        spill.castShadow = spill.receiveShadow = false;
        add(new THREE.BoxGeometry(boardLen, 0.003, 0.004), strip, 0, top - 0.0015, -DEPTH / 2 + 0.012).castShadow = false;
      }

    // Books
    const objects: { obj: BookObject; book: Book3DInput; base: THREE.Vector3; tip: number }[] = [];
    const bind = (book: Book3DInput) => {
      const of = JSON.stringify(book);
      const kept = bound.current.get(book.id);
      if (kept?.of === of) return kept.obj;
      kept?.obj.dispose();
      const obj = buildBook(book);
      bound.current.set(book.id, { of, obj });
      return obj;
    };
    L.rows.forEach((row, r) => {
      for (const { book, x, face, lean } of row.books) {
        const obj = bind(book);
        obj.group.rotation.set(0, 0, 0);
        const { t, d } = obj.size;
        const base = new THREE.Vector3(x, shelfY(r), DEPTH / 2 - (face ? t / 2 + 0.035 : d / 2 + 0.014));
        if (face) obj.group.rotation.y = -Math.PI / 2;
        if (lean) {
          obj.group.rotation.z = lean;
          base.y += (t / 2) * Math.sin(lean);
        }
        const tip = face ? -0.13 : 0;
        obj.group.rotation.x = tip;
        obj.group.position.copy(base);
        scene.add(obj.group);
        objects.push({ obj, book, base, tip });
        if (face) {
          // a little brass stand
          const { d: w } = obj.size;
          add(new THREE.BoxGeometry(w * 0.7, 0.003, 0.05), metal, x, shelfY(r) + 0.0015, base.z);
          for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.0055, 16, 12), metal, x + s * w * 0.3, shelfY(r) + 0.0055, base.z + t / 2 + 0.009);
        }
      }
    });

    // Ornaments and everything hanging
    const moving: ((t: number) => void)[] = [];
    const place = (o: Ornament | null, x = 0, y = 0, z = 0) => {
      if (!o) return;
      o.group.position.add(new THREE.Vector3(x, y, z));
      scene.add(o.group);
      if (o.tick) moving.push(o.tick);
      return o.group;
    };
    const tappable: THREE.Object3D[] = objects.map((o) => o.obj.group);
    L.rows.forEach((row, r) =>
      row.props.forEach(({ id, x, side }) => {
        const g = place(buildOrnament(id, photo, side), x, shelfY(r), 0.035);
        if (g && ORNAMENTS[id].tap) tappable.push(g);
      }),
    );
    const spans = L.rows.map((_, r) => ({ y: boardY(r) - BOARD / 2 + 0.002, z: DEPTH / 2 + 0.013, from: -railX, to: railX }));
    if (extras.has("fairylights") || extras.has("hearts")) place(buildLights(spans, extras.has("fairylights"), extras.has("hearts")));
    if (extras.has("ivy")) place(buildIvy(spans));
    if (extras.has("fireflies")) place(buildFireflies(viewW, caseH, DEPTH / 2 + 0.05));
    if (extras.has("pin")) place(buildPin(), L.pin.x, shelfY(L.pin.row) + ROW_H * 0.66, -DEPTH / 2 + 0.008);

    // Interaction: books lean out when hovered or touched; a click picks one off the shelf.
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2(10, 10);
    let hovered: number | null = null;
    let parallax = { x: 0, y: 0 };
    const pick = (e: PointerEvent): { book?: number; tap?: "letter" | "frame" } => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(pointer, camera);
      const data = ray.intersectObjects(tappable, true)[0]?.object.userData;
      return { book: data?.bookId, tap: data?.tap };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const hit = pick(e);
      hovered = hit.book ?? null;
      canvas.style.cursor = hit.book || hit.tap ? "pointer" : "default";
      const rect = canvas.getBoundingClientRect();
      parallax = { x: ((e.clientX - rect.left) / rect.width - 0.5) * 2, y: ((e.clientY - rect.top) / rect.height - 0.5) * 2 };
    };
    let downAt = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => (downAt = { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) return; // a scroll, not a tap
      const hit = pick(e);
      // On a touchscreen, wait until the tap is over or it would also land on (and close) whatever opens.
      const pause = e.pointerType === "mouse" ? 0 : 260;
      const { tap } = hit;
      if (tap) return void setTimeout(() => handlers.current.onTap(tap), pause);
      if (!hit.book) return;
      hovered = hit.book;
      const book = objects.find((o) => o.book.id === hit.book)!.book;
      setTimeout(() => handlers.current.onOpen(book), pause);
    };
    const onLeave = () => {
      hovered = null;
      parallax = { x: 0, y: 0 };
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (still || e.gamma == null || e.beta == null) return;
      parallax = { x: THREE.MathUtils.clamp(e.gamma / 25, -1, 1), y: THREE.MathUtils.clamp((e.beta - 45) / 30, -1, 1) };
    };
    window.addEventListener("deviceorientation", onTilt);

    let raf = 0;
    let time = 0;
    let last = performance.now();
    let drawn = 0;
    let shaded = 0;
    let frames = 0;
    let spent = 0;
    const lively = !still && moving.length > 0;
    const cam = { x: 0, y: 0 };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const now = performance.now();
      const gap = now - last;
      const dt = Math.min(gap / 1000, 0.05);
      last = now;
      if (covered.current) return;
      // If the phone is struggling once everything has loaded, trade a little sharpness for smoothness.
      if (++frames > 60 && frames <= 120 && gap < 1000) spent += gap;
      if (frames === 120 && spent / 60 > 45 && renderer.getPixelRatio() > 1.25) renderer.setPixelRatio(1.25);
      time += dt;
      const k = 1 - Math.exp(-dt * 10);
      let shift = 0; // how much anything moved this frame
      const ease = (from: number, to: number, by: number) => {
        shift = Math.max(shift, Math.abs(to - from));
        return from + (to - from) * by;
      };
      for (const { obj, book, base, tip } of objects) {
        const on = book.id === hovered;
        const g = obj.group;
        g.position.z = ease(g.position.z, base.z + (on ? 0.055 : 0), k);
        g.position.y = ease(g.position.y, base.y + (on ? 0.012 : 0), k);
        g.rotation.x = ease(g.rotation.x, tip + (on ? 0.16 : 0), k);
      }
      cam.x = ease(cam.x, parallax.x * viewW * 0.07, k * 0.4);
      cam.y = ease(cam.y, -parallax.y * Math.min(caseH, 1.6) * 0.04, k * 0.4);
      // Full speed while something is being touched, gently for flickering and ticking, and barely at all otherwise.
      const wait = shift > 0.0004 ? 0 : lively ? 40 : time < 4 ? 120 : 1000;
      if (drawn && now - drawn < wait) return;
      renderer.shadowMap.needsUpdate = !drawn || shift > 0.0004 || now - shaded > (time < 4 ? 250 : 3000);
      if (renderer.shadowMap.needsUpdate) shaded = now;
      drawn = now;
      if (!still) moving.forEach((m) => m(time));
      camera.position.set(cam.x, caseH / 2 + 0.04 + cam.y, dist);
      camera.lookAt(centre);
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("deviceorientation", onTilt);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      objects.forEach((o) => scene.remove(o.obj.group)); // kept for the next arrangement
      scene.remove(wall.mesh);
      wall.dispose();
      freeObject(scene);
      key.shadow.map?.dispose();
    };
  }, [books, reading, size, style, photo]);

  return <div ref={wrap} className="shelf3d" />;
}
