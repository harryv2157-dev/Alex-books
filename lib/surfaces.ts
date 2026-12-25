// Walls, wood and lighting for the 3D shelf. Browser-only.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 11) % 2147483647;
    return s / 2147483647;
  };
}

export function paint(w: number, h: number, draw: (ctx: Ctx, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Photo textures are kept between redraws, so changing the shelf doesn't flash.
const images = new Map<string, THREE.Texture>();
export function photo(url: string) {
  let t = images.get(url);
  if (!t) {
    t = new THREE.TextureLoader().load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    images.set(url, t);
  }
  return t;
}

export const WOODS: Record<string, { color: string; roughness: number }> = {
  walnut: { color: "#7d4a2b", roughness: 0.5 },
  oak: { color: "#c9945a", roughness: 0.55 },
  white: { color: "#f3ede2", roughness: 0.6 },
  cherry: { color: "#8c3522", roughness: 0.4 },
  sage: { color: "#8b9f85", roughness: 0.65 },
  ebony: { color: "#2b2320", roughness: 0.32 },
  driftwood: { color: "#c2b39d", roughness: 0.8 },
};

export type Light = { sky: string; ground: string; ambient: number; key: string; keyPower: number; from: [number, number]; fill: number; glow: string; glowPower: number; shine: number };
export const LIGHTS: Record<string, Light> = {
  lamplight: { sky: "#ffe4c2", ground: "#3a2413", ambient: 0.62, key: "#ffd6a0", keyPower: 1.75, from: [0.6, 1.2], fill: 0.35, glow: "#ffb057", glowPower: 0.3, shine: 0.22 },
  daylight: { sky: "#ffffff", ground: "#b5a68f", ambient: 1.15, key: "#fff6ea", keyPower: 2.1, from: [-0.7, 1.3], fill: 0.4, glow: "#ffe2b3", glowPower: 0.12, shine: 0.4 },
  candlelight: { sky: "#ffab6b", ground: "#1f0e06", ambient: 0.4, key: "#ff9c50", keyPower: 1.05, from: [0.5, 0.7], fill: 0.2, glow: "#ff8128", glowPower: 0.32, shine: 0.14 },
  moonlight: { sky: "#9db5ff", ground: "#0d1326", ambient: 0.6, key: "#9db7ff", keyPower: 1.25, from: [-0.8, 1.5], fill: 0.2, glow: "#ffbb6b", glowPower: 0.26, shine: 0.2 },
  golden: { sky: "#ffd2a6", ground: "#6b2f36", ambient: 0.7, key: "#ffa95c", keyPower: 2.4, from: [1.1, 0.35], fill: 0.35, glow: "#ff8f5c", glowPower: 0.26, shine: 0.28 },
};

type Wall = { behind: string; color?: string; roughness?: number; tile?: number; mural?: boolean; make?: () => THREE.Texture };

function leaf(ctx: Ctx, x: number, y: number, len: number, angle: number, fill: string, vein: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.25, -len * 0.36, len * 0.75, -len * 0.28, len, 0);
  ctx.bezierCurveTo(len * 0.75, len * 0.28, len * 0.25, len * 0.36, 0, 0);
  ctx.fill();
  ctx.strokeStyle = vein;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len * 0.92, 0);
  for (let i = 1; i < 5; i++) {
    const at = (len * i) / 6;
    ctx.moveTo(at, 0);
    ctx.lineTo(at + len * 0.13, -len * 0.15);
    ctx.moveTo(at, 0);
    ctx.lineTo(at + len * 0.13, len * 0.15);
  }
  ctx.stroke();
  ctx.restore();
}

// Draws a motif so that it carries on across the edges of a repeating tile.
function wrapped(ctx: Ctx, size: number, draw: () => void) {
  for (const dx of [-size, 0, size])
    for (const dy of [-size, 0, size]) {
      ctx.save();
      ctx.translate(dx, dy);
      draw();
      ctx.restore();
    }
}

const botanical = () =>
  paint(1024, 1024, (ctx, s) => {
    ctx.fillStyle = "#1f352c";
    ctx.fillRect(0, 0, s, s);
    const greens = ["#5f7d57", "#7d9a69", "#4a6a50", "#93a873"];
    const sprig = (ox: number, oy: number, flip: number, seed: number) => {
      const r = rng(seed);
      const at = (t: number): [number, number] => [ox + flip * Math.sin(t * Math.PI * 2) * 105, oy + t * s];
      ctx.strokeStyle = "#6b5a3a";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) ctx.lineTo(...at(i / 60));
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const t = i / 16;
        const [x, y] = at(t);
        const side = i % 2 ? 1 : -1;
        const tint = greens[Math.floor(r() * 4)];
        leaf(ctx, x, y, 92 + r() * 40, (side > 0 ? -0.5 : Math.PI + 0.5) + (r() - 0.5) * 0.7, tint, "rgba(20,40,30,0.45)");
        if (i % 4 === 1) {
          const bx = x - side * 62;
          const by = y + 24;
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * TAU + r();
            ctx.fillStyle = i % 8 === 1 ? "#d98f63" : "#e7c98f";
            ctx.beginPath();
            ctx.ellipse(bx + Math.cos(a) * 17, by + Math.sin(a) * 17, 17, 11, a, 0, TAU);
            ctx.fill();
          }
          ctx.fillStyle = "#7a3b2a";
          ctx.beginPath();
          ctx.arc(bx, by, 8, 0, TAU);
          ctx.fill();
        }
      }
    };
    wrapped(ctx, s, () => {
      sprig(256, 0, 1, 7);
      sprig(768, 0, -1, 23);
    });
  });

const stars = () =>
  paint(1024, 1024, (ctx, s) => {
    ctx.fillStyle = "#141d3a";
    ctx.fillRect(0, 0, s, s);
    const r = rng(41);
    const star = (x: number, y: number, size: number, points: number) => {
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const a = (i / (points * 2)) * TAU - Math.PI / 2;
        const d = i % 2 ? size * 0.32 : size;
        ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      ctx.closePath();
      ctx.fill();
    };
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(255,232,190,${0.25 + r() * 0.5})`;
      ctx.beginPath();
      ctx.arc(r() * s, r() * s, 0.8 + r() * 1.8, 0, TAU);
      ctx.fill();
    }
    const groups = [
      [[120, 180], [210, 130], [300, 190], [390, 150], [420, 260], [330, 300]],
      [[640, 520], [720, 460], [800, 520], [770, 620], [860, 690]],
      [[180, 700], [260, 760], [240, 860], [340, 900], [430, 830]],
      [[660, 120], [760, 180], [880, 150], [900, 260]],
    ];
    for (const g of groups) {
      ctx.strokeStyle = "rgba(231,190,110,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      g.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.stroke();
      ctx.fillStyle = "#f0cd86";
      g.forEach(([x, y], i) => star(x, y, 11 + ((i * 5) % 9), i % 2 ? 4 : 5));
    }
    ctx.fillStyle = "#f0cd86";
    ctx.beginPath();
    ctx.arc(520, 330, 46, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#141d3a";
    ctx.beginPath();
    ctx.arc(541, 320, 40, 0, TAU);
    ctx.fill();
  });

const panel = () =>
  paint(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#54686c";
    ctx.fillRect(0, 0, w, h);
    const frame = (x: number, y: number, fw: number, fh: number) => {
      ctx.fillStyle = "#4b5f63";
      ctx.fillRect(x, y, fw, fh);
      const edge = (color: string, inset: number, tl: boolean) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 6;
        ctx.beginPath();
        const [a, b, c, d] = [x + inset, y + inset, x + fw - inset, y + fh - inset];
        if (tl) (ctx.moveTo(a, d), ctx.lineTo(a, b), ctx.lineTo(c, b));
        else (ctx.moveTo(c, b), ctx.lineTo(c, d), ctx.lineTo(a, d));
        ctx.stroke();
      };
      edge("rgba(20,30,34,0.55)", 0, true);
      edge("rgba(205,222,224,0.4)", 0, false);
      edge("rgba(205,222,224,0.35)", 16, true);
      edge("rgba(20,30,34,0.5)", 16, false);
    };
    frame(48, 40, w - 96, h - 80);
  });

const azulejo = () =>
  paint(512, 512, (ctx, s) => {
    ctx.fillStyle = "#f1ede2";
    ctx.fillRect(0, 0, s, s);
    const blue = "#24539a";
    const pale = "#7ea3d3";
    const q = s / 2;
    // Four tiles make one rosette, each a quarter turn of the last.
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(q, q);
      ctx.rotate((i * Math.PI) / 2);
      const petal = (len: number, wide: number, a: number, color: string) => {
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(len * 0.4, -wide, len * 0.8, -wide, len, 0);
        ctx.bezierCurveTo(len * 0.8, wide, len * 0.4, wide, 0, 0);
        ctx.fill();
        ctx.restore();
      };
      petal(170, 52, Math.PI / 4, blue);
      petal(130, 30, Math.PI / 4, "#f1ede2");
      petal(104, 18, Math.PI / 4, pale);
      petal(120, 34, 0, pale);
      petal(88, 20, 0, blue);
      ctx.strokeStyle = blue;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(q, q, 118, Math.PI, Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = blue;
      ctx.beginPath();
      ctx.moveTo(q, q);
      ctx.arc(q, q, 78, Math.PI, Math.PI * 1.5);
      ctx.fill();
      ctx.fillStyle = "#e0b65c";
      ctx.beginPath();
      ctx.moveTo(q, q);
      ctx.arc(q, q, 36, Math.PI, Math.PI * 1.5);
      ctx.fill();
      ctx.fillStyle = blue;
      for (const [x, y] of [[176, 44], [44, 176], [205, 0], [0, 205]]) {
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = "#e0b65c";
    ctx.beginPath();
    ctx.arc(q, q, 22, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(120,112,98,0.75)"; // grout
    ctx.lineWidth = 5;
    for (const at of [0, q, s]) {
      ctx.beginPath();
      ctx.moveTo(at, 0);
      ctx.lineTo(at, s);
      ctx.moveTo(0, at);
      ctx.lineTo(s, at);
      ctx.stroke();
    }
  });

// Looking back at the island from the sea: sun going down, terraces lit up along the slopes.
export const madeiraMural = (aspect: number) => {
  const w = 1024;
  return paint(w, Math.min(3072, Math.round(w * aspect)), (ctx, _, h) => {
    const sea = h * 0.7;
    const sky = ctx.createLinearGradient(0, 0, 0, sea);
    for (const [at, c] of [[0, "#2f2f63"], [0.3, "#6d4a86"], [0.55, "#c9617a"], [0.78, "#f08e62"], [1, "#fbcb7d"]] as const) sky.addColorStop(at, c);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, sea);
    const r = rng(19);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,244,220,${0.2 + r() * 0.5})`;
      ctx.beginPath();
      ctx.arc(r() * w, r() * sea * 0.4, 0.8 + r() * 1.8, 0, TAU);
      ctx.fill();
    }
    const sunX = w * 0.3;
    const sunY = sea - 70;
    const halo = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 420);
    halo.addColorStop(0, "rgba(255,240,190,0.95)");
    halo.addColorStop(0.16, "rgba(255,214,130,0.6)");
    halo.addColorStop(1, "rgba(255,180,110,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, sea);
    ctx.fillStyle = "#fff1c9";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 58, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const y = sea * (0.4 + r() * 0.42);
      const x = r() * w;
      ctx.fillStyle = `rgba(255,${180 + Math.round(r() * 40)},170,0.22)`;
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.ellipse(x + (k - 2) * 52, y + Math.sin(k) * 7, 80 - Math.abs(k - 2) * 18, 9, 0, 0, TAU);
        ctx.fill();
      }
    }
    const water = ctx.createLinearGradient(0, sea, 0, h);
    water.addColorStop(0, "#d98a6b");
    water.addColorStop(0.18, "#5e6d92");
    water.addColorStop(1, "#173a57");
    ctx.fillStyle = water;
    ctx.fillRect(0, sea, w, h - sea);
    for (let i = 0; i < 240; i++) {
      const y = sea + (h - sea) * r() ** 1.5;
      const near = (y - sea) / (h - sea);
      const track = r() < 0.5;
      ctx.fillStyle = track ? `rgba(255,222,160,${0.5 - near * 0.35})` : `rgba(190,215,235,${0.1 + near * 0.08})`;
      const x = track ? sunX + (r() - 0.5) * (90 + near * 320) : r() * w;
      ctx.fillRect(x, y, 26 + near * 70 + r() * 30, 2 + near * 4);
    }
    // The ridges, furthest first
    const ridge = (base: number, height: number, from: number, color: string, seed: number) => {
      const q = rng(seed);
      const pts: [number, number][] = [];
      for (let x = from; x <= w + 20; x += 24) {
        const t = (x - from) / (w - from);
        pts.push([x, base - height * Math.min(1, t * 1.5) * (0.72 + 0.28 * Math.sin(t * 9 + seed)) - q() * 16]);
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(from, base);
      pts.forEach((p) => ctx.lineTo(...p));
      ctx.lineTo(w + 20, base);
      ctx.fill();
      return pts;
    };
    ridge(sea, h * 0.2, w * 0.36, "#8a5578", 2);
    ridge(sea, h * 0.15, w * 0.45, "#5c3f66", 5);
    const front = ridge(sea + 4, h * 0.1, w * 0.52, "#33294a", 9);
    for (const [x, top] of front) {
      for (let k = 0; k < 7; k++) {
        const y = top + 12 + r() * (sea - top - 14);
        if (y >= sea - 3) continue;
        ctx.fillStyle = r() < 0.75 ? "#ffd98e" : "#fff3d0";
        ctx.fillRect(x + r() * 22, y, 3 + r() * 2.5, 3 + r() * 2.5);
      }
    }
  });
};

export const WALLS: Record<string, Wall> = {
  green: { behind: "#1f3325", color: "#4d6f55" },
  navy: { behind: "#1a2540", color: "#3a5080" },
  cream: { behind: "#b9a888", color: "#e6d8bb" },
  rose: { behind: "#7a4f49", color: "#bd837a" },
  panel: { behind: "#3a4a4e", tile: 0.34, make: panel, roughness: 0.7 },
  botanical: { behind: "#1a2c24", tile: 0.42, make: botanical },
  stars: { behind: "#111830", tile: 0.6, make: stars },
  azulejo: { behind: "#5d7fae", tile: 0.17, make: azulejo, roughness: 0.28 },
  madeira: { behind: "#6d4a76", mural: true },
};

// Painted walls are slow to draw, so each is kept once made. The mural is kept per screen shape.
const painted = new Map<string, THREE.Texture>();
function once(key: string, make: () => THREE.Texture) {
  const t = painted.get(key) ?? make();
  painted.set(key, t);
  return t;
}

// The wall behind the shelves. `w` and `h` are the visible size; it runs past the edges so nothing shows when the view shifts.
export function buildWall(id: string, w: number, h: number): { mesh: THREE.Mesh; dispose(): void } {
  const wall = WALLS[id] ?? WALLS.green;
  const W = w * (wall.mural ? 1.16 : 3);
  const H = h * (wall.mural ? 1.08 : 2);
  let map: THREE.Texture;
  if (wall.mural) map = once(`${id} ${(H / W).toFixed(2)}`, () => madeiraMural(H / W));
  else if (wall.make) {
    map = once(id, wall.make);
    const image = map.image as HTMLCanvasElement;
    map.repeat.set(W / wall.tile!, H / (wall.tile! * (image.height / image.width)));
  } else {
    map = photo("/textures/linen.jpg");
    map.repeat.set(W / 0.35, H / 0.35);
  }
  const mat = new THREE.MeshStandardMaterial({ map, color: wall.color ?? "#ffffff", roughness: wall.roughness ?? 0.95 });
  mat.envMapIntensity = wall.roughness && wall.roughness < 0.5 ? 0.8 : 0.25;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
  mesh.receiveShadow = true;
  return {
    mesh,
    dispose() {
      mesh.geometry.dispose();
      mat.dispose();
      map.dispose(); // off the graphics card only; the picture itself is kept
    },
  };
}

// A soft round glow, used for bulbs, flames and fireflies.
let glow: THREE.Texture | null = null;
export function glowTexture() {
  return (glow ??= paint(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }));
}

let wash: THREE.Texture | null = null;
export function washTexture() {
  return (wash ??= paint(8, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.12, "#9a9a9a");
    g.addColorStop(0.4, "#303030");
    g.addColorStop(1, "#000000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 128);
  }));
}

// Something for brass, glass and foil to reflect.
export function reflections(renderer: THREE.WebGLRenderer) {
  const maker = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const target = maker.fromScene(room, 0.04);
  room.dispose();
  maker.dispose();
  return target;
}
