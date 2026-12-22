/* What the film is drawn with: a flat canvas, a camera over it, and the furniture of a design tool.
   One frame is the mean of several looks, so whatever is quick is blurred the way a camera blurs it. */
export const W = 1080, H = 1350, INK = "#15101f", PAPER = "#f3f1ec";
const { min, max, abs, PI, sin, cos, exp, floor, round, hypot } = Math;
export const rush = { d: 0 };   /* what moves without the camera, in pixels while the shutter is open */
export const cl = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, lin = (a, b, x) => cl((x - a) / (b - a));
export const io = (x) => { x = cl(x); return x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2; }, io3 = (x) => { x = cl(x); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
export const out3 = (x) => 1 - (1 - cl(x)) ** 3, out5 = (x) => 1 - (1 - cl(x)) ** 5, outE = (x) => x >= 1 ? 1 : x <= 0 ? 0 : 1 - 2 ** (-10 * x);
export const spring = (t, f = 9, d = 5.5) => t <= 0 ? 0 : 1 - exp(-d * t) * cos(f * t), pulse = (t, k = 7) => t < 0 ? 0 : exp(-k * t);
export const rnd = (n, s = 0) => { const x = sin(n * 127.1 + s * 311.7) * 43758.5453; return x - floor(x); };

const cv = new OffscreenCanvas(W, H); export const g = cv.getContext("2d", { willReadFrequently: true, alpha: false });
let S = 1; export const C = { x: 0, y: 0, z: 1, r: 0 };
export const screen = () => g.setTransform(S, 0, 0, S, 0, 0);
export const world = () => { screen(); g.translate(W / 2, H / 2); g.rotate(C.r); g.scale(C.z, C.z); g.translate(-C.x, -C.y); };
export const cam = (x, y, z, r = 0) => { C.x = x; C.y = y; C.z = z; C.r = r; world(); };
export const at = (x, y) => { const a = (x - C.x) * C.z, b = (y - C.y) * C.z; return [W / 2 + a * cos(C.r) - b * sin(C.r), H / 2 + a * sin(C.r) + b * cos(C.r)]; };
export const keep = (f) => { g.save(); f(); g.restore(); };
export const fade = (a, f) => { if (a <= 0.003) return; g.save(); g.globalAlpha *= cl(a); f(); g.restore(); };
/* turned and scaled about a point */
export const about = (x, y, { s = 1, sx = s, sy = s, r = 0, dx = 0, dy = 0 }, f) => { g.save(); g.translate(x + dx, y + dy); g.rotate(r); g.scale(sx, sy); g.translate(-x, -y); f(); g.restore(); };

export const box = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, typeof r === "number" ? min(r, abs(w) / 2, abs(h) / 2) : r); if (c) { g.fillStyle = c; g.fill(); } };
export const line = (x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
export const disc = (x, y, r, c) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.fillStyle = c; g.fill(); };
export const lift = (blur, dy, a, f) => { g.save(); g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = blur; g.shadowOffsetY = dy; f(); g.restore(); };
const font = (px, w, ls) => { g.font = `${w} ${px}px "Albert Sans"`; g.letterSpacing = `${ls * px}px`; g.fontKerning = "normal"; g.textRendering = "geometricPrecision"; };
export const wide = (s, px, w = 500, ls = -0.02) => { font(100, w, ls); return (g.measureText(s).width / 100 - ls) * px; };
export const fit = (s, to, w = 600, ls = -0.045) => to / wide(s, 1, w, ls);
export const type = (s, x, y, px, c, { w = 500, a = "left", ls = -0.02 } = {}) => { font(px, w, ls); g.textAlign = "left"; g.fillStyle = c; const k = a === "left" ? 0 : wide(s, px, w, ls) * (a === "center" ? 0.5 : 1); font(px, w, ls); g.fillText(s, x - k, y); };
export const lines = (s, to, px, w = 400, ls = -0.01) => { const o = []; let l = ""; for (const q of s.split(" ")) { const n = l ? l + " " + q : q; if (l && wide(n, px, w, ls) > to) { o.push(l); l = q; } else l = n; } return [...o, l]; };

/* pictures come in when they are first asked for */
const pics = new Map(), wanted = new Set(); export const pic = (src) => { const p = pics.get(src); if (p) { pics.delete(src); pics.set(src, p); return p; } wanted.add(src); return null; };
const bring = async () => { await Promise.all([...wanted].map(async (s) => { const r = await fetch("/" + s); if (!r.ok) throw new Error("no " + s); pics.set(s, await createImageBitmap(await r.blob())); })); wanted.clear(); for (const [k, v] of pics) { if (pics.size <= 70) break; v.close(); pics.delete(k); } };
/* a picture that fills a box, (fx, fy) is what stays in sight, k > 1 comes closer */
export const cover = (src, x, y, w, h, { fx = 0.5, fy = 0.5, k = 1, crop = null, r = 0 } = {}) => { const p = pic(src); if (!p || w <= 0 || h <= 0) return; const [cx, cy, cw, ch] = crop ?? [0, 0, p.width, p.height], s = max(w / cw, h / ch) * k, sw = w / s, sh = h / s; g.imageSmoothingQuality = "high";
  if (r) { g.save(); box(x, y, w, h, r); g.clip(); } g.drawImage(p, cx + (cw - sw) * fx, cy + (ch - sh) * fy, sw, sh, x, y, w, h); if (r) g.restore(); };

/* ---------- the design tool ---------- */
export const look = {}; export const dress = (night) => Object.assign(look, night ? { night, ground: "#0d0c11", dot: "rgba(255,255,255,.2)", text: PAPER, dim: "#8f8a98", card: "#17151d", edge: "rgba(255,255,255,.14)", page: "#08070a",
    who: { Reason: ["#b7a6f6", INK], Perceive: ["#efe7d3", INK], Act: ["#6fdb98", INK], Nitin: ["#ffffff", INK] }, sel: "#b7a6f6" }
  : { night, ground: "#efede7", dot: "rgba(20,16,30,.17)", text: "#141119", dim: "#77727f", card: "#ffffff", edge: "rgba(20,16,30,.12)", page: "#08070a",
    who: { Reason: ["#9d86f2", INK], Perceive: ["#1a1721", "#f1ead8"], Act: ["#3fcf7c", INK], Nitin: ["#ffffff", INK] }, sel: "#8f74f0" });
export const ground = () => { screen(); g.fillStyle = look.ground; g.fillRect(0, 0, W, H); let s = 40; while (s * C.z < 30) s *= 2; while (s * C.z > 76) s /= 2; world(); g.fillStyle = look.dot; const R = hypot(W, H) / 2 / C.z, d = 3 / C.z, x0 = floor((C.x - R * 0.82) / s) * s, y0 = floor((C.y - R) / s) * s;
  for (let x = x0; x < C.x + R * 0.82; x += s) for (let y = y0; y < C.y + R; y += s) g.fillRect(x - d / 2, y - d / 2, d, d); };
/* marks of the tool keep their size on the screen however near the camera is */
export const sel = (x, y, w, h, c = look.sel, { label = "", grips = true, a = 1, lw = 3.5 } = {}) => fade(a, () => { const k = 1 / C.z; g.strokeStyle = c; g.lineWidth = lw * k; g.strokeRect(x, y, w, h);
  if (grips) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = 17 * k; g.fillStyle = "#fff"; g.fillRect(x + w * i - q / 2, y + h * j - q / 2, q, q); g.lineWidth = lw * k; g.strokeRect(x + w * i - q / 2, y + h * j - q / 2, q, q); }
  if (label) pill(label, x + w / 2, y + h + 20 * k, c, c === look.who.Perceive[0] ? look.who.Perceive[1] : INK); });
export const pill = (s, x, y, c, ink = INK, px = 27) => { const k = 1 / C.z, w = wide(s, px, 600, -0.01) + 28; box(x - (w * k) / 2, y, w * k, px * 1.62 * k, 8 * k, c); type(s, x, y + px * 1.16 * k, px * k, ink, { w: 600, a: "center", ls: -0.01 }); };
export const guide = (x0, y0, x1, y1, a, c = "#ff4f7b") => fade(a, () => { g.strokeStyle = c; g.lineWidth = 3 / C.z; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); });
const ARROW = new Path2D("M0 0 L46 18.5 Q50.5 20.5 46 23 L27.5 29.5 Q25.5 30.4 24.6 32.6 L17.5 50.5 Q15 55 12.6 50.5 L-1.8 3.6 Q-2.6 -1 0 0 Z");
/* a pointer with its owner's name on it; its point is at (x, y) of the canvas */
export const pointer = (who, x, y, { s = 1, r = 0, down = 0, tag = 1, a = 1, big = 0 } = {}) => fade(a, () => { const [px, py] = at(x, y), [c, ink] = look.who[who]; screen(); g.translate(px, py); g.rotate(r); const k = 1.28 * s * (1 - 0.16 * down); g.scale(k, k);
  lift(18, 7, look.night ? 0.5 : 0.28, () => { g.fillStyle = c; g.fill(ARROW); }); g.strokeStyle = who === "Nitin" ? INK : look.night ? "rgba(13,12,17,.55)" : "rgba(255,255,255,.95)"; g.lineWidth = who === "Nitin" ? 3 : 2.6; g.lineJoin = "round"; g.stroke(ARROW);
  if (tag > 0.01) { const f = 25, w = wide(who, f, 600, -0.015), av = who === "Nitin" ? 40 : 0; g.translate(31, 41); g.scale(tag, tag); lift(16, 6, look.night ? 0.4 : 0.2, () => box(0, 0, w + 30 + av, 45, [6, 23, 23, 23], c)); if (av) cover("public/art/nitin.webp", 7, 6, 33, 33, { r: 16.5, k: 1.75, fx: 0.78, fy: 0.98 }); type(who, 15 + av, 31, f, ink, { w: 600, ls: -0.015 }); } world(); });
export const ring = (x, y, t, c) => { if (t < 0 || t > 1) return; const [px, py] = at(x, y); screen(); g.globalAlpha = (1 - t) ** 1.5; g.strokeStyle = c; g.lineWidth = 9 * (1 - t) + 1; g.beginPath(); g.arc(px, py, 14 + 92 * out3(t), 0, 7); g.stroke(); g.globalAlpha = 1; world(); };
/* a camera that goes from place to place: [beat it arrives, x, y, zoom, how long it takes, turn] */
export const fly = (b, keys) => { let [, x, y, z, , r = 0] = keys[0]; z = Math.log(z); for (let i = 1; i < keys.length; i++) { const [t, u, v, w, d = 0.4, q = 0] = keys[i], e = io((b - t + d) / d); x = mix(x, u, e); y = mix(y, v, e); z = mix(z, Math.log(w), e); r = mix(r, q, e); } return [x, y, exp(z), r]; };
/* where a hand is: [beat it arrives, x, y, how long it takes]; it swings a little on the way */
export const path = (b, keys) => { let [, x, y] = keys[0]; for (let i = 1; i < keys.length; i++) { const [t, u, v, d = 0.5] = keys[i], q = (b - t + d) / d; if (q <= 0) break; const e = io3(q), n = sin(PI * cl(q)) * 0.07; const dx = u - x, dy = v - y; x += dx * e - dy * n * (i % 2 ? 1 : -1); y += dy * e + dx * n * (i % 2 ? 1 : -1); } return [x, y]; };
export const lean = (f, b, k = 0.0011) => { const [x0] = f(b - 0.03), [x1] = f(b + 0.03); return cl((x1 - x0) * C.z * k, -0.3, 0.3); };

/* ---------- one frame ---------- */
const sum = new Float32Array(W * H * 4), out = new OffscreenCanvas(W, H), og = out.getContext("2d", { alpha: false });
export const ready = async () => { const f = new FontFace("Albert Sans", "url(/video/public/albert-sans.woff2)", { weight: "100 900" }); await f.load(); document.fonts.add(f); };
const once = async (film, b, start) => { for (let i = 0; i < 6; i++) { g.reset(); screen(); film(b, start); if (!wanted.size) return; await bring(); } throw new Error("pictures keep coming at " + b); };
/* how far the camera carries the picture while the shutter is open */
const way = (film, b, s) => { const P = [[0, 0], [W, 0], [0, H], [W, H]], see = () => ({ ...C }); film(b, b); const a = see(); film(b + s, b); const c = see(); const to = (m, [x, y]) => { const u = x - W / 2, v = y - H / 2; return [m.x + (u * cos(m.r) + v * sin(m.r)) / m.z, m.y + (-u * sin(m.r) + v * cos(m.r)) / m.z]; }; let d = 0; Object.assign(C, c); for (const p of P) { const [x, y] = at(...to(a, p)); d = max(d, hypot(x - p[0], y - p[1])); } return d; };
export const frame = async (film, b, shutter, least = 8) => { S = 1; await once(film, b, b); await once(film, b + shutter, b); const n = round(cl(max(way(film, b, shutter), rush.d) / 5, least, 44)); sum.fill(0);
  for (let i = 0; i < n; i++) { await once(film, b + (shutter * (i + 0.5)) / n, b); const d = g.getImageData(0, 0, W, H).data; for (let k = 0; k < d.length; k++) sum[k] += d[k]; }
  const im = new ImageData(W, H), d = im.data; for (let k = 0; k < d.length; k++) d[k] = sum[k] / n + 0.5; og.putImageData(im, 0, 0); return [await out.convertToBlob({ type: "image/jpeg", quality: 0.96 }), n]; };
