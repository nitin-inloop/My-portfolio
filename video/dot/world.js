import { THREE, uniforms as U, stuff, lin } from "./engine.js";
import { projects, experience, achievements } from "../../src/data.js";

/* One take. The dot of the first i leaves its letter and touches something on every beat, until it comes to rest
   as the dot of nitin.vision. Everything is a function of the beat, so the same film fits any song. */
export const BEATS = 76, G = 12.8, R = 0.4;
const V3 = THREE.Vector3; const v = (x, y, z) => new V3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const mix = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }; const out3 = (x) => 1 - (1 - clamp(x)) ** 3; const back = (x, s = 1.6) => { x = clamp(x) - 1; return 1 + (s + 1) * x ** 3 + s * x * x; };
const ring = (d, f = 13, k = 5) => (d <= 0 ? 0 : Math.min(1, d / 0.05) * Math.exp(-k * d) * Math.cos(f * d));     // pressed, and back
const rand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let r = Math.imul(a ^ (a >>> 15), 1 | a); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

/* ------------------------------------------------------------------ the two looks */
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

/* ------------------------------------------------------------------ things */
function shapes(glyph, em) {
  const p = new THREE.ShapePath(); let at = [0, 0]; const s = (q) => [q[0] * em, q[1] * em];
  for (const [op, a] of glyph.d) {
    if (op === "moveTo") { at = a[0]; p.moveTo(...s(at)); } else if (op === "lineTo") { at = a[0]; p.lineTo(...s(at)); }
    else if (op === "qCurveTo") { for (let i = 0; i < a.length - 1; i++) { const c = a[i]; const e = i === a.length - 2 ? a[i + 1] : [(a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2]; p.quadraticCurveTo(...s(c), ...s(e)); at = e; } }
    else if (op === "curveTo") { p.bezierCurveTo(...s(a[0]), ...s(a[1]), ...s(a[2])); at = a[2]; }
  }
  return p.toShapes();
}
const solids = new Map();
export function make(look, glyphs, img) {
  const T = LOOK[look], night = look === "night", scene = new THREE.Scene();
  const extrude = (key, sh, depth, b = 0.035) => { if (!solids.has(key)) { const g = new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 7 }); g.translate(0, 0, -depth / 2 + b); solids.set(key, g); } return solids.get(key); };
  const wide = (text, em, track = -0.03) => [...text].reduce((x, c) => x + (c === " " ? 0.24 : glyphs[c].w + track) * em, 0);
  function word(text, em, depth, color, { x = 0, y = 0, z = 0, center = false, parent = scene, track = -0.03, gloss = 0.45, emit = 0 } = {}) {
    let at = x - (center ? wide(text, em, track) / 2 : 0); const letters = [];
    for (const c of text) {
      const w = (c === " " ? 0.24 : glyphs[c].w + track) * em;
      if (c !== " ") { const m = new THREE.Mesh(extrude(`${c}${em}${depth}`, shapes(glyphs[c], em), depth), stuff({ color, gloss, emit })); m.geometry.computeBoundingBox(); m.position.set(at, y, z); parent.add(m); letters.push({ m, c, x: at + w / 2, top: y + m.geometry.boundingBox.max.y, y, em }); }
      at += w;
    }
    return { letters, end: at };
  }
  const slab = (w, h, d, r = 0.16, b = 0.05) => { const s = new THREE.Shape(), a = -w / 2, z = w / 2; s.moveTo(a + r, 0).lineTo(z - r, 0).quadraticCurveTo(z, 0, z, r).lineTo(z, h - r).quadraticCurveTo(z, h, z - r, h).lineTo(a + r, h).quadraticCurveTo(a, h, a, h - r).lineTo(a, r).quadraticCurveTo(a, 0, a + r, 0); return extrude(`box${w},${h},${d},${r}`, [s], d, b); };
  const box = (w, h, d, color, o = {}) => new THREE.Mesh(slab(w, h, d, o.r), stuff({ color, ...o }));
  function paint(w, h, draw, ppu = 120) {
    const c = document.createElement("canvas"); c.width = Math.round(w * ppu); c.height = Math.round(h * ppu); const g = c.getContext("2d"); g.scale(ppu, ppu); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  }
  const decal = (w, h, tex, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), stuff({ map: tex, cut: true, gloss: 0, ...o })); m.layers.set(1); return m; };
  const type = (g, text, x, y, size, weight, color, track = -0.03, align = "left") => { g.font = `${weight} ${size}px Albert`; g.letterSpacing = `${track * size}px`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(text, x, y); return g.measureText(text).width; };
  const ruler = document.createElement("canvas").getContext("2d"); const len = (text, size, weight, track = -0.03) => { ruler.font = `${weight} 100px Albert`; return (ruler.measureText(text).width / 100 + track * text.length) * size; };
  const picture = (g, im, x, y, w, h, r, ay = 0) => { const k = Math.max(w / im.width, h / im.height); g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) * ay, im.width * k, im.height * k); g.restore(); };

  /* what the ball touches: beat, where its middle is then, how hard, and what that sounds like */
  const hits = []; const hit = (b, x, y, z, kind, s = 0.5, o = {}) => { const h = { b, p: v(x, y, z), kind, s, ...o }; hits.push(h); return h; };
  const moves = []; const every = (f) => moves.push(f);
  const during = (from, to, ...things) => every((b) => { const on = b >= from && b < to; things.forEach((t) => { t.visible = on; }); });

  /* ---------------------------------------------------------------- 0 to 8: the name */
  const S1 = new THREE.Group(); scene.add(S1); during(-9, 19, S1);
  const PL = 2.5, Zb = -1.0, Zf = 1.5, LX = -4.75;
  const plinth = box(11.2, PL, 2.1, T.plinth, { gloss: 0.6 }); plinth.position.set(0.05, 0, Zb); S1.add(plinth);
  const nitin = word("Nıtin", 4.18, 1.0, T.letters, { x: LX, y: PL, z: Zb, parent: S1 }), mishra = word("Mishra", 3, 0.95, T.letters, { x: LX, z: Zf, parent: S1 });
  const hi = word("Hi, I'm", 0.98, 0.34, T.small, { x: LX + 0.1, y: PL + 2.95, z: Zb + 0.72, parent: S1, emit: night ? 0.5 : 0.1 });
  const [N1, I1, t1, I2, n1] = nitin.letters; const a1 = mishra.letters[5];
  const press = (l, b, k = 0.3) => every((q) => { l.m.scale.y = 1 - k * ring(q - b); l.m.material.uniforms.uEmit.value = (l.em0 ?? 0) + (night ? 1.6 : 0) * Math.exp(-Math.max(0, q - b) * 2.4) * (q > b); });
  hit(-1, I1.x, I1.top + R, Zb, "none", 0); hit(0.5, I1.x, I1.top + R, Zb, "none", 0, { rest: true });
  [[1, 0.25], [1.5, 0.25], [2, 0.4], [3, 0.5]].forEach(([b, s]) => { hit(b, I1.x, I1.top + R, Zb, "wood", s, { note: b === 3 ? 2 : 0 }); });
  every((q) => { I1.m.scale.y = 1 - 0.13 * ring(q - 1) - 0.13 * ring(q - 1.5) - 0.16 * ring(q - 2) - 0.24 * ring(q - 3); });
  hit(4, t1.x, t1.top + R, Zb, "wood", 0.6, { note: 3 }); press(t1, 4); hit(5, I2.x, I2.top + R, Zb, "wood", 0.6, { note: 4 }); press(I2, 5); hit(6, n1.x, n1.top + R, Zb, "wood", 0.6, { note: 5 }); press(n1, 6); hit(7, a1.x, a1.top + R, Zf, "wood", 0.7, { note: 2 }); press(a1, 7);
  every((q) => hi.letters.forEach((l, i) => { const k = back((q - 0.2 - i * 0.07) / 0.7); l.m.scale.setScalar(Math.max(0.001, k)); }));

  /* ---------------------------------------------------------------- 8 to 16: what he is, a block a beat */
  let bx = 6.4; const Zw = Zf + 0.2;
  ["AI", "Engineer", "Multimodal", "&", "Agentic", "Systems"].forEach((text, i) => {
    const em = 1.72, tw = len(text, em, 800), w = Math.max(2.5, tw + 0.95), h = 2.5 + i * 0.55, b = 8 + i, x = bx + w / 2; bx += w + 0.22;
    const g = new THREE.Group(), m = box(w, h, 2.6, T.blocks[i], { r: 0.2, gloss: 0.8 }); g.add(m);
    const d = decal(w, 2.2, paint(w, 2.2, (c) => type(c, text, w / 2, 1.62, em, 800, T.blockText[i], -0.03, "center"))); d.position.set(0, h - 1.12, 1.305); g.add(d); g.position.set(x, 0, Zw); S1.add(g);
    every((q) => { const up = back((q - b + 1.7) / 1.0, 1.2); g.visible = q > b - 1.7; g.position.y = -(h + 0.3) * (1 - up) - 0.34 * ring(q - b, 11, 4.5) - (i === 5 ? 0.9 * ring(q - 14, 9, 3.4) : 0); if (night) { const e = 1.1 * Math.exp(-Math.max(0, q - b) * 2) * (q > b); m.material.uniforms.uEmit.value = e; d.material.uniforms.uEmit.value = 0.25 + e; } });
    if (i < 5) hit(b, x, h + R, Zw, "block", 0.7, { note: i }); else { hit(13, x - 1.5, h + R, Zw, "block", 0.7, { note: 5 }); hit(14, x + 1.6, h + R - 0.25, Zw, "spring", 0.9, { note: 7 }); }
  });

  /* ---------------------------------------------------------------- 16 to 33: twelve projects, straight through */
  const X = bx + 9.5, S2 = new THREE.Group(); scene.add(S2); during(12, 36, S2);
  hit(16, X, R, -3, "drop", 1.6, { flood: true, burst: 26 });
  const BW = 8.2, BH = 6.9, zOf = (b) => (b <= 24 ? -16 - (b - 18) * 7 : -58 - (b - 24) * 8.5);
  const order = ["context-labs", "access-labs", "logorhythms", "affordly", "ledgerflow", "ghat-watch", "backendfoundry", "motionfoundry", "pydev", "diffumint", "atmopredict", "sonicpersona"];
  hit(17, X, R, -9.5, "floor", 0.5);
  order.forEach((slug, i) => {
    const p = projects.find((q) => q.slug === slug), b = i < 4 ? 18 + i * 2 : 21 + i, z = zOf(b), x = X + (i < 4 ? 0 : (i % 2 ? 0.5 : -0.5)), how = i < 4 ? ["fall", "doors", "burst", "spin"][i] : "fall";
    const size = Math.min(1.5, 7.3 / len(p.name, 1, 800));
    const tex = paint(BW, BH, (c) => { c.fillStyle = T.board; c.fillRect(0, 0, BW, BH); type(c, p.name, 0.42, 1.02 + size * 0.28, size, 800, T.boardText, -0.035); picture(c, img[p.img], 0.34, 2.06, BW - 0.68, BH - 2.4, 0.16, 0); }, 118);
    const g = new THREE.Group(); g.position.set(x, 0, z); S2.add(g);
    const face = (w, h, u0, v0, u1, v1) => { const q = new THREE.PlaneGeometry(w, h); const uv = q.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, mix(u0, u1, uv.getX(k)), mix(v0, v1, uv.getY(k))); const m = new THREE.Mesh(q, stuff({ map: tex, gloss: 0.25, emit: night ? 0.55 : 0.06 })); m.layers.set(1); return m; };
    const D = 0.36, parts = [];
    if (how === "fall" || how === "spin") { const m = box(BW + 0.2, BH + 0.2, D, T.board, { r: 0.2 }), f = face(BW, BH, 0, 0, 1, 1); f.position.set(0, BH / 2 + 0.1, D / 2 + 0.006); g.add(m, f); }
    if (how === "doors") [-1, 1].forEach((s) => { const w = BW / 2, h = new THREE.Group(), m = box(w + 0.05, BH + 0.2, D, T.board, { r: 0.12 }), f = face(w, BH, s < 0 ? 0 : 0.5, 0, s < 0 ? 0.5 : 1, 1); m.position.x = f.position.x = -s * w / 2; f.position.y = BH / 2 + 0.1; f.position.z = D / 2 + 0.006; h.position.x = s * w; h.add(m, f); g.add(h); parts.push([h, s]); });
    if (how === "burst") { const nx = 6, ny = 5, w = BW / nx, h = BH / ny, r = rand(5); for (let i2 = 0; i2 < nx; i2++) for (let j = 0; j < ny; j++) { const q = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, D), stuff({ color: T.board })), f = face(w, h, i2 / nx, j / ny, (i2 + 1) / nx, (j + 1) / ny); f.position.z = D / 2 + 0.006; q.add(m, f); const c = v(-BW / 2 + (i2 + 0.5) * w, (j + 0.5) * h + 0.05, 0); q.position.copy(c); g.add(q); const o = v(c.x, c.y - 3.4, 0), l = o.length() + 0.4; parts.push([q, c, v(o.x / l * 7 + (r() - 0.5) * 3, o.y / l * 5 + 3 + r() * 4, -6 - 8 / l - r() * 4), v(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(9)]); } }
    const speed = i < 4 ? 0.75 : 0.5;
    every((q) => {
      g.visible = q > b - 6 && q < b + 3; if (!g.visible) return; const d = q - b;
      const rise = i < 4 ? back((q - b + (i ? 1.75 : 4.2)) / 0.8, 1.1) : 1; g.position.y = -(BH + 0.4) * (1 - rise);
      if (how === "fall") { const k = clamp(d / speed); g.rotation.x = -(d <= 0 ? 0 : (d < speed ? Math.PI / 2 * Math.sin(k * Math.PI / 2) : Math.PI / 2 - 0.1 * Math.abs(Math.sin((d - speed) * 9)) * Math.exp(-(d - speed) * 6))) ; }
      if (how === "doors") parts.forEach(([h, s]) => { h.rotation.y = d <= 0 ? 0 : -s * (2.1 * (1 - Math.exp(-d * 3.6) * Math.cos(d * 4))); });
      if (how === "burst") parts.forEach(([m, c, w, sp]) => { const e = Math.max(0, d); m.position.set(c.x + w.x * e, Math.max(0.25, c.y + w.y * e - 6.4 * e * e), c.z + w.z * e / (1 + e)); const f = m.position.y > 0.26 ? e : e; m.rotation.set(sp.x * f, sp.y * f, sp.z * f); m.scale.setScalar(clamp(1.9 - e * 0.9, 0.001, 1)); });
      if (how === "spin") { const e = Math.max(0, d), a = -11 * e, m = BH / 2; g.rotation.x = a; g.rotation.y = 0.5 * e; g.position.y += m * (1 - Math.cos(a)) + 15 * e + 34 * e * e; g.position.z = z - m * Math.sin(a) - 5 * e; }
    });
    hit(b, x, 3.5, z + D / 2 + R, "board", i < 4 ? 1.1 : 0.9, { note: i % 8, burst: i < 4 ? 14 : 8, flat: true });
    if (i < 3) hit(b + 1, X, R, z - 7, "floor", 0.45); else if (i === 3) hit(24.5, X, R, z - 4.6, "floor", 0.4); else if (i < 11) hit(b + 0.5, x * 0.5 + X * 0.5, 0.42 + R, z - 4.2, "slam", 0.45);
  });

  /* ---------------------------------------------------------------- 34 to 48: down the wall, the work */
  const S3 = new THREE.Group(); scene.add(S3); during(27, 50, S3); const Zt = zOf(32) - 14; const wall = box(17, 37, 1, T.wall, { r: 0.3, gloss: 0.15, emit: night ? 0 : 0.16 }); wall.position.set(X, 0, Zt - 0.5); S3.add(wall);
  every((q) => { const up = back((q - 31.4) / 1.6, 0.9); wall.position.y = -38 * (1 - up); });
  const jobs = [["Logorhythms", "logorhythms", 34], ["Zappian", "zappian-arrow", 36], ["Haron India", "haronindia", 38], ["GSSoC'26", "gssoc26", 40], ["FlyRank AI", "flyrank-ai", 42], ["EnTop Learning", "entoplearning", 43], ["Student Activity Council, OIST", "sacoist", 44]];
  const tops = [30, 25.4, 20.8, 16.2, 12.3, 8.4, 4.5];
  jobs.forEach(([org, logo, b], i) => {
    const e = experience.find((q) => q.org === org), big = i < 4, h = big ? 2.1 : 1.6, w = 8.2, depth = big ? 2.6 : 2.6 + (i - 3) * 1.8, top = tops[i], cx = X + (big ? (i % 2 ? 1.25 : -1.25) : 0), first = i === 0;
    const role = e.type === "Internship" && !/intern/i.test(e.role) ? `Intern · ${e.role}` : e.role;
    const g = new THREE.Group(), m = box(w, h, depth, first ? T.first : T.slab, { r: 0.2, gloss: 0.7 }); g.add(m);
    const t = paint(w, h, (c) => {
      const s = h - 0.44; c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(0.22, 0.22, s, s, 0.2); c.fill(); picture(c, img[`/experience/${logo}.webp`], 0.22, 0.22, s, s, 0.2, 0.5);
      const x = s + 0.55, a = Math.min(big ? 0.86 : 0.62, (w - x - 0.3) / len(org, 1, 780)), rs = Math.min(big ? 0.46 : 0.4, (w - x - 0.3) / len(role, 1, 520, -0.01));
      if (big) { type(c, org, x, 0.87, a, 780, first ? T.firstInk : T.slabInk); type(c, role, x, 1.39, rs, 560, first ? T.firstGrey : T.slabGrey, -0.012); type(c, e.years, x, 1.83, 0.36, 520, first ? T.firstGrey : T.slabGrey, -0.005); }
      else { type(c, org, x, 0.72, a, 740, T.slabInk); type(c, role, x, 1.24, rs, 540, T.slabGrey, -0.012); }
    }, 150);
    const d = decal(w, h, t, { emit: night ? 0.3 : 0 }); d.position.set(0, h / 2, depth / 2 + 0.008); g.add(d); S3.add(g);
    every((q) => { const s = back((q - (first ? 32.7 : b - 1.6)) / 0.8, 1.3); g.visible = s > 1e-3; g.position.set(cx, top - h - 0.3 * ring(q - b, 10, 4.5) - (big ? 0.2 * ring(q - b - 1, 10, 4.5) : 0), Zt - depth / 2 - 0.4 + (depth + 0.4) * s); if (night) { const e2 = 0.9 * Math.exp(-Math.max(0, q - b) * 1.6) * (q > b); m.material.uniforms.uEmit.value = e2 * 0.6; d.material.uniforms.uEmit.value = 0.3 + e2; } });
    const z = Zt + (big ? 1.5 : depth - 0.75), side = i % 2 ? 1 : -1;
    if (big) { hit(b, X + (first ? -1.6 : side * 4.6), top + R, z, "slab", first ? 1.1 : 0.8, { note: 7 - i, flood: first, burst: first ? 16 : 6 }); hit(b + 1, X + (first ? 2.2 : -side * 2.2), top + R, z, "slab", 0.5, { note: 7 - i }); }
    else hit(b, X + [-3.6, -1.2, 1.0][i - 4], top + R, z, "slab", 0.7, { note: 7 - i });
  });
  const Hz = Zt + 16; hit(45, X + 1.0, R, Zt + 9.8, "floor", 0.8); hit(46, X + 0.8, R, Zt + 12, "floor", 0.55); hit(47, X + 0.4, R, Zt + 14, "floor", 0.45); const HOLE = 1.5;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(HOLE, HOLE, 3, 48, 1, true), stuff({ color: T.plinth, side: THREE.DoubleSide, gloss: 0.3 })); tube.position.set(X, -1.5, Hz); scene.add(tube); during(44, 51, tube);
  const deep = new THREE.Mesh(new THREE.CircleGeometry(HOLE, 48), stuff({ color: T.void, emit: 0.5, gloss: 0 })); deep.rotation.x = -Math.PI / 2; deep.position.set(X, -2.9, Hz); deep.layers.set(1); scene.add(deep); during(44, 48.35, deep);

  /* ---------------------------------------------------------------- 48 to 56: the long fall */
  const Y5 = -84; const S4 = new THREE.Group(); scene.add(S4); during(47, 57, S4);
  const fallKeys = [[48, R], [49.1, -11], [50.1, -17], [51.1, -26], [52, -31.5], [53.1, -41], [54.2, -48], [55.2, -62], [56, Y5 + 1.1 + R]];
  const words = [["Products", 2.15, -15, 0, 49.5], ["before", 2.35, -29.5, 1, 51.4], ["Pitch", 2.8, -41.3, 2, 53], ["Decks!", 2.5, -44.5, 2, 53.3]].map(([text, em, y, turn, b], i) => {
    const g = new THREE.Group(), yaw = turn * 1.15; g.position.set(X, y, Hz); g.rotation.y = yaw; S4.add(g); const w = word(text, em, 0.8, T.words[i], { center: true, z: 1.35, parent: g, emit: night ? 0.12 : i ? 0.42 : 0 });
    every((q) => w.letters.forEach((l, k) => { const d = q - b + 0.95 - k * 0.055; l.m.position.y = 9 * (1 - out3(d / 0.8)) * -1; l.m.rotation.x = (1 - out3(d / 0.9)) * 1.4; l.m.visible = d > 0; })); return { yaw, b };
  });
  hit(48, X, R, Hz, "hole", 0.8, { ghost: true });

  /* ---------------------------------------------------------------- 56 to 66: pinball, the wins */
  const S5 = new THREE.Group(); scene.add(S5); during(51, 73, S5); const Z = (z) => Hz + z, F = Y5 + R;
  const caps = [["NASA", "Winner", ["NASA Space Apps", "Challenge '25"], 0, 0, "nasa", 56], ["Harvard", "Delegate", ["Harvard HPAIR Asia", "Conference '26"], -1.3, -15.5, "harvard", 58], ["OpenAI", "Finalist", ["OpenAI Builders", "Hackathon"], -1.3, -31, "openai", 60]];
  const tell = (big, small, w = 9.6) => paint(w, 4.2, (c) => { type(c, big, w / 2, 1.75, 2.15, 800, T.table, -0.04, "center"); small.forEach((s, i) => type(c, s, w / 2, 2.65 + i * 0.82, 0.76, 620, T.table, -0.015, "center")); }, 110);
  caps.forEach(([, rank, small, x, z, logo, b]) => {
    const g = new THREE.Group(); g.position.set(X + x, Y5, Z(z)); S5.add(g); const r = 2.75;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.12, 0.85, 72), stuff({ color: T.rim })), top = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.16, r - 0.02, 0.28, 72), stuff({ color: T.cap })); base.position.y = 0.42; top.position.y = 0.97; g.add(base, top);
    const f = decal(4.5, 4.5, paint(4.5, 4.5, (c) => { const flat = !night && logo !== "nasa"; picture(c, img[flat ? `/achievements/${logo === "openai" ? "open ai" : "hpair"}.jpg` : `/dust/${logo}.webp`], flat ? 0.02 : 0.35, flat ? 0.02 : 0.35, flat ? 4.46 : 3.8, flat ? 4.46 : 3.8, flat ? 2.23 : 0, 0.5); }), { emit: night ? 0.7 : 0.05 }); f.rotation.x = -Math.PI / 2; f.position.y = 1.12; g.add(f);
    const l = decal(9.6, 4.2, tell(rank, small), { emit: night ? 0.25 : 0 }); l.rotation.x = -Math.PI / 2; l.position.set(X, Y5 + 0.012, Z(z + 5.3)); S5.add(l);
    every((q) => { const k = ring(q - b, 12, 4); g.scale.set(1 + 0.13 * k, 1 - 0.3 * k, 1 + 0.13 * k); const e = 1.5 * Math.exp(-Math.max(0, q - b) * 1.5) * (q > b); base.material.uniforms.uEmit.value = night ? 0.35 + e : e * 0.5; if (night) l.material.uniforms.uEmit.value = 0.25 + e * 0.8; const s = back((q - b + (b === 56 ? 0 : 0.6)) / 0.5, 1.5); l.scale.set(Math.max(0.001, s), Math.max(0.001, s), 1); });
  });
  const post = (x, z, b, color = T.post) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 1.5, 40), stuff({ color })); m.position.set(X + x, Y5 + 0.75, Z(z)); S5.add(m); every((q) => { const bs = [].concat(b); const k = bs.reduce((s, c) => s + ring(q - c, 14, 6), 0); m.scale.set(1 + 0.25 * k, 1 - 0.2 * k, 1 + 0.25 * k); m.material.uniforms.uEmit.value = (night ? 0.4 : 0) + bs.reduce((s, c) => s + (q > c ? 1.4 * Math.exp(-(q - c) * 2.5) : 0), 0) * (night ? 1 : 0.25); }); return m; };
  hit(56, X, Y5 + 1.11 + R, Z(0), "smash", 1.7, { flood: true, burst: 26, note: 0 });
  hit(57, X + 3.9 - 0.9, F, Z(-7.8), "post", 0.6, { note: 3 }); post(3.9, -8.2, 57);
  hit(58, X - 1.3 + 2.2, F, Z(-15.5 + 2.2), "cap", 1, { note: 4, burst: 12 }); hit(59, X + 3.9 - 0.95, F, Z(-23.3), "post", 0.6, { note: 5 }); post(3.9, -23.6, 59);
  hit(60, X - 1.3 + 2.2, F, Z(-31 + 2.2), "cap", 1, { note: 6, burst: 12 }); hit(61, X + 3.9 - 0.95, F, Z(-38.8), "post", 0.6, { note: 5 }); post(3.9, -39.1, 61);
  [[62, [1, 4, 7, 10], "Hackathon wins", -46.5], [64, [2, 7, 13, 19], "Hackathon finalist", -58.5]].forEach(([b, n, text, z], j) => {
    const tex = n.map((k) => paint(9.6, 4.6, (c) => type(c, `${k}×`, 4.8, 3.9, 4.9, 820, T.table, -0.05, "center"), 110)), num = decal(9.6, 4.6, tex[0], { emit: night ? 0.3 : 0 }), sub = decal(9.6, 1.2, paint(9.6, 1.2, (c) => type(c, text, 4.8, 0.85, 0.92, 640, T.table, -0.02, "center")), { emit: night ? 0.25 : 0 });
    num.rotation.x = sub.rotation.x = -Math.PI / 2; num.position.set(X, Y5 + 0.012, Z(z)); sub.position.set(X, Y5 + 0.012, Z(z + 4.6)); S5.add(num, sub);
    const at = [0, 1, 2, 3].map((k) => b + k / 2), px = 4.55; post(-px, z + 3.1, [at[0], at[2]]); post(px, z + 2.5, [at[1], at[3]]);
    at.forEach((c, k) => hit(c, X + (k % 2 ? 1 : -1) * (px - 0.98), F, Z(z + [3.2, 2.7, 3.0, 2.5][k]), "score", k === 3 ? 0.9 : 0.6, { note: 2 + k + j * 2, burst: k === 3 ? 12 : 0 }));
    every((q) => { const k = q < b ? 0 : clamp(Math.floor((q - b) * 2 + 1e-6) + 1, 0, 3); num.material.uniforms.uMap.value = tex[k]; const on = q >= b - 1; num.visible = sub.visible = on; const pop = q > b ? ring((q - b) % 0.5, 16, 7) * (q < b + 2.4) : 0; num.scale.setScalar(Math.max(0.001, back((q - b + 1) / 0.6) * (1 + 0.1 * pop))); if (night) num.material.uniforms.uEmit.value = 0.3 + 1.1 * (q > b ? Math.exp(-((q - b) % 0.5) * 3) : 0) * (q < b + 2.4); });
  });
  const flip = box(3.6, 0.9, 0.7, T.rim, { r: 0.4 }); const fl = new THREE.Group(); flip.position.set(-1.6, 0, 0); fl.add(flip); fl.position.set(X + 2.6, Y5 + 0.1, Z(-66)); S5.add(fl); every((q) => { const d = q - 65.93; fl.rotation.y = 0.45 - (d > 0 ? 0.95 * out3(d / 0.12) * (1 - ease((d - 0.4) / 0.6)) : 0); });
  hit(66, X + 0.6, F, Z(-65.2), "flip", 1.1, { note: 7, burst: 10 });

  /* ---------------------------------------------------------------- 68 to the end: the dot is home */
  const S6 = new THREE.Group(); scene.add(S6); during(64, 99, S6); const P6 = 3.5, Y6 = Y5 + P6, Ze = Z(-84), em = 2.02, gap = 0.98, all = wide("nitin", em) + gap + wide("vision", em); let ex = X - all / 2;
  const w1 = word("nitin", em, 0.8, T.end, { x: ex, y: Y6, z: Ze, parent: S6 }), dotX = w1.end + gap / 2 - 0.03, w2 = word("vision", em, 0.8, T.end, { x: w1.end + gap, y: Y6, z: Ze, parent: S6 });
  const front = box(11.3, P6, 2.6, T.plinth, { gloss: 0.6 }); front.position.set(X, Y5, Ze); const back2 = box(11.3, P6 + 1.75, 1.5, T.plinth, { gloss: 0.6 }); back2.position.set(X, Y5, Ze - 2.05); S6.add(front, back2); const w0 = word("https://", 1.35, 0.5, T.small, { x: ex, y: Y6 + 1.77, z: Ze - 1.02, parent: S6, emit: night ? 0.5 : 0.1 });
  [...w1.letters, ...w2.letters].forEach((l) => every((q) => { const far = Math.abs(l.x - dotX), d = q - 68 - far * 0.045; l.m.position.y = Y6 + (d > 0 ? Math.max(0, 1.5 / (1 + far * 0.25) * Math.sin(Math.min(d, 0.62) / 0.62 * Math.PI)) : 0) ; l.m.rotation.z = d > 0 ? 0.1 * Math.sign(dotX - l.x) * ring(d, 9, 3.5) : 0; if (night) l.m.material.uniforms.uEmit.value = 0.9 * Math.exp(-Math.max(0, d) * 1.2) * (d > 0); }));
  every((q) => w0.letters.forEach((l, i) => l.m.scale.setScalar(Math.max(0.001, back((q - 69 - i * 0.06) / 0.6)))));
  const rows6 = [["Nitin Mishra", 1.28, 800, 1.42], ["AI Engineer · Multimodal & Agentic Systems", 0.5, 600, 2.16], ["Products before Pitch Decks!", 0.5, 700, 2.88]].map(([text, size, weight, y], i) => { const d = decal(10.6, P6, paint(10.6, P6, (c) => type(c, text, 0.1, y, size, weight, i === 2 ? (night ? "#ff6a3c" : "#e23a10") : T.end, i ? -0.012 : -0.035), 130), { emit: night ? 0.45 : 0.05 }); d.position.set(X + 0.05, Y5 + P6 / 2, Ze + 1.31 + i * 0.004); S6.add(d); every((q) => { const k = out3((q - 70 - i * 0.5) / 0.7); d.visible = k > 0; d.position.x = X + 0.05 - (1 - k) * 0.8; d.material.uniforms.uAlpha.value = k; }); return d; });
  hit(68, dotX, Y6 + R, Ze, "home", 1.8, { flood: true, burst: 30, note: 0 }); hit(69, dotX, Y6 + R, Ze, "floor", 0.6, { note: 4 }); hit(69.7, dotX, Y6 + R, Ze, "floor", 0.4, { note: 4 }); hit(70.2, dotX, Y6 + R, Ze, "floor", 0.25, { note: 4 }); hit(70.5, dotX, Y6 + R, Ze, "floor", 0.12); hit(99, dotX, Y6 + R, Ze, "none", 0);

  /* ---------------------------------------------------------------- floors, ball, tail, chips */
  const floor = (y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), stuff({ floor: true, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.layers.set(1); scene.add(m); return m; };
  const f1 = floor(0), f2 = floor(Y5); during(-9, 53, f1); during(50.5, 99, f2);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), stuff({ color: DOT, emit: night ? 2.6 : 0.22 })); scene.add(ball);
  const TN = 26, tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TN * 6), 3)); tg.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(TN * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); tg.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(TN * 4), 2));
  tg.setIndex(Array.from({ length: TN - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat()); const tail = new THREE.Mesh(tg, stuff({ color: DOT, emit: night ? 2.2 : 1.08, gloss: 0, flat: true, side: THREE.DoubleSide })); tail.layers.set(1); tail.frustumCulled = false; scene.add(tail);
  hits.sort((a, b) => a.b - b.b); const paths = hits.filter((h) => !h.skip);
  const rnd = rand(11), chips = Array.from({ length: 90 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), stuff({ color: T.chip[i % 3], emit: night ? 1.2 : 0.1 })); m.visible = false; scene.add(m); return m; });
  const bursts = hits.filter((h) => h.burst).map((h) => ({ ...h, bits: Array.from({ length: h.burst }, () => { const a = rnd() * 6.283, u = 2.5 + rnd() * 5.5; return { v: h.flat ? v(Math.cos(a) * u, 2 + Math.sin(a) * u * 0.8, -1 + rnd() * 4) : v(Math.cos(a) * u, 4 + rnd() * 6, Math.sin(a) * u), s: 0.5 + rnd() }; }) }));

  /* monotone curve through [beat, value] */
  const curve = (keys) => { const n = keys.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0])); m[0] = 0; m[n - 1] = 0; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return (b) => { if (b <= keys[0][0]) return keys[0][1]; if (b >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (b > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], t = (b - keys[i][0]) / h, a = keys[i][1], c = keys[i + 1][1]; return a * (2 * t ** 3 - 3 * t * t + 1) + h * m[i] * (t ** 3 - 2 * t * t + t) + c * (3 * t * t - 2 * t ** 3) + h * m[i + 1] * (t ** 3 - t * t); }; };
  const fall0 = curve(fallKeys); const fall = (b) => { const t = b - 48; const free = R - 6.4 * t - 6.4 * t * t; return t < 0.6 ? mix(free, fall0(b), ease(t / 0.6)) : (b > 55.2 ? fall0(b) : fall0(b)); };
  function where(b, o = new V3()) {
    let i = 0; while (i < paths.length - 2 && paths[i + 1].b <= b) i++; const p = paths[i], q = paths[i + 1];
    if (p.b === 48) { o.set(X, fall(b), Hz); return o; }
    const T1 = q.b - p.b, s = clamp((b - p.b) / T1); o.lerpVectors(p.p, q.p, s); if (!p.rest && q.s + p.s > 0 && p.b !== 70.5) o.y += 0.5 * G * T1 * T1 * s * (1 - s); return o;
  }
  /* the camera follows the ball the way a hand would: late, and without its hops */
  const step = 1 / 16, from = -4, count = Math.round((BEATS + 8) / step), raw = Array.from({ length: count }, (_, i) => where(Math.max(-1, from + i * step)));
  const smooth = (sigma) => { const r = Math.ceil(sigma * 3 / step), w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) * step / sigma) ** 2)), sum = w.reduce((a, b) => a + b); return raw.map((_, i) => { const o = v(0, 0, 0); w.forEach((k, j) => o.addScaledVector(raw[clamp(i + j - r, 0, count - 1)], k / sum)); return o; }); };
  const table = smooth(0.55); const follow = (b) => { const x = clamp((b - from) / step, 0, count - 1.001), i = Math.floor(x); return table[i].clone().lerp(table[i + 1], x - i); };
  /* beat | how much it follows x y z | the fixed point otherwise | shift | distance yaw pitch roll fov */
  const N0 = [0.05, 2.95, 0], xw = bx - 4, z2 = (b) => zOf(b);
  const K = [
    [-1, 0, 0, 0, ...N0, 0, 0, 0, 22.6, -14, 5, 0], [2.6, 0, 0, 0, 0.05, 3.1, 0, 0, 0, 0, 24.5, -6, 8, 0], [5.2, 0.12, 0, 0, 0.05, 3.1, 0, 0, 0, 0, 25, 5, 9, 0],
    [7.6, 0.9, 0.3, 0, 5, 2.4, Zw, 1.2, 0, 0, 25, 14, 8, 0], [9, 1, 0.3, 0, 12, 2.4, Zw, 1.6, 0, 0, 26.5, 11, 6, 0], [11, 1, 0.3, 0, 22, 2.6, Zw, 1.4, 0, 0, 26.5, 7, 5, 0], [13.4, 1, 0.4, 0, xw, 3, Zw, 1.0, 0, 0, 25.5, 1, 4, 0],
    [15, 1, 0.55, 1, X, 4, -1, 0, 0, -4, 28, -6, 10, 0], [16.2, 1, 0, 1, X, 2.9, -5, 0, 0, -6, 27, -5, 13, 0], [18, 1, 0, 1, X, 3.3, z2(18), 0, 0, -6, 26.5, 3, 7, 0], [20, 1, 0, 1, X, 3.3, z2(20), 0, 0, -6, 26.5, -6, 8, 0], [22, 1, 0, 1, X, 3.4, z2(22), 0, 0, -6, 26.5, 6, 7, 0], [24, 1, 0, 1, X, 3.4, z2(24), 0, 0, -6, 26.5, -3, 8, 0],
    [26, 0.4, 0, 1, X, 3.2, z2(26), 0, 0, -7, 27, 0, 11, 3.5], [29, 0.4, 0, 1, X, 3.2, z2(29), 0, 0, -7, 26.5, -5, 10, -3.5], [31.4, 0.4, 0, 1, X, 3.4, z2(31.4), 0, 0, -7, 27, 3, 8, 2],
    [33, 0, 0.85, 0, X, 14, Zt + 1, 0, 1, 0, 29, 6, -6, 0], [34.6, 0, 1, 0, X, 30, Zt + 1.5, 0, -1.6, 0, 25.5, -10, 6, 0], [38, 0, 1, 0, X, 21, Zt + 1.5, 0, -1.0, 0, 25.5, 10, 7, 0], [41, 0, 1, 0, X, 15, Zt + 2, 0, -1, 0, 26.5, -8, 8, 0], [43.4, 0, 1, 0, X, 7, Zt + 4, 0, 0, 0, 29, 3, 10, 0],
    [45.8, 0, 0, 0, X, 15.3, Zt + 3, 0, 0, 0, 67, 0, 3, 0], [46.8, 0, 0, 0, X, 14.2, Zt + 5, 0, 0, 0, 65, 1, 6, 0], [48.5, 1, 1, 1, X, -5, Hz, 0, -1, 0, 24, 0, 5, 0], [49.6, 1, 1, 1, X, -14, Hz, 0, 0.4, 0, 24, 0, -2, 0], [51.3, 1, 1, 1, X, -27, Hz, 0, 0.6, 0, 21, 66, 0, 0], [53.2, 1, 1, 1, X, -41, Hz, 0, 0.3, 0, 23, 132, 2, 0], [54.6, 1, 1, 1, X, -52, Hz, 0, 0, 0, 34, 250, 20, 0],
    [56, 1, 0, 1, X, Y5, Hz, 0, 0.5, 2.2, 26, 360, 54, 0], [57.2, 0.4, 0, 1, X, Y5, Z(-8), 0, 0, 5.4, 26, 362, 56, -4], [58.6, 0.3, 0, 1, X, Y5, Z(-18), 0, 0, 3.0, 25.5, 357, 55, 5], [60.6, 0.3, 0, 1, X, Y5, Z(-34), 0, 0, 3.0, 25.5, 363, 55, -5], [62.2, 0, 0, 0, X, Y5, Z(-45), 0, 0, 0, 25.5, 358, 58, 3], [63.7, 0, 0, 0, X, Y5, Z(-46.8), 0, 0, 0, 25.5, 360, 58, 0], [64.5, 0, 0, 0, X, Y5, Z(-56.4), 0, 0, 0, 25.5, 362, 58, -3], [65.8, 0, 0, 0, X, Y5, Z(-59.6), 0, 0, 0, 26, 362, 55, -2], [66.8, 0, 0.3, 0, X, Y5 + 2, Z(-74), 0, 0, 0, 27, 364, 26, 0],
    [68, 0, 0, 0, X, Y5 + 3.6, Ze, 0, 0, 0, 25, 368, 12, 0], [70.4, 0, 0, 0, X, Y5 + 3.1, Ze, 0, 0, 0, 27, 361, 9, 0], [76, 0, 0, 0, X, Y5 + 3.2, Ze, 0, 0, 0, 25.6, 354, 7, 0],
  ];
  const col = (k) => { const n = K.length, m = K.map((_, i) => { if (!i || i === n - 1) return 0; const a = (K[i][k] - K[i - 1][k]) / (K[i][0] - K[i - 1][0]), b = (K[i + 1][k] - K[i][k]) / (K[i + 1][0] - K[i][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }); return (b) => { b = clamp(b, K[0][0], K[n - 1][0]); let i = 0; while (i < n - 2 && b > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (b - K[i][0]) / h; return K[i][k] * (2 * t ** 3 - 3 * t * t + 1) + h * m[i] * (t ** 3 - 2 * t * t + t) + K[i + 1][k] * (3 * t * t - 2 * t ** 3) + h * m[i + 1] * (t ** 3 - t * t); }; };
  const cols = Array.from({ length: 13 }, (_, i) => col(i + 1));
  const loud = hits.filter((h) => h.s >= 0.9); const drops = [[16, 48], [56, 68]];
  const deg = Math.PI / 180, sunny = v(-0.42, 0.72, 0.62), under = v(-0.45, 0.7, 0.75);

  function pose(b) {
    moves.forEach((f) => f(b));
    const at = where(b), near = paths.reduce((m, h) => (h.ghost || h.s <= 0 ? m : Math.min(m, Math.abs(h.b - b) + (h.s < 0.3 ? 0.03 : 0))), 9), sq = Math.exp(-near * 26) * 0.24; const last = paths.findLast?.((h) => h.b <= b + 0.03);
    ball.position.copy(at); if (last?.flat && b - last.b < 0.1) ball.scale.set(1 + sq * 0.6, 1 + sq * 0.6, 1 - sq); else { ball.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6); ball.position.y -= sq * R; }
    const c = cols.map((f) => f(b)), s = follow(b), t = v(mix(c[3], s.x, c[0]) + c[6], mix(c[4], s.y, c[1]) + c[7], mix(c[5], s.z, c[2]) + c[8]);
    const shake = loud.reduce((a, h) => { const d = b - h.b; return d > 0 && d < 1 ? a + h.s * 0.11 * Math.exp(-d * 6) * Math.sin(d * 46) : a; }, 0), beat = drops.some(([p, q]) => b >= p && b < q) ? Math.exp(-(b % 1) * 6) : 0;
    const D = c[9] * (1 - 0.016 * beat), yaw = c[10] * deg, pit = c[11] * deg; t.y += shake; const eye = v(t.x + Math.sin(yaw) * Math.cos(pit) * D, t.y + Math.sin(pit) * D, t.z + Math.cos(yaw) * Math.cos(pit) * D);
    /* tail */
    const pos = tg.attributes.position, e = new V3(), p0 = new V3(), p1 = new V3(), n = new V3(); for (let i = 0; i < TN; i++) { const q = b - i * 0.019; where(Math.max(-1, q), p0); where(Math.max(-1, q - 0.02), p1); e.subVectors(p0, p1); n.subVectors(eye, p0); const across = n.length() * e.length() + 1e-9; n.cross(e); const thin = Math.min(1, n.length() / across * 1.5); if (n.lengthSq() < 1e-9) n.set(1, 0, 0); n.normalize().multiplyScalar(thin).multiplyScalar(R * 0.6 * (1 - i / (TN - 1)) ** 1.2 * (b > 0.6 ? 1 : 0)); pos.setXYZ(2 * i, p0.x + n.x, p0.y + n.y, p0.z + n.z); pos.setXYZ(2 * i + 1, p0.x - n.x, p0.y - n.y, p0.z - n.z); } pos.needsUpdate = true; tail.visible = b < 70.4;
    /* chips */
    let k = 0; for (const h of bursts) { const d = b - h.b; if (d <= 0 || d > 1.5) continue; for (const q of h.bits) { if (k >= chips.length) break; const m = chips[k++]; m.visible = true; m.position.set(h.p.x + q.v.x * d, h.p.y + q.v.y * d - 0.5 * G * d * d, h.p.z + q.v.z * d); const fl0 = (h.b < 48 ? 0 : Y5) + 0.1; if (m.position.y < fl0 && !(h.b === 68 && Math.abs(m.position.z - h.p.z) > 9)) m.position.y = fl0; m.scale.setScalar(q.s * clamp(1.5 - d) + 0.001); } } for (; k < chips.length; k++) chips[k].visible = false;
    /* light, colour, rings */
    const F0 = T.floors; let i = 0; while (i < F0.length - 1 && F0[i + 1][0] <= b) i++; const h = i ? hits.find((q) => q.flood && q.b === F0[i][0]) : null, d = b - F0[i][0];
    U.uFloorA.value.copy(lin(F0[Math.max(0, i - 1)][1])); U.uFloorB.value.copy(lin(F0[i][1])); if (h) U.uFlood.value.set(h.p.x, h.p.y, h.p.z, 1.2 + 46 * d ** 1.25 + (d > 2 ? 900 : 0)); else U.uFlood.value.set(0, 0, 0, 1e4);
    U.uBg.value.copy(U.uFloorA.value).lerp(U.uFloorB.value, h ? ease(d / 0.9) : 1); U.uVoid.value.copy(lin(T.void)); if (eye.y > 0.05 && b < 52 || b < 47) U.uVoid.value.copy(U.uBg.value); else if (b < 56) U.uBg.value.copy(U.uVoid.value); if (b > 55) U.uVoid.value.lerp(U.uBg.value, ease((b - 56) / 0.5)); if (b > 50 && b < 56) { U.uFloorA.value.copy(lin(T.void)); U.uFloorB.value.copy(lin(T.void)); } if (b >= 56 && b < 60) { U.uFloorA.value.copy(lin(T.void)); if (b < 57) U.uBg.value.copy(lin(T.void)).lerp(U.uFloorB.value, ease(d / 0.9)); }
    U.uHole.value.set(X, 0, Hz, b > 42 && b < 53 ? HOLE * back((b - 45.5) / 0.8, 1) : 0); tube.scale.set(U.uHole.value.w / HOLE + 0.001, 1, U.uHole.value.w / HOLE + 0.001);
    const rs = hits.filter((q) => q.b <= b && b - q.b < 2.2 && q.s >= 0.25).slice(-6); for (let j = 0; j < 6; j++) { const q = rs[j]; if (!q) { U.uRingA.value[j] = 0; continue; } const e2 = b - q.b, big = Math.min(1.5, q.s); U.uRing.value[j].set(q.p.x, q.p.y, q.p.z, (3 + 9 * big) * (1 - Math.exp(-e2 * 1.5))); U.uRingA.value[j] = Math.exp(-e2 * 2.6) * Math.min(1, q.s) * (night ? 0.8 : 0.5) * Math.min(1, e2 / 0.04); }
    U.uNight.value = night ? 1 : 0; U.uBall.value.copy(ball.position); U.uSpot.value.copy(s).lerp(t, 0.4); U.uSpotR.value = 15; U.uFogD.value = night ? 46 + 90 * ease((b - 43.5) / 1.5) * (1 - ease((b - 47.5) / 1)) : 95 + 170 * ease((b - 43.5) / 1.5) * (1 - ease((b - 47.5) / 1));
    if (night) { U.uSun.value.setRGB(0.72, 0.64, 0.7); U.uSky.value.setRGB(0.3, 0.36, 0.62); U.uAmb.value.setRGB(0.05, 0.05, 0.075); U.uBallLight.value.setRGB(3.4, 1.25, 0.5); U.uRingC.value.setRGB(1.0, 0.36, 0.16); }
    else { U.uSun.value.setRGB(0.82, 0.785, 0.73); U.uSky.value.setRGB(0.5, 0.52, 0.56); U.uAmb.value.setRGB(0.35, 0.35, 0.375); U.uBallLight.value.setRGB(0.12, 0.035, 0.01); }
    return { eye, at: t, fov: 32, roll: c[12] * deg, sun: night ? under : sunny, soft: 0.09, focus: t, half: clamp(D * 0.62, 11, 32), skyFrom: night ? v(0.35, 0.55, -1) : null, fade: 1 };
  }
  scene.traverse((m) => { m.matrixAutoUpdate = true; });
  return { scene, pose, hits, where, X };
}
