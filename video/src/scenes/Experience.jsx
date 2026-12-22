import { Img, staticFile } from "remotion";
import gait from "../../../src/gait.json";
import { experience } from "../../../src/data.js";
import { BLACK, Box, clamp, Drawn, GREY, in3, INK, io3, LEFT, Letters, LILAC, lin, MINT, mix, out3, out5, PALE, SKY } from "../lib.jsx";

/* 22 to 26: a figure walks on, and what he does and did is laid out below him, a row on every beat: what he is building first. */
const MONTH = 30.6; const X0 = LEFT; const NOW = 20.7; const LINE = 822; const K = 1.8;
const ROWS = [["Logorhythms", 22.05, LILAC, "#ffffff", "logorhythms"], ["Zappian", 22.5, "#352b52", LILAC, "zappian-arrow"], ["Haron India", 23.0, "#234032", MINT, "haronindia"], ["GSSoC'26", 23.5, "#27324a", SKY, "gssoc26"],
  ["FlyRank AI", 24.0, "#1d1a24", GREY, "flyrank-ai"], ["EnTop Learning", 24.25, "#1d1a24", GREY, "entoplearning"], ["Student Activity Council, OIST", 24.5, "#1d1a24", GREY, "sacoist"]]
  .map(([org, at, fill, flash, logo], i) => {
    const e = experience.find((q) => q.org === org); const big = i < 4;
    return { org, at, fill, flash, logo, big, now: e.years.endsWith("Present"), years: e.years, role: e.type === "Internship" && !/intern/i.test(e.role) ? `Intern · ${e.role}` : e.role, y: LINE + 40 + (big ? i * 118 : 4 * 118 + (i - 4) * 88), h: big ? 106 : 78 };
  });

const FRAMES = gait.frames; const STRIDE = gait.stride * 100 * K;
const STAND = FRAMES.reduce((b, f, i) => (Math.abs(f[8] - f[14]) < Math.abs(FRAMES[b][8] - FRAMES[b][14]) ? i : b), 0);
const BONES = [[0, 6, 7, 8], [1, 11, 12], [0, 1, 2], [0, 3, 4, 5], [1, 9, 10]];
const T0 = 21.75; const T1 = 25.15; const XA = X0 - 60; const XB = X0 + NOW * MONTH;
const where = (t) => { const u = clamp((t - T0) / (T1 - T0)); return XA + (XB - XA) * (u < 0.86 ? u * 1.075 : 0.9245 + 0.0755 * out3((u - 0.86) / 0.14 * 0.72) / out3(0.72)); };
export const STEPS = ROWS.map((r) => r.at);

function camera(t) { const k = io3((t - 22.2) / 0.95); const s = mix(1.4, 1, k); return { s, x: mix(where(t), 540, k), y: mix(LINE - 130, 960, k), sx: mix(420, 540, k), sy: 960 }; }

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
  const c = camera(t); const gone = in3((t - 25.62) / 0.34);
  return (
    <div style={{ position: "absolute", inset: 0, background: BLACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${c.sx - c.x * c.s}px, ${c.sy - c.y * c.s}px) scale(${c.s})` }}>
        <div style={{ position: "absolute", left: -200, top: LINE, width: 1600, height: 4, background: "#4a4452", opacity: 1 - gone }} />
        {ROWS.map((r, i) => {
          if (t < r.at) return null;
          const k = out5((t - r.at) / 0.5); const show = out5((t - r.at - 0.06) / 0.45); const first = i === 0; const side = r.big ? 78 : 54; const pad = (r.h - side) / 2;
          return (
            <div key={r.org} style={{ position: "absolute", left: LEFT, top: r.y, width: 920, height: r.h, transform: `translateY(${gone * (300 + i * 60)}px)`, opacity: 1 - gone }}>
              <div style={{ position: "absolute", left: 0, top: 0, width: mix(r.h, 920, k), height: r.h, borderRadius: 18, background: r.fill, overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, background: r.flash, opacity: 1 - lin((t - r.at) / 0.42) }} /></div>
              <Img src={staticFile(`logos/${r.logo}.webp`)} style={{ position: "absolute", left: pad, top: pad, width: side, height: side, objectFit: "cover", borderRadius: r.big ? 14 : 11, background: "#fff" }} />
              <div style={{ position: "absolute", left: side + pad * 2 + 8, top: 0, height: r.h, display: "flex", flexDirection: "column", justifyContent: "center", whiteSpace: "pre", opacity: clamp(show * 1.5), transform: `translateX(${(1 - show) * 60}px)` }}>
                <div style={{ fontSize: r.big ? 47 : 35, lineHeight: r.big ? "51px" : "37px", fontWeight: 680, letterSpacing: "-0.025em", color: first ? INK : PALE }}>{r.org}</div>
                <div style={{ fontSize: r.big ? 31 : 25, lineHeight: r.big ? "36px" : "28px", fontWeight: 500, letterSpacing: "-0.012em", color: first ? "#3b2f63" : GREY }}>{r.role}</div>
              </div>
              <div style={{ position: "absolute", right: 26, top: r.big ? 17 : 0, height: r.big ? 46 : r.h, display: "flex", alignItems: "center", gap: 14, fontSize: r.big ? 28 : 24, fontWeight: 560, letterSpacing: "-0.01em", fontVariantNumeric: "tabular-nums", whiteSpace: "pre", color: first ? "#3b2f63" : GREY, opacity: out3((t - r.at - 0.2) / 0.3) }}>
                {r.now && <span style={{ width: 15, height: 15, borderRadius: 8, background: first ? INK : MINT }} />}{r.years}
              </div>
            </div>
          );
        })}
      </div>
      <Drawn t={t} draw={draw} />
      <Box x={LEFT - 6} y={302} style={{ opacity: 1 - gone }}><Letters text="Experience" t={t} at={22.55} step={0.02} dur={0.5} size={112} weight={750} /></Box>
    </div>
  );
}
export const FOOT = [XB, LINE - 170];
