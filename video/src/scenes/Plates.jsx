import { Img, staticFile } from "remotion";
import { back, clamp, fit, H, in3, INK, io3, LEFT, LILAC, MINT, mix, out3, Plate, plate, spring, W } from "../lib.jsx";
import p0 from "../../public/plates/perceive.0.json";
import p1 from "../../public/plates/perceive.1.json";
import p2 from "../../public/plates/perceive.2.json";
import p3 from "../../public/plates/perceive.3.json";

const PUPIL = { ...p0, ...p1, ...p2, ...p3 };
const word = (size) => ({ position: "absolute", whiteSpace: "pre", fontSize: size, lineHeight: 1, letterSpacing: "-0.035em", color: INK });

/* 6 to 8: nerve cells grow, and the word lights with the signals that run down through them. */
export function Reason({ t }) {
  const u = t - 6;
  const size = fit("reason", 800, 960);
  const pulses = [0.72, 1.12, 1.5].map((p) => p + 0.52);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: LILAC }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${1.02 + 0.03 * u})`, transformOrigin: "50% 70%" }}><Plate name="reason" t={u} last={119} /></div>
      <div style={{ ...word(size), left: LEFT - 24, top: 1455 - size * 0.62 }}>
        {[..."reason"].map((c, i) => {
          const at = 0.5 + i * 0.083;
          const k = back(1.8)((u - at) / 0.36);
          const lit = Math.max(...pulses.map((p) => Math.exp(-(((u - p - Math.abs(i - 2.5) * 0.03) / 0.09) ** 2))));
          return <span key={c + i} style={{ display: "inline-block", visibility: u < at ? "hidden" : "visible", fontWeight: Math.round(mix(300, 800, clamp(k)) + lit * 100), transformOrigin: "50% 86%", transform: `translateY(${(1 - k) * 0.35 - lit * 0.05}em) scale(${mix(0.4, 1, k)})`, WebkitTextStroke: `${size * 0.13}px ${LILAC}`, paintOrder: "stroke fill" }}>{c}</span>;
        })}
      </div>
    </div>
  );
}

/* 8 to 10: the lids shut over that, open again, and the word comes into focus as the eye runs along it. */
export function Perceive({ t }) {
  const u = t - 8;
  const shut = in3((u + 0.16) / 0.16);
  if (u < -0.16) return null;
  const size = fit("perceive", 800, 950);
  if (u < 0) {
    const lid = "polygon(0 0, 100% 0, 100% 45.5%, 82% 47.2%, 50% 49.4%, 18% 47.4%, 0 45.5%)";
    const low = "polygon(0 45.5%, 18% 47.4%, 50% 49.4%, 82% 47.2%, 100% 45.5%, 100% 100%, 0 100%)";
    return [[lid, -1], [low, 1]].map(([c, d]) => <Img key={d} src={plate("perceive", 0, 119)} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, clipPath: c, transform: `translateY(${d * (1 - shut) * 1010}px)` }} />);
  }
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <Plate name="perceive" t={u} last={119} />
      <div style={{ ...word(size), left: LEFT - 16, top: 1316 - size * 0.62 }}>
        {[..."perceive"].map((c, i) => {
          const at = 0.16 + i * 0.1;
          const k = out3((u - at) / 0.36);
          return <span key={i} style={{ display: "inline-block", fontWeight: 800, opacity: clamp(k * 2.2), filter: k < 0.995 ? `blur(${(1 - k) * 38}px)` : "none", transform: `scale(${mix(1.5, 1, k)})` }}>{c}</span>;
        })}
      </div>
    </div>
  );
}

/* 10 to 12: what the eye sees comes out of its pupil: a wave, with the word between the sky and the crest. */
export function Act({ t }) {
  const u = t - 9.6;
  if (u < 0) return null;
  const [px, py, r] = PUPIL[Math.min(119, Math.floor((t - 8) * 60 + 1e-6))] ?? PUPIL[119];
  const open = in3(u / 0.4) * 0.55 + io3(u / 0.4) * 0.45;
  const size = 700;
  const dive = in3((u - 1.9) / 0.55);
  const R = mix(r, 1500, open);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", clipPath: u < 0.42 ? `circle(${R}px at ${px}px ${py}px)` : "none", background: MINT }}>
      <Img src={staticFile("grain.png")} style={{ position: "absolute", width: W, height: H }} />
      <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 50%", transform: `scale(${1 + dive * 1.3}) translateY(${-dive * 420}px)` }}>
        <div style={{ ...word(size), left: 0, width: W, textAlign: "center", top: 850 - size * 0.86, fontWeight: 850, letterSpacing: "-0.045em" }}>
          {[..."act"].map((c, i) => {
            const at = 0.4 + i * 0.1;
            const k = u < at ? 0 : 1 - Math.abs(1 - spring(1.6, 7)((u - at) / 0.62));
            const bob = Math.sin((u - 0.8) * 4.4 - i * 0.9) * 0.012 * clamp((u - 0.9) * 3);
            return <span key={c} style={{ display: "inline-block", transform: `translateY(${(k - 1) * 1.9 + bob}em) rotate(${(1 - k) * (i - 1) * -14 + bob * 60}deg)` }}>{c}</span>;
          })}
        </div>
      </div>
      <Plate name="act" t={u} last={146} />
      {u < 0.42 && <div style={{ position: "absolute", left: px - R, top: py - R, width: R * 2, height: R * 2, borderRadius: "50%", border: `${mix(6, 46, open)}px solid ${INK}`, boxSizing: "border-box" }} />}
    </div>
  );
}
