import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, cancelRender, staticFile, Img } from "remotion";
import cues from "./cues.json";

/* Everything in the film is a function of `t`, seconds from its start, and one beat is half a second (120 bpm). */
export const W = 1080;
export const H = 1920;
export const INK = "#15101f";
export const BLACK = "#08070a";
export const BONE = "#e8e4da";
export const LILAC = "#b7a6f6";
export const MINT = "#86dfa3";
export const SKY = "#9cc7ff";
export const GREEN = "#1f6b45";
export const VIOLET = "#5a45b8";
export const PALE = "#f3f1ec";
export const GREY = "#b0abb5";
export const LEFT = 80;
/* the film proper starts when the eye opens, at 0; the voice speaks before that, from -PRE */
export const PRE = cues.pre;
export const END = cues.end;
/* the cut without the voice stays on its last picture this much longer, while the song fades */
export const HOLD = cues.hold;
export const URL_TEXT = "https://nitin.vision";

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lin = (x) => clamp(x);
export const out3 = (x) => 1 - (1 - clamp(x)) ** 3;
export const out5 = (x) => 1 - (1 - clamp(x)) ** 5;
export const in2 = (x) => clamp(x) ** 2;
export const in3 = (x) => clamp(x) ** 3;
export const io3 = (x) => { const c = clamp(x); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
export const io5 = (x) => { const c = clamp(x); return c < 0.5 ? 16 * c ** 5 : 1 - (2 - 2 * c) ** 5 / 2; };
export const smooth = (x) => { const c = clamp(x); return c * c * (3 - 2 * c); };
export const back = (s = 1.5) => (x) => { const c = clamp(x) - 1; return 1 + (s + 1) * c ** 3 + s * c ** 2; };
/* an under-damped spring let go at 0 and at rest by about 1 */
export const spring = (bounce = 2.2, damp = 6.5) => (x) => (x <= 0 ? 0 : 1 - Math.exp(-damp * x) * Math.cos(bounce * Math.PI * x));
/* from a to b while t goes from t0 to t1 */
export const go = (t, t0, t1, a = 0, b = 1, ease = out5) => a + (b - a) * ease((t - t0) / (t1 - t0));
export const mix = (a, b, k) => a + (b - a) * k;
export const between = (t, a, b) => t >= a && t < b;
export const rand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let r = Math.imul(a ^ (a >>> 15), 1 | a); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
/* a short knock that dies away: for the camera when something lands */
export const knock = (t, at, size = 10, len = 0.28) => (t < at || t > at + len ? 0 : Math.sin((t - at) * 78) * size * (1 - (t - at) / len) ** 2);

let font;
export function useFont() {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("font"));
  useEffect(() => {
    font ??= new FontFace("Albert", `url(${staticFile("albert-sans.woff2")}) format("woff2")`, { weight: "100 900" }).load().then((f) => document.fonts.add(f));
    font.then(() => { setReady(true); continueRender(handle); }).catch(cancelRender);
  }, [handle]);
  return ready;
}

let pen;
export function measure(text, weight, spacing = -0.035) {
  pen ??= document.createElement("canvas").getContext("2d");
  pen.font = `${weight} 100px Albert`;
  return pen.measureText(text).width / 100 + spacing * text.length;
}
/* where `Letters` puts every letter of a line, and how far below its top the line stands */
export function setting(text, weight, size, spacing = -0.035) {
  measure("a", weight);
  const box = pen.measureText("a"); let x = 0;
  const at = [...text].map((c) => { const from = x; x += (pen.measureText(c).width / 100 + spacing) * size; return from; });
  return { at, wide: x, down: size * (0.5 + (box.fontBoundingBoxAscent - box.fontBoundingBoxDescent) / 200) };
}
/* the size at which a line is just `width` wide */
export const fit = (text, weight, width, max = 999, spacing) => Math.min(max, width / measure(text, weight, spacing));

export const Box = ({ x = 0, y = 0, w, h, style, children, ...rest }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, ...style }} {...rest}>{children}</div>
);

/* Big type. Every letter comes up out of the line, thin, and takes on its weight as it settles. */
export function Letters({ text, t, at = 0, step = 0.028, dur = 0.55, size, weight = 700, from = 200, color = PALE, spacing = -0.035, style, out, ease = out5, dy = 1.05 }) {
  return (
    <div style={{ whiteSpace: "pre", fontSize: size, lineHeight: 1, color, letterSpacing: `${spacing}em`, ...style }}>
      {[...text].map((c, i) => {
        const k = ease((t - at - i * step) / dur);
        const gone = out === undefined ? 0 : in3((t - out - i * step * 0.5) / 0.3);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: "0.12em 0.06em 0.22em", margin: "-0.12em -0.06em -0.22em", verticalAlign: "top" }}>
            <span style={{ display: "inline-block", fontWeight: Math.round(mix(from, weight, k)), transform: `translateY(${(1 - k) * dy * 1.3 - gone * 1.4}em)`, visibility: t < at + i * step ? "hidden" : "visible" }}>{c}</span>
          </span>
        );
      })}
    </div>
  );
}

/* A line of running text, word by word. */
export function Words({ text, t, at = 0, step = 0.06, dur = 0.45, style, out }) {
  return (
    <div style={{ letterSpacing: "-0.015em", ...style }}>
      {text.split(" ").map((w, i) => {
        const k = out5((t - at - i * step) / dur);
        const gone = out === undefined ? 0 : in3((t - out) / 0.2);
        return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", opacity: clamp(k * 1.6) * (1 - gone), transform: `translateY(${(1 - k) * 0.7 - gone * 0.4}em)` }}>{w + (i < text.split(" ").length - 1 ? " " : "")}</span>;
      })}
    </div>
  );
}

export const plate = (name, t, last) => staticFile(`plates/${name}/${String(clamp(Math.floor(t * 60 + 1e-6), 0, last)).padStart(3, "0")}.webp`);
export const Plate = ({ name, t, last, style }) => <Img src={plate(name, t, last)} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, ...style }} />;

export const Badge = ({ size, style }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: "block", ...style }}>
    <path fill={MINT} d="M12 1.6l2.5 2 3.2-.3 1 3 2.8 1.6-.8 3.1.8 3.1-2.8 1.6-1 3-3.2-.3-2.5 2-2.5-2-3.2.3-1-3-2.8-1.6.8-3.1-.8-3.1 2.8-1.6 1-3 3.2.3z" strokeLinejoin="round" stroke={MINT} strokeWidth="1.4" />
    <path d="M7.8 11.4l3 3 5.4-5.6" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Dot = ({ t, size, color = MINT }) => {
  const k = (t % 1);
  return (
    <span style={{ position: "relative", display: "inline-block", width: size, height: size, borderRadius: "50%", background: color, flex: "none" }}>
      <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: color, opacity: 0.45 * (1 - k), transform: `scale(${1 + 1.15 * out3(k)})` }} />
    </span>
  );
};

/* A canvas drawn anew for every frame. `make` may be async; `draw` gets what it returns. */
export function Drawn({ t, w = W, h = H, gl = false, make, draw, style, deps }) {
  const ref = useRef(null);
  const kit = useRef(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("canvas"));
  useEffect(() => {
    let off = false;
    const g = gl ? ref.current.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }) : ref.current.getContext("2d");
    Promise.resolve(make ? make(g) : null).then((k) => { if (off) return; kit.current = { g, k }; setReady(true); }).catch(cancelRender);
    return () => { off = true; continueRender(handle); };
  }, []);
  useLayoutEffect(() => {
    if (!ready) return;
    draw(kit.current.g, t, kit.current.k);
    if (gl) kit.current.g.finish();
    continueRender(handle);
  }, [ready, t, ...(deps ?? [])]);
  return <canvas ref={ref} width={w} height={h} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, ...style }} />;
}
