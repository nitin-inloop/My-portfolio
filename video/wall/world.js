import { THREE, uniforms as U } from "./engine.js";
import { ORDER, PH, PW } from "./pics.js";

/* Eighty blocks, eight across and ten down, are a keyboard, then a website, then everything on it.
   Time is counted in beats, 76 of them. A shot is [from, to, scene, camera, beat of the scene]; the scene puts the
   blocks where they belong at any beat, so a later shot can go back and look at an earlier moment again. */
export const BEATS = 76;
const { sin, cos, PI, exp, floor, abs, min, max, hypot, pow } = Math; const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const out3 = (t) => 1 - pow(1 - clamp(t), 3), out5 = (t) => 1 - pow(1 - clamp(t), 5), in3 = (t) => pow(clamp(t), 3), io = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2; }, back = (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
const rnd = (i, k = 0) => { const x = sin(i * 127.1 + k * 311.7 + 1.3) * 43758.5453; return x - floor(x); }, kick = (b, k = 5) => { const f = b - floor(b); return max(exp(-k * f), ss(0.9, 1, f)); }, ring = (t, f = 1.6, d = 3.2) => (t <= 0 ? 0 : sin(t * f * 2 * PI) * exp(-t * d));
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), deg = PI / 180;
const col = (i) => i % 8, row = (i) => floor(i / 8), hx = (i) => col(i) - 3.5, hy = (i) => 4.5 - row(i);
const FULL = Array.from({ length: 80 }, (_, i) => [col(i) / 8, 1 - (row(i) + 1) / 10, 1 / 8, 1 / 10]), KEY = (k) => [(k % 4) / 4, 1 - (floor(k / 4) + 1) / 5, 1 / 4, 1 / 5];
const WORD = "nitin.vision", GL = [..."nitin.vision"].map((c) => "nit.vso".indexOf(c)), SPOT = [33, 34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 46], ENTER = 54;

export function make(night, studio, pics, page) {
  const N = pics.names, B = studio.blocks, at = studio.at, m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = V(0, 0, 0), s3 = V(1, 1, 1), WIDE = 90, PHONE = 91; const none = { l: -1, r: [0, 0, 1, 1] };
  U.uNight.value = night ? 1 : 0; U.uBody.value.copy(C(night ? "#0b0b10" : "#f3f1ec")); U.uBack.value.copy(C(night ? "#0a0a0e" : "#f1efea")); U.uSky.value.setScalar(night ? 0.012 : 0.15); U.uAmb.value.copy(night ? C("#07070c").multiplyScalar(0.5) : C("#c9c8d6").multiplyScalar(0.13)); U.uSpan.value.set(page.wide.span, page.phone.span);
  const lampFrom = night ? [[-1, 0.28, 0.2], [1, 0.1, 0.16], [0.15, 1, 0.3]] : [[-0.86, 0.8, 1], [0.02, 0.8, 1], [0.9, 0.8, 1]], lampCol = night ? [[3.4, 0.5, 1.3], [0.45, 0.85, 4.4], [0.7, 0.66, 0.9]] : [[1.02, 0.11, 0.2], [0.09, 0.95, 0.13], [0.09, 0.14, 0.92]];
  const lamps = lampFrom.map((f, i) => { const v = V(...f), n = v.clone().normalize().z; return { from: v, color: new THREE.Color(...lampCol[i]).multiplyScalar(night ? 1 : 0.7 / n) }; });
  const TINT = ["#b7a6f6", "#7fe79f", "#9cc7ff", "#e9e0c9"].map(C); let turned = 0;

  const put = (i, x, y, z, s = 0.968, rot = null) => { p.set(x, y, z); s3.setScalar(s); q.identity(); if (rot) q.copy(rot); B.setMatrixAt(i, m.compose(p, q, s3)); };
  const show = (i, A, F = none, code = 0, glow = 0) => { at.iA.setXYZW(i, ...A.r); at.iB.setXYZW(i, ...F.r); at.iL.setXYZW(i, A.l, F.l, code, glow); };
  const tint = (i, c, a = 0) => at.iT.setXYZW(i, c ? c.r : 0, c ? c.g : 0, c ? c.b : 0, c ? a : 0);
  const full = (l) => (i) => ({ l, r: FULL[i] }), DIR = { l: [Y, -1, 1], r: [Y, 1, 2], d: [X, 1, 3], u: [X, -1, 4] }, spin = new THREE.Quaternion();
  /* a quarter turn from one picture to the next */
  const flip = (i, t, A, F, dir, x, y, z, lead = null, glow = 0) => { t = clamp(t); if (t <= 0) { show(i, A, none, 0, glow); put(i, x, y, z, 0.968, lead); return; } if (t >= 1) { show(i, F, none, 0, glow); put(i, x, y, z, 0.968, lead); return; }
    const [ax, sg, code] = DIR[dir], e = back(t, 1.25), lift = sin(PI * clamp(t)); show(i, A, F, code, glow); spin.setFromAxisAngle(ax, sg * e * PI / 2); if (lead) spin.premultiply(lead); put(i, x, y, z + lift * 0.75, 0.968 - 0.17 * lift, spin); };
  const rise = (l, i) => pics.raise[l][row(i)][col(i)]; const pageRise = (which, c, v) => { const g = page[which], y = clamp(v, 0, 0.9999) * g.rows, a = floor(y), f = y - a; return mix(g.map[a][c], g.map[min(g.rows - 1, a + 1)][c], f); };
  const wideRise = (i) => pageRise("wide", col(i), U.uScroll.value.x + ((row(i) + 0.5) / 10) * page.wide.span);
  const beatMap = (i, b) => { const n = floor(b), f = b - n, a = (m) => max(0, rnd(i, m % 7) - 0.62) / 0.38; return a(n) * exp(-3.4 * f) * (1 - ss(0.9, 1, f)) + a(n + 1) * ss(0.9, 1, f); };
  const aura = (a, b, t, g = 0.16) => U.uAura.value.set(a, b, night ? g : 0, clamp(t)); const frame = (w = 8, h = 10, x = 0, y = 0) => U.uFrame.value.set(x, y, w, h);
  const slowWave = (i, b, k = 0.1) => k * sin(b * 0.9 + col(i) * 0.7 + row(i) * 0.45);

  /* ---------- scenes ---------- */
  const keyZ = (i, b) => { let z = 0; const x = col(i), y = row(i); for (let k = max(0, floor(b * 2) - 4); k < 12 && k * 0.5 <= b + 0.2; k++) { const t = b - k * 0.5, s = SPOT[k], d = hypot(x - col(s), y - row(s)); if (d < 0.1) z += t < 0 ? -0.56 * ss(-0.14, 0, t) : -0.56 * exp(-t * 7) * cos(t * 9); else { const u = t - d * 0.085; if (u > 0) z += (0.3 * sin(u * 8.5) * exp(-u * 3.6)) / (0.55 + d * 0.55); } }
    const t = b - 7, d = hypot(x - 6, y - 6), e = i === ENTER ? (t < 0 ? -0.6 * ss(-0.16, 0, t) : -0.6 * exp(-t * 7)) : 0; if (t > 0) { const u = t - d * 0.05; if (u > 0) z += 1.5 * sin(min(1, u / 0.62) * PI) * (0.5 + 0.5 * rnd(i, 3)) * (i === ENTER ? 0 : 1); } return z + e; };
  const keyFace = (i, b) => { const k = SPOT.indexOf(i); if (i === ENTER) return { l: N.keys, r: KEY(b >= 6.99 ? 15 : 7) }; if (k < 0 || b < k * 0.5 - 0.015) return { l: N.keys, r: KEY(16) }; const hot = b < k * 0.5 + 0.5 || b >= 6.99; return { l: N.keys, r: KEY(GL[k] + (hot ? 8 : 0)) }; };
  const scroll = (b) => { const w = page.wide.stops; let y = w.hero; y = mix(y, w.projects, io((b - 12.05) / 1.35)); y = mix(y, w.experience, io((b - 14.95) / 0.95)); return y; };
  const MYWORK = 40, tap = (i, t) => { const d = hypot(col(i) - col(MYWORK), row(i) - row(MYWORK)); if (d < 0.1) return t < 0 ? -0.5 * ss(-0.13, 0, t) : -0.5 * exp(-t * 6) * cos(t * 8); const u = t - d * 0.07; return u > 0 ? (0.34 * sin(u * 9) * exp(-u * 4)) / (0.6 + d * 0.4) : 0; };   /* the button that says My work */
  const scene = {
    keys(b) { aura(N.keys, N.keys, 0, 0.05); frame(); for (let i = 0; i < 80; i++) { const k = SPOT.indexOf(i), hit = k >= 0 ? exp(-max(0, b - k * 0.5) * 5) * (b >= k * 0.5) : i === ENTER && b >= 7 ? exp(-(b - 7) * 4) : 0; show(i, keyFace(i, b), none, 0, night ? hit * 0.5 : 0); put(i, hx(i), hy(i), keyZ(i, b), 0.93); } },
    site(b) { U.uScroll.value.x = scroll(b); const e = 0.02, v = abs(scroll(b + e) - scroll(b - e)) / (2 * e) / page.wide.span; aura(N["Context Labs"], N["Context Labs"], 0, 0.1); frame();
      for (let i = 0; i < 80; i++) { const d = hypot(hx(i), hy(i)), t = (b - 7.98 - d * 0.085) / 0.62, pz = b > 11.3 && b < 13 ? tap(i, b - 11.5) : 0, z = pz + t >= 1 ? wideRise(i) * (0.16 + 0.5 * kick(b, 3.6) * (b < 12 ? 1 : 0.5)) + beatMap(i, b) * 0.5 + v * 0.55 * (0.5 + 0.5 * sin(row(i) * 1.1 + b * 9)) : 0; flip(i, t, keyFace(i, 7.99), { l: WIDE, r: FULL[i] }, "ldru"[floor(rnd(i, 5) * 4)], hx(i), hy(i), z); } },
    work(b) { U.uScroll.value.x = page.wide.stops.experience; const S = [[16, "l", (c, r) => (c + r) * 0.045], [18, "x", (c, r) => (r % 2 ? 7 - c : c) * 0.075], [20, "d", (c, r) => r * 0.05 + abs(c - 3.5) * 0.05], [22, "u", (c, r) => ((c + r) % 2) * 0.28 + hypot(c - 3.5, r - 4.5) * 0.04]], n = clamp(floor((b - 16) / 2 + 1e-6), 0, 3), [t0, dir, lag] = S[n], F = N[ORDER[n]], A = n ? N[ORDER[n - 1]] : WIDE; aura(n ? A : F, F, (b - t0) / 0.7); frame();
      for (let i = 0; i < 80; i++) { const c = col(i), r = row(i), t = (b - t0 + 0.22 - lag(c, r) * 0.55) / 0.42, z = t >= 1 ? (r > 8 ? 0.1 : (r < 4 ? 0.45 : 1) * (rise(F, i) * (0.12 + 0.75 * kick(b, 3.2)) + beatMap(i, b) * 0.35)) : 0; flip(i, t, { l: A, r: FULL[i] }, { l: F, r: FULL[i] }, dir === "x" ? (r % 2 ? "l" : "r") : dir, hx(i), hy(i), z); } },
    /* four walls of twenty, five high: a box with a project on every side, a quarter turn to the beat */
    box(b) { const n = floor(b + 1e-6), f = b - n, a = (n - 24 + back(f / 0.55, 1.3)) - 1, ang = -a * PI / 2, puff = 0.42 * kick(b, 3) , tip = 0.16 * sin((b - 24) * 0.8), tilt = q2.setFromAxisAngle(X, 0.2 + 0.08 * sin(b)); aura(N[ORDER[4]], N[ORDER[4]], 0, 0.1); frame(5, 5);
      for (let i = 0; i < 80; i++) { const side = floor(i / 20), k = i % 20, c = k % 4, r = floor(k / 4), th = ang + side * PI / 2, h = 2.06 + (rnd(i, 2) > 0.5 ? puff * rnd(i, n) : 0); spin.setFromAxisAngle(Y, th); p.set(c - 1.5, 2 - r, h).applyQuaternion(spin); const g = spin.clone().premultiply(tilt); p.applyQuaternion(tilt); const x = p.x, y = p.y, z = p.z + 3.2; show(i, { l: N[ORDER[4 + side]], r: [c / 4, 1 - (r + 1) / 5, 1 / 4, 1 / 5] }); put(i, x + tip * 0, y, z, 0.968, g); } },
    quads(b) { aura(N[ORDER[8]], N[ORDER[9]], 0, 0.1); frame(); const T = [28, 28.5, 29, 29.5]; for (let i = 0; i < 80; i++) { const c = col(i), r = row(i), k = (c > 3 ? 1 : 0) + (r > 4 ? 2 : 0), t = b - T[k] + 0.12, e = clamp(t / 0.16), lc = c % 4, lr = r % 5, z = t < 0 ? 40 : mix(13, 0, in3(e)) + (e >= 1 ? ring(t - 0.16, 1.5, 4) * 0.7 * (0.4 + rnd(i)) + 0 : 0), hit = max(...T.map((x) => (b > x ? exp(-(b - x) * 5) : 0)));
        const l = N[ORDER[8 + k]], w = pics.raise[l][min(9, lr * 2)][min(7, lc * 2)]; show(i, { l, r: [lc / 4, 1 - (lr + 1) / 5, 1 / 4, 1 / 5] }); put(i, hx(i), hy(i), z + w * 0.4 * hit); } },
    all(b) { aura(N.all, N.all, 0, 0.14); frame(); for (let i = 0; i < 80; i++) { const c = col(i), r = row(i), k = (c > 3 ? 1 : 0) + (r > 4 ? 2 : 0), lc = c % 4, lr = r % 5, t = (b - 30 + 0.2 - (9 - r) * 0.025 - c * 0.015) / 0.42, z = t >= 1 ? 0.55 * sin(c * 0.9 - b * 4.2) * sin(r * 0.6 + b * 2.4) * kick(b, 1.2) + 0.2 : 0; flip(i, t, { l: N[ORDER[8 + k]], r: [lc / 4, 1 - (lr + 1) / 5, 1 / 4, 1 / 5] }, { l: N.all, r: FULL[i] }, "u", hx(i), hy(i), z); } },
    /* five drawers, two rows each, run in from the sides and couple like wagons */
    xp(b) { aura(N.xp, N.xp, 0, 0.14); frame(); const T = [32, 33, 34, 35, 36]; for (let i = 0; i < 80; i++) { const c = col(i), r = row(i), j = floor(r / 2), sg = j % 2 ? 1 : -1, lag = (sg < 0 ? 7 - c : c) * 0.035, t = b - T[j] + 0.3 - lag, e = clamp(t / 0.3), x = hx(i) + sg * (16 + (sg < 0 ? 7 - c : c) * 1.6) * (1 - out3(e)), open = 1.25 * ss(0, 0.22, b - T[j] - 0.02) * (1 - ss(0.62, 1.05, b - T[j])), draw = b > 37 ? 0.95 * max(0, sin((b - 37) * PI - j * 0.7)) * ss(37, 37.4, b) * (1 - ss(39, 39.75, b)) : 0;
        show(i, { l: N.xp, r: FULL[i] }); put(i, x, hy(i), open + draw + ring(t - 0.3, 2, 4) * 0.12 + (b < 39 ? rise(N.xp, i) * 0.22 * kick(b, 3) * (e >= 1) : 0)); } },
    /* the same wall, but every block somewhere else on its line of sight: whole from one point only */
    drift(b) { const A = [N.xp, N.reason, N.perceive, N.act], T = [41.15, 43.65, 45.8], E = 17.7, off = eyeOff(b); let n = 0; T.forEach((t, k) => b > t && (n = k + 1)); aura(A[n], A[n], 0, 0.1); frame(13, 14); const amount = clamp(hypot(off[0], off[1]) / 7);
      for (let i = 0; i < 80; i++) { const f = mix(1, 0.36, pow(rnd(i, 11), 1.25)), x = hx(i) * f, y = hy(i) * f, z = E - (E - 0.0) * f, k = max(1, n), t = n ? (b - T[k - 1] - rnd(i, 4) * 0.5) / 0.55 : 0; spin.setFromAxisAngle(V(rnd(i, 7) - 0.5, rnd(i, 8) - 0.5, (rnd(i, 9) - 0.5) * 0.6).normalize(), amount * (0.5 + 1.1 * rnd(i, 6))); const lead = spin.clone(), sm = f; const F = { l: A[n], r: FULL[i] }, P = { l: A[max(0, n - 1)], r: FULL[i] };
        flip(i, n ? t : 1, P, F, "lr"[i % 2], 0, 0, 0, null); B.getMatrixAt(i, m); m.decompose(p, q, s3); q.premultiply(lead); s3.multiplyScalar(sm); p.multiplyScalar(sm); p.add(V(x, y, z)); B.setMatrixAt(i, m.compose(p, q, s3)); } },
    wins(b) { const L = [N.ten, N.nineteen, N.nasa, N.openai, N.harvard], n = clamp(floor((b - 48) / 2 + 1e-6), 0, 4), t0 = 48 + 2 * n, F = L[n], A = n ? L[n - 1] : N.act, D = "dlurd"[n], lag = [(c, r) => hypot(c - 3.5, r - 3.5) * 0.05, (c) => c * 0.055, (c, r) => (9 - r) * 0.045, (c, r) => rnd(c + r * 8, 9) * 0.4, (c, r) => abs(c - 3.5) * 0.09][n]; aura(A, F, (b - t0) / 0.6); frame();
      for (let i = 0; i < 80; i++) { const c = col(i), r = row(i), t = (b - t0 + 0.2 - lag(c, r) * 0.55) / 0.42, big = n < 2 ? 2.1 : 0.9, z = t >= 1 ? (r > 6 || (n > 1 && r > 5) ? 0.16 * kick(b, 3) : rise(F, i) * (0.25 + big * (0.35 + 0.65 * kick(b, 2.6)))) : 0, fall = n === 0 ? (1 - out3((b - 47.9) / 0.3)) * (4 + 7 * rnd(i, 12)) : 0; flip(i, t, { l: A, r: FULL[i] }, { l: F, r: FULL[i] }, D, hx(i), hy(i), z + fall); } },
    prizes(b) { U.uScroll.value.x = page.wide.stops.wins; aura(N.nasa, N.nasa, 0, 0.1); frame(); for (let i = 0; i < 80; i++) { const t = (b - 58 + 0.2 - (col(i) + 9 - row(i)) * 0.02) / 0.42; flip(i, t, { l: N.harvard, r: FULL[i] }, { l: WIDE, r: FULL[i] }, "r", hx(i), hy(i), t >= 1 ? wideRise(i) * (0.2 + 0.9 * kick(b, 3)) + beatMap(i, b) * 0.4 : 0); } },
    /* fifty blocks make a phone, thirty circle it */
    phone(b) { const w = page.phone.stops; let y = w.hero; y = mix(y, w.projects, io((b - 61.6) / 1)); y = mix(y, w.experience, io((b - 62.75) / 0.9)); U.uScroll.value.y = y; const e = 0.02; aura(N.ten, N.ten, 0, 0.07); frame(5, 10); const t = out5((b - 59.96) / 0.7); let a = 0, o = 0;
      for (let i = 0; i < 80; i++) { const c = col(i), r = row(i); if (c > 0 && c < 6) { const k = c - 1; show(i, { l: PHONE, r: [k / 5, 1 - (r + 1) / 10, 1 / 5, 1 / 10] }); const up = pageRise("phone", k, U.uScroll.value.y + ((r + 0.5) / 10) * page.phone.span); put(i, mix(hx(i), k - 2, t), hy(i), 1.6 * t + up * 0.35 * kick(b, 3), 0.985); a++; }
        else { const k = o++, lane = k % 2, th = (k / 30) * 2 * PI + (b - 60) * (lane ? 0.55 : -0.4) * 1.3 + lane * 0.2, R = lane ? 5.3 : 4.3, g = V(cos(th) * (R - 0.4), sin(th) * (R + 1.5) + 0.3 * sin(b * 1.2 + k), 1.2 + 1.5 * sin(th * 2 + b * 0.5)); const l = ORDER[k % 12], turn = spin.setFromAxisAngle(V(rnd(k, 1) - 0.5, 1, 0.3).normalize(), b * 0.7 + k); show(i, none); tint(i, TINT[k % 4], 1); put(i, mix(hx(i), g.x, t), mix(hy(i), g.y, t), mix(0, g.z, t), mix(0.968, 0.62 + 0.18 * kick(b, 4), t), turn); } } },
    end(b) { aura(N.end, N.end, 0, 0.2); frame(); for (let i = 0; i < 80; i++) { const c = col(i), r = row(i), lag = rnd(i, 21) * 0.16 + (9 - r) * 0.012, t = clamp((b - 67.46 - lag * 0.75) / 0.36), e = in3(t), side = rnd(i, 22) * 2 * PI, z = mix(6 + 7 * rnd(i, 23), 0, e), spr = 1 - e; spin.setFromAxisAngle(V(cos(side), sin(side), 0.4).normalize(), spr * 3.4);
        let w = 0; for (let k = 0; k < 12; k++) { const tk = 70 + k * 0.25, u = b - tk - abs(c - (k * 7) / 11) * 0.12 - abs(r - 7.5) * 0.09; if (u > 0 && u < 1.4) w += 0.2 * sin(u * 7) * exp(-u * 4); } const url = r === 7 || r === 8, breathe = kick(b, 3) * (b < 74 ? 1 : 0); show(i, { l: N.end, r: FULL[i] }, none, 0, 0);
        put(i, hx(i) + cos(side) * spr * (3 + 4 * rnd(i, 24)), hy(i) + sin(side) * spr * (3 + 4 * rnd(i, 24)), z + (t >= 1 ? ring(b - 67.82 - lag * 0.75, 1.7, 3.5) * 0.35 + rise(N.end, i) * (url ? 0 : 0.3) + (url ? 0.62 * ss(69.2, 69.7, b) + 0.12 * breathe : 0.06 * breathe) + w : 0), 0.968, spr > 0 ? spin : null); } },
  };
  const eyeOff = (b) => { const K = [[40, 0, 0], [41.3, 9.5, 3.4], [42.45, 0, 0], [42.95, 0, 0], [43.95, -10, 2.2], [44.85, 0, 0], [45.3, 0, 0], [46.1, 7.5, -4.6], [46.85, 0, 0], [47.4, 0, 0], [48, 0, 0]]; let k = 0; while (k < K.length - 2 && b > K[k + 1][0]) k++; const [a, b0] = [K[k], K[k + 1]], t = ss(0, 1, (b - a[0]) / (b0[0] - a[0])); return [mix(a[1], b0[1], t), mix(a[2], b0[2], t)]; };

  /* ---------- cameras ---------- */
  const orbit = (at, d, az, el = 0, roll = 0, fov = 32) => { const a = az * deg, e = el * deg, t = V(...at); return { eye: V(sin(a) * cos(e), sin(e), cos(a) * cos(e)).multiplyScalar(d).add(t), at: t, up: V(0, cos(e) < 0.05 ? 0 : 1, 0), roll: roll * deg, fov }; };
  const punch = (b, k = 0.02) => 1 - k * kick(b, 6); const FRONT = 17.94;
  const L = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const shots = [
    [0, 1, "keys", (b, u) => orbit([-2.35, 0.55, 0], mix(4.6, 5.2, u), mix(-34, -24, u), mix(-50, -46, u), -6)],
    [1, 2, "keys", (b, u) => orbit([-0.05, 0.6, 0], mix(5.4, 4.9, u), mix(38, 30, u), -58, 8)],
    [2, 3, "keys", (b, u) => orbit([1.9, 0.4, 0], mix(6.6, 6.1, u), 0, mix(-6, -14, u), mix(-14, -8, u))],
    [3, 4, "keys", (b, u) => orbit([-1.7, -0.5, 0.1], mix(5.6, 5.1, u), mix(-52, -44, u), -66, 0, 36)],
    [4, 6, "keys", (b, u) => orbit([0, -0.1, 0], mix(15.5, 13.6, u), mix(24, 12, u), mix(-46, -40, u), mix(3, 0, u))],
    [6, 8, "keys", (b) => { const t = io((b - 7.05) / 0.95), a = ss(6, 7, b); return orbit(L(L([2.2, -1.4, 0], [2.0, -1.2, 0], a), [0, 0, 0], t), mix(mix(7.2, 6.6, a), FRONT, t), mix(-20, 0, t), mix(-48, 0, t), mix(-5, 0, t)); }],
    [8, 10, "site", (b, u) => orbit([0, 0, 0], mix(FRONT, 16.9, out3(u)) * punch(b), 0, 0)],
    [10, 11, "site", (b, u) => orbit([1.6, 3.0, 0], mix(7.6, 8.8, u) * punch(b), mix(46, 34, u), 20, 4)],
    [11, 12, "site", (b, u) => orbit([-1.5, 0.95, 0], mix(8.6, 7.7, u) * punch(b), mix(-42, -33, u), -14, -3)],
    [12, 14, "site", (b, u) => orbit([0, 0.1, 0], mix(17.6, 16.2, u), mix(-24, -8, u), mix(10, 2, u), mix(-2.5, 0, u))],
    [14, 16, "site", (b, u) => orbit(L([0.4, -0.4, 0], [0, 0.4, 0], io(u)), mix(9.4, 14.5, io(u)), mix(30, 8, u), mix(-40, -10, u), mix(5, 0, u))],
    [16, 17, "work", (b, u) => orbit([0, 0.1, 0], mix(19.6, 18.6, u) * punch(b), mix(20, 12, u), 5, 1.5)],
    [17, 18, "work", (b, u) => orbit([-0.35, 1.3, 0], mix(15.2, 14.2, u) * punch(b), mix(-38, -28, u), -20, -4)],
    [18, 19, "work", (b, u) => orbit([0, 0, 0], mix(18.6, 19.5, u) * punch(b), mix(-17, -10, u), -5, -1.5)],
    [19, 20, "work", (b, u) => orbit([0.4, 0.7, 0], mix(15.4, 14.4, u) * punch(b), mix(42, 32, u), 18, 4)],
    [20, 21, "work", (b, u) => orbit([0, 0.2, 0], mix(19.4, 18.5, u) * punch(b), mix(12, 5, u), 10, 0)],
    [21, 22, "work", (b, u) => orbit([-0.3, 1.0, 0], mix(14.6, 15.4, u) * punch(b), mix(-22, -32, u), -34, -3)],
    [22, 23, "work", (b, u) => orbit([0, 0, 0], mix(18.5, 19.3, u) * punch(b), mix(-9, -4, u), 0, 0)],
    [23, 24, "work", (b, u) => orbit([0.4, 0.8, 0], mix(15.4, 14.4, u) * punch(b), mix(34, 42, u), -16, 5)],
    [24, 26, "box", (b, u) => orbit([0, -0.15, 3.2], mix(13.0, 12.4, u) * punch(b), mix(-10, 6, u), mix(4, 12, u), mix(-3, 2, u))],
    [26, 28, "box", (b, u) => orbit([0, 0.1, 3.2], mix(12.0, 12.8, u) * punch(b), mix(14, -4, u), mix(-22, -8, u), mix(5, -2, u))],
    [28, 30, "quads", (b, u) => orbit([0, 0, 0], mix(19.7, 18.9, u) * punch(b * 2, 0.025), mix(-7, 5, u), mix(4, -2, u), mix(-1.5, 1, u))],
    [30, 32, "all", (b, u) => orbit([0, mix(-0.4, 0, u), 0], mix(17.4, 19.6, u) * punch(b), mix(6, 32, io(u)), mix(0, 14, io(u)), mix(0, 3, u))],
    [32, 33, "xp", (b, u) => orbit([0, 2.6, 0.4], mix(17.4, 16.6, u) * punch(b), mix(-33, -25, u), 16, -3)],
    [33, 34, "xp", (b, u) => orbit([0, 1.4, 0.4], mix(17.4, 16.6, u) * punch(b), mix(33, 25, u), 18, 3)],
    [34, 35, "xp", (b, u) => orbit([0, 0.2, 0.4], mix(17.4, 16.6, u) * punch(b), mix(-33, -25, u), 10, -3)],
    [35, 36, "xp", (b, u) => orbit([0, -1.2, 0.4], mix(17.4, 16.6, u) * punch(b), mix(33, 25, u), -8, 3)],
    [36, 37, "xp", (b, u) => orbit([0, -2.6, 0.4], mix(17.0, 16.2, u) * punch(b), mix(-26, -16, u), -24, -2)],
    [37, 38.5, "xp", (b, u) => orbit([0, 0, 0.3], mix(17.5, 18.4, u) * punch(b), mix(44, 30, u), 12, 3)],
    [38.5, 40, "xp", (b, u) => orbit([0, 0, 0], mix(16.8, 17.7, out3(u)), mix(-12, 0, out3(u)), mix(-8, 0, out3(u)), 0)],
    [40, 48, "drift", (b) => { const [x, y] = eyeOff(b), z = 17.7 - 0.028 * (x * x + y * y); const zoom = in3((b - 47.35) / 0.65), k = ss(0, 5, hypot(x, y)); return { eye: V(x, y, z - zoom * 3.4), at: V(0, 0, mix(0, 5.2, k)), up: Y.clone(), roll: x * 0.004, fov: mix(32, 40, k) }; }],
    [48, 49, "wins", (b, u) => orbit([0, 0.2, 0], mix(18.3, 19.2, u) * punch(b, 0.04), 0, 0)],
    [49, 50, "wins", (b, u) => orbit([-0.4, 1.4, 0.6], mix(11.4, 10.6, u) * punch(b), mix(-46, -38, u), -16, -5)],
    [50, 51, "wins", (b, u) => orbit([0, 0.2, 0], mix(19.3, 18.5, u) * punch(b), mix(13, 7, u), 4, 1)],
    [51, 52, "wins", (b, u) => orbit([0.4, 1.0, 0.6], mix(11.2, 10.4, u) * punch(b), mix(44, 36, u), 26, 5)],
    [52, 53, "wins", (b, u) => orbit([0, 0, 0], mix(18.5, 19.3, u) * punch(b), mix(-10, -5, u), 0, 0)],
    [53, 54, "wins", (b, u) => orbit([0, 1.8, 0.2], mix(8.8, 9.8, u) * punch(b), mix(-30, -40, u), -24, -4)],
    [54, 55, "wins", (b, u) => orbit([0, 0, 0], mix(19.3, 18.5, u) * punch(b), mix(11, 5, u), -3, 0)],
    [55, 56, "wins", (b, u) => orbit([-0.3, -2.4, 0.2], mix(8.8, 8.1, u) * punch(b), mix(34, 26, u), -28, 4)],
    [56, 57, "wins", (b, u) => orbit([0, 0, 0], mix(18.5, 19.4, u) * punch(b), mix(-12, -6, u), 6, -1)],
    [57, 58, "wins", (b, u) => orbit([0, 1.9, 0.2], mix(9.6, 8.6, u) * punch(b), mix(36, 28, u), 18, 4)],
    [58, 60, "prizes", (b, u) => orbit([0, mix(0.6, 0, u), 0], mix(12.6, 17.4, io(u)) * punch(b), mix(-34, -6, io(u)), mix(-16, 0, u), mix(-4, 0, u))],
    [60, 62, "phone", (b, u) => orbit([0, 0, 1.4], mix(16.4, 18.4, out3(u)) * punch(b), mix(-38, 16, io(u)), mix(12, 3, u), mix(-4, 1, u))],
    [62, 64, "phone", (b, u) => orbit([0, 0, 1.4], mix(17.2, 16.4, u) * punch(b), mix(28, -12, io(u)), mix(-8, 4, u), mix(4, -2, u))],
    /* everything again, twice a beat */
    [64, 64.5, "work", (b, u) => orbit([0.2, 1, 0], mix(11, 10.2, u), 32, -20, 6), 16.9], [64.5, 65, "wins", (b, u) => orbit([0, 1.2, 0.4], mix(12, 11, u), -34, 18, -6), 49], [65, 65.5, "box", (b, u) => orbit([0, 0, 3.2], mix(10.4, 9.6, u), 12, 24, 8), 25], [65.5, 66, "xp", (b, u) => orbit([0, 2, 0], mix(11, 10, u), -40, 10, -5), 37.6],
    [66, 66.5, "site", (b, u) => orbit([-0.4, 1.4, 0], mix(9.6, 8.8, u), 30, -22, 5), 10.5], [66.5, 67, "wins", (b, u) => orbit([0, 1.4, 0], mix(12, 11, u), 26, -14, 5), 53], [67, 67.5, "keys", (b, u) => orbit([0, 0, 0], mix(9.6, 8.8, u), -26, -46, -6), 5.6], [67.5, 68, "end", (b, u) => orbit([0, 0, 0], mix(17.6, FRONT, u), 0, 0)],
    [68, 76.5, "end", (b) => { const t = b - 68; return orbit([0, 0, 0], mix(18.5, 21.2, io(t / 4.6)) * (1 - 0.035 * exp(-t * 4)), mix(0, -13, io((t - 0.4) / 3.2)) * (1 - 0.55 * io((t - 3.4) / 4.2)), mix(0, 5, io((t - 0.4) / 3.4)) * (1 - 0.5 * io((t - 3.4) / 4.2)), 0); }],
  ];
  const pose = (b, start = b) => { let k = shots.findIndex(([f, t]) => start >= f - 1e-6 && start < t - 1e-6); if (k < 0) k = shots.length - 1; const [f, t, name, cam, from] = shots[k]; b = clamp(b, f, t - 1e-4); const u = (b - f) / (t - f), sb = from === undefined ? b : from + (b - f);
    for (let i = 0; i < 80; i++) tint(i, null); scene[name](sb); const c = cam(b, u), drop = (x, a) => (b >= x ? a * exp(-(b - x) * 9) : 0); if (name === "drift") frame(16, 18);
    return { ...c, lens: name === "keys" ? 0.07 : 0, name, page: name === "phone" ? 2 : name === "site" || name === "prizes" || (name === "work" && sb < 17) ? 1 : 0, lamps, soft: night ? 0.05 : 0.035, focus: V(0, 0, name === "drift" ? 5 : 1), half: name === "drift" ? 11.5 : name === "phone" ? 9.5 : 8.6, cut: night ? 0.62 : 1.02, bloom: night ? 0.26 : 0.1, flash: drop(8, night ? 0.5 : 0.7) + drop(48, night ? 0.5 : 0.7) + drop(68, night ? 0.4 : 0.6), fade: ss(-0.05, 0.12, b) }; };
  return { pose, shots };
}
