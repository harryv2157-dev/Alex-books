// Builds a 3D book (covers, spine, page block) from a book's details and cover photos. Browser-only.
import * as THREE from "three";

export type Book3DInput = {
  id: number;
  title: string;
  author: string | null;
  total_pages: number | null;
  current_page: number;
  status: "reading" | "finished" | "want";
  rating: number | null;
  has_cover: boolean;
  has_back_cover?: boolean;
  last_note?: string | null;
  review?: string | null;
  color: string;
};

export type BookObject = {
  group: THREE.Group; // origin at the bottom-centre of the book
  frontCover: THREE.Group; // hinge at the spine; rotate on y to open
  size: { t: number; h: number; d: number };
  dispose(): void;
};

const COVER = 0.0028;
const loader = new THREE.TextureLoader();

function hash(n: number, salt = 0) {
  return Math.abs(Math.sin(n * 9301 + 49297 + salt * 233)) % 1;
}

export function bookSize(b: Pick<Book3DInput, "id" | "total_pages">) {
  const pages = b.total_pages ?? 320;
  return {
    t: Math.min(0.062, Math.max(0.022, 0.012 + pages * 0.000085)),
    h: 0.205 + hash(b.id) * 0.045,
    d: 0.142 + hash(b.id, 1) * 0.022,
  };
}

export function progressOf(b: Pick<Book3DInput, "status" | "total_pages" | "current_page">) {
  if (b.status === "finished") return 1;
  return b.total_pages ? Math.min(1, b.current_page / b.total_pages) : 0;
}

function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)));
  return `#${c.getHexString()}`;
}

function canvasTexture(canvas: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(" ") !== lines.join(" ")) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…";
  }
  return lines;
}

// The spine's picture, plus a map saying which parts of it are gold foil.
function spineTextures(b: Book3DInput, t: number, h: number) {
  const W = 128;
  const H = Math.min(2048, Math.round((W * h) / t));
  const [ctx, foil] = [0, 1].map(() => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c.getContext("2d")!;
  });
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, shade(b.color, -0.07));
  g.addColorStop(0.4, shade(b.color, 0.05));
  g.addColorStop(1, shade(b.color, -0.08));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  foil.fillStyle = "rgb(0,165,0)"; // green = roughness, blue = metal
  foil.fillRect(0, 0, W, H);
  const gild = (draw: (c: CanvasRenderingContext2D) => void) => {
    ctx.fillStyle = ctx.strokeStyle = "#e6b963";
    foil.fillStyle = foil.strokeStyle = "rgb(0,75,225)";
    draw(ctx);
    draw(foil);
  };
  const band = (y: number, thick: number) => gild((c) => c.fillRect(0, y, W, thick));
  const diamond = (y: number, r: number) =>
    gild((c) => {
      c.beginPath();
      for (const [dx, dy] of [[0, -r], [r * 0.7, 0], [0, r], [-r * 0.7, 0]]) c.lineTo(W / 2 + dx, y + dy);
      c.fill();
    });

  // Four ways of binding a book, so a shelf doesn't look like a set.
  const design = Math.floor(hash(b.id, 2) * 4);
  let top = H * 0.09;
  let foot = H * 0.915;
  if (design === 0) {
    for (const y of [0.04, 0.058, 0.935, 0.953]) band(H * y, 4);
  } else if (design === 1) {
    // a darker title panel edged in gold
    ctx.fillStyle = shade(b.color, -0.13);
    ctx.fillRect(0, H * 0.07, W, H * 0.62);
    band(H * 0.07, 5);
    band(H * 0.69, 5);
    diamond(H * 0.95, 13);
    top = H * 0.1;
    foot = H * 0.905;
  } else if (design === 2) {
    // raised bands with a small ornament between them
    for (const y of [0.05, 0.115, 0.86, 0.945]) {
      const edge = ctx.createLinearGradient(0, H * y - 9, 0, H * y + 9);
      edge.addColorStop(0, "rgba(255,255,255,0.22)");
      edge.addColorStop(1, "rgba(0,0,0,0.42)");
      ctx.fillStyle = edge;
      ctx.fillRect(0, H * y - 9, W, 18);
      band(H * y - 12, 2);
      band(H * y + 10, 2);
    }
    diamond(H * 0.0825, 10);
    diamond(H * 0.9025, 12);
    top = H * 0.145;
    foot = H * 0.835;
  } else {
    gild((c) => {
      c.lineWidth = 3;
      c.strokeRect(13, H * 0.035, W - 26, H * 0.93);
    });
    top = H * 0.075;
    foot = H * 0.925;
  }

  // author at the foot, title running down the rest of the spine
  let authorLen = 0;
  if (b.author) {
    const surname = b.author.split(" ").slice(-1)[0].toUpperCase();
    ctx.save();
    ctx.font = `500 ${Math.min(28, W * 0.22)}px Inter, system-ui, sans-serif`;
    authorLen = Math.min(ctx.measureText(surname).width, H * 0.3);
    ctx.translate(W / 2, foot);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "rgba(251,243,230,0.85)";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(surname, 0, 0, H * 0.3);
    ctx.restore();
  }
  const maxLen = (design === 1 ? H * 0.67 : foot - (authorLen ? authorLen + H * 0.05 : 0)) - top;
  ctx.save();
  ctx.translate(W / 2, top);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "#fdf6ea";
  ctx.textBaseline = "middle";
  let size = Math.min(56, W * 0.42);
  ctx.font = `600 ${size}px Fraunces, Georgia, serif`;
  while (ctx.measureText(b.title).width > maxLen && size > 30) {
    size -= 2;
    ctx.font = `600 ${size}px Fraunces, Georgia, serif`;
  }
  if (ctx.measureText(b.title).width <= maxLen) {
    ctx.fillText(b.title, 0, 0);
  } else {
    // two lines side by side for long titles
    size = Math.min(size, W * 0.3);
    ctx.font = `600 ${size}px Fraunces, Georgia, serif`;
    const lines = wrapLines(ctx, b.title, maxLen, 2);
    lines.forEach((l, i) => ctx.fillText(l, 0, (i - (lines.length - 1) / 2) * size * 1.05));
  }
  ctx.restore();
  // how far they've got, as a gilt line up the side of the spine
  const p = progressOf(b);
  if (p > 0 && p < 1) gild((c) => c.fillRect(0, H * (1 - p), 7, H * p));
  const finish = new THREE.CanvasTexture(foil.canvas);
  finish.anisotropy = 4;
  return { map: canvasTexture(ctx.canvas), finish };
}

// A spine that curves outwards like a real binding.
function spineBulge(t: number) {
  return Math.min(0.0065, t * 0.17);
}
function curvedSpine(t: number, h: number) {
  const geo = new THREE.PlaneGeometry(t, h, 12, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, spineBulge(t) * (1 - ((2 * pos.getX(i)) / t) ** 2));
  geo.computeVertexNormals();
  return geo;
}
function spineBacking(t: number, h: number) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 12; i++) {
    const x = (i / 12 - 0.5) * t;
    s.lineTo(x, -(spineBulge(t) - 0.0002) * (1 - ((2 * x) / t) ** 2));
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function plainCoverTexture(b: Book3DInput, d: number, h: number) {
  const W = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = Math.round((W * h) / d);
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, W, c.height);
  g.addColorStop(0, shade(b.color, 0.06));
  g.addColorStop(1, shade(b.color, -0.1));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, c.height);
  ctx.strokeStyle = "rgba(217,169,86,0.75)";
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, W - 56, c.height - 56);
  ctx.fillStyle = "#fbf3e6";
  ctx.textAlign = "center";
  ctx.font = "600 52px Fraunces, Georgia, serif";
  const lines = wrapLines(ctx, b.title, W - 120, 4);
  lines.forEach((l, i) => ctx.fillText(l, W / 2, c.height * 0.38 + i * 62));
  if (b.author) {
    ctx.font = "500 26px Inter, system-ui, sans-serif";
    ctx.fillStyle = "rgba(251,243,230,0.8)";
    ctx.fillText(b.author.toUpperCase(), W / 2, c.height * 0.82);
  }
  return canvasTexture(c);
}

// The first page inside the front cover: progress, or the verdict once finished.
function insidePageTexture(b: Book3DInput, d: number, h: number) {
  const W = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = Math.round((W * h) / d);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#f8f1e4";
  ctx.fillRect(0, 0, W, c.height);
  const pad = 44;
  let y = 90;
  ctx.fillStyle = "#2c241c";
  ctx.font = "600 44px Fraunces, Georgia, serif";
  for (const l of wrapLines(ctx, b.title, W - pad * 2, 3)) {
    ctx.fillText(l, pad, y);
    y += 52;
  }
  if (b.author) {
    ctx.fillStyle = "#7a6a58";
    ctx.font = "400 26px Inter, system-ui, sans-serif";
    ctx.fillText(b.author, pad, y + 4);
    y += 40;
  }
  y += 30;
  if (b.status === "finished") {
    ctx.fillStyle = "#a8661c";
    ctx.font = "600 28px Inter, system-ui, sans-serif";
    ctx.fillText("Finished", pad, y);
    y += 50;
    if (b.rating) {
      ctx.font = "44px serif";
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i < b.rating ? "#e3a857" : "#d8c9b0";
        ctx.fillText("★", pad + i * 48, y);
      }
      y += 50;
    }
  } else {
    const p = progressOf(b);
    ctx.fillStyle = "#e6d8c0";
    ctx.beginPath();
    ctx.roundRect(pad, y, W - pad * 2, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#d4923f";
    ctx.beginPath();
    ctx.roundRect(pad, y, Math.max(18, (W - pad * 2) * p), 18, 9);
    ctx.fill();
    y += 58;
    ctx.fillStyle = "#5c4d3c";
    ctx.font = "500 28px Inter, system-ui, sans-serif";
    ctx.fillText(
      b.total_pages ? `Page ${b.current_page} of ${b.total_pages} · ${Math.round(p * 100)}%` : `Page ${b.current_page}`,
      pad,
      y,
    );
    y += 40;
  }
  const quote = b.status === "finished" ? b.review : b.last_note;
  if (quote) {
    y += 24;
    ctx.fillStyle = "#4a3d30";
    ctx.font = "italic 400 30px Fraunces, Georgia, serif";
    for (const l of wrapLines(ctx, `“${quote}”`, W - pad * 2, 7)) {
      ctx.fillText(l, pad, y);
      y += 42;
    }
  }
  return canvasTexture(c);
}

function photoTexture(url: string, onLoad?: () => void) {
  const tex = loader.load(url, onLoad);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

let pagesTex: THREE.Texture | null = null;
function pageEdgeTexture() {
  if (!pagesTex) {
    pagesTex = photoTexture("/textures/pages.jpg");
    pagesTex.center.set(0.5, 0.5);
    pagesTex.rotation = Math.PI / 2;
  }
  return pagesTex;
}

// "This book belongs to…" plate on the inside of the front cover.
function bookplateTexture(owner: string, color: string, d: number, h: number) {
  const W = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = Math.round((W * h) / d);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#efe3cc";
  ctx.fillRect(0, 0, W, c.height);
  // marbled endpaper hint
  ctx.globalAlpha = 0.07;
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 + (i % 5);
    ctx.beginPath();
    const y = (i / 40) * c.height;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(W * 0.3, y + 40, W * 0.6, y - 40, W, y + 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const pw = W * 0.62;
  const ph = pw * 0.72;
  const px = (W - pw) / 2;
  const py = c.height * 0.36;
  ctx.fillStyle = "#fbf6ec";
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.strokeRect(px + 12, py + 12, pw - 24, ph - 24);
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.font = "italic 400 26px Fraunces, Georgia, serif";
  ctx.fillText("Ex Libris", W / 2, py + 62);
  ctx.font = "600 44px Fraunces, Georgia, serif";
  ctx.fillText(owner, W / 2, py + ph / 2 + 22, pw - 50);
  ctx.font = "30px serif";
  ctx.fillStyle = "#c0473a";
  ctx.fillText("♥", W / 2, py + ph - 36);
  return canvasTexture(c);
}

export function buildBook(b: Book3DInput, opts: { inside?: boolean; owner?: string | null; onTexture?: () => void } = {}): BookObject {
  const { t, h, d } = bookSize(b);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  const clothColor = new THREE.Color(b.color);
  const cloth = track(new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.7, metalness: 0.02 }));
  const endpaper = track(new THREE.MeshStandardMaterial({ color: "#efe3cc", roughness: 0.9 }));
  const pageSide = track(new THREE.MeshStandardMaterial({ color: "#f3ead8", roughness: 0.95 }));
  const pageEdge = track(new THREE.MeshStandardMaterial({ map: pageEdgeTexture(), color: "#fff6e6", roughness: 0.95 }));
  const front = track(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }));
  if (b.has_cover) {
    front.color.set(b.color); // cloth until the picture arrives
    const cover = track(
      photoTexture(`/api/cover/${b.id}`, () => {
        front.map = cover;
        front.color.set("#ffffff");
        front.needsUpdate = true;
        opts.onTexture?.();
      }),
    );
  } else front.map = track(plainCoverTexture(b, d, h));
  const back = b.has_back_cover
    ? track(new THREE.MeshStandardMaterial({ map: track(photoTexture(`/api/cover/${b.id}?side=back`, opts.onTexture)), roughness: 0.55 }))
    : cloth;
  const { map: spineMap, finish } = spineTextures(b, t, h);
  track(spineMap);
  track(finish);
  const spine = track(new THREE.MeshStandardMaterial({ map: spineMap, roughnessMap: finish, metalnessMap: finish, roughness: 1, metalness: 1 }));

  const group = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mats: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(track(geo), mats);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.bookId = b.id;
    parent.add(m);
    return m;
  };

  // Box faces: +x, -x, +y, -y, +z (spine side), -z (fore-edge)
  const inside = opts.inside ? track(new THREE.MeshStandardMaterial({ map: track(insidePageTexture(b, d, h)), roughness: 0.9 })) : pageSide;
  add(new THREE.BoxGeometry(t - COVER * 2, h - 0.008, d - COVER - 0.004), [inside, pageSide, pageEdge, pageEdge, pageSide, pageEdge], 0, h / 2, -0.002 - COVER / 2);
  add(new THREE.BoxGeometry(COVER, h, d), [endpaper, back, cloth, cloth, cloth, cloth], -t / 2 + COVER / 2, h / 2, 0);
  add(new THREE.BoxGeometry(t, h, COVER), cloth, 0, h / 2, d / 2 - COVER / 2);
  add(spineBacking(t, h), cloth, 0, 0, d / 2);
  add(curvedSpine(t, h), spine, 0, h / 2, d / 2);

  const frontCover = new THREE.Group();
  frontCover.position.set(t / 2 - COVER / 2, h / 2, d / 2);
  group.add(frontCover);
  const plate = opts.inside && opts.owner
    ? track(new THREE.MeshStandardMaterial({ map: track(bookplateTexture(opts.owner, shade(b.color, -0.05), d, h)), roughness: 0.9 }))
    : endpaper;
  add(new THREE.BoxGeometry(COVER, h, d), [front, plate, cloth, cloth, cloth, cloth], 0, 0, -d / 2, frontCover);

  return {
    group,
    frontCover,
    size: { t, h, d },
    dispose: () => disposables.forEach((x) => x.dispose()),
  };
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
