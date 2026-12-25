// The things that sit on (and hang from) the 3D shelf. Browser-only.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { glowTexture, paint, rng } from "./surfaces";

const TAU = Math.PI * 2;

type Moving = (time: number) => void;
export type Ornament = { group: THREE.Group; tick?: Moving };
type Spec = { width: number; height: number; url?: string; light?: number; make?: (photo: string | null) => Ornament; tap?: "letter" | "frame"; turn?: number };

const mat = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const brass = () => mat("#d3a950", 0.26, 1);
const glass = () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.2, envMapIntensity: 2.5, depthWrite: false });

function put(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
const lathe = (pts: [number, number][], seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

function clock(): Ornament {
  const group = new THREE.Group();
  const gold = brass();
  const wood = mat("#5a3220", 0.4);
  put(group, new THREE.BoxGeometry(0.1, 0.014, 0.05), wood, 0, 0.007);
  put(group, new THREE.BoxGeometry(0.084, 0.008, 0.042), gold, 0, 0.018);
  const cy = 0.07;
  put(group, new THREE.CylinderGeometry(0.048, 0.048, 0.034, 48), wood, 0, cy).rotation.x = Math.PI / 2;
  put(group, new THREE.TorusGeometry(0.047, 0.0045, 16, 56), gold, 0, cy, 0.018);
  put(group, new THREE.SphereGeometry(0.007, 16, 12), gold, 0, cy + 0.054);
  const face = paint(512, 512, (ctx) => {
    ctx.fillStyle = "#f8f0de";
    ctx.fillRect(0, 0, 512, 512);
    ctx.translate(256, 256);
    ctx.fillStyle = ctx.strokeStyle = "#2c241c";
    for (let i = 0; i < 60; i++) {
      ctx.save();
      ctx.rotate((i / 60) * TAU);
      ctx.fillRect(-(i % 5 ? 1.5 : 4), -238, i % 5 ? 3 : 8, i % 5 ? 12 : 22);
      ctx.restore();
    }
    ctx.font = "600 52px Fraunces, Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => {
      ctx.save();
      ctx.rotate((i / 12) * TAU);
      ctx.fillText(n, 0, -178);
      ctx.restore();
    });
  });
  put(group, new THREE.CircleGeometry(0.0455, 48), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }), 0, cy, 0.0176);
  const ink = mat("#1d1712", 0.4, 0.4);
  const hand = (len: number, wide: number, z: number, m: THREE.Material) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, cy, z);
    put(pivot, new THREE.BoxGeometry(wide, len, 0.0008), m, 0, len / 2 - 0.004);
    group.add(pivot);
    return pivot;
  };
  const hour = hand(0.026, 0.0034, 0.0185, ink);
  const minute = hand(0.037, 0.0024, 0.0195, ink);
  const second = hand(0.039, 0.0009, 0.0205, mat("#a8322a", 0.4));
  put(group, new THREE.CylinderGeometry(0.0028, 0.0028, 0.002, 16), gold, 0, cy, 0.021).rotation.x = Math.PI / 2;
  const tick = () => {
    const d = new Date();
    const s = d.getSeconds();
    const m = d.getMinutes() + s / 60;
    second.rotation.z = (-s / 60) * TAU;
    minute.rotation.z = (-m / 60) * TAU;
    hour.rotation.z = (-((d.getHours() % 12) + m / 60) / 12) * TAU;
  };
  tick();
  return { group, tick };
}

function candle(): Ornament {
  const group = new THREE.Group();
  const gold = brass();
  put(group, lathe([[0, 0], [0.034, 0], [0.04, 0.007], [0.0385, 0.008], [0.032, 0.003], [0.014, 0.004], [0.0135, 0.022], [0.016, 0.024], [0, 0.024]]), gold);
  const ring = put(group, new THREE.TorusGeometry(0.011, 0.0022, 10, 28), gold, 0.047, 0.012, 0);
  ring.scale.y = 0.9;
  const wax = mat("#f6ead2", 0.55, 0, { emissive: "#ff9a3c", emissiveIntensity: 0.1 });
  const tall = 0.074;
  put(group, new THREE.CylinderGeometry(0.0105, 0.0112, tall, 28), wax, 0, 0.022 + tall / 2);
  for (const [a, len] of [[0.6, 0.02], [2.5, 0.032], [4.4, 0.014]]) put(group, new THREE.CapsuleGeometry(0.0021, len, 4, 8), wax, Math.cos(a) * 0.0106, 0.022 + tall - len / 2 - 0.001, Math.sin(a) * 0.0106);
  const top = 0.022 + tall;
  put(group, new THREE.CylinderGeometry(0.0007, 0.0007, 0.008, 6), mat("#2a1c12"), 0, top + 0.004);
  const flame = put(group, lathe([[0, 0], [0.0034, 0.004], [0.0042, 0.008], [0.0026, 0.016], [0, 0.024]], 16), new THREE.MeshBasicMaterial({ color: "#ffe6a0" }), 0, top + 0.004);
  flame.castShadow = false;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: "#ff9a3c", blending: THREE.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false }));
  halo.position.set(0, top + 0.014, 0.004);
  group.add(halo);
  const bulb = new THREE.PointLight("#ff9d45", 0.12, 0.5, 2);
  bulb.position.set(0, top + 0.03, 0.03);
  group.add(bulb);
  const tick = (t: number) => {
    const k = 0.86 + 0.09 * Math.sin(t * 11) + 0.06 * Math.sin(t * 23.7 + 1) + 0.05 * Math.sin(t * 3.1);
    flame.scale.set(1 - (k - 0.86) * 0.5, k, 1);
    flame.rotation.z = Math.sin(t * 5.3) * 0.05;
    halo.scale.setScalar(0.1 * k);
    bulb.intensity = 0.12 * k;
  };
  tick(0);
  return { group, tick };
}

function hourglass(): Ornament {
  const group = new THREE.Group();
  const gold = brass();
  for (const y of [0.005, 0.135]) put(group, new THREE.CylinderGeometry(0.034, 0.036, 0.01, 40), mat("#4a2a1a", 0.35), 0, y);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    put(group, new THREE.CylinderGeometry(0.0022, 0.0022, 0.125, 12), gold, Math.cos(a) * 0.029, 0.07, Math.sin(a) * 0.029);
  }
  const shape: [number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * 2 - 1;
    shape.push([0.0025 + 0.0215 * Math.sin(Math.min(1, Math.abs(t) * 1.25) * (Math.PI / 2)) ** 1.6, 0.07 + t * 0.06]);
  }
  put(group, lathe(shape), glass()).castShadow = false;
  const sand = mat("#e6b46a", 0.9);
  const top = put(group, new THREE.ConeGeometry(0.019, 0.04, 32), sand);
  top.rotation.x = Math.PI;
  const bottom = put(group, new THREE.ConeGeometry(0.021, 0.034, 32), sand);
  const stream = put(group, new THREE.CylinderGeometry(0.0007, 0.0007, 0.05, 6), sand, 0, 0.045);
  const tick = (time: number) => {
    const p = (time % 60) / 60; // runs for a minute, then starts again
    const left = Math.max(0.02, Math.cbrt(1 - p));
    top.scale.setScalar(left);
    top.position.y = 0.074 + 0.02 * left;
    const fallen = Math.max(0.05, Math.cbrt(p));
    bottom.scale.set(1, fallen, 1);
    bottom.position.y = 0.011 + 0.017 * fallen;
    stream.visible = p < 0.98;
  };
  tick(0);
  return { group, tick };
}

// Rough coastlines as [longitude, latitude].
const LAND: [number, number][][] = [
  [[-165, 65], [-140, 70], [-95, 72], [-80, 65], [-58, 52], [-68, 44], [-80, 32], [-81, 25], [-90, 30], [-97, 24], [-88, 16], [-79, 8], [-96, 16], [-112, 28], [-124, 42], [-132, 56], [-160, 58]],
  [[-78, 10], [-60, 10], [-36, -6], [-40, -22], [-56, -36], [-68, -54], [-74, -48], [-71, -20], [-81, -5]],
  [[-16, 28], [-6, 36], [11, 37], [32, 31], [43, 12], [51, 11], [40, -14], [34, -26], [20, -35], [13, -18], [9, 4], [-8, 5], [-17, 15]],
  [[-9, 38], [-2, 44], [-4, 49], [8, 54], [10, 60], [6, 62], [24, 71], [60, 69], [105, 77], [178, 68], [160, 58], [140, 54], [128, 40], [120, 30], [108, 20], [105, 9], [98, 10], [90, 22], [79, 8], [72, 21], [58, 25], [44, 13], [35, 30], [28, 37], [20, 40], [14, 44], [4, 43], [-5, 36]],
  [[114, -22], [130, -12], [142, -11], [153, -28], [147, -38], [132, -32], [115, -34]],
  [[-52, 60], [-22, 70], [-20, 82], [-60, 82], [-55, 70]],
  [[-8, 52], [-3, 58], [1, 52], [-5, 50]],
  [[95, 5], [118, 6], [140, -4], [148, -9], [120, -9], [105, -6]],
  [[44, -14], [50, -16], [46, -25], [43, -22]],
  [[131, 32], [141, 41], [140, 35]],
  [[167, -46], [175, -37], [177, -39], [172, -44]],
  [[-180, -72], [180, -72], [180, -90], [-180, -90]],
];

function globe(): Ornament {
  const group = new THREE.Group();
  const gold = brass();
  put(group, lathe([[0, 0], [0.036, 0], [0.036, 0.006], [0.026, 0.012], [0.008, 0.018], [0.006, 0.034], [0.009, 0.038], [0, 0.04]]), mat("#4f2c1b", 0.35));
  const map = paint(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = "#6f97a3";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(245,232,200,0.28)";
    for (let i = 0; i <= 24; i++) ctx.strokeRect((i * w) / 24, -2, 0, h + 4);
    for (let i = 1; i < 12; i++) ctx.strokeRect(-2, (i * h) / 12, w + 4, 0);
    const tints = ["#d9b778", "#b9b277", "#cf9c68", "#c9ad7c", "#c98a5e"];
    LAND.forEach((shape, i) => {
      ctx.fillStyle = tints[i % 5];
      ctx.strokeStyle = "#7a5a34";
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.beginPath();
      shape.forEach(([lon, lat]) => ctx.lineTo(((lon + 180) / 360) * w, ((90 - lat) / 180) * h));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  });
  const tilt = new THREE.Group();
  tilt.position.y = 0.092;
  tilt.rotation.z = -0.41;
  group.add(tilt);
  const ball = put(tilt, new THREE.SphereGeometry(0.047, 48, 32), new THREE.MeshStandardMaterial({ map, roughness: 0.4 }));
  put(tilt, new THREE.TorusGeometry(0.053, 0.0022, 12, 64), gold);
  for (const y of [-0.053, 0.053]) put(tilt, new THREE.SphereGeometry(0.004, 12, 10), gold, 0, y);
  return { group, tick: (t) => void (ball.rotation.y = t * 0.12 - 1.4) };
}

function crystal(): Ornament {
  const group = new THREE.Group();
  const r = rng(77);
  const rock = put(group, new THREE.IcosahedronGeometry(0.034, 1), mat("#5b5560", 0.95, 0, { flatShading: true }), 0, 0.009);
  rock.scale.set(1.25, 0.45, 0.95);
  const tints = ["#8b5fc4", "#a77ddb", "#7447ad", "#c3a0ec"];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU * 2.4;
    const out = i === 0 ? 0 : 0.008 + r() * 0.02;
    const len = i === 0 ? 0.074 : 0.026 + r() * 0.036;
    const wide = i === 0 ? 0.0115 : 0.005 + r() * 0.005;
    const m = mat(tints[i % 4], 0.12, 0.05, { flatShading: true, transparent: true, opacity: 0.93, emissive: "#4b2380", emissiveIntensity: 0.35, envMapIntensity: 1.8 });
    const shard = new THREE.Group();
    put(shard, new THREE.CylinderGeometry(wide, wide * 0.8, len, 6), m, 0, len / 2);
    put(shard, new THREE.ConeGeometry(wide, wide * 1.7, 6), m, 0, len + wide * 0.85);
    shard.position.set(Math.cos(a) * out, 0.012, Math.sin(a) * out * 0.8);
    shard.rotation.set(Math.sin(a) * out * 20, 0, -Math.cos(a) * out * 20);
    group.add(shard);
  }
  return { group };
}

function snowglobe(): Ornament {
  const group = new THREE.Group();
  put(group, lathe([[0, 0], [0.043, 0], [0.043, 0.008], [0.037, 0.022], [0.034, 0.024], [0, 0.024]]), mat("#5c2f22", 0.35));
  put(group, new THREE.TorusGeometry(0.0345, 0.002, 10, 48), brass(), 0, 0.024).rotation.x = Math.PI / 2;
  const cy = 0.06;
  const snow = mat("#f6f8fb", 0.9);
  put(group, new THREE.SphereGeometry(0.0385, 32, 12, 0, TAU, Math.PI * 0.62, Math.PI * 0.38), snow, 0, cy);
  put(group, new THREE.CircleGeometry(0.0358, 32), snow, 0, cy - 0.0142).rotation.x = -Math.PI / 2;
  const tree = (x: number, z: number, s: number) => {
    for (let i = 0; i < 3; i++) {
      put(group, new THREE.ConeGeometry((0.0095 - i * 0.0022) * s, 0.012 * s, 9), mat("#2f5d43", 0.8), x, cy - 0.012 + (0.008 + i * 0.007) * s, z);
      put(group, new THREE.ConeGeometry((0.0062 - i * 0.0014) * s, 0.005 * s, 9), snow, x, cy - 0.012 + (0.0122 + i * 0.007) * s, z);
    }
  };
  tree(-0.015, -0.004, 1.25);
  tree(0.019, -0.01, 1);
  tree(-0.003, -0.018, 1.5);
  put(group, new THREE.BoxGeometry(0.015, 0.01, 0.012), mat("#8a4a2f", 0.8), 0.006, cy - 0.009, 0.01);
  const roof = put(group, new THREE.ConeGeometry(0.0125, 0.009, 4), snow, 0.006, cy, 0.01);
  roof.rotation.y = Math.PI / 4;
  put(group, new THREE.PlaneGeometry(0.004, 0.004), new THREE.MeshBasicMaterial({ color: "#ffd27a" }), 0.006, cy - 0.009, 0.0163);
  const n = 90;
  const r = rng(5);
  const seeds = Array.from({ length: n }, () => [r() * TAU, Math.sqrt(r()) * 0.031, r(), 0.1 + r() * 0.12]);
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", pos), new THREE.PointsMaterial({ color: "#ffffff", size: 0.0022, map: glowTexture(), transparent: true, depthWrite: false }));
  flakes.frustumCulled = false;
  group.add(flakes);
  const ball = put(group, new THREE.SphereGeometry(0.04, 48, 32), glass(), 0, cy);
  ball.castShadow = false;
  ball.renderOrder = 2;
  const tick = (t: number) => {
    seeds.forEach(([a, d, start, speed], i) => {
      const fall = 1 - ((start + t * speed) % 1);
      const x = Math.cos(a + t * 0.25) * d;
      const z = Math.sin(a + t * 0.25) * d;
      const top = Math.sqrt(Math.max(0, 0.037 ** 2 - d * d));
      pos.setXYZ(i, x, cy - 0.013 + fall * (0.013 + top), z);
    });
    pos.needsUpdate = true;
  };
  tick(0);
  return { group, tick };
}

function frame(photo: string | null): Ornament {
  const group = new THREE.Group();
  const lean = new THREE.Group();
  lean.rotation.x = -0.14;
  group.add(lean);
  const build = (aspect: number, map: THREE.Texture) => {
    lean.clear();
    const h = aspect > 1 ? 0.098 : 0.128;
    const w = Math.min(0.13, h * Math.max(0.65, Math.min(1.35, aspect)));
    const edge = 0.009;
    const gold = brass();
    for (const y of [edge / 2, h + edge * 1.5]) put(lean, new THREE.BoxGeometry(w + edge * 2, edge, 0.011), gold, 0, y);
    for (const x of [-(w + edge) / 2, (w + edge) / 2]) put(lean, new THREE.BoxGeometry(edge, h + edge * 2, 0.011), gold, x, h / 2 + edge);
    put(lean, new THREE.BoxGeometry(w + edge, h + edge, 0.004), mat("#3c2618", 0.8), 0, h / 2 + edge, -0.003);
    put(lean, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.35 }), 0, h / 2 + edge, 0.0005);
    // Fill the frame without stretching the photo.
    const shown = w / h;
    if (aspect > shown) (map.repeat.set(shown / aspect, 1), map.offset.set((1 - shown / aspect) / 2, 0));
    else (map.repeat.set(1, aspect / shown), map.offset.set(0, (1 - aspect / shown) / 2));
    lean.traverse((o) => void (o.userData.tap = "frame"));
  };
  const empty = paint(360, 480, (ctx, w, h) => {
    ctx.fillStyle = "#efe3cc";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#8a7156";
    ctx.textAlign = "center";
    ctx.font = "600 50px Fraunces, Georgia, serif";
    ctx.fillText("Tap to add", w / 2, h / 2 - 8);
    ctx.fillText("a photo", w / 2, h / 2 + 52);
  });
  build(0.75, empty);
  if (photo) {
    new THREE.TextureLoader().load(photo, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      build(t.image.width / t.image.height, t);
    });
  }
  return { group };
}

// The little thatched A-frame houses of Santana, on Madeira.
function santana(): Ornament {
  const group = new THREE.Group();
  const H = 0.12;
  const half = 0.056;
  const deep = 0.066;
  const front = new THREE.Shape([new THREE.Vector2(-half * 0.92, 0), new THREE.Vector2(half * 0.92, 0), new THREE.Vector2(0, H * 0.92)]);
  const body = new THREE.ExtrudeGeometry(front, { depth: deep, bevelEnabled: false });
  body.translate(0, 0, -deep / 2);
  put(group, body, mat("#f7f3ea", 0.85));
  const straw = paint(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#b08a4f";
    ctx.fillRect(0, 0, w, h);
    const r = rng(12);
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = ["#cfa968", "#8f6c3a", "#dcbc80", "#a37d45"][Math.floor(r() * 4)];
      ctx.lineWidth = 1 + r() * 2;
      const x = r() * w;
      const y = r() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 8, y + 26 + r() * 30);
      ctx.stroke();
    }
  });
  const thatch = new THREE.MeshStandardMaterial({ map: straw, roughness: 1 });
  const slope = Math.hypot(half, H) + 0.012;
  const angle = Math.atan2(half, H);
  for (const s of [-1, 1]) {
    const roof = put(group, new THREE.BoxGeometry(0.009, slope, deep + 0.018), thatch, (s * half) / 2 + s * 0.003, H / 2 + 0.003, 0);
    roof.rotation.z = s * angle;
  }
  const z = deep / 2 + 0.001;
  const red = mat("#c2362d", 0.6);
  const blue = mat("#2b62b0", 0.6);
  put(group, new THREE.BoxGeometry(0.02, 0.037, 0.002), blue, 0, 0.0185, z);
  put(group, new THREE.BoxGeometry(0.015, 0.034, 0.003), red, 0, 0.017, z);
  put(group, new THREE.SphereGeometry(0.0011, 8, 8), brass(), 0.005, 0.017, z + 0.002);
  const lit = mat("#ffe3a3", 0.4, 0, { emissive: "#ffb347", emissiveIntensity: 0.7 });
  for (const [x, y, s] of [[-0.026, 0.021, 1], [0.026, 0.021, 1], [0, 0.057, 0.9]]) {
    put(group, new THREE.BoxGeometry(0.0145 * s, 0.0165 * s, 0.002), blue, x, y, z);
    put(group, new THREE.BoxGeometry(0.0105 * s, 0.0125 * s, 0.003), lit, x, y, z);
    put(group, new THREE.BoxGeometry(0.0012, 0.0125 * s, 0.0036), blue, x, y, z);
    put(group, new THREE.BoxGeometry(0.0105 * s, 0.0012, 0.0036), blue, x, y, z);
  }
  for (const s of [-1, 1]) {
    const trim = put(group, new THREE.BoxGeometry(0.0035, slope * 0.92, 0.003), red, (s * half) / 2 - s * 0.0035, H / 2 - 0.004, z + 0.001);
    trim.rotation.z = s * angle;
  }
  const bloom = [mat("#e0567a"), mat("#f2c14e"), mat("#b05cc4")];
  const r = rng(3);
  for (let i = 0; i < 16; i++) {
    const x = (i < 8 ? -1 : 1) * (0.015 + r() * 0.034);
    put(group, new THREE.IcosahedronGeometry(0.0038, 0), i % 3 ? bloom[i % 3] : mat("#4c7a45"), x, 0.003 + r() * 0.004, z + 0.004 + r() * 0.006);
  }
  return { group };
}

function letter(): Ornament {
  const group = new THREE.Group();
  const lean = new THREE.Group();
  lean.rotation.set(-0.22, 0, 0.03);
  group.add(lean);
  const w = 0.118;
  const h = 0.08;
  const paper = mat("#f4e7ce", 0.85);
  const face = paint(768, 520, (ctx, cw, ch) => {
    ctx.fillStyle = "#f4e7ce";
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = "rgba(120,92,58,0.55)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, ch);
    ctx.lineTo(cw * 0.42, ch * 0.5);
    ctx.moveTo(cw, ch);
    ctx.lineTo(cw * 0.58, ch * 0.5);
    ctx.stroke();
    ctx.fillStyle = "#ecdcbd";
    ctx.shadowColor = "rgba(80,55,30,0.5)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cw / 2, ch * 0.62);
    ctx.lineTo(cw, 0);
    ctx.fill();
  });
  put(lean, new THREE.BoxGeometry(w, h, 0.003), [paper, paper, paper, paper, new THREE.MeshStandardMaterial({ map: face, roughness: 0.85 }), paper], 0, h / 2);
  const wax = mat("#a8232c", 0.32);
  put(lean, new THREE.CylinderGeometry(0.0115, 0.0125, 0.004, 28), wax, 0, h * 0.42, 0.003).rotation.x = Math.PI / 2;
  const heart = put(lean, new THREE.ExtrudeGeometry(heartShape(0.0068), { depth: 0.0012, bevelEnabled: false }), mat("#cc3b43", 0.3), 0, h * 0.42, 0.005);
  lean.traverse((o) => void (o.userData.tap = "letter"));
  return { group, tick: (t) => heart.scale.setScalar(1 + Math.max(0, Math.sin(t * 2.2)) * 0.13) };
}

export function heartShape(r: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.6, r * 0.1, -r * 0.9, r * 1.25, 0, r * 0.45);
  s.bezierCurveTo(r * 0.9, r * 1.25, r * 1.6, r * 0.1, 0, -r);
  return s;
}

export const ORNAMENTS: Record<string, Spec> = {
  strelitzia: { url: "/models/strelitzia.glb", height: 0.24, width: 0.11 },
  lamp: { url: "/models/lamp.glb", height: 0.22, width: 0.12, light: 0.28 },
  plant: { url: "/models/plant.glb", height: 0.19, width: 0.13 },
  candle: { height: 0.14, width: 0.085, make: candle, turn: 0.5 },
  amber: { url: "/models/candle.glb", height: 0.09, width: 0.1 },
  mug: { url: "/models/mug.glb", height: 0.09, width: 0.1 },
  clock: { height: 0.13, width: 0.11, make: clock, turn: 0.12 },
  hourglass: { height: 0.14, width: 0.08, make: hourglass, turn: 0 },
  globe: { height: 0.15, width: 0.12, make: globe, turn: 0 },
  crystal: { height: 0.1, width: 0.1, make: crystal, turn: 0.3 },
  snowglobe: { height: 0.1, width: 0.1, make: snowglobe, turn: 0.2 },
  frame: { height: 0.15, width: 0.13, make: frame, tap: "frame", turn: 0.16 },
  santana: { height: 0.13, width: 0.13, make: santana, turn: 0.42 },
  letter: { height: 0.09, width: 0.13, make: letter, tap: "letter", turn: 0.12 },
};

const models = new Map<string, Promise<THREE.Group>>();
function model(url: string) {
  let m = models.get(url);
  if (!m) {
    m = new GLTFLoader().loadAsync(url).then((g) => g.scene as unknown as THREE.Group);
    m.catch(() => models.delete(url));
    models.set(url, m);
  }
  return m;
}

// Gives back the ornament standing on y = 0, centred; downloaded ones appear in the group once they arrive.
export function buildOrnament(id: string, photo: string | null, side: number): Ornament | null {
  const spec = ORNAMENTS[id];
  if (!spec) return null;
  if (spec.make) {
    const made = spec.make(photo);
    made.group.rotation.y = side * (spec.turn ?? 0.3);
    return made;
  }
  const group = new THREE.Group();
  model(spec.url!)
    .then((source) => {
      const m = source.clone(true);
      const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      m.scale.setScalar(Math.min(spec.height / size.y, spec.width / Math.max(size.x, size.z)));
      const box = new THREE.Box3().setFromObject(m);
      const c = box.getCenter(new THREE.Vector3());
      m.position.set(-c.x, -box.min.y, -c.z);
      m.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
      });
      const turned = new THREE.Group();
      turned.rotation.y = side * 0.5;
      turned.add(m);
      group.add(turned);
      if (spec.light) {
        const bulb = new THREE.PointLight("#ffb860", spec.light, 0.6, 2);
        bulb.position.set(0, spec.height * 0.6, 0.06);
        group.add(bulb);
      }
    })
    .catch(() => {}); // one that fails to load just leaves the space empty
  return { group };
}

type Span = { y: number; z: number; from: number; to: number };

// Strings of lights looped along the front of each shelf.
export function buildLights(spans: Span[], round: boolean, hearts: boolean): Ornament {
  const group = new THREE.Group();
  const at: THREE.Vector3[] = [];
  const wire: THREE.Vector3[] = [];
  const loop = 0.17;
  for (const s of spans) {
    const loops = Math.max(2, Math.round((s.to - s.from) / loop));
    const w = (s.to - s.from) / loops;
    for (let i = 0; i < loops; i++) {
      for (let k = 0; k < 12; k++) {
        const p = (t: number) => new THREE.Vector3(s.from + (i + t) * w, s.y - 0.034 * (1 - (2 * t - 1) ** 2), s.z);
        wire.push(p(k / 12), p((k + 1) / 12));
        if (k % 3 === 1) at.push(p(k / 12).add(new THREE.Vector3(0, -0.005, 0.001)));
      }
    }
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: "#2b2a1c" })));
  const isHeart = (i: number) => hearts && (!round || i % 3 === 0);
  const colors = at.map((_, i) => new THREE.Color(isHeart(i) ? "#ff5d73" : "#ffd68a"));
  const m4 = new THREE.Matrix4();
  for (const kind of [true, false]) {
    const mine = at.filter((_, i) => isHeart(i) === kind);
    if (!mine.length) continue;
    const geo = kind ? new THREE.ExtrudeGeometry(heartShape(0.0062), { depth: 0.002, bevelEnabled: false }) : new THREE.SphereGeometry(0.0034, 10, 8);
    const bulbs = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: kind ? "#ff6f80" : "#fff0c4" }), mine.length);
    mine.forEach((p, i) => bulbs.setMatrixAt(i, m4.makeTranslation(p)));
    bulbs.frustumCulled = false;
    group.add(bulbs);
  }
  const color = new THREE.BufferAttribute(new Float32Array(at.length * 3), 3);
  const halo = new THREE.Points(
    new THREE.BufferGeometry().setFromPoints(at).setAttribute("color", color),
    new THREE.PointsMaterial({ size: 0.05, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  group.add(halo);
  const tick = (t: number) => {
    colors.forEach((c, i) => {
      const k = 0.5 + 0.3 * Math.sin(t * 1.4 + i * 2.4);
      color.setXYZ(i, c.r * k, c.g * k, c.b * k);
    });
    color.needsUpdate = true;
  };
  tick(0);
  return { group, tick };
}

// Ivy spilling over the shelf ends.
export function buildIvy(spans: Span[]): Ornament {
  const group = new THREE.Group();
  const r = rng(29);
  const leaves: THREE.Matrix4[] = [];
  const stems: THREE.Vector3[] = [];
  const o = new THREE.Object3D();
  const trail = (x: number, y: number, z: number, len: number, along: number) => {
    let prev = new THREE.Vector3(x, y + 0.004, z);
    const n = Math.round(len / 0.0085);
    const sway = r() * TAU;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const p = new THREE.Vector3(x + along * Math.min(1, t * 1.4) + Math.sin(t * 6 + sway) * 0.007, y + 0.004 - Math.max(0, t - 0.12) * len, z + 0.004 + Math.sin(t * 9 + sway) * 0.004);
      stems.push(prev, p);
      prev = p;
      o.position.copy(p).add(new THREE.Vector3((r() - 0.5) * 0.014, 0, 0.002 + r() * 0.005));
      o.rotation.set((r() - 0.5) * 0.9, (r() - 0.5) * 1, (i % 2 ? 1 : -1) * (0.7 + r() * 0.9) + Math.PI);
      o.scale.setScalar((0.8 + r() * 0.6) * (1.1 - t * 0.5));
      o.updateMatrix();
      leaves.push(o.matrix.clone());
    }
  };
  spans.forEach((s, i) => {
    const edge = i % 2 ? s.to : s.from;
    const inward = i % 2 ? -1 : 1;
    for (let k = 0; k < (i === 0 ? 5 : 3); k++) trail(edge + inward * (0.004 + k * 0.021), s.y, s.z, 0.09 + r() * (i === 0 ? 0.13 : 0.09), inward * r() * 0.014);
    if (i === 0) for (let k = 0; k < 4; k++) trail(s.to - 0.004 - k * 0.021, s.y, s.z, 0.07 + r() * 0.1, -r() * 0.014);
  });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  for (const [x, y] of [[-0.0045, -0.001], [-0.0066, 0.004], [-0.0038, 0.0062], [-0.0034, 0.0098], [0, 0.0145], [0.0034, 0.0098], [0.0038, 0.0062], [0.0066, 0.004], [0.0045, -0.001]]) shape.lineTo(x, y);
  const mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape), mat("#ffffff", 0.7, 0, { side: THREE.DoubleSide }), leaves.length);
  const tints = ["#3f6b3c", "#5b8a4b", "#4a7a49", "#7ba062"].map((c) => new THREE.Color(c));
  leaves.forEach((m, i) => (mesh.setMatrixAt(i, m), mesh.setColorAt(i, tints[Math.floor(r() * 4)])));
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh, new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(stems), new THREE.LineBasicMaterial({ color: "#4a5a30" })));
  return { group };
}

export function buildFireflies(w: number, h: number, z: number): Ornament {
  const n = Math.round(Math.min(60, 14 + h * 12));
  const r = rng(51);
  const seeds = Array.from({ length: n }, () => [(r() - 0.5) * w, r() * h, r() * TAU, 0.15 + r() * 0.25]);
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const color = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const points = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", pos).setAttribute("color", color),
    new THREE.PointsMaterial({ size: 0.03, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  points.frustumCulled = false;
  const tick = (t: number) => {
    seeds.forEach(([x, y, a, s], i) => {
      pos.setXYZ(i, x + Math.sin(t * s + a) * 0.06, y + Math.sin(t * s * 1.3 + a * 2) * 0.05, z + Math.cos(t * s + a) * 0.03);
      const k = Math.max(0, Math.sin(t * s * 3 + a)) ** 2;
      color.setXYZ(i, k, k * 0.86, k * 0.4);
    });
    pos.needsUpdate = color.needsUpdate = true;
  };
  tick(1);
  const group = new THREE.Group();
  group.add(points);
  return { group, tick };
}

// A Madeira flag enamel pin for the wall.
export function buildPin(): Ornament {
  const group = new THREE.Group();
  new THREE.TextureLoader().load("/models/madeira-pin.png", (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const pw = 0.07;
    const wavy = () => {
      const geo = new THREE.PlaneGeometry(pw, (pw * tex.image.height) / tex.image.width, 24, 1);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) pos.setZ(v, Math.sin((pos.getX(v) / pw) * Math.PI * 1.6) * 0.0025);
      geo.computeVertexNormals();
      return geo;
    };
    const back = put(group, wavy(), mat("#c9a14a", 0.3, 0.9, { alphaMap: tex, alphaTest: 0.5 }), 0, 0, -0.0025);
    back.scale.setScalar(1.025);
    put(group, wavy(), new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.18, metalness: 0.25 }));
  });
  group.rotation.z = -0.1;
  return { group };
}

// Frees everything an object holds on the graphics card. Shared pictures simply upload again if they're reused.
export function freeObject(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const x of [m.material ?? []].flat() as THREE.MeshStandardMaterial[]) {
      x.map?.dispose();
      x.dispose();
    }
    if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
  });
}
