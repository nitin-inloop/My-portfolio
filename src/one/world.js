import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DataTexture, DoubleSide, ExtrudeGeometry, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PlaneGeometry, SRGBColorSpace, Scene, Shape, ShapePath, SphereGeometry, Vector3 } from "three";
import { uniforms as U, stuff, lin } from "./stage.js";
import { ORDER } from "./stops.js";
import { projects, experience, education } from "../data.js";

/* One take. The dot of the first i leaves its letter and touches something on every beat, until it comes to rest as
   the dot of nitin.vision. Everything is a function of the beat; the page only decides which beat it is. */
export const G = 12.8, R = 0.4;
const v = (x, y, z) => new Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out3 = (x) => 1 - (1 - clamp(x)) ** 3, back = (x, s = 1.6) => { x = clamp(x) - 1; return 1 + (s + 1) * x ** 3 + s * x * x; };
const ring = (d, f = 13, k = 5) => (d <= 0 ? 0 : Math.min(1, d / 0.05) * Math.exp(-k * d) * Math.cos(f * d));
const rand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let r = Math.imul(a ^ (a >>> 15), 1 | a); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

const DOT = "#ff4a1c", INK = "#110c1a";
export const LOOK = {
  day: {
    floors: [[-9, "#f0e9db"], [16, "#2f49f5"], [34, "#ffc72e"], [56, "#79e2ae"], [68, "#f0e9db"]], void: "#ff8db6",
    letters: INK, plinth: "#ded5c3", small: DOT, blocks: ["#2f49f5", "#ffc72e", "#ff9fc4", "#17121f", "#19b36b", "#8f7bf2"], blockText: ["#ffffff", INK, INK, "#ffffff", "#ffffff", INK],
    board: "#f7f3ea", boardText: INK, wall: "#ffc72e", slab: "#fffaf0", slabInk: INK, slabGrey: "#6d6474", first: INK, firstInk: "#ffffff", firstGrey: "#cfc6e6", words: [INK, "#ffffff", "#ffffff", "#ffffff"], cap: "#ffffff", rim: "#2f49f5", post: "#ffffff", table: INK, end: INK, chip: ["#ffffff", DOT, "#ffc72e"],
  },
  night: {
    floors: [[-9, "#17151d"], [16, "#131a3a"], [34, "#23163a"], [56, "#0f2a25"], [68, "#17151d"]], void: "#080a14",
    letters: "#d9d3e6", plinth: "#26232e", small: DOT, blocks: ["#39404f", "#4a3f63", "#39404f", "#4a3f63", "#39404f", "#4a3f63"], blockText: Array(6).fill("#ffffff"),
    board: "#1c1f2c", boardText: "#ffffff", wall: "#23163a", slab: "#31274a", slabInk: "#ffffff", slabGrey: "#b9adcf", first: "#b7a6f6", firstInk: INK, firstGrey: "#3b2f63", words: ["#d9d3e6", "#d9d3e6", "#d9d3e6", "#d9d3e6"], cap: "#1a1c26", rim: "#86dfa3", post: "#9cc7ff", table: "#e9f7f0", end: "#d9d3e6", chip: ["#ffd9c9", DOT, "#b7a6f6"],
  },
};

function shapes(glyph, em) {
  const p = new ShapePath(); let at = [0, 0]; const s = (q) => [q[0] * em, q[1] * em];
  for (const [op, a] of glyph.d) {
    if (op === "moveTo") { at = a[0]; p.moveTo(...s(at)); } else if (op === "lineTo") { at = a[0]; p.lineTo(...s(at)); }
    else if (op === "qCurveTo") { for (let i = 0; i < a.length - 1; i++) { const c = a[i]; const e = i === a.length - 2 ? a[i + 1] : [(a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2]; p.quadraticCurveTo(...s(c), ...s(e)); at = e; } }
    else if (op === "curveTo") { p.bezierCurveTo(...s(a[0]), ...s(a[1]), ...s(a[2])); at = a[2]; }
  }
  return p.toShapes();
}
const solids = new Map(), pictures = new Map();
const picture = (url) => { if (!pictures.has(url)) pictures.set(url, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; })); return pictures.get(url); };

export function make({ look, glyphs, sharp = 1, changed = () => {} }) {
  const T = LOOK[look], night = look === "night", scene = new Scene();
  const extrude = (key, sh, depth, b = 0.035) => { if (!solids.has(key)) { const g = new ExtrudeGeometry(sh(), { depth: depth - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 7 }); g.translate(0, 0, -depth / 2 + b); g.computeBoundingBox(); solids.set(key, g); } return solids.get(key); };
  const wide = (text, em, track = -0.03) => [...text].reduce((x, c) => x + (c === " " ? 0.24 : glyphs[c].w + track) * em, 0);
  function word(text, em, depth, color, { x = 0, y = 0, z = 0, center = false, parent = scene, track = -0.03, gloss = 0.45, emit = 0 } = {}) {
    let at = x - (center ? wide(text, em, track) / 2 : 0); const letters = [];
    for (const c of text) {
      const w = (c === " " ? 0.24 : glyphs[c].w + track) * em;
      if (c !== " ") { const m = new Mesh(extrude(`${c}${em}${depth}`, () => shapes(glyphs[c], em), depth), stuff({ color, gloss, emit })); m.position.set(at, y, z); parent.add(m); letters.push({ m, c, x: at + w / 2, top: y + m.geometry.boundingBox.max.y, y, z, em, push: 0, want: 0 }); }
      at += w;
    }
    return { letters, end: at };
  }
  const slab = (w, h, d, r = 0.16, b = 0.05) => extrude(`box${w},${h},${d},${r}`, () => { const s = new Shape(), a = -w / 2, z = w / 2; s.moveTo(a + r, 0).lineTo(z - r, 0).quadraticCurveTo(z, 0, z, r).lineTo(z, h - r).quadraticCurveTo(z, h, z - r, h).lineTo(a + r, h).quadraticCurveTo(a, h, a, h - r).lineTo(a, r).quadraticCurveTo(a, 0, a + r, 0); return [s]; }, d, b);
  const box = (w, h, d, color, o = {}) => new Mesh(slab(w, h, d, o.r), stuff({ color, ...o }));

  /* flat things are painted shortly before the ball gets there, one a frame, and their pictures are fetched then */
  const jobs = [], ready = [], textures = [];
  const blank = (c) => { const k = lin(c), t = new DataTexture(new Uint8Array([k.r * 255, k.g * 255, k.b * 255, 255])); t.colorSpace = NoColorSpace; t.needsUpdate = true; return t; }, none = new DataTexture(new Uint8Array(4)); none.needsUpdate = true;
  function paint(beat, w, h, draw, { ppu = 120, urls = [], on }) {
    jobs.push({ beat, urls, run(...images) {
      const c = document.createElement("canvas"), k = ppu * sharp; c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext("2d"); g.scale(k, k); draw(g, ...images);
      const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; textures.push(t); on(t);
    } });
  }
  function wake(b, all) {
    for (const j of jobs) if (!j.on && Math.abs(j.beat - b) < 9) { j.on = true; Promise.all(j.urls.map(picture)).then((i) => { j.images = i; ready.push(j); changed(); }); }
    for (let n = all ? 99 : 1; n-- && ready.length;) { const j = ready.shift(); j.run(...j.images); if (ready.length) changed(); }
  }
  const awake = (b) => jobs.every((j) => Math.abs(j.beat - b) > 8.9 || (j.images && !ready.includes(j)));
  const decal = (w, h, map, o = {}) => { const m = new Mesh(new PlaneGeometry(w, h), stuff({ map: map ?? none, over: !map, gloss: 0, ...o })); m.layers.set(1); return m; };
  const label = (beat, w, h, draw, o = {}) => { const m = decal(w, h, null, o); paint(beat, w, h, draw, { ppu: o.ppu ?? 110, urls: o.urls, on: (t) => { m.material.uniforms.uMap.value = t; } }); return m; };
  const type = (g, text, x, y, size, weight, color, track = -0.03, align = "left") => { g.font = `${weight} ${size}px Albert`; g.letterSpacing = `${track * size}px`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(text, x, y); };
  const ruler = document.createElement("canvas").getContext("2d"), len = (text, size, weight, track = -0.03) => { ruler.font = `${weight} 100px Albert`; return (ruler.measureText(text).width / 100 + track * text.length) * size; };
  const place = (g, im, x, y, w, h, r, ay = 0) => { if (!im) return; const k = Math.max(w / im.width, h / im.height); g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) * ay, im.width * k, im.height * k); g.restore(); };

  const hits = [], hit = (b, x, y, z, kind, s = 0.5, o = {}) => { const h = { b, p: v(x, y, z), kind, s, ...o }; hits.push(h); return h; };
  const moves = [], every = (f) => moves.push(f), during = (from, to, ...things) => every((b) => { const on = b >= from && b < to; things.forEach((t) => { t.visible = on; }); });
  const targets = [];                                                             // what a pointer can touch

  /* 0 to 8: the name */
  const S1 = new Group(); scene.add(S1); during(-9, 19, S1);
  const PL = 2.5, Zb = -1.0, Zf = 1.5, LX = -4.75, plinth = box(11.2, PL, 2.1, T.plinth, { gloss: 0.6 }); plinth.position.set(0.05, 0, Zb); S1.add(plinth);
  const nitin = word("Nıtin", 4.18, 1.0, T.letters, { x: LX, y: PL, z: Zb, parent: S1 }), mishra = word("Mishra", 3, 0.95, T.letters, { x: LX, z: Zf, parent: S1 });
  word("Hi, I'm", 0.98, 0.34, T.small, { x: LX + 0.1, y: PL + 3.1, z: Zb + 0.72, parent: S1, emit: night ? 0.5 : 0.1 });
  const [, I1, t1, I2, n1] = nitin.letters, a1 = mishra.letters[5], keys = [...nitin.letters, ...mishra.letters]; keys.forEach((l, i) => { l.note = i; targets.push({ mesh: l.m, kind: "key", key: l, from: -9, to: 6 }); });
  const lift = (l, b, k = 0.3) => every((q) => { l.m.scale.y = 1 - k * ring(q - b); l.lit = Math.exp(-Math.max(0, q - b) * 2.4) * (q > b); });
  hit(-1, I1.x, I1.top + R, Zb, "none", 0); hit(0.6, I1.x, I1.top + R, Zb, "none", 0, { rest: true });
  [[1, 0.25], [1.5, 0.25], [2, 0.4], [3, 0.5]].forEach(([b, s]) => { hit(b, I1.x, I1.top + R, Zb, "wood", s, { note: b === 3 ? 2 : 0 }); });
  every((q) => { I1.m.scale.y = 1 - 0.13 * ring(q - 1) - 0.13 * ring(q - 1.5) - 0.16 * ring(q - 2) - 0.24 * ring(q - 3); });
  [[4, t1, 3], [5, I2, 4], [6, n1, 5], [7, a1, 2]].forEach(([b, l, note]) => { hit(b, l.x, l.top + R, l.z, "wood", 0.6, { note }); lift(l, b); });

  /* 8 to 16: what he is, a block a beat */
  let bx = 6.4; const Zw = Zf + 0.2;
  ["AI", "Engineer", "Multimodal", "&", "Agentic", "Systems"].forEach((text, i) => {
    const em = 1.72, tw = len(text, em, 800), w = Math.round(Math.max(2.5, tw + 0.95) * 100) / 100, h = 2.5 + i * 0.55, b = 8 + i, x = bx + w / 2; bx += w + 0.22;
    const g = new Group(), m = box(w, h, 2.6, T.blocks[i], { r: 0.2, gloss: 0.8 }), d = label(b, w, 2.2, (c) => type(c, text, w / 2, 1.62, em, 800, T.blockText[i], -0.03, "center")); d.position.set(0, h - 1.12, 1.305); g.add(m, d); g.position.set(x, 0, Zw); S1.add(g);
    every((q) => { const up = back((q - b + 1.7) / 1.0, 1.2); g.visible = q > b - 1.7; g.position.y = -(h + 0.3) * (1 - up) - 0.34 * ring(q - b, 11, 4.5) - (i === 5 ? 0.9 * ring(q - 14, 9, 3.4) : 0); if (night) { const e = 1.1 * Math.exp(-Math.max(0, q - b) * 2) * (q > b); m.material.uniforms.uEmit.value = e; d.material.uniforms.uEmit.value = 0.25 + e; } });
    if (i < 5) hit(b, x, h + R, Zw, "block", 0.7, { note: i }); else { hit(13, x - 1.5, h + R, Zw, "block", 0.7, { note: 5 }); hit(14, x + 1.6, h + R - 0.25, Zw, "spring", 0.9, { note: 7 }); }
  });

  /* 16 to 33: twelve projects, straight through */
  const X = bx + 9.5, S2 = new Group(); scene.add(S2); during(11, 36, S2);
  hit(16, X, R, -3, "drop", 1.6, { flood: true, burst: 26 });
  const BW = 8.2, BH = 6.9, zOf = (b) => (b <= 24 ? -16 - (b - 18) * 7 : -58 - (b - 24) * 8.5);
  hit(17, X, R, -9.5, "floor", 0.5); const paper = blank(T.board);
  ORDER.forEach((slug, i) => {
    const p = projects.find((q) => q.slug === slug), b = i < 4 ? 18 + i * 2 : 21 + i, z = zOf(b), x = X + (i < 4 ? 0 : (i % 2 ? 0.3 : -0.3)), how = i < 4 ? ["fall", "doors", "burst", "toss"][i] : "fall", size = Math.min(1.5, 7.3 / len(p.name, 1, 800)), faces = [];
    paint(b, BW, BH, (c, im) => { c.fillStyle = T.board; c.fillRect(0, 0, BW, BH); type(c, p.name, 0.42, 1.02 + size * 0.28, size, 800, T.boardText, -0.035); place(c, im, 0.34, 2.06, BW - 0.68, BH - 2.4, 0.16, 0); }, { ppu: 124, urls: [p.img.replace(".webp", "-md.webp")], on: (t) => faces.forEach((f) => { f.material.uniforms.uMap.value = t; }) });
    const g = new Group(); g.position.set(x, 0, z); S2.add(g);
    const face = (w, h, u0, v0, u1, v1) => { const q = new PlaneGeometry(w, h), uv = q.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, mix(u0, u1, uv.getX(k)), mix(v0, v1, uv.getY(k))); const m = new Mesh(q, stuff({ map: paper, gloss: 0.25, emit: night ? 0.55 : 0.06 })); m.layers.set(1); faces.push(m); targets.push({ mesh: m, kind: "project", slug, from: b - 2.2, to: b + 0.1 }); return m; };
    const D = 0.36, parts = [];
    if (how === "fall" || how === "toss") { const m = box(BW + 0.2, BH + 0.2, D, T.board, { r: 0.2 }), f = face(BW, BH, 0, 0, 1, 1); f.position.set(0, BH / 2 + 0.1, D / 2 + 0.006); g.add(m, f); }
    if (how === "doors") [-1, 1].forEach((s) => { const w = BW / 2, h = new Group(), m = box(w + 0.05, BH + 0.2, D, T.board, { r: 0.12 }), f = face(w, BH, s < 0 ? 0 : 0.5, 0, s < 0 ? 0.5 : 1, 1); m.position.x = f.position.x = -s * w / 2; f.position.y = BH / 2 + 0.1; f.position.z = D / 2 + 0.006; h.position.x = s * w; h.add(m, f); g.add(h); parts.push([h, s]); });
    if (how === "burst") { const nx = 6, ny = 5, w = BW / nx, h = BH / ny, r = rand(5), bit = new BoxGeometry(w, h, D), skin = stuff({ color: T.board }); for (let i2 = 0; i2 < nx; i2++) for (let j = 0; j < ny; j++) { const q = new Group(), m = new Mesh(bit, skin), f = face(w, h, i2 / nx, j / ny, (i2 + 1) / nx, (j + 1) / ny); f.position.z = D / 2 + 0.006; q.add(m, f); const c = v(-BW / 2 + (i2 + 0.5) * w, (j + 0.5) * h + 0.05, 0); q.position.copy(c); g.add(q); const o = v(c.x, c.y - 3.4, 0), l = o.length() + 0.4; parts.push([q, c, v(o.x / l * 7 + (r() - 0.5) * 3, o.y / l * 5 + 3 + r() * 4, -6 - 8 / l - r() * 4), v(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(9)]); } }
    const speed = i < 4 ? 0.75 : 0.5;
    every((q) => {
      g.visible = q > b - 6 && q < b + 3; if (!g.visible) return; const d = q - b, rise = i < 4 ? back((q - b + (i ? 1.75 : 4.2)) / 0.8, 1.1) : 1; g.position.y = -(BH + 0.4) * (1 - rise);
      if (how === "fall") { g.position.y -= 1.2 * ease((d - 1) / 0.42); const k = clamp(d / speed); g.rotation.x = -(d <= 0 ? 0 : d < speed ? Math.PI / 2 * Math.sin(k * Math.PI / 2) : Math.PI / 2 - 0.1 * Math.abs(Math.sin((d - speed) * 9)) * Math.exp(-(d - speed) * 6)); }
      if (how === "doors") parts.forEach(([h, s]) => { h.rotation.y = d <= 0 ? 0 : -s * (2.1 * (1 - Math.exp(-d * 3.6) * Math.cos(d * 4))); h.position.y = -(BH + 1) * ease((d - 0.4) / 0.6); });
      if (how === "burst") { const e = Math.max(0, d); parts.forEach(([m, c, w, sp]) => { m.position.set(c.x + w.x * e, Math.max(0.25, c.y + w.y * e - 6.4 * e * e), c.z + w.z * e / (1 + e)); m.rotation.set(sp.x * e, sp.y * e, sp.z * e); m.scale.setScalar(clamp(1.65 - e * 1.2, 0.001, 1)); }); }
      if (how === "toss") { const e = Math.max(0, d), a = -11 * e, m = BH / 2; g.rotation.x = a; g.rotation.y = 0.5 * e; g.position.y += m * (1 - Math.cos(a)) + 15 * e + 34 * e * e; g.position.z = z - m * Math.sin(a) - 5 * e; }
    });
    hit(b, x, 3.5, z + D / 2 + R, "board", i < 4 ? 1.1 : 0.9, { note: i % 8, burst: i < 4 ? 14 : 8, flat: true, how });
    if (i < 3) hit(b + 1, X, R, z - 7, "floor", 0.45); else if (i === 3) hit(24.5, X, R, z - 4.6, "floor", 0.4); else if (i < 11) hit(b + 0.5, x * 0.5 + X * 0.5, 0.42 + R, z - 4.2, "slam", 0.45);
  });

  /* 34 to 48: down the wall, the work; what he studies is the ground it stands on */
  const S3 = new Group(); scene.add(S3); during(27, 50, S3); const Zt = zOf(32) - 14, wall = box(46, 37, 1, T.wall, { r: 0.3, gloss: 0.15, emit: night ? 0 : 0.16 }); wall.position.set(X, 0, Zt - 0.5); S3.add(wall);
  every((q) => { wall.position.y = -38 * (1 - back((q - 32) / 1.5, 0.9)); });
  const gone = [36.1, 38.1, 40.1, 41.2, 43.2, 99, 99, 99], tops = [30.6, 26, 21.4, 16.8, 12.9, 9.2, 5.6], beats = [34, 36, 38, 40, 42, 43, 44], cards = [];
  const card = (i, b, { w, h, depth, top, cx, first, draw, urls, from }) => {
    const g = new Group(), m = box(w, h, depth, first ? T.first : T.slab, { r: 0.2, gloss: 0.7 }), d = label(b, w, h, draw, { ppu: 150, urls, emit: night ? 0.3 : 0 }); d.position.set(0, h / 2, depth / 2 + 0.008); g.add(m, d); S3.add(g); const me = { on: 0, want: 0 }; cards.push(me); targets.push({ mesh: m, kind: "card", i, from: 33, to: 46.8 });
    every((q) => { const s = back((q - from) / 0.8, 1.3) * (1 - ease((q - gone[i]) / 0.7)), e2 = 0.9 * Math.exp(-Math.max(0, q - b) * 1.6) * (q > b); g.visible = s > 1e-3; g.position.set(cx, top - h - 0.3 * ring(q - b, 10, 4.5) - (i < 4 ? 0.2 * ring(q - b - 1, 10, 4.5) : 0), Zt - depth / 2 - 0.4 + (depth + 0.4) * s); if (night) { m.material.uniforms.uEmit.value = e2 * 0.6 + me.on * 0.35; d.material.uniforms.uEmit.value = 0.3 + e2 + me.on * 0.4; } });
  };
  experience.forEach((e, i) => {
    const big = i < 4, b = beats[i], h = big ? 2.1 : 1.6, w = 8.2, depth = big ? 2.6 : 2.6 + (i - 3) * 1.4, top = tops[i], first = i === 0, role = e.type === "Internship" && !/intern/i.test(e.role) ? `Intern · ${e.role}` : e.role;
    card(i, b, { w, h, depth, top, first, cx: X + (big ? (i % 2 ? 1.25 : -1.25) : 0), from: first ? 33.1 : b - 1.6, urls: [e.logo], draw: (c, im) => {
      const s = h - 0.44, x = s + 0.55, a = Math.min(big ? 0.86 : 0.62, (w - x - 0.3) / len(e.org, 1, 780)), rs = Math.min(big ? 0.46 : 0.4, (w - x - 0.3) / len(role, 1, 520, -0.01)); c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(0.22, 0.22, s, s, 0.2); c.fill(); place(c, im, 0.22, 0.22, s, s, 0.2, 0.5);
      if (big) { type(c, e.org, x, 0.87, a, 780, first ? T.firstInk : T.slabInk); type(c, role, x, 1.39, rs, 560, first ? T.firstGrey : T.slabGrey, -0.012); type(c, e.years, x, 1.83, 0.36, 520, first ? T.firstGrey : T.slabGrey, -0.005); }
      else { type(c, e.org, x, 0.72, a, 740, T.slabInk); type(c, role, x, 1.24, rs, 540, T.slabGrey, -0.012); }
    } });
    const z = Zt + (big ? 1.5 : depth - 0.75), side = i % 2 ? 1 : -1;
    if (big) { hit(b, X + (first ? -1.6 : side * 4.6), top + R, z, "slab", first ? 1.1 : 0.8, { note: 7 - i, flood: first, burst: first ? 16 : 6 }); hit(b + 1, X + (first ? 2.2 : -side * 2.2), top + R, z, "slab", 0.5, { note: 7 - i }); } else hit(b, X + [-3.6, -1.2, 1.0][i - 4], top + R, z, "slab", 0.7, { note: 7 - i });
  });
  card(7, 45, { w: 11.4, h: 2.3, depth: 8.6, top: 2.3, cx: X, from: 43.2, draw: (c) => { type(c, education.school, 0.5, 0.98, 0.72, 780, T.slabInk); type(c, `${education.degree.replace(" — ", ", ")} · ${education.years}`, 0.5, 1.66, 0.46, 540, T.slabGrey, -0.012); } });
  hit(45, X + 2.6, 2.3 + R, Zt + 7.9, "slab", 0.8, { note: 0 });
  const Hz = Zt + 16; hit(46, X + 0.8, R, Zt + 12, "floor", 0.55); hit(47, X + 0.4, R, Zt + 14, "floor", 0.45); const HOLE = 1.5;
  const tube = new Mesh(new CylinderGeometry(HOLE, HOLE, 3, 48, 1, true), stuff({ color: T.plinth, side: DoubleSide, gloss: 0.3 })); tube.position.set(X, -1.5, Hz); scene.add(tube); during(45, 51, tube);
  const deep = new Mesh(new CircleGeometry(HOLE, 48), stuff({ color: T.void, emit: 0.5, gloss: 0 })); deep.rotation.x = -Math.PI / 2; deep.position.set(X, -2.9, Hz); deep.layers.set(1); scene.add(deep); during(45, 48.35, deep);

  /* 48 to 56: the long fall */
  const Y5 = -84, S4 = new Group(); scene.add(S4); during(47, 57, S4); const fallKeys = [[48, R], [49.1, -11], [50.1, -17], [51.1, -26], [52, -31.5], [53.1, -41], [54.2, -48], [55.2, -62], [56, Y5 + 1.1 + R]];
  [["Products", 2.15, -15, 0, 49.5], ["before", 2.35, -29.5, 1, 51.4], ["Pitch", 2.8, -41.3, 2, 53], ["Decks!", 2.5, -44.5, 2, 53.3]].forEach(([text, em, y, turn, b], i) => {
    const g = new Group(); g.position.set(X, y, Hz); g.rotation.y = turn * 1.15; S4.add(g); const w = word(text, em, 0.8, T.words[i], { center: true, z: 1.35, parent: g, emit: night ? 0.12 : i ? 0.42 : 0 });
    every((q) => w.letters.forEach((l, k) => { const d = q - b + 0.95 - k * 0.055; l.m.position.y = 9 * (1 - out3(d / 0.8)) * -1; l.m.rotation.x = (1 - out3(d / 0.9)) * 1.4; l.m.visible = d > 0; }));
  });
  hit(48, X, R, Hz, "hole", 0.8, { ghost: true });

  /* 56 to 66: pinball, the wins */
  const S5 = new Group(); scene.add(S5); during(51, 73, S5); const Z = (z) => Hz + z, F = Y5 + R;
  const left = (q, b) => 1 - ease((q - b) / 0.45);                              // what the ball is done with makes room
  const tell = (big, small) => (c) => { type(c, big, 4.8, 1.75, 2.15, 800, T.table, -0.04, "center"); small.forEach((s, i) => type(c, s, 4.8, 2.65 + i * 0.82, 0.76, 620, T.table, -0.015, "center")); };
  [["Winner", ["NASA Space Apps", "Challenge '25"], 0, 0, "nasa", 56], ["Delegate", ["Harvard HPAIR Asia", "Conference '26"], -1.3, -15.5, "harvard", 58], ["Finalist", ["OpenAI Builders", "Hackathon"], -1.3, -31, "openai", 60]].forEach(([rank, small, x, z, logo, b]) => {
    const g = new Group(), r = 2.75; g.position.set(X + x, Y5, Z(z)); S5.add(g);
    const base = new Mesh(new CylinderGeometry(r, r + 0.12, 0.85, 72), stuff({ color: T.rim })), top = new Mesh(new CylinderGeometry(r - 0.16, r - 0.02, 0.28, 72), stuff({ color: T.cap })); base.position.y = 0.42; top.position.y = 0.97; g.add(base, top);
    const flat = !night && logo !== "nasa", f = label(b, 4.5, 4.5, (c, im) => place(c, im, flat ? 0.02 : 0.35, flat ? 0.02 : 0.35, flat ? 4.46 : 3.8, flat ? 4.46 : 3.8, flat ? 2.23 : 0, 0.5), { ppu: 100, urls: [flat ? `/achievements/${logo === "openai" ? "open ai" : "hpair"}.jpg` : `/dust/${logo}.webp`], emit: night ? 0.7 : 0.05 }); f.rotation.x = -Math.PI / 2; f.position.y = 1.12; g.add(f);
    const l = label(b, 9.6, 4.2, tell(rank, small), { emit: night ? 0.25 : 0 }); l.rotation.x = -Math.PI / 2; l.position.set(X, Y5 + 0.012, Z(z + 5.3)); S5.add(l);
    every((q) => { const k = ring(q - b, 12, 4), e = 1.5 * Math.exp(-Math.max(0, q - b) * 1.5) * (q > b), s = back((q - b + (b === 56 ? 0 : 0.5)) / 0.45, 1.5) * left(q, b + 1.6), o = Math.max(0.001, left(q, b + 1.6)); g.scale.set(o * (1 + 0.13 * k), o * (1 - 0.3 * k), o * (1 + 0.13 * k)); base.material.uniforms.uEmit.value = night ? 0.35 + e : e * 0.5; if (night) l.material.uniforms.uEmit.value = 0.25 + e * 0.8; l.scale.set(Math.max(0.001, s), Math.max(0.001, s), 1); });
  });
  const pin = new CylinderGeometry(0.62, 0.7, 1.5, 40), post = (x, z, b) => { const m = new Mesh(pin, stuff({ color: T.post })), bs = [].concat(b); m.position.set(X + x, Y5 + 0.75, Z(z)); S5.add(m); every((q) => { const k = bs.reduce((s, c) => s + ring(q - c, 14, 6), 0); const o = Math.max(0.001, left(q, bs[bs.length - 1] + 0.95)); m.scale.set(o * (1 + 0.25 * k), o * (1 - 0.2 * k), o * (1 + 0.25 * k)); m.material.uniforms.uEmit.value = (night ? 0.4 : 0) + bs.reduce((s, c) => s + (q > c ? 1.4 * Math.exp(-(q - c) * 2.5) : 0), 0) * (night ? 1 : 0.25); }); };
  hit(56, X, Y5 + 1.11 + R, Z(0), "smash", 1.7, { flood: true, burst: 26, note: 0 });
  [[57, 0, 3], [59, -15.5, 5], [61, -31, 5]].forEach(([b, z, note]) => { hit(b, X + 3.95 - 0.95, F, Z(z - 4.3), "post", 0.6, { note }); post(3.95, z - 4.6, b); });
  hit(58, X - 1.3 + 2.2, F, Z(-15.5 + 2.2), "cap", 1, { note: 4, burst: 12 }); hit(60, X - 1.3 + 2.2, F, Z(-31 + 2.2), "cap", 1, { note: 6, burst: 12 });
  [[62, [1, 4, 7, 10], "Hackathon wins", -46.5], [64, [2, 7, 13, 19], "Hackathon finalist", -58.5]].forEach(([b, n, text, z], j) => {
    const tex = [none, none, none, none], num = decal(9.6, 4.6, null, { emit: night ? 0.3 : 0 }), sub = label(b, 9.6, 1.2, (c) => type(c, text, 4.8, 0.85, 0.92, 640, T.table, -0.02, "center"), { emit: night ? 0.25 : 0 });
    n.forEach((k, i) => paint(b, 9.6, 4.6, (c) => type(c, `${k}×`, 4.8, 3.9, 4.9, 820, T.table, -0.05, "center"), { ppu: 90, on: (t) => { tex[i] = t; } }));
    num.rotation.x = sub.rotation.x = -Math.PI / 2; num.position.set(X, Y5 + 0.012, Z(z)); sub.position.set(X, Y5 + 0.012, Z(z + 4.6)); S5.add(num, sub);
    const at = [0, 1, 2, 3].map((k) => b + k / 2), px = 4.55; post(-px, z + 3.1, [at[0], at[2]]); post(px, z + 2.5, [at[1], at[3]]);
    at.forEach((c, k) => hit(c, X + (k % 2 ? 1 : -1) * (px - 0.98), F, Z(z + [3.2, 2.7, 3.0, 2.5][k]), "score", k === 3 ? 0.9 : 0.6, { note: 2 + k + j * 2, burst: k === 3 ? 12 : 0 }));
    every((q) => { const k = q < b ? 0 : clamp(Math.floor((q - b) * 2 + 1e-6) + 1, 0, 3), on = q >= b - 0.04 && q < b + 2.5, pop = q > b ? ring((q - b) % 0.5, 16, 7) * (q < b + 1.45) : 0; num.material.uniforms.uMap.value = tex[k]; num.visible = sub.visible = on; num.scale.setScalar(Math.max(0.001, back((q - b + 0.04) / 0.35) * left(q, b + 2.02) * (1 + 0.1 * pop))); });
  });
  const flip = box(3.6, 0.9, 0.7, T.rim, { r: 0.4 }), fl = new Group(); flip.position.set(-1.6, 0, 0); fl.add(flip); fl.position.set(X + 2.6, Y5 + 0.1, Z(-66)); S5.add(fl); every((q) => { const d = q - 65.93; fl.rotation.y = 0.45 - (d > 0 ? 0.95 * out3(d / 0.12) * (1 - ease((d - 0.4) / 0.6)) : 0); fl.scale.setScalar(Math.max(0.001, left(q, 66.6))); });
  hit(66, X + 0.6, F, Z(-65.2), "flip", 1.1, { note: 7, burst: 10 });

  /* 68 to the end: the dot is home */
  const S6 = new Group(); scene.add(S6); during(64, 99, S6); const P6 = 1.3, Y6 = Y5 + P6, Ze = Z(-84), em = 2.02, gap = 0.98, all = wide("nitin", em) + gap + wide("vision", em), ex = X - all / 2;
  const w1 = word("nitin", em, 0.8, T.end, { x: ex, y: Y6, z: Ze, parent: S6 }), dotX = w1.end + gap / 2 - 0.03, w2 = word("vision", em, 0.8, T.end, { x: w1.end + gap, y: Y6, z: Ze, parent: S6 }), foot = box(11.6, P6, 2.6, T.plinth, { gloss: 0.6 }); foot.position.set(X, Y5, Ze); S6.add(foot);
  [...w1.letters, ...w2.letters].forEach((l, i) => { l.note = i; targets.push({ mesh: l.m, kind: "key", key: l, from: 69, to: 99 }); every((q) => { const far = Math.abs(l.x - dotX), d = q - 68 - far * 0.045; l.m.position.y = Y6 + (d > 0 ? Math.max(0, 1.5 / (1 + far * 0.25) * Math.sin(Math.min(d, 0.62) / 0.62 * Math.PI)) : 0); l.m.rotation.z = d > 0 ? 0.1 * Math.sign(dotX - l.x) * ring(d, 9, 3.5) : 0; l.m.scale.y = 1; l.lit = 0.6 * Math.exp(-Math.max(0, d) * 1.2) * (d > 0); }); });
  const HY = Y6 + R; hit(68, dotX, HY, Ze, "home", 1.8, { flood: true, burst: 30, note: 0 }); hit(69, dotX, HY, Ze, "floor", 0.6, { note: 4 }); hit(69.7, dotX, HY, Ze, "floor", 0.4, { note: 4 }); hit(70.2, dotX, HY, Ze, "floor", 0.25, { note: 4 }); hit(70.5, dotX, HY, Ze, "floor", 0.12); hit(99, dotX, HY, Ze, "none", 0);

  /* floors, ball, tail, chips */
  const floor = (y) => { const m = new Mesh(new PlaneGeometry(900, 900), stuff({ floor: true, side: DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.layers.set(1); scene.add(m); return m; }, f1 = floor(0), f2 = floor(Y5); during(-9, 53, f1); during(50.5, 99, f2);
  const ball = new Mesh(new SphereGeometry(R, 40, 28), stuff({ color: DOT, emit: night ? 2.6 : 0.22 })); scene.add(ball);
  const TN = 26, tg = new BufferGeometry(); tg.setAttribute("position", new BufferAttribute(new Float32Array(TN * 6), 3)); tg.setAttribute("normal", new BufferAttribute(new Float32Array(TN * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); tg.setAttribute("uv", new BufferAttribute(new Float32Array(TN * 4), 2)); tg.setIndex(Array.from({ length: TN - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const tail = new Mesh(tg, stuff({ color: DOT, emit: night ? 2.2 : 1.08, gloss: 0, flat: true, side: DoubleSide })); tail.layers.set(1); tail.frustumCulled = false; scene.add(tail);
  hits.sort((a, b) => a.b - b.b);
  const rnd = rand(11), crumb = new SphereGeometry(0.11, 10, 8), skins = T.chip.map((c) => stuff({ color: c, emit: night ? 1.2 : 0.1 })), chips = Array.from({ length: 60 }, (_, i) => { const m = new Mesh(crumb, skins[i % 3]); m.visible = false; scene.add(m); return m; });
  const bursts = hits.filter((h) => h.burst).map((h) => ({ ...h, bits: Array.from({ length: h.burst }, () => { const a = rnd() * 6.283, u = 2.5 + rnd() * 5.5; return { v: h.flat ? v(Math.cos(a) * u, 2 + Math.sin(a) * u * 0.8, -1 + rnd() * 4) : v(Math.cos(a) * u, 4 + rnd() * 6, Math.sin(a) * u), s: 0.5 + rnd() }; }) }));

  const curve = (keys) => { const n = keys.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0])); m[0] = 0; m[n - 1] = 0; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return (b) => { if (b <= keys[0][0]) return keys[0][1]; if (b >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (b > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], t = (b - keys[i][0]) / h, a = keys[i][1], c = keys[i + 1][1]; return a * (2 * t ** 3 - 3 * t * t + 1) + h * m[i] * (t ** 3 - 2 * t * t + t) + c * (3 * t * t - 2 * t ** 3) + h * m[i + 1] * (t ** 3 - t * t); }; };
  const fall0 = curve(fallKeys), fall = (b) => { const t = b - 48; return t < 0.6 ? mix(R - 6.4 * t - 6.4 * t * t, fall0(b), ease(t / 0.6)) : fall0(b); };
  function where(b, o = v()) {
    let i = 0; while (i < hits.length - 2 && hits[i + 1].b <= b) i++; const p = hits[i], q = hits[i + 1]; if (p.b === 48) return o.set(X, fall(b), Hz);
    const T1 = q.b - p.b, s = clamp((b - p.b) / T1); o.lerpVectors(p.p, q.p, s); if (!p.rest && q.s + p.s > 0 && p.b !== 70.5) o.y += 0.5 * G * T1 * T1 * s * (1 - s); return o;
  }
  /* the camera follows the ball the way a hand would: late, and without its hops */
  const step = 1 / 16, from = -4, count = Math.round(84 / step), raw = Array.from({ length: count }, (_, i) => where(Math.max(-1, from + i * step)));
  const table = ((sigma) => { const r = Math.ceil(sigma * 3 / step), w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) * step / sigma) ** 2)), sum = w.reduce((a, b) => a + b); return raw.map((_, i) => { const o = v(0, 0, 0); w.forEach((k, j) => o.addScaledVector(raw[clamp(i + j - r, 0, count - 1)], k / sum)); return o; }); })(0.55);
  const follow = (b) => { const x = clamp((b - from) / step, 0, count - 1.001), i = Math.floor(x); return table[i].clone().lerp(table[i + 1], x - i); };
  /* beat | follow x y z | the point otherwise | shift | distance, yaw, pitch */
  const xw = bx - 4, z2 = zOf, tm = (i) => tops[i] - 1.1, K = [
    [-1, 0, 0, 0, 0.05, 3.0, 0, 0, 0, 0, 23.6, -13, 6], [0.6, 0, 0, 0, 0.05, 3.0, 0, 0, 0, 0, 23.6, -13, 6], [2.6, 0, 0, 0, 0.05, 3.1, 0, 0, 0, 0, 24.5, -6, 8], [5.2, 0.12, 0, 0, 0.05, 3.1, 0, 0, 0, 0, 25, 5, 9],
    [7.6, 0.9, 0.3, 0, 5, 2.4, Zw, 1.2, 0, 0, 25, 14, 8], [9, 1, 0.3, 0, 12, 2.4, Zw, 0.4, 0, 0, 26, 11, 7], [11, 1, 0.3, 0, 22, 2.6, Zw, -2.0, 0, 0, 26.5, 5, 6], [13, 1, 0.4, 0, xw, 3, Zw, -2.2, 0, 0, 26.5, -4, 6],
    [15, 1, 0.55, 1, X, 4, -1, 0, 0, -4, 28, -6, 10], [16.2, 1, 0, 1, X, 2.9, -5, 0, 0, -6, 27, -5, 13], [17, 1, 0, 1, X, 3.4, 0, 0, 0, -6.2, 24, -5, 7], [18, 1, 0, 1, X, 3.4, 0, 0, 0, -6, 26, 0, 7], [19, 1, 0, 1, X, 3.4, 0, 0, 0, -7, 24, 5, 7], [20, 1, 0, 1, X, 3.4, 0, 0, 0, -6, 26, 0, 8], [21, 1, 0, 1, X, 3.4, 0, 0, 0, -7, 24, -5, 7], [22, 1, 0, 1, X, 3.4, 0, 0, 0, -6, 26, 0, 8], [23, 1, 0, 1, X, 3.4, 0, 0, 0, -7, 24, 5, 7], [24.5, 0.4, 0, 1, X, 3.3, 0, 0, 0, -6.5, 25, 0, 9],
    [28, 0.4, 0, 1, X, 3.3, 0, 0, 0, -7, 25, -5, 9], [31.4, 0.4, 0, 1, X, 3.4, 0, 0, 0, -7, 25, 3, 8],
    [33, 0, 0.85, 0, X, 14, Zt + 1, 0, 1, 0, 29, 6, -6], [35, 0, 0, 0, X, tm(0) - 0.7, Zt + 1.5, 0, 0, 0, 25, -10, 6], [37, 0, 0, 0, X, tm(1) - 0.7, Zt + 1.5, 0, 0, 0, 25, 9, 7], [39, 0, 0, 0, X, tm(2) - 0.7, Zt + 1.5, 0, 0, 0, 25, -8, 7], [41, 0, 0, 0, X, tm(3) - 0.7, Zt + 1.5, 0, 0, 0, 25, 8, 8], [42, 0, 0, 0, X, tm(4) - 0.5, Zt + 2.5, 0, 0, 0, 26, -4, 9], [43, 0, 0, 0, X, tm(5) - 0.5, Zt + 3, 0, 0, 0, 27, -8, 10], [44, 0, 0, 0, X, 5.4, Zt + 4, 0, 0, 0, 28.5, 5, 10], [45, 0, 0, 0, X, 4.6, Zt + 4, 0, 0, 0, 31, 9, 10],
    [46.2, 0, 0, 0, X, 13, Zt + 4, 0, 0, 0, 60, 3, 5], [47, 0, 0, 0, X, 11, Zt + 6, 0, 0, 0, 56, 1, 8], [48.5, 1, 1, 1, X, -5, Hz, 0, -1, 0, 24, 0, 5], [49.75, 1, 1, 1, X, -14, Hz, 0, 0.4, 0, 23, 0, -2], [51.72, 1, 1, 1, X, -27, Hz, 0, 0.3, 0, 22, 66, 0], [53.32, 1, 1, 1, X, -41, Hz, 0, 0.3, 0, 23, 132, 2], [54.6, 1, 1, 1, X, -52, Hz, 0, 0, 0, 34, 250, 20],
    [56, 0, 0, 0, X, Y5, Z(1.2), 0, 0, 0, 26, 360, 54], [57, 0, 0, 0, X, Y5, Z(1.3), 0, 0, 0, 25, 362, 56], [59, 0, 0, 0, X, Y5, Z(-14.1), 0, 0, 0, 25, 357, 55], [61, 0, 0, 0, X, Y5, Z(-29.6), 0, 0, 0, 25, 363, 55], [62.2, 0, 0, 0, X, Y5, Z(-44.6), 0, 0, 0, 25, 358, 58], [63.5, 0, 0, 0, X, Y5, Z(-45), 0, 0, 0, 25, 360, 58], [64.5, 0, 0, 0, X, Y5, Z(-56.6), 0, 0, 0, 25, 362, 58], [65.5, 0, 0, 0, X, Y5, Z(-57), 0, 0, 0, 25, 362, 57], [66.8, 0, 0.3, 0, X, Y5 + 2, Z(-74), 0, 0, 0, 27, 364, 26],
    [68, 0, 0, 0, X, Y5 + 2.3, Ze, 0, 0, 0, 25, 368, 11], [70.4, 0, 0, 0, X, Y5 + 2.0, Ze, 0, 0, 0, 25.4, 361, 9], [72, 0, 0, 0, X, Y5 + 2.0, Ze, 0, 0, 0, 25.4, 354, 8],
  ];
  const cols = Array.from({ length: 12 }, (_, i) => curve(K.map((k) => [k[0], k[i + 1]])));
  /* on a wide screen the camera goes nearer and things stand to the right, on a tall one they stand above the words */
  const nearW = curve([[0, 0.8], [6, 0.86], [9, 0.78], [13.5, 0.78], [17, 0.84], [32, 0.84], [35, 0.78], [44, 0.84], [46, 0.92], [49, 0.82], [54, 0.85], [57, 0.92], [66, 0.92], [68, 0.8], [76, 0.8]]), nearT = curve([[0, 1], [6, 1], [9, 1.06], [13.5, 1.06], [17, 0.84], [24, 0.84], [25.5, 0.92], [32, 0.92], [35, 1.08], [45, 1.04], [49, 1], [57, 0.98], [68, 1.03], [76, 1.03]]);
  const rightW = curve([[0, 0], [14, 0], [16.6, 0.19], [45, 0.19], [48.5, 0], [55.5, 0], [57, 0.19], [66, 0.19], [68, 0], [76, 0]]), upW = curve([[0, 0.055], [6, 0.05], [9, 0.1], [13.5, 0.1], [17, 0.07], [23, 0.07], [25, 0.045], [32, 0.045], [35, 0], [55, 0], [66, 0], [68, 0.13], [76, 0.13]]), upT = curve([[0, 0.06], [6, 0.07], [9, 0.08], [14, 0.08], [17, 0.15], [45, 0.17], [48.5, 0.02], [55, 0.04], [57, 0.16], [66, 0.16], [68, 0.2], [76, 0.2]]);
  const loud = hits.filter((h) => h.s >= 0.9), deg = Math.PI / 180, sunny = v(-0.42, 0.72, 0.62), under = v(-0.45, 0.7, 0.75), back0 = v(0.35, 0.55, -1);
  const guest = { on: 0, p: v(0, 0, 0) };                                         // the ball, when somebody calls it to another letter
  const p0 = v(), p1 = v(), e = v(), n = v(), res = { shift: { x: 0, y: 0 }, soft: 0.09, skyFrom: null };

  /* b: where the ball is. q: where the things are, a little later once the ball has landed. cam: where the camera is.
     live: 1 while the ball moves. ripple: how much is left of the last touch. soon: which part gets its pictures ready. */
  function pose(b, { q: now = b, cam = b, live = 0, ripple = live, soon = b, solo = 0, aspect = 1.6, px = 0, py = 0 } = {}) {
    moves.forEach((f) => f(now)); wake(soon);
    for (const { key: l } of targets) if (l) { l.m.scale.y *= 1 - 0.17 * l.push; l.m.material.uniforms.uEmit.value = (night ? 1.6 : 0) * (l.lit ?? 0) + (night ? 0.9 : 0.05) * Math.max(0, l.push); }
    const at = where(b), near = hits.reduce((m, h) => (h.ghost || h.s <= 0 ? m : Math.min(m, Math.abs(h.b - b) + (h.s < 0.3 ? 0.03 : 0))), 9), sq = Math.exp(-near * 26) * 0.24 * live; let last; for (const h of hits) { if (h.b > b + 0.03) break; last = h; }
    const away = guest.on * (1 - ease((b - 0.7) / 1.2)); if (b < 3) at.lerp(guest.p, away); ball.position.copy(at); if (last?.flat && b - last.b < 0.1) ball.scale.set(1 + sq * 0.6, 1 + sq * 0.6, 1 - sq); else { ball.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6); ball.position.y -= sq * R; }
    const w = clamp((aspect - 0.8) / 0.65), tall = Math.max(1, 0.8 / aspect), c = cols.map((f) => f(cam)), s = follow(cam), t = v(mix(c[3], s.x, c[0]) + c[6], mix(c[4], s.y, c[1]) + c[7], mix(c[5], s.z, c[2]) + c[8]);
    const shake = ripple * loud.reduce((a, h) => { const d = now - h.b; return d > 0 && d < 1 ? a + h.s * 0.09 * Math.exp(-d * 6) * Math.sin(d * 46) : a; }, 0);
    const D = c[9] * mix(nearT(cam), nearW(cam), w) * tall ** 0.45, yaw = (c[10] + px * 4) * deg, pit = (c[11] + py * 2.5) * deg; t.y += shake; const eye = v(t.x + Math.sin(yaw) * Math.cos(pit) * D, t.y + Math.sin(pit) * D, t.z + Math.cos(yaw) * Math.cos(pit) * D);
    const pos = tg.attributes.position; tail.visible = b > 0.62 && b < 70.4 && live > 0.01; if (tail.visible) { for (let i = 0; i < TN; i++) { const q = b - i * 0.019; where(Math.max(-1, q), p0); where(Math.max(-1, q - 0.02), p1); e.subVectors(p0, p1); n.subVectors(eye, p0); const across = n.length() * e.length() + 1e-9; n.cross(e); const thin = Math.min(1, n.length() / across * 1.5); if (n.lengthSq() < 1e-9) n.set(1, 0, 0); n.normalize().multiplyScalar(thin * live * R * 0.6 * (1 - i / (TN - 1)) ** 1.2); pos.setXYZ(2 * i, p0.x + n.x, p0.y + n.y, p0.z + n.z); pos.setXYZ(2 * i + 1, p0.x - n.x, p0.y - n.y, p0.z - n.z); } pos.needsUpdate = true; }
    let k = 0; for (const h of bursts) { const d = now - h.b; if (d <= 0 || d > 1.5 || ripple < 0.01) continue; for (const q of h.bits) { if (k >= chips.length) break; const m = chips[k++]; m.visible = true; m.position.set(h.p.x + q.v.x * d, h.p.y + q.v.y * d - 0.5 * G * d * d, h.p.z + q.v.z * d); const fl0 = (h.b < 48 ? 0 : Y5) + 0.1; if (m.position.y < fl0) m.position.y = fl0; m.scale.setScalar(q.s * clamp(1.5 - d) * ripple + 0.001); } } for (; k < chips.length; k++) chips[k].visible = false;
    const F0 = T.floors; let i = 0; while (i < F0.length - 1 && F0[i + 1][0] <= b) i++; const h = i ? hits.find((q) => q.flood && q.b === F0[i][0]) : null, d = now - F0[i][0], fly = 150 * ease((cam - 45) / 1.2) * (1 - ease((cam - 47.5) / 1));
    U.uFloorA.value.copy(lin(F0[Math.max(0, i - 1)][1])); U.uFloorB.value.copy(lin(F0[i][1])); if (h) U.uFlood.value.set(h.p.x, h.p.y, h.p.z, 1.2 + 46 * d ** 1.25 + 700 * Math.max(0, d - 0.8) ** 2); else U.uFlood.value.set(0, 0, 0, 1e4);
    U.uBg.value.copy(U.uFloorA.value).lerp(U.uFloorB.value, h ? ease(d / 0.9) : 1); U.uVoid.value.copy(lin(T.void)); if ((eye.y > 0.05 && b < 52) || b < 47) U.uVoid.value.copy(U.uBg.value); else if (b < 56) U.uBg.value.copy(U.uVoid.value); if (b > 55) U.uVoid.value.lerp(U.uBg.value, ease((b - 56) / 0.5)); if (b > 50 && b < 56) { U.uFloorA.value.copy(lin(T.void)); U.uFloorB.value.copy(lin(T.void)); } if (b >= 56 && b < 60) { U.uFloorA.value.copy(lin(T.void)); if (b < 57) U.uBg.value.copy(lin(T.void)).lerp(U.uFloorB.value, ease(d / 0.9)); }
    U.uHole.value.set(X, 0, Hz, b > 44.5 && b < 53 ? HOLE * back((b - 45.6) / 0.8, 1) : 0); tube.scale.set(U.uHole.value.w / HOLE + 0.001, 1, U.uHole.value.w / HOLE + 0.001);
    const rs = hits.filter((q) => q.b <= now && now - q.b < 2.2 && q.s >= 0.25).slice(-6); for (let j = 0; j < 6; j++) { const q = rs[j]; if (!q) { U.uRingA.value[j] = 0; continue; } const e2 = now - q.b, big = Math.min(1.5, q.s); U.uRing.value[j].set(q.p.x, q.p.y, q.p.z, (3 + 9 * big) * (1 - Math.exp(-e2 * 1.5))); U.uRingA.value[j] = ripple * Math.exp(-e2 * 2.6) * Math.min(1, q.s) * (night ? 0.8 : 0.5) * Math.min(1, e2 / 0.04); }
    U.uNight.value = night ? 1 : 0; U.uBall.value.copy(ball.position); U.uSpot.value.copy(s).lerp(t, 0.4); U.uSpotR.value = 15 * Math.max(1, D / 22); U.uFogD.value = (night ? 46 : 95) + fly;
    if (night) { U.uSun.value.setRGB(0.72, 0.64, 0.7); U.uSky.value.setRGB(0.3, 0.36, 0.62); U.uAmb.value.setRGB(0.05, 0.05, 0.075); U.uBallLight.value.setRGB(3.4, 1.25, 0.5); U.uRingC.value.setRGB(1.0, 0.36, 0.16); }
    else { U.uSun.value.setRGB(0.82, 0.785, 0.73); U.uSky.value.setRGB(0.5, 0.52, 0.56); U.uAmb.value.setRGB(0.35, 0.35, 0.375); U.uBallLight.value.setRGB(0.12, 0.035, 0.01); }
    res.eye = eye; res.at = t; res.fov = 2 * Math.atan(Math.tan(16 * deg) * tall ** 0.55) / deg; res.roll = 0; res.sun = night ? under : sunny; res.focus = t; res.half = clamp(D * 0.72, 13, 34); res.skyFrom = night ? back0 : null; res.shift.x = rightW(cam) * w * (1 - solo); res.shift.y = mix(upT(cam), upW(cam), w) * (1 - 0.8 * solo); return res;
  }
  const dispose = () => { textures.forEach((t) => t.dispose()); scene.traverse((m) => m.material?.dispose()); };
  return { scene, pose, hits, where, targets, cards, guest, wake, awake, dispose, keys, ball };
}
