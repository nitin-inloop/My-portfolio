import { projects } from "../../src/data.js";

/* What is printed on the blocks. Every picture is 8 by 10 tiles of 180 points. By day dark ink on the colours of the
   site's own shelf, by night the same colours as light on black. */
export const PW = 1440, PH = 1800, TILE = 180;
const CLOTH = { Agents: "#b7a6f6", Products: "#e9e0c9", "Open source": "#7fe79f", Models: "#9cc7ff" };
export const ORDER = ["Context Labs", "Access Labs", "Logorhythms", "Affordly", "LedgerFlow", "Ghat Watch", "BackendFoundry", "MotionFoundry", "PyDev", "DiffuMint", "AtmoPredict", "SonicPersona"];
export const XP = [["logorhythms", "Logorhythms", "Building", "Mar 2026 – Present"], ["zappian-arrow", "Zappian", "AI Intern", "2026 – Present"], ["haronindia", "Haron India", "Intern", "Aug 2025 – Dec 2025"], ["gssoc26", "GSSoC'26", "Mentor", "Apr 2025 – Present"]];
const REST = [["flyrank-ai", "FlyRank AI"], ["entoplearning", "EnTop Learning"], ["sacoist", "Student Activity\nCouncil, OIST"]];
const LEFT = new Set(["BackendFoundry", "MotionFoundry"]);
export const files = [...projects.map((p) => p.img), ...[...XP, ...REST].map(([n]) => `/experience/${n}.webp`), ...["nasa", "harvard", "openai"].map((n) => `/dust/${n}.webp`)];

export function draw(night, img) {
  const list = [], names = {}, ink = "#0b0a0f", paper = "#f6f4ef", dark = "#08080b", sheet = (name, bg, fn) => { const c = document.createElement("canvas"); c.width = PW; c.height = PH; const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = bg; g.fillRect(0, 0, PW, PH); g.textBaseline = "alphabetic"; fn(g); names[name] = list.length; list.push(c); };
  const type = (g, text, x, y, size, { w = 560, color, max = 0, align = "left", track = -0.035 } = {}) => { g.textAlign = align; let s = size; const set = () => { g.font = `${w} ${s}px Albert`; g.letterSpacing = `${(track * s).toFixed(2)}px`; }; set(); if (max) { const m = g.measureText(text).width; if (m > max) { s *= max / m; set(); } } if (color) g.fillStyle = color; g.fillText(text, x, y); return s; };
  const wrap = (g, text, x, y, size, wide, lead, o = {}) => { g.font = `${o.w ?? 460} ${size}px Albert`; g.letterSpacing = `${-0.015 * size}px`; g.textAlign = "left"; g.fillStyle = o.color; let line = "", n = 0; for (const w of text.split(" ")) { if (g.measureText(line + w).width > wide && line) { g.fillText(line, x, y + n++ * lead); line = ""; } line += w + " "; } g.fillText(line, x, y + n * lead); };
  const cover = (g, i, x, y, w, h, side = 0.5) => { const k = Math.max(w / i.width, h / i.height), sw = w / k, sh = h / k; g.drawImage(i, (i.width - sw) * side, 0, sw, sh, x, y, w, h); };
  const round = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

  sheet("keys", night ? dark : paper, (g) => {                                        /* 4 x 5 keys: letters, the same letters struck, and an empty one */
    const K = 360, L = ["n", "i", "t", ".", "v", "s", "o", "enter"];
    for (let k = 0; k < 20; k++) { const x = (k % 4) * K, y = Math.floor(k / 4) * K, hot = k >= 8 && k < 16, on = k < 16 ? L[k % 8] : null; if (hot) { g.fillStyle = "#b7a6f6"; g.fillRect(x, y, K, K); }
      if (on === "enter") { g.strokeStyle = hot || !night ? ink : paper; g.lineWidth = 26; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x + 252, y + 118); g.lineTo(x + 252, y + 206); g.lineTo(x + 108, y + 206); g.moveTo(x + 156, y + 158); g.lineTo(x + 108, y + 206); g.lineTo(x + 156, y + 254); g.stroke(); }
      else if (on) type(g, on, x + K / 2, y + (on === "." ? 214 : 262), 300, { align: "center", w: 620, track: 0, color: hot || !night ? ink : paper }); }
  });
  for (const n of ORDER) { const p = projects.find((q) => q.name === n), c = CLOTH[p.group]; sheet(n, night ? dark : c, (g) => { const two = n.split(" "), col = night ? c : ink; let y;
    if (two.length === 2) { type(g, two[0], 58, 400, 420, { color: col, max: 1330 }); type(g, two[1], 58, 776, 420, { color: col, max: 1330 }); y = 892; } else { type(g, n, 56, 528, 420, { color: col, max: 1330 }); y = 640; }
    cover(g, img[p.img], 0, y, PW, 1620 - y, LEFT.has(n) ? 0 : 0.5); wrap(g, p.line, 62, 1688, 58, 1330, 68, { color: night ? "#eceaf2" : ink, w: 500 }); }); }
  sheet("all", night ? dark : paper, (g) => ORDER.forEach((n, k) => { const p = projects.find((q) => q.name === n), x = (k % 3) * 480, y = Math.floor(k / 3) * 450, c = CLOTH[p.group]; g.fillStyle = night ? dark : c; g.fillRect(x, y, 480, 450); cover(g, img[p.img], x, y + 122, 480, 328, LEFT.has(n) ? 0 : 0.5); type(g, n, x + 24, y + 84, 66, { color: night ? c : ink, max: 432, w: 580 }); }));
  sheet("xp", night ? dark : paper, (g) => { const C = ["#b7a6f6", "#7fe79f", "#e9e0c9", "#9cc7ff"]; XP.forEach(([l, a, b, d], k) => { const y = k * 360; g.fillStyle = night ? dark : C[k]; g.fillRect(0, y, PW, 360); round(g, 30, y + 30, 300, 300, 54, "#ffffff"); const i = img[`/experience/${l}.webp`], s = 218 / Math.max(i.width, i.height); g.drawImage(i, 180 - i.width * s / 2, y + 180 - i.height * s / 2, i.width * s, i.height * s);
      type(g, a, 388, y + 196, 186, { color: night ? C[k] : ink, max: 1010 }); type(g, b, 396, y + 294, 82, { color: night ? "#f4f2ee" : ink, w: 540 }); type(g, d, 1384, y + 294, 58, { color: night ? "#a5a2b0" : "#3a3742", w: 460, align: "right", track: -0.015 }); });
    REST.forEach(([l, a], k) => { const x = k * 480, y = 1440; if (!night) { g.fillStyle = "#0b0a0f"; g.fillRect(x, y, 480, 360); } round(g, x + 42, y + 46, 132, 132, 28, "#fff"); g.drawImage(img[`/experience/${l}.webp`], x + 58, y + 62, 100, 100); a.split("\n").forEach((t, j) => type(g, t, x + 42, y + 258 + j * 56, 54, { color: "#f4f2ee", w: 540, max: 420 })); }); });
  const win = (name, big, title, note, color, logo) => sheet(name, night ? dark : color, (g) => { const light = color === ink, c = night ? (light ? paper : color) : light ? paper : ink;
    if (logo) { const s = 940; g.drawImage(img[logo], 720 - s / 2, 90, s, s); type(g, big, 58, 1380, 430, { color: c, max: 1330 }); } else type(g, big, 52, 1000, 1020, { color: c, max: 1320, w: 640, track: -0.06 });
    type(g, title, 66, logo ? 1568 : 1396, logo ? 104 : 172, { color: night || light ? "#f4f2ee" : ink, max: 1300 }); type(g, note, 70, logo ? 1722 : 1558, logo ? 76 : 88, { color: night || light ? "#a5a2b0" : "#2b2833", w: 460, max: 1290, track: -0.015 }); });
  win("ten", "10×", "Hackathon wins", "National and university level", "#7fe79f"); win("nineteen", "19×", "Hackathon finalist", "Shortlisted from open national pools", "#b7a6f6");
  win("nasa", "Winner", "NASA Space Apps Challenge '25", "Regional winner · Global nominee", "#e9e0c9", "/dust/nasa.webp"); win("openai", "Finalist", "OpenAI Builders Hackathon", "Among the best developers around the globe", ink, "/dust/openai.webp"); win("harvard", "Delegate", "Harvard HPAIR Asia Conference '26", "Harvard University", "#9cc7ff", "/dust/harvard.webp");
  const say = (name, word, color) => sheet(name, night ? dark : paper, (g) => { type(g, "Designing AI systems", 66, 330, 128, { color: night ? "#f4f2ee" : ink, w: 520 }); type(g, "that can", 66, 474, 128, { color: night ? "#f4f2ee" : ink, w: 520 }); type(g, word, 46, 1230, 760, { color: night ? color : ink, max: 1360, w: 640, track: -0.05 }); });
  say("reason", "reason,", "#b7a6f6"); say("perceive", "perceive,", "#e9e0c9"); say("act", "and act.", "#7fe79f");
  sheet("end", night ? dark : paper, (g) => { type(g, "Nitin", 50, 440, 540, { color: night ? "#f6f4ef" : ink, w: 600, track: -0.05 }); type(g, "Mishra", 50, 880, 540, { color: night ? "#f6f4ef" : ink, w: 600, track: -0.05, max: 1350 }); type(g, "AI Engineer", 66, 1060, 118, { color: night ? "#a5a2b0" : "#3a3742", w: 480 });
    g.fillStyle = "#b7a6f6"; g.fillRect(0, 1260, PW, 360); type(g, "nitin.vision", 720, 1510, 270, { color: ink, w: 620, align: "center", max: 1330, track: -0.03 }); });
  sheet("blank", night ? dark : paper, () => {});

  const map = (c, cols, rows) => { const s = 8, k = document.createElement("canvas"); k.width = cols * s; k.height = rows * s; const g = k.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, k.width, k.height); const d = g.getImageData(0, 0, k.width, k.height).data, base = [d[0], d[1], d[2]]; return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, q) => { let v = 0; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const o = ((r * s + y) * k.width + q * s + x) * 4; v += Math.abs(d[o] - base[0]) + Math.abs(d[o + 1] - base[1]) + Math.abs(d[o + 2] - base[2]); } return Math.min(1, v / (s * s * 765) * 1.9); })); };
  const raise = list.map((c) => map(c, 8, 10)); return { list, names, raise, map };
}
