/* Three agents build a portfolio. b is the beat; a frame belongs to the shot in which it starts. */
import { projects, profile } from "../../src/data.js";
import * as K from "./kit.js"; import gait from "./gait.js";
const { W, H, INK, PAPER, g, C, cl, mix, lin, io, io3, out3, out5, outE, spring, pulse, rnd, screen, world, cam, at, keep, fade, about, box, line, disc, lift, wide, fit, type, lines, pic, cover, look, ground, sel, pill, guide, pointer, ring, path, lean } = K;
const { min, max, abs, PI, sin, cos, floor, round, hypot } = Math; const pad = (n) => String(n).padStart(3, "0");
const RED = "#ff4f7b"; const who = (n) => look.who[n];

/* ---------- the three drawings, alive ---------- */
const plate = { reason: [120, [0, 90, 1080, 1560]], perceive: [120, [0, 130, 1080, 1500]], act: [147, [0, 560, 1080, 1360]] };
const drawing = (name, f, x, y, w, h, o = {}) => { const [n, crop] = plate[name]; if (name === "act") { g.fillStyle = "#7bd99b"; g.fillRect(x, y, w, h); } cover(`video/public/plates/${name}/${pad(round(cl(f, 0, n - 1)))}.webp`, x, y, w, h, { crop, ...o }); };
const banner = (x, y, w, h, b) => cover(`video/public/film/${pad(1 + (floor(b * 15) % 120))}.jpg`, x, y, w, h);

/* ---------- the prompt ---------- */
const ASK = "Build my portfolio.";
const caretOn = (b) => (b * 2) % 1 < 0.62;
const prompt = (b) => {
  const n = round(cl((b + 0.32) / 3.0) * ASK.length), sent = out5((b - 4) / 0.5), px = 182, x = 78, y1 = 560, y2 = y1 + px * 0.98;
  screen(); fade(1 - lin(0, 0.35, b - 4), () => { const dy = -90 * sent;
    keep(() => { g.translate(0, dy); cover("public/art/nitin.webp", x, 262, 92, 92, { r: 46, k: 1.75, fx: 0.78, fy: 0.98 }); type("Nitin", x + 114, 323, 46, look.text, { w: 600 });
      const s = ASK.slice(0, n), l1 = s.slice(0, 8), l2 = s.slice(9); type(l1, x - 8, y1, px, look.text, { w: 600, ls: -0.055 }); type(l2.replace(".", ""), x - 8, y2, px, look.text, { w: 600, ls: -0.055 });
      const L = n > 9 ? l2.replace(".", "") : l1, cx = x - 8 + wide(L || " ", px, 600, -0.055) * (L ? 1 : 0) + (n >= 19 ? 62 : 14); if (n < 19 || caretOn(b)) box(cx, (n > 9 ? y2 : y1) - px * 0.76, 11, px * 0.98, 5, K.look.sel); });
    /* the button that sends it */
    const d = pulse(b - 4, 9) * (b >= 4 ? 1 : 0), r = 66 * spring(b - 1, 10, 6) * (1 - 0.14 * d); disc(846, 1100, r, n >= 19 ? look.text : look.night ? "#2a2731" : "#d3cfc9"); g.strokeStyle = look.ground; g.lineWidth = 10; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(846, 1100 + r * 0.4); g.lineTo(846, 1100 - r * 0.4); g.moveTo(846 - r * 0.36, 1100 - r * 0.06); g.lineTo(846, 1100 - r * 0.42); g.lineTo(846 + r * 0.36, 1100 - r * 0.06); g.stroke(); });
  /* the full stop thinks, and becomes three */
  if (n >= 19) { const px0 = x - 8 + wide("portfolio", px, 600, -0.055) + 22, py0 = y2 - 17, t = io3((b - 4.02) / 0.4); ["Reason", "Perceive", "Act"].forEach((w, i) => { const u = out5((b - 4.3 - i * 0.05) / 0.35); if (i && b < 4.3) return; const hop = b > 4.35 ? abs(sin((b - 4.35 - i * 0.12) * PI * 1.9)) * 46 * lin(4.35, 4.6, b) : 0; const X = mix(px0, 540 + (i - 1) * 120 * u, i ? 1 : t), Y = mix(py0, 675, i ? 1 : t) - hop, c = b < 4.02 ? look.text : who(w)[0]; disc(X, Y, mix(17, 36, t), c); }); }
};

/* ---------- three agents introduce themselves, then share the picture ---------- */
const NAMES = ["Reason", "Perceive", "Act"], ART = ["reason", "perceive", "act"];
const frameOf = (i, t) => [10 + t * 62, t * 34, 14 + t * 34][i];
const tagBig = (n, x, y, s, t, c, ink) => { screen(); g.translate(x, y); g.rotate(-0.05 * (1 - out5(t / 0.5)) * 3); const k = s * mix(0.6, 1, spring(t, 11, 6)); g.scale(k, k); lift(26, 12, 0.35, () => { g.fillStyle = c; g.fill(BIG); }); const w = wide(n, 150, 600, -0.05); g.translate(118, 172); lift(30, 14, 0.32, () => box(0, 0, w + 104, 214, [22, 107, 107, 107], c)); type(n, 48, 158, 150, ink, { w: 600, ls: -0.05 }); screen(); };
const BIG = new Path2D("M0 0 L170 68 Q187 76 170 85 L102 109 Q94 112 91 120 L65 187 Q55 203 47 187 L-7 13 Q-10 -4 0 0 Z");
const trio = (b, x, y, w, h, cut) => { /* the picture is x..w; who has how much of it */
  const e = (t) => io((b - t + 0.16) / 0.32), A = e(6), B = e(7), D = io((b - 7.5 + 0.12) / 0.34);
  const s1 = mix(mix(1, 0, A), 1 / 3, D), s2 = mix(mix(1, 0, B), 2 / 3, D), n = out5((b - 4.86) / 0.3);
  const X = [0, s1, max(s1, s2), 1].map((v) => x + v * w);
  for (let i = 0; i < 3; i++) { const a = X[i], z = X[i + 1]; if (z - a < 1) continue; keep(() => { g.beginPath(); if (b < 5.2 && n < 1) g.arc(420, 675, n * 1200, 0, 7); else g.rect(a, y, z - a, h); g.clip(); const t = b - 5 - i, wide3 = max(z - a, w * 0.001), pan = i === 1 ? mix(0.5, 0.5, D) : 0.5; const ww = max(wide3, mix(w, w / 3, D)); drawing(ART[i], frameOf(i, max(0, t)), a + (i === 0 ? (z - a - ww) : 0), y, ww, h, { fx: [0.5, 0.52, 0.55][i], fy: [0.35, 0.5, 0.6][i], k: mix(1.12, 1, out3(t)) }); }); }
  for (let i = 1; i < 3; i++) if (X[i] > x + 2 && X[i] < x + w - 2) { g.fillStyle = "#08070a"; g.fillRect(X[i] - 3, y, 6, h); }
};
const intro = (b) => {
  g.fillStyle = look.ground; screen(); g.fillRect(0, 0, W, H); if (b < 5.2) { C.z = 1; C.x = 540; C.y = 675; C.r = 0; ground(); prompt(b); screen(); } K.rush.d = b > 4.8 ? 150 * max(...[5, 5.95, 6.95, 7.5].map((q) => cl(1.4 - abs(b - q) / 0.2))) : 0;
  if (b > 4.86) trio(b, 0, 0, W, H);
  NAMES.forEach((n, i) => { const t = b - 5 - i, off = io((b - (i === 2 ? 7.44 : 5.84 + i)) / 0.3); if (t < 0 || off >= 1) return; const w = wide(n, 150, 600, -0.05) + 104 + 118; const e = out5(t / 0.45), x = mix([1300, -900, 1200][i], (W - w) / 2 + 6, e) - (i === 2 ? 0 : 1300 * off), y = mix([1500, 900, -300][i], [905, 925, 150][i], e) - (i === 2 ? 700 * off : 0); tagBig(n, x + sin(b * 2.1) * 6, y + cos(b * 1.7) * 6, 1, t, INK, ["#b7a6f6", "#efe7d3", "#7bd99b"][i]); });
  if (b < 5 && b > 2.9) { cam(540, 675, 1); const P = (q) => path(q, [[0, 1180, 1500], [3.75, 860, 1114, 0.8]]); const [x, y] = P(b); pointer("Nitin", x, y + 700 * io((b - 4.3) / 0.6), { r: lean(P, b), down: pulse(b - 4, 8) * (b >= 4) }); ring(860, 1114, (b - 4) / 0.6, look.text); }
};

/* ---------- the page they build, at the size the site has on a tablet ---------- */
const PW = 840, BAN = [24, 64, 792, 255.8]; const dimC = "#b0abb5";
const badge = (x, y, s) => { const k = s / 24; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = "#6fdb98"; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, r = i % 2 ? 10.2 : 12; g[i ? "lineTo" : "moveTo"](12 + r * cos(a), 12 + r * sin(a)); } g.closePath(); g.fill(); g.strokeStyle = "#08070a"; g.lineWidth = 2.4; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(7.6, 12.4); g.lineTo(10.8, 15.4); g.lineTo(16.4, 9); g.stroke(); g.restore(); };
const NAME = "Nitin Mishra", NPX = fit(NAME, 740, 600, -0.045);
/* when each piece is let go */
const T = { frame: 8.0, avatar: 9, name: [9.5, 10.75], badge: 11, small: 12, role: 12.33, live: 12.66, bio: 13, mail: 13.33, links: 13.66, nav: 14 };
const drop = (b, t, x, y, w, h, f, from = [0, 60]) => { const u = b - t + 0.3; if (u <= 0) return; const e = out5(u / 0.3), q = b - t, s = q < 0 ? 1.06 : 1 + 0.05 * pulse(q, 9) * cos(q * 16); about(x + w / 2, y + h / 2, { s, dx: from[0] * (1 - e), dy: from[1] * (1 - e), r: (1 - e) * 0.08 * Math.sign(from[0] || 1) }, () => fade(lin(0, 0.12, u), f)); };
const hero = (b) => {
  if (b >= T.nav - 0.3) drop(b, T.nav, 24, 0, 792, 64, () => { type("Nitin", 24, 49, 20, PAPER, { w: 600, ls: -0.04 }); [["Projects", 97], ["Experience", 173], ["Achievements", 268]].forEach(([s, x]) => type(s, x, 47, 14, dimC, { w: 400, ls: 0 })); box(706.4, 23, 109.6, 38, 9, PAPER); type("Get in touch", 761, 47, 14, "#000", { a: "center", ls: 0 }); }, [0, -70]);
  if (b >= 8.3) banner(...BAN, b);
  drop(b, T.avatar, 42, 275.8, 112, 112, () => { box(36, 269.8, 124, 124, 16, "#08070a"); cover("public/art/nitin.webp", 42, 275.8, 112, 112, { r: 12 }); }, [-160, 260]);
  if (b > T.name[0] - 0.05) { const n = round(lin(...T.name, b) * NAME.length), t = io((b - T.small + 0.12) / 0.34), px = mix(NPX, 30, t), x = mix(46, 181, t), y = mix(590, 365.3, t), s = NAME.slice(0, n); type(s, x, y, px, PAPER, { w: 600 - 80 * t, ls: -0.045 }); const w = wide(s || " ", px, 600 - 80 * t, -0.045); if (b < T.badge && b < T.name[1] + 0.2) box(x + w + px * 0.05, y - px * 0.74, px * 0.05, px * 0.92, 2, "#b7a6f6"); if (b > T.badge - 0.02) { const q = spring(b - T.badge, 11, 6), S = px * 0.62 * q; badge(x + w + px * 0.36 - S / 2 + mix(-px * 0.42, 0, t), mix(y - px * 1.32, y - px * 0.36, t) - S / 2, S); } }
  drop(b, T.role, 181, 378, 300, 22, () => type(profile.role, 181, 395, 14.5, PAPER, { w: 400, ls: 0 }), [240, 0]);
  drop(b, T.live, 181, 405, 220, 22, () => { const k = 1 + 0.6 * abs(sin(b * PI)); fade(0.35, () => disc(186, 416, 4.5 * k + 2, "#6fdb98")); disc(186, 416, 4.4, "#6fdb98"); type(profile.available, 198, 421, 14, dimC, { w: 400, ls: 0 }); }, [240, 0]);
  drop(b, T.bio, 24, 445, 500, 87, () => { type("Products and models shipped end to end.", 24, 460.7, 14, PAPER, { w: 500, ls: 0 }); ["Designing AI systems that can reason, perceive, and act.", "Specializing in multimodal AI, LLM fine-tuning, MCP servers, and", "production-grade agentic architectures."].forEach((s, i) => type(s, 24, 482.4 + i * 21.7, 14, dimC, { w: 400, ls: 0 })); }, [-300, 0]);
  const press = b > 15 ? pulse(b - 15.5, 7) * (b >= 15.5) : 0;
  drop(b, T.mail, 24, 545, 255, 42, () => { about(68, 567, { s: 1 - 0.09 * press }, () => { box(24, 545.7, 88.9, 42, 9, PAPER); type("My work", 68.4, 571.6, 14, "#000", { a: "center", ls: 0 }); }); box(120.9, 545.7, 158, 42, 9, "#17151d"); line(120.9, 545.7, 158, 42, 9, "rgba(255,255,255,.12)", 1); keep(() => { g.translate(140, 557); g.strokeStyle = PAPER; g.lineWidth = 1.5; g.lineJoin = "round"; g.beginPath(); g.moveTo(18, 1); g.lineTo(8.5, 10.5); g.moveTo(18, 1); g.lineTo(12, 18); g.lineTo(8.5, 10.5); g.lineTo(1, 7); g.closePath(); g.stroke(); }); type("Send an email", 166, 571.4, 13, PAPER, { ls: -0.02 }); }, [0, 130]);
  drop(b, T.links, 24, 596, 340, 36, () => { let x = 24; for (const s of ["GitHub", "LinkedIn", "Twitter", "Résumé"]) { type(s, x, 618.6, 14, dimC, { w: 400, ls: 0 }); x += wide(s, 14, 400, 0) + 30; } }, [0, 130]);
};
/* the shelf */
const SP = [[24, 822.5, 29.5, 266.3], [55.4, 835.8, 26.4, 253], [83.8, 827.8, 31, 261], [116.7, 843.8, 27.2, 245], [168, 830.5, 29.5, 258.3], [199.5, 822.5, 26.4, 266.3], [249.9, 838.4, 27.9, 250.3], [279.8, 825.1, 31, 263.7], [334.9, 833.1, 26.4, 255.7], [363.2, 822.5, 29.5, 266.3], [394.7, 841.1, 27.9, 247.7], [424.7, 827.8, 28.7, 261]];
const ORDER = ["Context Labs", "Access Labs", "Logorhythms", "LedgerFlow", "Affordly", "Ghat Watch", "BackendFoundry", "MotionFoundry", "PyDev", "DiffuMint", "AtmoPredict", "SonicPersona"].map((n) => projects.find((p) => p.name === n));
const HUE = ["#b7a6f6", "#5a45b8", "#d9cffd", "#8d78e0", "#e9e0c9", "#a88d5c", "#7fe79f", "#1f6b45", "#9cc7ff", "#2b57ad", "#d4e6ff", "#5f95e6"], LIGHT = [1, 7, 9];
const inkOn = (i) => LIGHT.includes(i) ? PAPER : INK;
const spine = (i, x, y, w, h) => { const c = HUE[i]; box(x, y, w, h, [3, 3, 1, 1], c); const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, "rgba(0,0,0,.28)"); q.addColorStop(0.14, "rgba(255,255,255,.16)"); q.addColorStop(0.5, "rgba(255,255,255,0)"); q.addColorStop(1, "rgba(0,0,0,.3)"); box(x, y, w, h, [3, 3, 1, 1], q); g.fillStyle = LIGHT.includes(i) ? "rgba(255,255,255,.4)" : "rgba(20,14,30,.35)"; g.fillRect(x, y + h * 0.06, w, 1); g.fillRect(x, y + h * 0.84, w, 1); g.save(); g.translate(x + w / 2 - w * 0.17, y + h * 0.1); g.rotate(PI / 2); type(ORDER[i].name, 0, 0, w * 0.49, inkOn(i), { w: 600, ls: -0.005 }); g.restore(); disc(x + w / 2, y + h * 0.92, w * 0.17, inkOn(i)); };
/* the shelf fills the width here: on the real one an open book takes the room */
const SK = 792 / (453.4 - 24), shelfX = (x) => 24 + (x - 24) * SK;
const shelf = (b) => { drop(b, 16, 24, 680, 300, 60, () => { type("Projects", 24, 706, 28, PAPER, { w: 500, ls: -0.035 }); type("From agent platforms to fine-tuned models.", 24, 733, 14, dimC, { w: 400, ls: 0 }); }, [0, 90]); if (b < 15.9) return;
  const base = 1235; g.fillStyle = "#1a1820"; g.fillRect(12, base, 816, 6);
  SP.forEach(([x, , w, h], i) => { const t = b - (16.12 + i * 0.145); if (t < -0.3) return; const q = cl((t + 0.3) / 0.3), fall = (1 - q * q) * -760, u = max(0, t), hop = u > 0 ? -26 * abs(sin(u * 9)) * Math.exp(-5.2 * u) : 0, ww = w * SK, hh = h * SK, sq = 1 - 0.09 * pulse(u, 12) * (t > 0); keep(() => { about(shelfX(x) + ww / 2, base, { sx: 2 - sq, sy: sq, dy: fall + hop, r: (1 - q) * (rnd(i) - 0.5) * 0.5 + (u > 0 ? 0.05 * (rnd(i, 2) - 0.5) * Math.exp(-4 * u) * sin(u * 14) : 0) }, () => spine(i, shelfX(x), base - hh, ww, hh)); }); }); };
const sheet = (h) => { g.fillStyle = look.page; g.fillRect(0, 0, PW, h); if (look.night) { g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 1.5 / C.z; g.strokeRect(0, 0, PW, h); } };
const label = (s, x, y, c = look.dim) => type(s, x, y - 14 / C.z, 30 / C.z, c, { w: 600, ls: -0.01 });

const building = (b) => {
  const go = io((b - 15.72) / 0.44), bump = 1 + 0.022 * [9, 11, 12, 13, 14].reduce((a, q) => a + (b >= q ? pulse(b - q, 8) : 0), 0);
  const [cx, cy, z, r] = K.fly(b, [[8, 420, 380, 1.62], [8.55, 420, 345, 1.22, 0.55], [9.02, 215, 330, 2.3, 0.34, -0.03], [9.9, 300, 420, 1.75, 0.8, 0], [10.9, 432, 505, 1.3, 0.95], [12.04, 330, 380, 2.35, 0.34, 0.02], [13.02, 236, 480, 2.2, 0.4, 0], [13.95, 420, 330, 1.2, 0.36], [15.3, 222, 500, 2.24, 0.8], [16.12, 420, 965, 1.18, 0.4]]); const s = z * bump * (1 + 0.025 * lin(14, 14.6, b) * (1 - go));
  cam(cx, cy, s, r); ground(); const ph = mix(660, 1290, go), open = out5((b - 8) / 0.55); K.rush.d = b < 8.35 ? 60 : b > 15.9 ? 100 : 0;
  g.save(); g.translate(420, 330); g.scale(mix(0.3, 1, open), mix(0.3, 1, open)); g.translate(-420, -330); sheet(ph); g.restore(); label("nitin.vision", 0, 0, look.dim);
  hero(b); if (b > 15.7) shelf(b);
  /* the three pictures fly from the whole screen into the head of the page */
  if (b < 8.42) { const t = out5((b - 8) / 0.4), [x0, y0] = at(BAN[0], BAN[1]), [x1, y1] = at(BAN[0] + BAN[2], BAN[1] + BAN[3]); screen(); fade(1 - lin(8.3, 8.42, b), () => trio(max(8, b), mix(0, x0, t), mix(0, y0, t), mix(W, x1 - x0, t), mix(H, y1 - y0, t))); world(); }
  sel(0, 0, 840, ph, who("Act")[0], { a: lin(8.1, 8.3, b) * (1 - lin(8.95, 9.1, b)), label: `${round(840 * mix(0.3, 1, open))} × ${round(660 * mix(0.3, 1, open))}` });
  /* what is held, and the lines it lines up with */
  const held = (t, x, y, w, h, c, lab) => { const a = lin(t - 0.28, t - 0.1, b) * (1 - lin(t + 0.3, t + 0.42, b)); sel(x, y, w, h, c, { a, label: lab }); };
  held(T.avatar, 36, 269.8, 124, 124, who("Perceive")[0], "112 × 112"); guide(24, 200, 24, 640, lin(8.95, 9.02, b) * (1 - lin(9.3, 9.5, b)));
  if (b > T.name[0] - 0.1 && b < T.small + 0.45) { const t = io((b - T.small + 0.12) / 0.34); sel(mix(38, 176, t), mix(490, 336, t), mix(764, 176, t), mix(130, 40, t), who("Reason")[0], { a: lin(T.name[0] - 0.1, T.name[0], b) * (1 - lin(T.small + 0.3, T.small + 0.45, b)), label: `Albert Sans ${round(mix(NPX, 30, t))}` }); }
  held(T.role, 176, 376, 300, 27, who("Perceive")[0], ""); held(T.live, 176, 404, 224, 25, who("Act")[0], ""); held(T.bio, 18, 441, 444, 94, who("Reason")[0], "Auto layout"); held(T.mail, 18, 540, 267, 53, who("Act")[0], ""); held(T.links, 18, 596, 330, 36, who("Perceive")[0], "");
  guide(24, 0, 24, 660, lin(12.95, 13.02, b) * (1 - lin(13.5, 13.7, b))); guide(181, 250, 181, 440, lin(12.3, 12.36, b) * (1 - lin(12.9, 13.05, b)));
  /* hands */
  const R = (q) => path(q, [[8, 130, 250], [8.6, 300, 470, 0.5], [9.5, 40, 505, 0.6], [10.75, 806, 520, 1.25], [11.9, 806, 622, 0.6], [12.12, 354, 378, 0.34], [13, 464, 500, 0.6], [13.9, 560, 400, 0.6], [15.2, 640, 700, 0.9], [16.2, 300, 900, 0.5]]), P = (q) => path(q, [[8, 420, 200], [8.55, 210, 480, 0.4], [9, 98, 330, 0.36], [9.9, -40, 420, 0.7], [11, 730, 460, 0.6], [12.33, 330, 390, 0.6], [13.66, 170, 614, 0.6], [14.6, 420, 720, 0.7], [16.2, 560, 860, 0.5]]), A = (q) => path(q, [[8, 700, 300], [8.42, 840, 660, 0.4], [9.6, 700, 740, 0.7], [11.6, 520, 690, 0.8], [12.66, 390, 418, 0.6], [13.33, 262, 570, 0.4], [14, 640, 44, 0.45], [14.9, 700, 180, 0.8], [16.2, 760, 800, 0.5]]);
  const hand = (n, f, hits) => { const [x, y] = f(b); for (const q of hits) ring(...f(q), (b - q) / 0.55, who(n)[0]); pointer(n, x, y, { r: lean(f, b), down: hits.reduce((a, q) => a + (b >= q ? pulse(b - q, 9) : 0), 0), a: lin(8.02, 8.2, b), s: mix(1.35, 1, lin(8, 8.6, b)) }); };
  hand("Act", A, [8.5, 12.66, 13.33, 14]); hand("Perceive", P, [9, 11, 12.33, 13.66]); hand("Reason", R, [9.5, 12, 13]);
  if (b > 14.4) { const N = (q) => path(q, [[14.4, 620, 900], [15.3, 92, 575, 0.8], [16.1, 92, 640, 0.4], [16.9, 500, 1500, 0.8]]); const [x, y] = N(b); ring(92, 575, (b - 15.5) / 0.55, "#fff"); pointer("Nitin", x, y, { r: lean(N, b), down: b >= 15.5 ? pulse(b - 15.5, 8) : 0 }); }
};
/* ---------- twelve boards, one to a beat ---------- */
const col = (i) => (floor(i / 3) % 2 ? 2 - (i % 3) : i % 3), BX = (i) => [1300 + col(i) * 1240, -1327 + floor(i / 3) * 1530];
const shot = (i) => `public/projects/${ORDER[i].img.split("/").pop()}`;
const win = (i, x, y, w, r = 26, k = 1) => { const p = pic(shot(i)); const h = p ? (w * p.height) / p.width : w * 0.506; lift(70, 34, 0.34, () => box(x, y, w, h + 46, r, "#fff")); keep(() => { box(x, y, w, h + 46, r); g.clip(); g.fillStyle = "#1a1820"; g.fillRect(x, y, w, 46); ["#ff6159", "#ffbd2e", "#28c93f"].forEach((c, j) => disc(x + 30 + j * 26, y + 23, 8, c)); cover(shot(i), x, y + 46, w, h, { k }); }); return h + 46; };
/* [how the name is set, where the picture stands, who carries it, from where] */
const LAY = [["top", 0], ["bottom", 1], ["tilt", 2], ["top", 1], ["bottom", 2], ["stack", 0], ["top", 2], ["tilt", 0], ["bottom", 0], ["stack", 1], ["top", 1], ["tilt", 2]];
const board = (i, b, quiet = 0) => { const [x, y] = BX(i), t = b - (18 + i), p = ORDER[i], [kind, h] = LAY[i], c = HUE[i], ink = inkOn(i), n = NAMES[h];
  if (t < -0.9) return; keep(() => { box(x, y, W, H, 0, c); g.beginPath(); g.rect(x, y, W, H); g.clip();
    const two = p.name.includes(" "), words = two ? p.name.split(" ") : [p.name], e = quiet ? 1 : out5((t + 0.14) / 0.36), u = quiet ? 1 : io3((t + 0.1) / 0.5), drift = quiet ? 0 : cl(t, 0, 1.2) * -16;
    const N = fit(words.reduce((a, q) => (wide(q, 100, 600, -0.05) > wide(a, 100, 600, -0.05) ? q : a)), two ? 900 : 952, 600, -0.05), px = min(N, two ? (kind === "bottom" ? 268 : 330) : 300); const from = [[1100, 260], [-1100, 300], [300, 1300]][h];
    const names = (top, dir = 1) => words.forEach((q, j) => keep(() => { const yy = top + px * (0.76 + j * 0.86); g.beginPath(); g.rect(x, yy - px * 0.86, W, px * 1.16); g.clip(); type(q, x + 58, yy + px * 1.2 * (1 - e) * dir, px, ink, { w: 600, ls: -0.05 }); })), nh = px * (0.76 + (words.length - 1) * 0.86);
    const say = (yy) => fade(quiet || lin(0.1, 0.35, t), () => lines(p.line, 900, 42, 500).slice(0, 3).forEach((s, j) => type(s, x + 64, yy + j * 52, 42, ink, { w: 500, ls: -0.015 }))), carry = (f) => about(x + W / 2, y + H / 2, { dx: from[0] * (1 - u), dy: from[1] * (1 - u) + drift, r: (1 - u) * [0.2, -0.2, 0.1][h], s: mix(1.08, 1, u) }, f);
    if (kind === "top") { names(y + 78); say(y + 78 + nh + 92); carry(() => win(i, x + 64, y + 78 + nh + 92 + 130, two ? 1180 : 1330)); }
    if (kind === "bottom") { carry(() => win(i, two ? x - 90 : x - 250, y + 64, two ? 1070 : 1270)); const l = lines(p.line, 900, 42, 500).length; names(y + H - 92 - l * 52 - nh + 6); say(y + H - 60 - (l - 1) * 52); }
    if (kind === "tilt") { names(y + 78); carry(() => about(x + 540, y + 860, { r: -0.1 }, () => win(i, x - 30, y + 560, 1250))); keep(() => { box(x, y + H - 172, W, 172, 0, c); }); say(y + H - 172 + (lines(p.line, 900, 42, 500).length > 1 ? 66 : 96)); }
    if (kind === "stack") { for (let j = 0; j < 7; j++) fade(j === 0 ? 1 : 0.9 - j * 0.13, () => { const px2 = fit(p.name, 960, 600, -0.05), step = px2 * 0.84 * (quiet || out5((t + 0.1 - j * 0.03) / 0.4)); type(p.name, x + 56, y + 60 + px2 * 0.76 + step * j, px2, ink, { w: 600, ls: -0.05 }); }); carry(() => win(i, x + 64, y + 470, 952)); keep(() => box(x, y + H - 210, W, 210, 0, c)); say(y + H - 130); }
  }); };
const camB = (b) => { let x, y; const i = cl(floor(b - 18), 0, 11), f = b - 18 - i; const [x0, y0] = BX(max(0, i - 1)), [x1, y1] = BX(i), [x2, y2] = BX(min(11, i + 1)); const a = f < 0.5 ? mix(0.5, 1, io((f + 0.2) / 0.4) * 2 - 1) : 1; const q = i === 0 && f < 0.5 ? 1 : io((f + 0.2) / 0.4), o = i === 11 ? 0 : io((f - 0.8) / 0.4); x = mix(mix(x0, x1, q), x2, o); y = mix(mix(y0, y1, q), y2, o); return [x + W / 2, y + H / 2, f]; };
const boards = (b) => { const [x, y, f] = camB(b), i = cl(floor(b - 18), 0, 11), go = b < 18.35 ? io((b - 17.8) / 0.4) : 1, z = 0.9 + 0.05 * cl(f), turn = (rnd(i, 5) - 0.5) * 0.05 * (1 - out3(f)); if (go < 1) cam(mix(420, x, go), mix(965, y, go), mix(1.18, z, go) * (1 - 0.35 * sin(PI * go))); else cam(x, y, z, turn); ground(); K.rush.d = b < 18.1 ? 100 : 0;
  if (go < 1) { sheet(1290); hero(b); shelf(b); }
  for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < 12) { const [bx, by] = BX(j); label(ORDER[j].name, bx, by); board(j, b); const t = b - 18 - j; if (j === i) sel(bx, by, W, H, who(NAMES[LAY[j][1]])[0], { a: lin(-0.1, 0.1, t) * (1 - lin(0.72, 0.85, t)) }); }
  /* who carried it in, and who is on the way to the next */
  for (const j of [i, i + 1]) { if (j > 11) continue; const [bx, by] = BX(j), h = LAY[j][1], n = NAMES[h], t = b - 18 - j, F = (q) => { const v = q - 18 - j, u = io3((v + 0.1) / 0.5), from = [[1100, 260], [-1100, 300], [300, 1300]][h], away = io3((v - 0.55) / 0.5); const [hx, hy] = { top: [640, 1010], bottom: [660, 430], tilt: [700, 900], stack: [660, 850] }[LAY[j][0]]; return [bx + hx + from[0] * (1 - u) + away * 420, by + hy + from[1] * (1 - u) + away * 120]; }; const [px, py] = F(b); if (t > -0.5 && t < 1.05) { ring(...F(18 + j + 0.42), (t - 0.42) / 0.5, who(n)[0]); pointer(n, px, py, { r: lean(F, b), down: t < 0.4 ? 0.7 : pulse(t - 0.4, 9) * 0.7, s: 1.25 }); }
    const m = NAMES[(h + 1 + (j % 2)) % 3], G = (q) => { const v = q - 18 - j, e = io3((v + 0.05) / 0.45); const [hx, hy] = { top: [250, 1190], bottom: [130, 610], tilt: [820, 470], stack: [140, 1010] }[LAY[j][0]]; return [bx + hx + mix(120, 0, e) + 60 * io3((v - 0.4) / 0.5), by + mix(hy > 700 ? hy + 900 : hy - 1100, hy, e)]; }; if (t > -0.3 && t < 1.05) pointer(m, ...G(b), { r: lean(G, b), s: 1.1 }); } };
const overview = (b) => { const t = b - 30, [lx, ly] = BX(11), sway = lin(0, 2, t); const [x, y, z, r] = K.fly(b, [[30, lx + 540, ly + 675, 0.95], [30.75, 2560, 1700, 0.2, 0.8, -0.05], [32.2, 6600, 1500, 0.42, 0.4, 0]]); cam(x, y, z * (1 - 0.03 * sway), r + 0.05 * sway * out3(t)); ground();
  sheet(3466); cover("video/cursors/site-wide.webp", 0, 0, 840, 3468); label("nitin.vision", 0, 0);
  /* every board is wired to the one before it */
  const wire = (x0, y0, x1, y1, u, c = look.sel) => { if (u <= 0) return; const flat = abs(y1 - y0) < 9, p = (q) => flat ? [mix(x0, x1, q), y0] : [mix(x0, x1, io3(q)), mix(y0, y1, q)]; g.strokeStyle = c; g.lineWidth = 4 / C.z; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i <= 20; i++) g.lineTo(...p((i / 20) * u)); g.stroke(); disc(x0, y0, 8 / C.z, c); if (u >= 1) disc(x1, y1, 8 / C.z, c); };
  for (let i = 0; i < 12; i++) { const [x, y] = BX(i), k = 1 + 0.06 * pulse(abs(t - 0.62 - i * 0.075), 10); about(x + 540, y + 675, { s: k }, () => { label(ORDER[i].name, x, y); board(i, b, 1); }); }
  for (let i = 0; i < 12; i++) { const u = lin(0.5 + i * 0.075, 0.66 + i * 0.075, t), [x, y] = BX(i); if (!i) { wire(840, 948, x, y + 675, u); continue; } const [px, py] = BX(i - 1), d = Math.sign(x - px); if (d) wire(px + (d > 0 ? 1080 : 0), py + 675, x + (d > 0 ? 0 : 1080), y + 675, u); else wire(px + 960, py + 1350, x + 960, y, u); }
  const go = (n, x0, y0, x1, y1, k) => { const F = (q) => path(q, [[30, x0, y0], [30.95 + k, x1, y1, 0.95], [32.2, x1 + 200, y1 - 260, 1.1]]); pointer(n, ...F(b), { r: lean(F, b), s: 1.15 }); }; go("Reason", lx + 300, ly + 900, 1650, -500, 0); go("Perceive", lx + 700, ly + 500, 4300, 1300, 0.1); go("Act", lx + 500, ly + 700, 2300, 3700, 0.2); };

/* ---------- the timeline: a month is 170 wide ---------- */
const U = 170, RH = 830, BH = 760, LILAC = "#b7a6f6", BONE = "#e9e0c9", MINT = "#7fe79f", SKY = "#9cc7ff";
const JOBS = [["Logorhythms", "Building", 11, 21, 0, LILAC, "Mar 2026 – Present", "logorhythms", 32], ["Zappian", "AI Intern", 9, 21, 1, BONE, "2026 – Present", "zappian-arrow", 33.5], ["Haron India", "Intern", 4, 9, 1, MINT, "Aug – Dec 2025", "haronindia", 35], ["GSSoC'26", "Mentor", 0, 21, 2, SKY, "Apr 2025 – Present", "gssoc26", 36.5], ["EnTop Learning", "SDE Intern", 9, 13, 3, BONE, "Jan – Apr 2026", "entoplearning", 38.25], ["FlyRank AI", "Frontend AI Engineering Intern", 13, 16, 3, MINT, "May – Jul 2026", "flyrank-ai", 38.5], ["Student Activity Council, OIST", "Head Alumni", 3, 17, 4, LILAC, "Jul 2025 – Aug 2026", "sacoist", 38.75]];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], month = (m) => { m = cl(floor(m), 0, 20) + 3; return `${MON[m % 12]} ${2025 + floor(m / 12)}`; };
const job = ([org, role, m0, m1, row, c, when, logo, t0], b) => { const t = b - t0; if (t < -0.12) return; const x = m0 * U, y = row * RH, w = ((m1 - m0) * U - 24) * out5((t + 0.12) / 0.62); if (w < 60) return; const full = (m1 - m0) * U - 24, slim = full < 600, px = min(178, fit(org, full - 96, 600, -0.05));
  keep(() => { box(x, y, w, BH, 56, c); g.clip(); about(x + 163, y + 163, { s: spring(t + 0.02, 11, 6), r: 0.5 * pulse(t + 0.02, 6) }, () => { box(x + 48, y + 48, 230, 230, 52, "#fff"); cover(`public/experience/${logo}.webp`, x + 58, y + 58, 210, 210, { r: 42 }); });
    type(when, slim ? x + 50 : x + 318, y + (slim ? 366 : 188), min(76, fit(when, full - (slim ? 100 : 366), 500, -0.02)), INK, { w: 500 }); const yn = y + (slim ? 480 : 520); keep(() => { g.beginPath(); g.rect(x, yn - 178, w, 226); g.clip(); type(org, x + 44, yn + 230 * (1 - out5((t - 0.02) / 0.4)), px, INK, { w: 600, ls: -0.05 }); });
    slim ? lines(role, full - 90, 54, 500).forEach((s, i) => type(s, x + 50, yn + 82 + i * 62, 54, INK, { w: 500 })) : type(role, x + 50, y + 678, 96, INK, { w: 500, ls: -0.03 }); }); };
const BONES = [[0, 6, 7, 8], [1, 11, 12], [0, 1, 2], [0, 3, 4, 5], [1, 9, 10]];
const figure = (x, y, k, f, a) => { const n = gait.length, A = gait[floor(f) % n], B = gait[(floor(f) + 1) % n], m = f - floor(f), p = (j) => [x + mix(A[j * 2], B[j * 2], m) * k, y - mix(A[j * 2 + 1], B[j * 2 + 1], m) * k]; fade(a, () => { g.strokeStyle = look.text; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 9 * k; BONES.forEach((q, i) => { g.globalAlpha = a * (i < 2 ? 0.55 : 1); g.beginPath(); q.forEach((j, z) => g[z ? "lineTo" : "moveTo"](...p(j))); g.stroke(); }); const [hx, hy] = p(2); g.globalAlpha = a; disc(hx, hy, 11 * k, look.text); }); };
const timeline = (b) => {
  const [x, y, z, r] = K.fly(b, [[32, 1250, 260, 0.62, 0, 0], [32.3, 2350, 260, 0.96, 0.5], [33.62, 2010, 1090, 0.96, 0.34], [35.12, 1105, 1090, 1.02, 0.34], [36.62, 500, 1920, 0.96, 0.34], [38.3, 1785, 1540, 0.25, 0.6], [40.2, 1785, 7400, 0.36, 0.42]]), far = io((b - 37.75) / 0.5); cam(x + 26 * (b % 1.5) * (1 - far), y, z * (1 + 0.012 * (b - 38.3) * far), r); ground();
  /* the months go by underneath */
  for (let m = 0; m <= 21; m++) { g.fillStyle = look.edge; g.fillRect(m * U - 1.5 / z, -90, 3 / z, 5 * RH + 90); }
  for (const q of JOBS) job(q, b);
  if (far > 0) for (let i = 6; i >= 0; i--) { const u = b - i * 0.1, X = 60 + (u - 38) * 760; figure(X, RH - 40, 3.5, max(0, (X / (145 * 3.5)) * gait.length), (i ? 0.22 - i * 0.025 : 1) * lin(37.9, 38.4, b)); }
  JOBS.forEach(([, , m0, m1, row, , , , t0], i) => { const t = b - t0, n = NAMES[(i + 2) % 3], w = ((m1 - m0) * U - 24) * out5((t + 0.12) / 0.62), a = lin(-0.12, 0, t) * (1 - lin(1.0, 1.3, t)); if (i < 4) sel(m0 * U, row * RH, w, BH, who(n)[0], { a: a * (1 - far) }); const F = (q) => [m0 * U + ((m1 - m0) * U - 24) * out5((q - t0 + 0.12) / 0.62), row * RH + BH * 0.62]; if (t > -0.12 && t < 1.4) pointer(n, ...F(b), { a, r: lean(F, b), down: 0.6 * (t < 0.4), s: 1.2 }); });
  if (b < 38) { const H2 = (q) => path(q, [[32, 1700, 1300], [32.7, 2450, 600, 0.6], [33.9, 2160, 1440, 0.6], [35.4, 1120, 1500, 0.6], [36.9, 700, 2270, 0.6]]); pointer("Reason", ...H2(b), { r: lean(H2, b), s: 1.15, a: 1 - far }); }
  /* the date the camera has come to */
  screen(); const top = -260 * far; g.fillStyle = look.ground; g.fillRect(0, top, W, 236); g.fillStyle = look.edge; g.fillRect(0, top + 233, W, 3); const left = C.x - 470 / C.z; type(month(left / U + 0.35), 60, top + 150, 132, look.text, { w: 600, ls: -0.05 });
  for (let k = -1; k < 60; k++) { const q = (floor(left / U * 5) + k) * U / 5, sx = 540 + (q - C.x) * C.z; if (sx < 0 || sx > W) continue; g.fillStyle = look.dim; g.fillRect(sx - 1.5, top + 233 - (round(q / (U / 5)) % 5 ? 18 : 40), 3, round(q / (U / 5)) % 5 ? 18 : 40); }
  if (far > 0) keep(() => { g.beginPath(); g.rect(0, 0, W, 300); g.clip(); type("Experience", 34, 214 + 260 * (1 - out5((b - 38) / 0.5)) - 400 * io((b - 39.8) / 0.4), fit("Experience", 1010, 600, -0.05), look.text, { w: 600, ls: -0.05 }); });
};

/* ---------- the page taken apart ---------- */
const deep = { th: 0, ph: PI / 2, k: 1, x: 540, y: 700 };
const flat = (z, f) => { const { th, ph, k, x, y } = deep; g.save(); screen(); g.transform(cos(th) * k, sin(th) * sin(ph) * k, -sin(th) * k, cos(th) * sin(ph) * k, x, y - z * cos(ph) * k); g.translate(-420, -645); f(); g.restore(); };
const spot = (px, py, z) => { const { th, ph, k, x, y } = deep, u = px - 420, v = py - 645; return [x + (u * cos(th) - v * sin(th)) * k, y + (u * sin(th) + v * cos(th)) * sin(ph) * k - z * cos(ph) * k]; };
const slab = (x, y, w, h, z, r, side, f, thick = 16) => { if (z > 2) flat(0, () => fade(0.5 * lin(0, 60, z), () => box(x, y, w, h, r, "#000"))); const up = cos(deep.ph) > 0.02; if (up && thick) for (let i = thick; i > 0; i -= 2) flat(z - i, () => box(x, y, w, h, r, side)); flat(z, () => { box(x, y, w, h, r); g.clip(); f(); });
  if (z > 50) { screen(); g.lineWidth = 2; g.setLineDash([7, 9]); g.strokeStyle = look.dim; g.globalAlpha = 0.55; for (const [a, b] of [[x, y + h], [x + w, y + h], [x + w, y]]) { g.beginPath(); g.moveTo(...spot(a, b, z - thick)); g.lineTo(...spot(a, b, 0)); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1; } };
const WORDS = [["reason", 42.5], ["perceive", 44], ["act", 45.5]];
const apart = (b) => {
  screen(); C.x = 540; C.y = 675; C.z = 1; C.r = 0; ground(); const open = io3((b - 40.2) / 1.6) * (1 - io((b - 46.95) / 0.6)), dive = io((b - 47.35) / 0.95), drop0 = out5((b - 39.9) / 0.7);
  Object.assign(deep, { th: mix(0, -0.52 + 0.05 * (b - 44), open), ph: mix(PI / 2, 0.66, open), k: mix(mix(0.86, 0.75, open), 3.4, dive), x: mix(540, 545, open), y: mix(mix(1010, 1000, open) + 900 * (1 - drop0), 1700, dive) });
  K.rush.d = (dive > 0.001 && dive < 0.999) || b < 40.3 ? 90 : 0; const L = (d, z) => z * io3((b - 40.5 - d) / 1.3) * (1 - io((b - 46.95) / 0.55));
  slab(0, 0, 840, 1290, 0, 0, "#37323f", () => sheet(1290), 26);
  slab(16, 672, 808, 590, L(0.5, 70), 10, "#443e56", () => { g.fillStyle = "#0e0d13"; g.fillRect(0, 0, 840, 1290); shelf(b); });
  slab(14, 590, 360, 44, L(0.4, 60), 8, "#443e56", () => { g.fillStyle = "#1d1a27"; g.fillRect(0, 0, 840, 1290); hero(b); }); slab(14, 538, 276, 58, L(0.35, 150), 10, "#443e56", () => { g.fillStyle = "#1d1a27"; g.fillRect(0, 0, 840, 1290); hero(b); });
  slab(14, 438, 530, 96, L(0.25, 90), 10, "#443e56", () => { g.fillStyle = "#1d1a27"; g.fillRect(0, 0, 840, 1290); hero(b); }); slab(14, 8, 812, 52, L(0.1, 110), 10, "#443e56", () => { g.fillStyle = "#1d1a27"; g.fillRect(0, 0, 840, 1290); hero(b); });
  const third = [0, 1, 2].map((i) => { const [, t] = WORDS[i], on = out5((b - t + 0.06) / 0.5) * (1 - io((b - t - 1.36) / 0.4)); return [L(0.2, 170) + 220 * on * (1 - io((b - 46.95) / 0.55)), on]; }), any = max(...third.map((q) => q[1]));
  third.forEach(([z, on], i) => { const [x, y, w, h] = BAN; slab(x + (w / 3) * i, y, w / 3, h, z, 0, ["#5a45b8", "#a89c7c", "#1f6b45"][i], () => { banner(x, y, w, h, b); g.fillStyle = `rgba(8,7,10,${0.55 * any * (1 - on)})`; g.fillRect(x, y, w, h); }, 22); });
  slab(176, 334, 330, 96, L(0.3, 200), 10, "#443e56", () => { g.fillStyle = "#1d1a27"; g.fillRect(0, 0, 840, 1290); hero(b); }); slab(36, 269.8, 124, 124, L(0.3, 330), 16, "#1b4a6b", () => { hero(b); });
  /* the sentence, a word for each of them */
  screen(); const up = -700 * io((b - 46.95) / 0.5), head = (s, y, t) => { const n = round(lin(t, t + s.length * 0.055, b) * s.length); type(s.slice(0, n), 60, y + up, 92, look.text, { w: 600, ls: -0.045 }); }; head("Designing AI systems", 158, 40.7); head("that can", 262, 41.85);
  WORDS.forEach(([s, t], i) => { const o = io((b - t - 1.42) / 0.22), e = out5((b - t + 0.06) / 0.36); if (e <= 0 || (i < 2 && o >= 1)) return; keep(() => { g.beginPath(); g.rect(0, 282, W, 262); g.clip(); type(s + (i < 2 ? "," : "."), 48, 478 + 260 * (1 - e) - (i < 2 ? 270 * o : 0) + up, 226, look.night ? [LILAC, "#efe7d3", "#7bd99b"][i] : ["#7a5fe6", "#1a1721", "#1fa75a"][i], { w: 600, ls: -0.055 }); });
    const n = NAMES[i], [z] = third[i], F = (q) => { const [x, y] = spot(BAN[0] + 264 * i + 190, 250, z); const u = io3((q - t + 0.35) / 0.6), v = io3((q - t - 1.25) / 0.6); return [x + (1 - u) * [-700, 760, 700][i] + v * [-300, 500, 420][i], y + (1 - u) * 500 + v * 700]; }; if (b < 47.4) { pointer(n, ...F(b), { r: lean(F, b), s: 1.3 }); } });
};

/* ---------- what it has won: posters whose words are pulled to size ---------- */
const WIN = [["Winner", "NASA Space Apps Challenge '25", "Regional winner, Global nominee", INK, LILAC, 48], ["Finalist", "OpenAI Builders Hackathon", "Selected among the best developers around the globe", BONE, INK, 50], ["Delegate", "Harvard HPAIR Asia Conference '26", "Selected as Delegate, Harvard University", "#5a45b8", MINT, 52], ["10×", "Hackathon wins", "National and university level", MINT, INK, 54], ["19×", "Hackathon finalist", "Shortlisted from open national pools", LILAC, INK, 56]];
const sticker = (i, x, y, s, r, t) => { const u = cl((t + 0.16) / 0.16), k = t > 0 ? 1 - 0.07 * pulse(t, 9) * cos(t * 22) : mix(2.3, 1, u * u); if (u <= 0) return; about(x, y, { s: s * k, r: r + (1 - u) * 0.6 }, () => lift(t > 0 ? 34 : 90, t > 0 ? 16 : 80, 0.4, () => { if (i === 0) { box(x - 246, y - 246, 492, 492, 64, "#fff"); g.shadowColor = "transparent"; cover("public/achievements/nasa.webp", x - 236, y - 236, 472, 472, { r: 56 }); } else if (i === 1) { disc(x, y, 230, "#fff"); g.shadowColor = "transparent"; keep(() => { disc(x, y, 214, "#fff"); g.clip(); cover("public/achievements/open ai.jpg", x - 250, y - 250, 500, 500, { k: 1.12 }); }); } else { box(x - 250, y - 236, 500, 472, 56, "#fff"); g.shadowColor = "transparent"; cover("public/achievements/hpair.jpg", x - 226, y - 212, 452, 424, { k: 1.06, r: 30 }); } })); };
const poster = (i, t) => { const [word, what, more, bg, fg] = WIN[i]; g.fillStyle = bg; g.fillRect(0, 0, W, H); const ink = bg === INK || i === 2 ? PAPER : INK;
  if (i < 3) { const px = fit(word, 990, 700, -0.05), y0 = 900, k0 = 1, k1 = [2.62, 2.95, 2.5][i], pull = spring(t - 0.1, 9, 6.5) * (t > 0.1), k = mix(k0, k1, pull), cap = px * 0.71; const base = i === 2 ? y0 - 40 : y0; keep(() => { g.translate(40, base); g.scale(1, k); type(word, 0, 0, px, fg, { w: 700, ls: -0.05 }); });
    const a = lin(-0.1, 0.05, t) * (1 - lin(0.95, 1.1, t)); keep(() => { const top = base - cap * k; g.globalAlpha = a; if (a > 0) { g.strokeStyle = fg; g.lineWidth = 3.5; g.strokeRect(30, top - 14, 1020, cap * k + 28); for (const [q, w] of [[30, top - 14], [1050, top - 14], [30, base + 14], [1050, base + 14]]) { g.fillStyle = "#fff"; g.fillRect(q - 9, w - 9, 18, 18); g.strokeRect(q - 9, w - 9, 18, 18); } } });
    sticker(i, [815, 926, 790][i], [262, 962, 300][i], [0.86, 0.6, 0.86][i], [0.12, 0.2, 0.12][i], t - 1); }
  else { const from = i === 3 ? 0 : 10, to = i === 3 ? 10 : 19, n = cl(floor(from + (to - from) * out3((t + 0.05) / 0.95) + 0.001), max(1, from), to), s = `${n}×`, px = i === 3 ? 560 : 540, hue = [LILAC, BONE, SKY, "#5a45b8", MINT, PAPER], step = i === 3 ? 30 : 17, w = wide(`${to}×`, px, 700, -0.06); const x0 = (W - w) / 2 - 20 + (step * to) * 0.32, y0 = 950;
    for (let q = n - 1; q >= 0; q--) { const e = 1, x = x0 - q * step * 0.62 * e, y = y0 - q * step * e; keep(() => { g.font = `700 ${px}px "Albert Sans"`; g.letterSpacing = `${-0.06 * px}px`; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14; g.strokeText(s, x, y); g.fillStyle = q ? hue[q % 6] : PAPER; g.fillText(s, x, y); }); } }
  const e = out5((t - 0.2) / 0.4); keep(() => { g.beginPath(); g.rect(0, 1040, W, 310); g.clip(); const px = min(74, fit(what, 970, 600, -0.03)); type(what, 54, 1190 + 220 * (1 - e), px, ink, { w: 600, ls: -0.03 }); fade(0.8, () => type(more, 56, 1262 + 260 * (1 - e), min(44, fit(more, 966, 500, -0.015)), ink, { w: 500, ls: -0.015 })); }); };
const PO = [[0, 0, 1], [1180, 0, 1], [2360, 0, 1], [0, 1450, 1.546], [1770, 1450, 1.546]];
const wins = (b) => {
  if (b >= 57.75) { const go = K.fly(b, [[57.75, 1770 + 835, 1450 + 1043, 1 / 1.546], [58.45, 1720, 1510, 0.288, 0.7, 0.03], [60.2, 1720, -4200, 0.45, 0.42, 0]]); cam(go[0], go[1], go[2] * (1 + 0.02 * lin(58.4, 60, b)), go[3]); ground(); PO.forEach(([x, y, s], i) => keep(() => { g.translate(x, y); g.scale(s, s); g.beginPath(); g.rect(0, 0, W, H); g.clip(); poster(i, i === 4 ? b - 56 : 9); }));
    PO.forEach(([x, y, s], i) => sel(x, y, W * s, H * s, who(NAMES[i % 3])[0], { a: lin(58, 58.2, b) * (1 - lin(59.3, 59.6, b)) })); screen(); const e = out5((b - 58.05) / 0.5), px = fit("Achievements", 1010, 600, -0.05); keep(() => { type("Achievements", 32, 175 - 320 * (1 - e) - 500 * io((b - 59.8) / 0.4), px, look.text, { w: 600, ls: -0.05 }); }); world();
    const go2 = (n, x0, y0, x1, y1, t) => { const F = (q) => path(q, [[57.7, x0, y0], [t, x1, y1, 0.8]]); pointer(n, ...F(b), { r: lean(F, b), s: 1.15 }); }; go2("Reason", 2700, 2600, 900, 1100, 58.5); go2("Perceive", 2900, 2700, 880, 2960, 58.6); go2("Act", 2800, 2500, 3050, 1900, 58.7); return; }
  if (b < 48.3) apart(b); screen(); C.x = 540; C.y = 675; C.z = 1; C.r = 0;
  const i = cl(floor((b - 47.75) / 2), 0, 4), t0 = WIN[i][5], q = b < 48 && i === 0 ? out3((b - 47.8) / 0.25) : io3((b - t0 + 0.25) / 0.32); if (i && q < 1) poster(i - 1, b - WIN[i - 1][5]); if (q > 0 && q < 1) K.rush.d = 100;
  /* the next poster is drawn like any rectangle: from one corner to the other */
  const flip = i % 2, w = W * q, h = H * q, x = flip ? W - w : 0, y = i % 4 > 1 ? H - h : 0; if (q > 0) keep(() => { g.beginPath(); g.rect(x, y, w, h); g.clip(); const n = 1 + 0.03 * pulse(b - t0, 8) * (b >= t0); g.translate(540, 675); g.scale(n, n); g.translate(-540, -675); poster(i, b - t0); }); if (q > 0.02 && q < 1) sel(x, y, w, h, who(NAMES[i % 3])[0], { label: `${round(w)} × ${round(h)}` });
  const n = NAMES[i % 3], m = NAMES[(i + 1) % 3], bc = [540, 912], t = b - t0; const F = (v) => { const e = io3((v - t0 + 0.25) / 0.32), c = [flip ? W - W * e : W * e, i % 4 > 1 ? H - H * e : H * e], p = [[230, 176], [312, 150], [230, 236]][i], s = io3((v - t0 - 0.05) / 0.32), k = out3((v - t0 + 0.05) / 0.95); const hold = i < 3 ? p : [mix(300, 900, k), 1020]; return [mix(c[0], hold[0], s), mix(c[1], hold[1], s) + (i < 3 ? 0 : 0)]; }; pointer(n, ...F(b), { r: lean(F, b), s: 1.35, down: t > 0 && t < 0.9 ? 0.6 : 0 });
  if (i < 3) { const [sx, sy] = [[930, 400], [896, 1006], [930, 420]][i], G = (v) => { const e = io3((v - t0 - 0.55) / 0.45), o = io3((v - t0 - 1.3) / 0.6); return [mix(sx + 500, sx, e) - o * 120, mix(sy + 900, sy, e) + o * 260]; }; if (t > 0.5) { pointer(m, ...G(b), { r: lean(G, b), s: 1.35, down: pulse(abs(t - 1), 9) }); ring(sx, sy, (t - 1) / 0.6, who(m)[0]); } }
};

/* ---------- the same page on a phone, and the word that sends it out ---------- */
const BTN = [540, 1120, 470, 150];
const phone = (b) => {
  const v = b, frozen = min(b, 67.5), q = io((b - 60.95) / 0.75), w = mix(840, 390, q), h = mix(1010, 812, q); b = frozen;
  const [cx, cy, z] = K.fly(b, [[59.8, 420, -1700, 1.05], [60.2, 420, 500, 1.14, 0.42], [61.75, 195, 408, 1.56, 0.8], [65.6, 195, 408, 1.6, 3.6], [66.2, 195, 560, 1.34, 0.6]]); cam(cx, cy, z); ground();
  const scr = [[62.15, 0], [62.55, 660], [63.55, 1240], [64.55, 1960], [65.55, 2700]].reduce((a, [t, y]) => mix(a, y, io((b - t + 0.3) / 0.42)), 0), R = 46 * io((b - 61.6) / 0.3), bez = 13 * io((b - 61.6) / 0.3);
  if ([62.55, 63.55, 64.55, 65.55].some((q) => abs(b - q + 0.09) < 0.17)) K.rush.d = 80;
  lift(60, 26, look.night ? 0.6 : 0.3, () => box(-bez, -bez, w + 2 * bez, h + 2 * bez, R + bez, look.night ? "#34303e" : "#1c1924")); keep(() => { box(0, 0, w, h, R); g.clip(); g.fillStyle = "#08070a"; g.fillRect(0, 0, w, h); if (w > 610) { const p = pic("video/cursors/site-wide.webp"); if (p) g.drawImage(p, 0, 0, 840, 3468, 0, 0, 840 * (w / 840), 3468 * (w / 840)); } else { const p = pic("video/cursors/site-phone.webp"), k = w / 390; if (p) g.drawImage(p, 0, -scr * k, 390 * k, 4035 * k); } if (R > 4) box(w / 2 - 52, 11, 104, 29, 15, "#000"); });
  sel(0, 0, w, h, who("Act")[0], { a: lin(60.4, 60.6, b) * (1 - lin(61.9, 62.1, b)), label: `${round(w)} × ${round(h)}` }); if (b < 61.6) label("nitin.vision", 0, 0);
  const A = (t) => { const s = io((t - 60.95) / 0.75), e = io3((t - 62) / 0.7), u = io3((t - 66) / 0.7); return [mix(mix(mix(1100, mix(840, 390, s), io3((t - 60.05) / 0.5)), 455, e), 400, u), mix(mix(mix(700, 505, s), 640, e), 770, u)]; }; pointer("Act", ...A(b), { r: lean(A, b), down: b > 60.75 && b < 61.8 ? 0.7 : 0, s: 1.15 });
  const Re = (t) => path(t, [[60, 100, 1100], [61.7, -120, 300, 0.9], [63.6, -130, 520, 0.8], [66.4, -90, 690, 0.8]]), Pe = (t) => path(t, [[60, 700, 1150], [61.8, 440, 180, 0.9], [64.5, 470, 330, 0.8], [66.3, 432, 226, 0.7]]); pointer("Reason", ...Re(b), { r: lean(Re, b), s: 1.15 }); pointer("Perceive", ...Pe(b), { r: lean(Pe, b), s: 1.15 });
  /* Nitin says so, and presses */
  screen(); const say = "Ship it.", e = spring(b - 65.5, 10, 7), n = round(lin(65.65, 66.2, b) * say.length); if (b > 65.5) about(120, 560, { s: e }, () => { lift(60, 24, 0.45, () => box(120, 330, 800, 330, [60, 60, 60, 12], "#fff")); cover("public/art/nitin.webp", 166, 372, 66, 66, { r: 33, k: 1.75, fx: 0.78, fy: 0.98 }); type("Nitin", 250, 419, 42, "#5d5868", { w: 600 }); type(say.slice(0, n), 160, 602, 210, INK, { w: 700, ls: -0.055 }); const lw = n ? wide(say.slice(0, n), 210, 700, -0.055) : 0; if (caretOn(b) || b < 66.2) box(172 + lw, 446, 11, 176, 5, look.sel); });
  const [bx, by, bw, bh] = BTN, p = b >= 67.5 ? 1 : 0, s2 = spring(b - 66.35, 10, 7) * (1 - 0.1 * p); if (v > 67.5) { g.fillStyle = `rgba(8,7,10,${0.72 * out3((v - 67.5) / 0.12)})`; g.fillRect(0, 0, W, H); }
  if (b > 66.35) about(bx, by, { s: s2 }, () => { lift(50, 20, 0.4, () => box(bx - bw / 2, by - bh / 2, bw, bh, 40, who("Reason")[0])); type("Publish", bx, by + 30, 88, INK, { w: 600, a: "center", ls: -0.035 }); }); C.x = 540; C.y = 675; C.z = 1; world();
  const N = (t) => path(t, [[65.2, 1300, 900], [65.85, 900, 640, 0.6], [67.3, 690, 1150, 0.7]]); if (b > 65) pointer("Nitin", ...N(b), { r: lean(N, b), s: 1.5, down: p });
};

/* ---------- and there it is ---------- */
const URL_ = "nitin.vision";
const end = (b) => {
  screen(); C.x = 540; C.y = 675; C.z = 1; C.r = 0; ground(); const t = b - 68, open = out5(t / 0.42), shut = io((t - 0.85) / 0.6), [bx, by, bw, bh] = BTN, x = mix(bx - bw / 2, 0, open), y = mix(by - bh / 2, 0, open), w = mix(bw, W, open), h = mix(mix(bh, H, open), 452, shut); K.rush.d = t < 0.3 ? 80 : 0;
  if (t < 0.45) { g.fillStyle = `rgba(8,7,10,${0.72 * (1 - open)})`; g.fillRect(0, 0, W, H); }
  keep(() => { box(x, y, w, h, 40 * (1 - open)); g.clip(); const ww = w / 3; ["reason", "perceive", "act"].forEach((n, i) => { const f = i === 1 ? 40 + ((b * 13) % 78) : i === 0 ? 62 + ((b * 13) % 56) : 60 + 14 * sin(b * 0.55); const fx = [0.5, 0.52, 0.72][i], fy = [mix(0.4, 0.3, shut), mix(0.5, 0.46, shut), mix(0.6, 0.32, shut)][i]; drawing(n, f, x + ww * i, y, ww + 1, h, { fx, fy }); }); for (const i of [1, 2]) { g.fillStyle = look.night ? "#08070a" : look.ground; g.fillRect(x + ww * i - 3, y, 6, h); } });
  const up = (s, yy, px, t0, o = {}) => h < yy + px * 0.2 && keep(() => { g.beginPath(); g.rect(0, max(yy - px * 0.8, h), W, yy + px * 0.26 - max(yy - px * 0.8, h)); g.clip(); type(s, o.x ?? 44, yy + px * 1.1 * (1 - out5((t - t0) / 0.5)), px, o.c ?? look.text, { w: 600, ls: o.ls ?? -0.055 }); });
  const px = fit("Mishra", 992, 600, -0.055); if (t > 0.9) { up("Nitin", 712, px, 1.0); up("Mishra", 712 + px * 0.86, px, 1.25); const nw = wide("Nitin", px, 600, -0.055), q = spring(t - 2, 10, 6), s = 128 * q; badge(44 + nw + 92 - s / 2, 545 - s / 2, s); }
  up("AI Engineer", 1108, 78, 2.5, { x: 56, ls: -0.035 }); 
  /* the address, typed where addresses go */
  const e = spring(t - 2.95, 9, 7), n = round(lin(3.25, 4.6, t) * URL_.length); if (e > 0) about(540, 1230, { s: mix(0.7, 1, e) }, () => fade(lin(2.95, 3.1, t), () => { lift(30, 12, look.night ? 0.5 : 0.14, () => box(52, 1160, 976, 136, 68, look.night ? PAPER : INK)); const c = look.night ? INK : PAPER; const s = URL_.slice(0, n); type(s, 104, 1254, 84, c, { w: 600, ls: -0.035 }); if (t < 4.7 || caretOn(b)) box(112 + (n ? wide(s, 84, 600, -0.035) : 0), 1190, 7, 78, 3, look.night ? "#8f74f0" : LILAC); const g0 = pulse(abs(t - 4.95), 9); about(950, 1228, { s: 1 + 0.14 * g0 }, () => { disc(950, 1228, 46, look.night ? "#8f74f0" : LILAC); g.strokeStyle = look.night ? "#fff" : INK; g.lineWidth = 8; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(930, 1228); g.lineTo(968, 1228); g.moveTo(953, 1212); g.lineTo(969, 1228); g.lineTo(953, 1244); g.stroke(); }); }));
  const go = (n, keys, o) => { const F = (q) => { const [x, y] = path(q, keys); return [x + sin(q * 1.3 + keys.length) * 5, y + cos(q * 1.1 + keys[1][1]) * 5]; }; pointer(n, ...F(b), { r: lean(F, b), s: 1.3, ...o }); }; if (t > 0.5) { go("Reason", [[68.5, 180, 1500], [70, 196, 300, 0.9]]); go("Perceive", [[68.7, 540, 1500], [70.4, 566, 330, 0.9]]); go("Act", [[68.9, 1000, 1500], [70.8, 846, 190, 0.9]]); go("Nitin", [[70.4, 1250, 900], [72.95, 966, 1246, 0.9]], { down: pulse(b - 72.95, 7) * (b >= 72.95), tag: 1 - io((b - 72.2) / 0.4) }); ring(950, 1228, (b - 72.95) / 0.7, look.sel); }
};

export const shots = [[0, 8, intro], [8, 17.8, building], [17.8, 30, boards], [30, 32, overview], [32, 40, timeline], [40, 47.75, apart], [47.75, 60, wins], [60, 68, phone], [68, 77, end]];
export const film = (b, start) => { K.rush.d = 0; const s = shots.find(([a, z]) => start >= a && start < z) ?? shots.at(-1); s[2](b); };
