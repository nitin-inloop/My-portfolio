import { Img, staticFile } from "remotion";
import { SiModelcontextprotocol, SiPython, SiReact, SiTypescript } from "react-icons/si";
import { projects, groups } from "../../../src/data.js";
import { Box, clamp, fit, H, in2, INK, io3, io5, knock, LEFT, measure, mix, out5, PALE, W, Words } from "../lib.jsx";

/* the same cloth as on the site's shelf */
const CLOTH = { Agents: ["#b7a6f6", "#5a45b8", "#d9cffd", "#8d78e0"], Products: ["#e9e0c9", "#a88d5c"], "Open source": ["#7fe79f", "#1f6b45"], Models: ["#9cc7ff", "#2b57ad", "#d4e6ff", "#5f95e6"] };
const DARK = ["#5a45b8", "#1f6b45", "#2b57ad"];
const ICON = { mcp: SiModelcontextprotocol, python: SiPython, react: SiReact, typescript: SiTypescript };
const ORDER = groups.flatMap((g) => projects.filter((p) => p.group === g)).map((p, i, all) => {
  const cloth = CLOTH[p.group][all.filter((q) => q.group === p.group).indexOf(p)];
  return { ...p, cloth, ink: DARK.includes(cloth) ? PALE : INK, Icon: ICON[p.stack[0]] };
});
export const BOOKS = ORDER;
/* when each page is open: two long looks, four on the beat, six on the half beat */
const LONG = [0.75, 0.75, 0.5, 0.5, 0.5, 0.5, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25];
export const OPENS = LONG.reduce((a, d) => [...a, a.at(-1) + d], [17]);
export const LANDS = ORDER.map((_, i) => 16 + (i * 1) / 12);
/* how far across and down each screenshot the part is that says most */
const PICK = { "context-labs": [50, 0], "access-labs": [50, 0], logorhythms: [50, 20], ledgerflow: [50, 0], affordly: [50, 0], "ghat-watch": [85, 0], backendfoundry: [15, 0], motionfoundry: [15, 0], pydev: [15, 0], diffumint: [97, 60], atmopredict: [60, 50], sonicpersona: [60, 0] };

const TALL = 80; const GAP = 6; const BASE = 1602;
function Pile({ t }) {
  const push = io5((t - 16.93) / 0.19);
  const n = LANDS.filter((at) => t >= at).length;
  const size = fit("12 projects", 750, 930);
  return (
    <div style={{ position: "absolute", inset: 0, background: INK, transform: `translateY(${LANDS.reduce((a, at) => a + knock(t, at, 7, 0.16), 0)}px)` }}>
      <div style={{ position: "absolute", left: LEFT - 10, top: 322, fontSize: size, fontWeight: 750, lineHeight: 1, letterSpacing: "-0.035em", color: PALE, whiteSpace: "pre", opacity: 1 - push }}>
        <span style={{ display: "inline-block", width: measure("12", 750) * size, textAlign: "right", marginRight: size * 0.24, transform: `scale(${1 + 0.12 * Math.max(0, 1 - (t - (LANDS[n - 1] ?? 16)) / 0.08)})`, transformOrigin: "0 80%" }}>{Math.max(1, n)}</span>project{n > 1 ? "s" : ""}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: BASE, height: 7, background: "#3a3444" }} />
      {ORDER.map((p, j) => {
        const i = ORDER.length - 1 - j;                     /* the first project lies on top, so it comes last */
        const at = LANDS[i];
        const k = (t - at + 0.2) / 0.2;
        if (k < 0) return null;
        const press = LANDS.reduce((a, l, q) => a + (q > i ? knock(t, l, 3, 0.14) : 0), 0);
        const fly = k < 1 ? -(1 - in2(k)) * 1500 : -Math.abs(Math.sin((t - at) * 26)) * 16 * Math.exp(-(t - at) * 16);
        const tilt = (k < 1 ? (1 - k) * (i % 2 ? 16 : -13) : Math.sin((t - at) * 40) * 1.1 * Math.exp(-(t - at) * 14));
        const x = 60 + ((i * 37) % 11) * 5; const top = BASE - (i + 1) * (TALL + GAP);
        const on = j === 0;
        return (
          <Box key={p.slug} x={mix(x, 0, on ? push : 0)} y={mix(top, 0, on ? push : 0)} w={mix(900, W, on ? push : 0)} h={mix(TALL, H, on ? push : 0)} style={{ zIndex: on ? 5 : 1, background: `linear-gradient(#ffffff2e, #0000 16%, #0000 74%, #00000038), ${p.cloth}`, borderRadius: mix(7, 0, on ? push : 0), color: p.ink, transform: `translateY(${fly + press}px) rotate(${tilt}deg)`, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 24, top: 0, bottom: 0, width: 4, background: p.ink, opacity: 0.8 * (1 - (on ? push : 0)) }} />
            <div style={{ position: "absolute", right: 86, top: 0, bottom: 0, width: 4, background: p.ink, opacity: 0.8 * (1 - (on ? push : 0)) }} />
            <div style={{ position: "absolute", left: 56, top: 0, lineHeight: `${TALL - 3}px`, fontSize: 48, fontWeight: 650, letterSpacing: "-0.02em", opacity: 1 - (on ? push * 3 : 0) }}>{p.name}</div>
            {p.Icon && <p.Icon style={{ position: "absolute", right: 24, top: 20, width: 40, height: 40, opacity: 1 - (on ? push * 3 : 0) }} />}
          </Box>
        );
      })}
    </div>
  );
}

function Page({ p, i, t }) {
  const at = OPENS[i]; const long = LONG[i];
  const u = t - at;
  const size = fit(p.name, 750, 936, 230);
  const quick = long < 0.4;
  const enter = i === 0 ? out5((u - 0.06) / 0.45) : out5((u + 0.2) / 0.42);
  const [x, y] = PICK[p.slug]; const rise = i === 0 ? (1 - enter) * 700 : 0;
  const w = 940; const h = quick ? 760 : 640;
  const pan = clamp(u / (long + 0.2));
  return (
    <div style={{ position: "absolute", inset: 0, background: p.cloth, color: p.ink }}>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, #0000003d, #0000 5%)" }} />
      <Box x={LEFT - 6} y={318 + (i === 0 ? (1 - enter) * 160 : 0)} style={{ fontSize: 46, fontWeight: 600, letterSpacing: "-0.02em", opacity: 0.72 }}>{p.group}</Box>
      <Box x={LEFT - 10} y={380 + (230 - size) * 0.5 - 6 + (i === 0 ? (1 - enter) * 220 : 0)} style={{ fontSize: size, fontWeight: 750, lineHeight: 1.06, letterSpacing: "-0.035em", whiteSpace: "pre" }}>{p.name}</Box>
      <Box x={70} y={648 + rise} w={w} h={h} style={{ borderRadius: 18, overflow: "hidden", background: "#000", boxShadow: "0 34px 70px #0000004d" }}>
        <Img src={staticFile(`${p.img.slice(1)}`)} style={{ position: "absolute", maxWidth: "none", ...place(x, y, w, h, pan, p.slug) }} />
      </Box>
      {!quick && <Words text={p.line} t={t} at={at + (i === 0 ? 0.2 : -0.02)} step={0.014} dur={0.3} style={{ position: "absolute", left: LEFT - 4, top: 1330 + rise * 0.3, width: 930, fontSize: 52, lineHeight: 1.2, fontWeight: 550 }} />}
    </div>
  );
}
/* fill the window with the part of the screenshot that says most, and drift across it */
function place(x, y, w, h, pan, slug) {
  const ratio = { atmopredict: 600 / 338, ledgerflow: 1800 / 909, diffumint: 1800 / 970, motionfoundry: 1800 / 937, pydev: 1800 / 926 }[slug] ?? 1800 / 911;
  const tall = Math.max(h, w / ratio) * (1.01 + 0.06 * pan); const wide = tall * ratio;
  return { width: wide, height: tall, left: -(wide - w) * (x / 100), top: -(tall - h) * (y / 100) };
}

export function Projects({ t }) {
  if (t < 16) return null;
  const now = OPENS.findLastIndex((at) => t >= at);
  const pages = [];
  if (t < 17.1) return <Pile t={t} />;
  /* every page lies under the one before it and is there when that one turns */
  for (let i = Math.min(ORDER.length - 1, now + 1); i >= Math.max(0, now - 1); i--) {
    const off = OPENS[i + 1];                                  /* the moment the next page is flat */
    const turn = Math.min(0.3, LONG[i] * 0.62);
    const k = io3((t - off + turn * 0.72) / turn);
    if (k >= 1) continue;
    const a = -k * 118;
    pages.push(
      <div key={i} style={{ position: "absolute", inset: 0, transformOrigin: "0 50%", transform: k > 0 ? `rotateY(${a}deg) skewY(${Math.sin(k * Math.PI) * -5}deg)` : "none", backfaceVisibility: "hidden", overflow: "hidden" }}>
        <Page p={ORDER[i]} i={i} t={t} />
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(90deg, rgba(0,0,0,${0.1 * k}), rgba(255,255,255,${0.28 * Math.sin(k * Math.PI)}) 46%, rgba(0,0,0,${0.55 * k}))` }} />
      </div>,
    );
    if (k > 0) pages.splice(-1, 0, <div key={`s${i}`} style={{ position: "absolute", inset: 0, background: `linear-gradient(90deg, rgba(0,0,0,${0.55 * (1 - k)}), rgba(0,0,0,${0.18 * (1 - k)}))` }} />);
  }
  return <div style={{ position: "absolute", inset: 0, perspective: 2600, perspectiveOrigin: "50% 45%", overflow: "hidden", background: now >= 11 ? "transparent" : ORDER[now + 1].cloth }}>{pages}</div>;
}
