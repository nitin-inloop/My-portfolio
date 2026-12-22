import { useEffect, useRef } from "react";
import gait from "./gait.json";
import { useMedia, usePlaying } from "./Film.jsx";

/* A figure in light strips, exposed again and again as it walks, after Marey's
   photographs of 1883. It walks to wherever `to` points, from 0 to 1; on a phone
   that is the space beside the heading. */
const BONES = [[0, 6, 7, 8], [1, 11, 12], [0, 1, 2], [0, 3, 4, 5], [1, 9, 10]];
const FRAMES = gait.frames;
/* the frame with the feet together, to stand in */
const STAND = FRAMES.reduce((b, f, i) => (Math.abs(f[8] - f[14]) < Math.abs(FRAMES[b][8] - FRAMES[b][14]) ? i : b), 0);
const TALL = 186;

export default function Walker({ to, mark }) {
  const ref = useRef(null);
  const on = usePlaying();
  const phone = useMedia("(max-width: 720px)");
  const live = useRef({ x: null });

  useEffect(() => {
    const c = ref.current;
    const g = c.getContext("2d");
    const s = live.current;
    const still = !on || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const box = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = box.width;
    const h = box.height;
    const pad = -parseFloat(getComputedStyle(c).marginLeft);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const k = (h - 6) / TALL;
    /* the canvas hangs over the line at both ends, so nobody is cut off there */
    const goal = pad + (phone ? 0.52 + to * 0.45 : to) * (w - 2 * pad);
    s.trail ??= [];
    if (s.w && s.w !== w) { s.x = s.x / s.w * w; s.trail = []; }
    s.w = w;
    s.x ??= goal;
    if (still) { s.x = goal; s.trail = []; }
    const x0 = s.x;
    const dist = goal - x0;
    const dir = Math.abs(dist) > 1 ? Math.sign(dist) : (s.dir ?? 1);
    s.dir = dir;
    const time = Math.min(3, Math.max(0.5, Math.abs(dist) / 130)) * 1000;
    const stride = gait.stride * 100 * k;
    const t0 = performance.now();
    let shot = x0;

    const figure = (x, f, d, a, near) => {
      const i = Math.floor(f);
      const A = FRAMES[i % FRAMES.length];
      const B = FRAMES[(i + 1) % FRAMES.length];
      const m = f - i;
      const at = (j) => [x + d * (A[j * 2] + (B[j * 2] - A[j * 2]) * m) * k, h - 2 - (A[j * 2 + 1] + (B[j * 2 + 1] - A[j * 2 + 1]) * m) * k];
      BONES.forEach((bone, n) => {
        g.globalAlpha = a * (n < 2 ? 0.5 : 1);
        g.lineWidth = near;
        g.beginPath();
        bone.forEach((j, q) => { const [px, py] = at(j); if (q) g.lineTo(px, py); else g.moveTo(px, py); });
        g.stroke();
      });
      const [hx, hy] = at(2);
      g.globalAlpha = a;
      g.beginPath();
      g.arc(hx, hy - 2 * k, 11 * k, 0, 7);
      g.stroke();
    };
    const draw = (now) => {
      raf = 0;
      const u = still ? 1 : Math.min(1, (now - t0) / time);
      const e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
      s.x = x0 + dist * (0.35 * e + 0.65 * u);
      const left = Math.abs(goal - s.x);
      const f = (((STAND - left / stride * FRAMES.length) % FRAMES.length) + FRAMES.length) % FRAMES.length;
      if (!still && Math.abs(s.x - shot) > stride / 7) { s.trail.push({ x: s.x, f, d: dir, t: now }); shot = s.x; }
      s.trail = s.trail.filter((v) => now - v.t < 3200);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.lineCap = "round";
      g.lineJoin = "round";
      g.strokeStyle = "#b7a6f6";
      s.trail.forEach((v) => figure(v.x, v.f, v.d, 0.42 * (1 - (now - v.t) / 3200) ** 1.6, 1.1));
      g.strokeStyle = "#f3f1ec";
      figure(s.x, f, dir, 1, phone ? 1.8 : 2.4);
      mark.current?.style.setProperty("--at", `${s.x - pad}px`);
      if (u < 1 || s.trail.length) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [to, on, phone, mark]);

  return <canvas ref={ref} className="walk" aria-hidden="true" />;
}
