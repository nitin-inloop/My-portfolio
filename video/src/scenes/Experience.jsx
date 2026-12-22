import { Img, staticFile } from "remotion";
import gait from "../../../src/gait.json";
import { experience } from "../../../src/data.js";
import { BLACK, Box, clamp, Drawn, GREY, in3, INK, io3, LEFT, Letters, LILAC, lin, MINT, mix, out3, out5, PALE, SKY } from "../lib.jsx";

/* 22 to 26: a figure walks through the months, and every job is laid under its feet as it gets there. */
const MONTH = 30.6; const X0 = LEFT; const NOW = 20.7; const LINE = 822; const LANE = 106; const K = 1.8;
const NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* months from April 2025, first and last */
/* where the words stand: in the bar, or after its end when the job was too short to hold them */
const JOBS = [["GSSoC'26", 0, 99, "#3a3150", LILAC, "gssoc26"], ["Student Activity Council, OIST", 3, 17, "#27324a", SKY, "sacoist"], ["Haron India", 4, 9, "#234032", MINT, "haronindia", 1], ["Zappian", 9, 99, LILAC, "#ffffff", "zappian-arrow"], ["EnTop Learning", 9, 13, "#234032", MINT, "entoplearning", 1], ["Logorhythms", 11, 99, "#40392e", "#e9e0c9", "logorhythms", 1], ["FlyRank AI", 13, 16, "#27324a", SKY, "flyrank-ai", 1]]
  .map(([org, from, to, fill, flash, logo, after]) => ({ org, from, to, fill, flash, logo, after, role: experience.find((e) => e.org === org).role }));

const FRAMES = gait.frames; const STRIDE = gait.stride * 100 * K;
const STAND = FRAMES.reduce((b, f, i) => (Math.abs(f[8] - f[14]) < Math.abs(FRAMES[b][8] - FRAMES[b][14]) ? i : b), 0);
const BONES = [[0, 6, 7, 8], [1, 11, 12], [0, 1, 2], [0, 3, 4, 5], [1, 9, 10]];
const T0 = 21.75; const T1 = 25.15; const XA = X0 - 60; const XB = X0 + NOW * MONTH;
const where = (t) => { const u = clamp((t - T0) / (T1 - T0)); return XA + (XB - XA) * (u < 0.86 ? u * 1.075 : 0.9245 + 0.0755 * out3((u - 0.86) / 0.14 * 0.72) / out3(0.72)); };
export const month = (t) => (where(t) - X0) / MONTH;
const when = (m) => { let a = T0; let b = T1; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (month(c) < m) a = c; else b = c; } return a; };
const STARTS = JOBS.map((j) => Math.max(22.05, when(j.from)));
export const STEPS = STARTS;

function camera(t) { const k = io3((t - 22.35) / 1.15); const s = mix(1.75, 1, k); return { s, x: mix(where(t), 540, k), y: mix(LINE - 130, 960, k), sx: mix(470, 540, k), sy: 960 }; }

export function figure(g, x, a, line, floor = LINE, k = K, from = XB) {
  const f = ((STAND + ((x - from) / (gait.stride * 100 * k)) * FRAMES.length) % FRAMES.length + FRAMES.length) % FRAMES.length;
  const A = FRAMES[Math.floor(f)]; const B = FRAMES[(Math.floor(f) + 1) % FRAMES.length]; const m = f % 1;
  const at = (j) => [x + (A[j * 2] + (B[j * 2] - A[j * 2]) * m) * k, floor - 3 - (A[j * 2 + 1] + (B[j * 2 + 1] - A[j * 2 + 1]) * m) * k];
  g.lineWidth = line;
  BONES.forEach((bone, n) => { g.globalAlpha = a * (n < 2 ? 0.5 : 1); g.beginPath(); bone.forEach((j, q) => (q ? g.lineTo(...at(j)) : g.moveTo(...at(j)))); g.stroke(); });
  const [hx, hy] = at(2); g.globalAlpha = a; g.beginPath(); g.arc(hx, hy - 2 * k, 11 * k, 0, 7); g.stroke();
}
function draw(g, t) {
  const c = camera(t); const x = where(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920);
  g.setTransform(c.s, 0, 0, c.s, c.sx - c.x * c.s, c.sy - c.y * c.s);
  g.lineCap = g.lineJoin = "round";
  const gone = 1 - lin((t - 25.72) / 0.3);
  g.strokeStyle = LILAC;
  const step = STRIDE / 9;
  for (let n = Math.ceil((XA - x) / step + x / step); n * step < x - 4; n++) { const px = n * step; const far = (x - px) / 560; if (far < 1) figure(g, px, 0.6 * (1 - far) ** 1.5 * gone, 2.2); }
  g.strokeStyle = PALE; figure(g, x, gone, 6);
}

export function Experience({ t }) {
  if (t < 21.7) return null;
  const c = camera(t); const m = Math.max(0, month(t)); const cal = Math.floor(clamp(m, 0, NOW)) + 3;
  const gone = in3((t - 25.62) / 0.34);
  return (
    <div style={{ position: "absolute", inset: 0, background: BLACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${c.sx - c.x * c.s}px, ${c.sy - c.y * c.s}px) scale(${c.s})` }}>
        <div style={{ position: "absolute", left: -200, top: LINE, width: 1600, height: 4, background: "#4a4452", opacity: 1 - gone }} />
        {[0, 3, 6, 9, 12, 15, 18].map((q) => <div key={q} style={{ position: "absolute", left: X0 + q * MONTH, top: LINE, width: 3, height: 16, background: "#4a4452", opacity: 1 - gone }} />)}
        {JOBS.map((j, i) => {
          const at = STARTS[i]; const k = out5((t - at) / 0.45);
          if (t < at) return null;
          const w = Math.max(88, (Math.min(j.to, m) - j.from) * MONTH);
          const y = LINE + 44 + i * LANE;
          const flash = 1 - lin((t - at) / 0.42);
          const lilac = j.fill === LILAC;
          const show = out5((t - at - 0.05) / 0.45);
          const words = (
            <div style={{ position: "absolute", left: j.after ? w + 18 : 96, top: 4, whiteSpace: "pre", opacity: clamp(show * 1.5), transform: `translateX(${(1 - show) * 60}px)` }}>
              <div style={{ fontSize: 43, lineHeight: "46px", fontWeight: 680, letterSpacing: "-0.025em", color: lilac ? INK : PALE }}>{j.org}</div>
              <div style={{ fontSize: 30, lineHeight: "33px", fontWeight: 500, letterSpacing: "-0.012em", color: lilac ? "#3b2f63" : GREY }}>{j.role}</div>
            </div>
          );
          return (
            <div key={j.org} style={{ position: "absolute", left: X0 + j.from * MONTH, top: y, transform: `translateY(${(1 - k) * -40 + gone * (300 + i * 60)}px)`, opacity: clamp(k * 3) * (1 - gone) }}>
              <div style={{ position: "absolute", left: 0, top: 0, width: w, height: 90, borderRadius: 14, background: j.to < 99 && !j.after ? `linear-gradient(90deg, ${j.fill} 45%, ${j.fill}00)` : j.fill, overflow: "hidden" }}>{lilac && words}<div style={{ position: "absolute", inset: 0, background: j.flash, opacity: flash }} /></div>
              <Img src={staticFile(`logos/${j.logo}.webp`)} style={{ position: "absolute", left: 12, top: 12, width: 66, height: 66, objectFit: "cover", borderRadius: 12, background: "#fff" }} />
              {!lilac && words}
              {j.to === 99 && <div style={{ position: "absolute", left: w - 34, top: 37, width: 16, height: 16, borderRadius: 8, background: lilac ? INK : MINT, transform: `scale(${out5((t - 25.0 - i * 0.03) / 0.3)})` }} />}
            </div>
          );
        })}
      </div>
      <Drawn t={t} draw={draw} />
      <Box x={LEFT - 6} y={302} style={{ opacity: 1 - gone }}><Letters text="Experience" t={t} at={23.0} step={0.02} dur={0.5} size={112} weight={750} /></Box>
      <Box x={600} y={334} w={400} style={{ textAlign: "right", fontSize: 56, fontWeight: 600, letterSpacing: "-0.02em", color: LILAC, fontVariantNumeric: "tabular-nums", opacity: out3((t - 23.2) / 0.3) * (1 - gone) }}>{NAMES[cal % 12]} {2025 + Math.floor(cal / 12)}</Box>
    </div>
  );
}
export const FOOT = [XB, LINE - 170];
