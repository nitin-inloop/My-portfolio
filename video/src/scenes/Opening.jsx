import { Img, staticFile } from "remotion";
import { back, Badge, BONE, Box, Dot, fit, GREY, H, in3, INK, io3, io5, knock, LEFT, Letters, LILAC, lin, MINT, mix, out3, out5, PALE, Plate, W, Words } from "../lib.jsx";
import marks0 from "../../public/plates/hook.0.json";
import marks1 from "../../public/plates/hook.1.json";
import marks2 from "../../public/plates/hook.2.json";
import marks3 from "../../public/plates/hook.3.json";

const MARKS = { ...marks0, ...marks1, ...marks2, ...marks3 };

/* 0 to 2: an eye opens, looks about, finds you, and says hello out of its pupil. The camera goes in. */
export function Hook({ t }) {
  return t < 2 ? <Plate name="hook" t={t} last={119} /> : null;
}

/* "Hi, I'm" starts in the pupil and ends as the first line of the name. */
const HI = 104;
export function Hi({ t }) {
  if (t < 1 || t >= 6) return null;
  const [px, py, r] = MARKS[Math.min(119, Math.floor(t * 60 + 1e-6))];
  const k = io3((t - 1.88) / 0.3);
  const size = mix(Math.min(r * 0.5, 190), HI, k);
  const wide = 2.95;
  const x = mix(px - (size * wide) / 2, LEFT, k);
  const y = mix(py - size * 0.52 + Math.min(r, 380) * 0.2, 438, k);
  return (
    <Box x={x} y={y} style={{ width: W }}>
      <Letters text="Hi, I'm" t={t} at={1.02} step={0.022} dur={0.32} size={size} weight={600} color={k > 0 ? LILAC : PALE} />
    </Box>
  );
}

/* 2 to 5: the name. */
export function Name({ t }) {
  const size = fit("Mishra", 750, 790, 292);
  const ring = out3((t - 1.94) / 0.75);
  const drift = 1 + 0.018 * (t - 2);
  const print = io3((t - 3.0) / 0.55);
  return (
    <div style={{ position: "absolute", inset: 0, background: INK }}>
      {t < 2.75 && (
        <div style={{ position: "absolute", left: 540 - 1500, top: 880 - 1500, width: 3000, height: 3000, borderRadius: "50%", opacity: 0.9 * (1 - ring), background: `repeating-conic-gradient(${BONE} 0deg 1.1deg, transparent 1.1deg 3.2727deg)`, maskImage: `radial-gradient(circle, transparent ${16 + 40 * ring}%, #000 ${19 + 40 * ring}%, #000 ${24 + 46 * ring}%, transparent ${26 + 46 * ring}%)` }} />
      )}
      <div style={{ position: "absolute", inset: 0, transform: `scale(${drift}) translateY(${knock(t, 2, 14)}px)`, transformOrigin: "80px 800px" }}>
        <Box x={LEFT - size * 0.04} y={548}><Letters text="Nitin" t={t} at={2.08} step={0.028} dur={0.6} size={size} weight={750} from={100} /></Box>
        <Box x={LEFT - size * 0.04} y={548 + size * 0.93}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <Letters text="Mishra" t={t} at={2.22} step={0.028} dur={0.6} size={size} weight={750} from={100} />
            <Badge size={size * 0.36} style={{ marginLeft: size * 0.13, transform: `translateY(${size * 0.04}px) scale(${back(2.4)((t - 2.5) / 0.4)}) rotate(${(1 - out5((t - 2.5) / 0.6)) * -200}deg)` }} />
          </div>
        </Box>
        <Box x={LEFT} y={1150} w={390} h={390} style={{ borderRadius: 52, overflow: "hidden", transform: `translateY(${(1 - out5((t - 2.72) / 0.6)) * 900}px) rotate(${(1 - out5((t - 2.72) / 0.8)) * 14}deg)` }}>
          <Img src={staticFile("site/nitin-print.webp")} style={{ position: "absolute", width: 390, height: 390, imageRendering: "auto" }} />
          <Img src={staticFile("site/nitin.webp")} style={{ position: "absolute", width: 390, height: 390, clipPath: `inset(0 0 ${(1 - print) * 100}% 0)` }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: print * 390 - 5, height: 5, background: BONE, opacity: print > 0 && print < 1 ? 1 : 0 }} />
        </Box>
        <Box x={516} y={1150} w={520} h={390} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <Letters text="AI Engineer" t={t} at={3.0} step={0.018} dur={0.45} size={84} weight={700} />
            <Words text="Multimodal &" t={t} at={3.5} style={{ fontSize: 58, lineHeight: 1.14, fontWeight: 500, color: GREY, marginTop: 24 }} />
            <Words text="Agentic Systems" t={t} at={3.62} style={{ fontSize: 58, lineHeight: 1.14, fontWeight: 500, color: GREY }} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: lin((t - 4) / 0.1), height: 106 }}>
            <Dot t={t} size={24} />
            <div><Words text="Products before" t={t} at={4.0} step={0.05} style={{ fontSize: 44, lineHeight: 1.16, fontWeight: 600, color: PALE }} /><Words text="Pitch Decks!" t={t} at={4.12} step={0.05} style={{ fontSize: 44, lineHeight: 1.16, fontWeight: 600, color: PALE }} /></div>
          </div>
        </Box>
      </div>
    </div>
  );
}

/* 5 to 6: three papers slam in with the sentence; then the first one takes the whole frame. */
const STRIPS = [["Designing", LILAC, -1, 455], ["AI systems", BONE, 1, 960], ["that can", MINT, -1, 1465]];
/* 37.7 to 38, reel only: the lid of the first picture comes down over the last one, so that the loop has no seam. */
export function Shut({ t }) {
  const k = in3((t - 37.72) / 0.2);
  if (t < 37.72) return null;
  const edge = "0 45.5%, 18% 47.4%, 50% 49.4%, 82% 47.2%, 100% 45.5%";
  return [[`polygon(0 0, 100% 0, 100% 45.5%, 82% 47.2%, 50% 49.4%, 18% 47.4%, 0 45.5%)`, -1], [`polygon(${edge}, 100% 100%, 0 100%)`, 1]].map(([c, d]) => <Img key={d} src={staticFile("plates/hook/000.webp")} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, clipPath: c, transform: `translateY(${d * (1 - k) * 1010}px)` }} />);
}
export function Strips({ t }) {
  if (t < 4.96) return null;
  const open = io5((t - 5.72) / 0.3);
  const size = fit("AI systems", 750, 930);
  return STRIPS.map(([text, paper, dir, mid], i) => {
    const at = 5 + i * 0.25;
    const k = out5((t - at) / 0.34);
    if (t < at) return null;
    const top = i === 0 ? 0 : mix(i * 640, H + (i - 1) * 640, open);
    const tall = i === 0 ? mix(640, H, open) : 640;
    return (
      <Box key={text} x={0} y={top} w={W} h={tall} style={{ background: paper, overflow: "hidden", transform: `translateX(${(1 - k) * dir * W}px)` }}>
        <Box x={LEFT - 8} y={mid - i * 640 - size * 0.58 - (i === 0 ? open * 900 : 0)} style={{ transform: `translateX(${(1 - out5((t - at - 0.03) / 0.5)) * dir * 460}px)`, fontSize: size, fontWeight: 750, lineHeight: 1, letterSpacing: "-0.035em", color: INK, whiteSpace: "pre" }}>{text}</Box>
      </Box>
    );
  });
}
