/* The little man: a skeleton whose every pose is a list of angles, and the steps he knows.
   Everything is a function of the beat. He looks along +z, y is up, his left hand is on the +x side; about 1.8 tall. */
const { min, max, abs, PI, sin, cos, floor, sqrt } = Math, D = PI / 180;
export const cl = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, lin = (a, b, x) => cl((x - a) / (b - a)), ss = (a, b, x) => { x = lin(a, b, x); return x * x * (3 - 2 * x); };
export const io = (x) => { x = cl(x); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; }, io5 = (x) => { x = cl(x); return x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2; }, out3 = (x) => 1 - (1 - cl(x)) ** 3, out5 = (x) => 1 - (1 - cl(x)) ** 5, in3 = (x) => cl(x) ** 3;
export const spring = (t, f = 9, d = 5.5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * cos(f * t), pulse = (t, k = 7) => t < 0 ? 0 : Math.exp(-k * t), rnd = (n, s = 0) => { const x = sin(n * 127.1 + s * 311.7) * 43758.5453; return x - floor(x); };

/* ---------- poses ----------
   lean forward, roll to his left, twist of the chest, yaw, nod, turn of the head
   arm: forward, out, elbow. leg: forward, out, knee, ankle (toes down). flat: 1 lays that sole on the floor
   tip: the whole body turned head first about its middle, lift: more height */
const KEYS = ["lean", "roll", "twist", "yaw", "nod", "turn", "aL0", "aL1", "aL2", "aR0", "aR1", "aR2", "lL0", "lL1", "lL2", "lL3", "lR0", "lR1", "lR2", "lR3", "fL", "fR", "tip", "lift"], AT = Object.fromEntries(KEYS.map((k, i) => [k, i]));
export const P = ({ lean = 0, roll = 0, twist = 0, yaw = 0, nod = 0, turn = 0, aL = [8, 10, 20], aR = [8, 10, 20], lL = [0, 5, 0, 0], lR = [0, 5, 0, 0], fL = 0, fR = 0, tip = 0, lift = 0 }) => [lean, roll, twist, yaw, nod, turn, ...aL, ...aR, ...lL.concat(0).slice(0, 4), ...lR.concat(0).slice(0, 4), fL, fR, tip, lift];
export const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), add = (a, o) => { const r = a.slice(); for (const k in o) r[AT[k]] += o[k]; return r; }, set = (a, o) => { const r = a.slice(); for (const k in o) r[AT[k]] = o[k]; return r; };
export const flip = (a) => { const r = a.slice(); for (const k of ["roll", "twist", "yaw", "turn"]) r[AT[k]] = -a[AT[k]]; for (let i = 0; i < 3; i++) { r[6 + i] = a[9 + i]; r[9 + i] = a[6 + i]; } for (let i = 0; i < 4; i++) { r[12 + i] = a[16 + i]; r[16 + i] = a[12 + i]; } r[20] = a[21]; r[21] = a[20]; return r; };

/* 3 by 3, by rows */
const mul = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j])), ap = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
const X = (a) => { const c = cos(a * D), s = sin(a * D); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Y = (a) => { const c = cos(a * D), s = sin(a * D); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Z = (a) => { const c = cos(a * D), s = sin(a * D); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const go = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];
export const BODY = { spine: 0.47, neck: 0.1, head: 0.17, shoulder: 0.175, hip: 0.095, upper: 0.28, fore: 0.27, thigh: 0.45, shin: 0.45, foot: 0.2, heel: 0.075 };

/* joints about the pelvis at 0 */
export function bones(p) {
  const B = BODY, v = (k) => p[AT[k]], base = mul(Y(v("yaw")), X(v("tip"))), R = mul(base, mul(Z(-v("roll") * 0.5), X(v("lean") * 0.3))), Rc = mul(base, mul(mul(Z(-v("roll")), X(v("lean"))), Y(v("twist"))));
  const j = {}; j.P = [0, 0, 0]; j.C = go(j.P, ap(Rc, 0, 1, 0), B.spine); const Rh = mul(Rc, mul(Y(v("turn")), X(v("nod")))); j.N = go(j.C, ap(Rc, 0, 1, 0), B.neck); j.H = go(j.N, ap(Rh, 0, 1, 0.12), B.head); j.up = ap(Rh, 0, 1, 0); j.fw = ap(Rh, 0, 0, 1);
  for (const [s, k] of [[1, "L"], [-1, "R"]]) {
    j["S" + k] = go(j.C, ap(Rc, s, -0.12, 0), B.shoulder); const A = mul(Rc, mul(X(-v(`a${k}0`)), Z(s * v(`a${k}1`)))); j["E" + k] = go(j["S" + k], ap(A, 0, -1, 0), B.upper); const F = mul(A, X(-v(`a${k}2`))); j["W" + k] = go(j["E" + k], ap(F, 0, -1, 0), B.fore); j["F" + k] = go(j["W" + k], ap(F, 0, -1, 0), 0.05);
    j["U" + k] = go(j.P, ap(R, s, -0.35, 0), B.hip); const T = mul(R, mul(X(-v(`l${k}0`)), Z(s * v(`l${k}1`)))); j["K" + k] = go(j["U" + k], ap(T, 0, -1, 0), B.thigh); const L = mul(T, X(v(`l${k}2`))); j["A" + k] = go(j["K" + k], ap(L, 0, -1, 0), B.shin);
    let f = ap(mul(L, X(v(`l${k}3`))), 0, 0, 1); const fl = v("f" + k); if (fl > 0) { const h = ap(base, 0, 0, 1), n = sqrt(h[0] ** 2 + h[2] ** 2) || 1; f = [mix(f[0], h[0] / n, fl), mix(f[1], 0, fl), mix(f[2], h[2] / n, fl)]; const q = sqrt(f[0] ** 2 + f[1] ** 2 + f[2] ** 2) || 1; f = f.map((c) => c / q); }
    j["T" + k] = go(j["A" + k], f, B.foot); }
  return j;
}
export const sole = (p) => { const j = bones(p); return -min(j.AL[1] - BODY.heel, j.TL[1] - 0.05, j.AR[1] - BODY.heel, j.TR[1] - 0.05); };   /* how high the pelvis stands over the floor */
/* joints of a man whose pelvis is at x, y, z */
export const place = (p, x, y, z, s = 1) => { const j = bones(p), o = {}; const l = p[AT.lift]; for (const k in j) o[k] = k === "up" || k === "fw" ? j[k] : [x + j[k][0] * s, y + (j[k][1] + l) * s, z + j[k][2] * s]; o.s = s; return o; };

/* ---------- steps ---------- */
export const STAND = P({ aL: [4, 9, 14], aR: [4, 9, 14], lL: [2, 5, 4], lR: [2, 5, 4], fL: 1, fR: 1 });
export const SQUAT = P({ lean: 42, nod: -25, aL: [-52, 16, 18], aR: [-52, 16, 18], lL: [72, 10, 96], lR: [72, 10, 96], fL: 1, fR: 1 });
const FR = P({ lean: -14, twist: 14, nod: 8, aL: [62, 16, 70], aR: [-50, 22, 62], lL: [4, 3, 18], lR: [84, 2, 4, 28], fL: 1 }), FL = flip(FR);           /* kicks in front */
const HR = P({ lean: -24, twist: 18, nod: 14, aL: [95, 24, 40], aR: [-62, 26, 40], lL: [0, 2, 14], lR: [116, 2, 2, 34], fL: 1 }), HL = flip(HR);         /* and high */
const BR = P({ lean: 34, twist: -12, nod: -24, aL: [-44, 24, 58], aR: [74, 18, 74], lL: [14, 3, 26], lR: [-46, 4, 42, 34], fL: 1 }), BL = flip(BR);       /* and behind */
const KR = P({ lean: 6, twist: 16, aL: [80, 14, 98], aR: [-46, 18, 88], lL: [6, 3, 16], lR: [102, 4, 112, 24], fL: 1 }), KL = flip(KR);                   /* a knee comes up */
const SR = P({ lean: 2, roll: -26, nod: 0, aL: [4, 104, 14], aR: [6, 66, 40], lL: [2, 2, 14], lR: [10, 72, 4, 30], fL: 1 }), SL = flip(SR);                /* a kick to the side */
const X1 = P({ lean: 4, nod: -8, aL: [8, 142, 8], aR: [8, 142, 8], lL: [6, 33, 12], lR: [6, 33, 12], fL: 0.8, fR: 0.8 });                                     /* wide */
const X0 = P({ lean: 16, nod: -6, aL: [42, -18, 74], aR: [42, -18, 74], lL: [16, -15, 24], lR: [-6, -13, 26], fL: 0.8, fR: 0.8 });                              /* crossed */
const ST = P({ lean: 30, nod: -16, aL: [-34, 34, 30], aR: [-34, 34, 30], lL: [54, 17, 74], lR: [54, 17, 74], fL: 1, fR: 1 });                                    /* both feet, hard */
const UP = P({ lean: -8, nod: -18, aL: [174, 12, 4], aR: [174, 12, 4], lL: [4, 7, 8], lR: [4, 7, 8], fL: 1, fR: 1 });                                             /* arms up */
export const HERO = P({ lean: 46, nod: -30, twist: 12, aL: [70, 4, 6], aR: [-66, 36, 12], lL: [96, 14, 118], lR: [-4, 10, 92, 60], fL: 1 });          /* one knee, one hand */
const T1 = P({ lean: 0, nod: -10, aL: [2, 93, 4], aR: [2, 93, 4], lL: [4, 30, 10], lR: [4, 30, 10], fL: 0.8, fR: 0.8 }), T2 = P({ lean: 12, nod: 6, twist: 20, aL: [92, -8, 6], aR: [92, -8, 6], lL: [4, 3, 16], lR: [80, 2, 4, 28], fL: 1 });          /* seen from above */
export const STEP = { hero: HERO, open: T1, close: T2,  squat: SQUAT,  fR: FR, fL: FL, hR: HR, hL: HL, bR: BR, bL: BL, kR: KR, kL: KL, sR: SR, sL: SL, wide: X1, cross: X0, stomp: ST, up: UP, stand: STAND };
const kicks = (n) => (/R$/.test(n) ? "R" : /L$/.test(n) ? "L" : "");
/* between two steps he is in the air with the next leg drawn up */
const tuck = (a, b, n) => { const m = blend(a, b, 0.5), k = kicks(n), o = { lift: 0, fL: 0, fR: 0 }; for (const s of ["L", "R"]) { const lead = k === s; o[`l${s}0`] = lead ? (n[0] === "b" ? 8 : 62) : 20; o[`l${s}2`] = lead ? 98 : 42; o[`l${s}1`] = 6; o[`l${s}3`] = 32; } return set(m, o); };
/* a dance: [name, turn in degrees while jumping there, height of the jump] for every beat, from beat `from` on */
export const dance = (b, list, { from = 0, high = 0.2, slack = 0.26 } = {}) => {
  const q = max(0, b - from), k = floor(q), t = q - k, get = (i) => { const m = list[((i % list.length) + list.length) % list.length]; return typeof m === "string" ? [m, 0, high] : [m[0], m[1] ?? 0, m[2] ?? high]; };
  let yaw = 0; for (let i = 1; i <= k; i++) yaw += get(i)[1]; const [n0] = get(k), [n1, turn, h] = get(k + 1), A = STEP[n0], B = STEP[n1], M = tuck(A, B, n1);
  const pose = (u) => { let p = blend(blend(A, M, ss(slack * 0.8, 0.6, u)), B, in3(lin(0.5, 0.97, u)) * 0.4 + ss(0.55, 0.985, u) * 0.6); const c = sin(PI * lin(0, slack, u)), kick = pulse(u * 6, 1) * sin(min(PI, u * 14)); const o = { lL0: 0, lR0: 0, lL2: 0, lR2: 0 }, lead = kicks(n0);
    for (const s of ["L", "R"]) if (lead !== s) { o[`l${s}0`] += 15 * c; o[`l${s}2`] += 30 * c; } if (lead) o[`l${lead}0`] += (n0[0] === "b" ? -14 : 12) * kick; o.lean = 7 * c; return add(p, o); };
  const p = pose(t), y = t < slack ? sole(p) : (() => { const s = (t - slack) / (1 - slack); return mix(sole(pose(slack)), sole(B), s) + 4 * h * s * (1 - s); })(); return { p: add(p, { yaw: yaw + turn * ss(slack, 0.96, t) }), y, air: t < slack ? 0 : sin(PI * lin(slack, 1, t)) };
};
/* walking and running: f counts pairs of steps, r is 0 for a walk and 1 for a run */
export const stride = (f, r = 1) => { const leg = (h) => { const a = h * 2 * PI; return [mix(24, 48, r) * cos(a) + mix(2, 14, r), 3, max(4, mix(8, 22, r) + mix(34, 66, r) * max(0, -sin(a - 0.35)) ** 1.3 + mix(10, 14, r) * max(0, sin(a + 0.2))), mix(4, 22, r) * max(0, -sin(a))]; }; const s = 2 * PI * f, c = cos(s);
  return P({ lean: mix(3, 17, r), twist: 13 * c, nod: -6 * r, aL: [mix(-22, -52, r) * c + 4, 8, mix(18, 88, r)], aR: [mix(22, 52, r) * c + 4, 8, mix(18, 88, r)], lL: leg(f), lR: leg(f + 0.5) }); };
export const run = (f, r = 1) => { const p = stride(f, r), u = (f * 2) % 1; return { p, y: mix(sole(p), 0.86 + 0.07 * sin(2 * PI * (u - 0.12)), 0.55 * r) }; };
/* other things he does */
export const LEAP = P({ lean: 6, nod: -14, twist: 10, aL: [128, 40, 12], aR: [-58, 52, 10], lL: [-62, 6, 12, 40], lR: [86, 6, 6, 36] });          /* over a wide gap */
export const BALL = P({ lean: 64, nod: 34, aL: [74, 8, 88], aR: [74, 8, 88], lL: [128, 6, 138, 20], lR: [128, 6, 138, 20] });
export const SURF = P({ lean: 30, twist: -26, nod: -12, turn: -38, aL: [18, 96, 14], aR: [22, 84, 22], lL: [52, 33, 74], lR: [44, 30, 62], fL: 1, fR: 1 });
export const THINK = P({ lean: 10, nod: 16, aL: [64, -26, 92], aR: [56, 4, 138], lL: [2, 6, 4], lR: [4, 6, 4], fL: 1, fR: 1 });
export const SIT = P({ lean: -6, nod: 6, aL: [-26, 20, 6], aR: [-26, 20, 6], lL: [84, 6, 84], lR: [84, 6, 84] });
export const SLIDE = P({ lean: -34, nod: 26, aL: [152, 40, 10], aR: [-44, 40, 14], lL: [58, 8, 142, 40], lR: [70, 6, 8, 10] });
export const REACH = P({ lean: 26, nod: -34, aL: [118, 30, 8], aR: [118, 30, 8], lL: [34, 14, 88, 30], lR: [-8, 14, 70, 30] });
