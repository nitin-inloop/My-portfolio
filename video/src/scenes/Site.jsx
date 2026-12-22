import { Img, staticFile } from "remotion";
import { back, BLACK, BONE, Box, clamp, Dot, fit, H, in3, INK, io3, io5, LEFT, Letters, lin, mix, out3, out5, PALE, plate, smooth, URL_TEXT, W } from "../lib.jsx";

/* 12 to 16: the three plates stand up as columns, shrink into the top of the real page, and the camera
   backs away from it until it is a window on a table, with the phone beside it. Page px are the site's own,
   at a window 1000 wide. */
const PAGE = 1000;
const PANE = 1180;
const FILM = [74, 64, 852, 275];
const COLS = [[0, 576], [576, 664], [1240, 680]].map(([x, w]) => [74 + (x / 1920) * 852, (w / 1920) * 852]);
const SRC = [["reason", 1.0], ["perceive", 0.5], ["act", 0.85]];
/* how far the page has gone down, in page px, and when it goes on */
const STOPS = [[14.5, 545], [15, 1100], [15.5, 1690]];
const PHONE = [[14.5, 640], [15, 1770], [15.5, 2520]];
const roll = (t, stops) => stops.reduce((y, [at, to], i) => mix(y, to, io5((t - at + 0.06) / 0.42)), 0);

function Clock() {
  return (
    <Box x={724} y={278} w={186} style={{ textAlign: "right" }}>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 3 }}>{[..."193841"].map((d, i) => <span key={i} style={{ width: 15, marginRight: i % 2 && i < 5 ? 4 : 0, height: 20, borderRadius: 4, background: "#17141a", color: "#fff", fontSize: 16, fontWeight: 700, lineHeight: "20px", textAlign: "center" }}>{d}</span>)}</div>
      <div style={{ color: INK, fontSize: 13.5, marginTop: 5, fontWeight: 500 }}>Bhopal, India</div>
    </Box>
  );
}

export function Site({ t }) {
  if (t < 12) return null;
  const fall = in3((t - 15.86) / 0.3);
  const fold = io5((t - 12.94) / 0.46);
  const away = io3((t - 13.55) / 0.85);
  const s0 = W / FILM[2];
  const s = mix(s0, 0.77, away) * (1 + 0.03 * clamp((t - 14.4) / 1.6));
  /* the page point that is held at a screen point */
  const px = mix(500, 500, away); const py = mix(FILM[1] + FILM[3] / 2, PANE / 2 - 30, away);
  const sx = mix(540, 496, away); const sy = mix(860, 1156, away);
  const ry = mix(0, -17, away) + 7 * smooth((t - 14.2) / 1.8) * away; const rx = mix(0, 7, away) - 2 * smooth((t - 14.2) / 1.8);
  const y = roll(t, STOPS);
  const n = String(Math.min(120, Math.max(1, Math.floor((t - 13.1) * 30) + 1))).padStart(3, "0");
  const done = t > 13.42;
  /* parts of the page come up from below once the hero has landed */
  const parts = [[0, 60, 0], [339, 230, 0.05], [569, 160, 0.13], [729, 337, 0.2], [1066, 2000, 0.28]];
  const bar = out5((t - 13.62) / 0.5);
  return (
    <div style={{ position: "absolute", inset: 0, background: t < 13.0 || t >= 16 ? "transparent" : BLACK, overflow: "hidden" }}>
      {/* the table comes down behind the window like a sheet of paper */}
      {t > 13.5 && t < 16 && <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H * out3((t - 13.5) / 0.3), background: BONE }} />}
      {t > 13.9 && t < 16 && (
        <div style={{ transform: `translateY(${-fall * 700}px)` }}>
          <Box x={LEFT - 8} y={302}><Letters text="Portfolio" t={t} at={13.98} step={0.02} dur={0.5} size={176} weight={750} color={INK} /></Box>
          <Box x={LEFT - 6} y={464}><Letters text="Showcase" t={t} at={14.2} step={0.022} dur={0.5} size={176} weight={750} color={INK} /></Box>
        </div>
      )}
      <div style={{ position: "absolute", inset: 0, perspective: 2100, perspectiveOrigin: "50% 48%", transform: `translateY(${fall * 1700}px) rotate(${fall * -7}deg)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d", transform: `translate(${sx}px, ${sy}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s}) translate(${-px}px, ${-py}px)` }}>
          {/* the window */}
          <Box x={0} y={-64 * bar} w={PAGE} h={PANE + 64 * bar} style={{ borderRadius: 26 * away, overflow: "hidden", background: BLACK, boxShadow: `0 ${70 * away}px ${130 * away}px rgba(21,16,31,${0.42 * away})`, opacity: t < 13.0 ? 0 : 1 }}>
            <Box x={0} y={0} w={PAGE} h={64} style={{ background: "#211d27", display: "flex", alignItems: "center", padding: "0 24px", gap: 11, boxSizing: "border-box", opacity: bar }}>
              {["#6b6474", "#6b6474", "#6b6474"].map((c, i) => <span key={i} style={{ width: 15, height: 15, borderRadius: 8, background: c }} />)}
              <span style={{ margin: "0 auto", padding: "7px 44px", borderRadius: 12, background: "#322d3a", color: PALE, fontSize: 24, fontWeight: 550, letterSpacing: "-.01em", transform: "translateX(-38px)" }}>{URL_TEXT}</span>
            </Box>
            <Box x={0} y={64 * bar} w={PAGE} h={PANE} style={{ overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 0, top: -y, width: PAGE, height: 3067 }}>
                {parts.map(([top, tall, wait], i) => {
                  const k = out5((t - 13.22 - wait) / 0.55);
                  return <Box key={i} x={0} y={top} w={PAGE} h={tall} style={{ overflow: "hidden", opacity: clamp(k * 1.5), transform: `translateY(${(1 - k) * 240}px)` }}><Img src={staticFile("site/wide.webp")} style={{ position: "absolute", left: 0, top: -top, width: PAGE, height: 3067 }} /></Box>;
                })}
                {done && <Box x={FILM[0]} y={FILM[1]} w={FILM[2]} h={FILM[3]} style={{ borderRadius: 14, overflow: "hidden", opacity: lin((t - 13.42) / 0.14) }}><Img src={staticFile(`film/${n}.jpg`)} style={{ width: "100%", height: "100%" }} /></Box>}
                {done && <div style={{ opacity: lin((t - 13.45) / 0.15) }}><Clock /></div>}
                {done && <Box x={86} y={289} w={124} h={52} style={{ overflow: "hidden", borderRadius: "24px 24px 0 0", opacity: out5((t - 13.4) / 0.3), transform: `translateY(${(1 - out5((t - 13.4) / 0.4)) * 60}px)` }}><Img src={staticFile("site/wide.webp")} style={{ position: "absolute", left: -86, top: -289, width: PAGE, height: 3067 }} /></Box>}
              </div>
            </Box>
          </Box>
          {/* the columns, in the page's own px, so that they land exactly on its hero */}
          {t < 13.6 && SRC.map(([name, u0], i) => {
            const rise = out5((t - 12 - i * 0.125) / 0.42);
            if (t < 12 + i * 0.125) return null;
            const full = [px + (i * 360 - sx) / s0, 360 / s0, py + (0 - sy) / s0, H / s0];
            const x = mix(full[0], COLS[i][0], fold); const w = mix(full[1], COLS[i][1], fold);
            const top = mix(full[2], FILM[1], fold); const h = mix(full[3], FILM[3], fold);
            const off = (1 - rise) * (i % 2 ? -1 : 1) * (H / s0);
            const last = 119; const u = Math.min(1.98, u0 + (t - 12) * 0.62);
            const r = 14 * fold;
            return (
              <Box key={name} x={x} y={top + off} w={w + 0.6} h={h} style={{ overflow: "hidden", background: ["#b7a6f6", BONE, "#86dfa3"][i], opacity: 1 - lin((t - 13.44) / 0.14), borderRadius: i === 0 ? `${r}px 0 0 ${r}px` : i === 2 ? `0 ${r}px ${r}px 0` : 0 }}>
                <Img src={plate(name, i === 2 ? 0.95 + (t - 12) * 0.5 : u, last)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: ["38% 46%", "50% 41%", "66% 60%"][i] }} />
              </Box>
            );
          })}
        </div>
        {/* the phone */}
        {t > 13.95 && (
          <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `translate(${826 + (1 - out5((t - 14) / 0.6)) * 600}px, ${1276 + (1 - out5((t - 14) / 0.6)) * 500}px) translateZ(190px) rotateX(${rx}deg) rotateY(${ry - 4}deg) rotate(${(1 - out5((t - 14) / 0.7)) * 24 + 2}deg) scale(.83)` }}>
            <Box x={-203} y={-420} w={406} h={840} style={{ borderRadius: 62, background: "#0e0c12", padding: 0, boxShadow: "0 50px 100px rgba(21,16,31,.5), inset 0 0 0 3px #3a3444" }}>
              <Box x={13} y={13} w={380} h={814} style={{ borderRadius: 50, overflow: "hidden", background: BLACK }}>
                <Img src={staticFile("site/phone.webp")} style={{ position: "absolute", left: 0, top: 34 - roll(t, PHONE), width: 380, height: 380 * (8152 / 780) }} />
                <Box x={0} y={0} w={380} h={34} style={{ background: BLACK }} />
                <Box x={140} y={10} w={100} h={26} style={{ borderRadius: 14, background: "#000" }} />
              </Box>
            </Box>
          </div>
        )}
      </div>
    </div>
  );
}
