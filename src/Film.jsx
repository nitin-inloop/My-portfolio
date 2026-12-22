import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/* Every film on the page runs on this one clock. They are cut to the same four
   second beat, so whichever ones are on screen change shot together. */
let base = 0;
let held = 0;
let anchored = false;
let playing = start();
const subs = new Set();

function start() {
  try {
    const saved = localStorage.getItem("films");
    if (saved) return saved === "on";
  } catch { /* private mode */ }
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData;
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const seconds = () => ((held || performance.now()) - base) / 1000;
export const isPlaying = () => playing;
export const usePlaying = () => useSyncExternalStore(subscribe, () => playing);

export function toggleFilms() {
  playing = !playing;
  if (playing) { base += performance.now() - (held || performance.now()); held = 0; } else held = performance.now();
  try { localStorage.setItem("films", playing ? "on" : "off"); } catch { /* private mode */ }
  subs.forEach((f) => f());
}

/* Which step of a loop is playing, so text can move with the picture; -1 while paused. */
export function useStep(loop, length) {
  const on = usePlaying();
  const [step, setStep] = useState(-1);
  useEffect(() => {
    if (!on) { setStep(-1); return undefined; }
    /* If no film was allowed to start, run on the page's own time. */
    const id = setInterval(() => (anchored || performance.now() > 5000) && setStep(Math.floor((seconds() % loop) / length)), 80);
    return () => clearInterval(id);
  }, [on, loop, length]);
  return step;
}

export function useMedia(query) {
  const [hit, setHit] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setHit(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return hit;
}

export default function Film({ name, phone = false, className = "", eager = false }) {
  const ref = useRef(null);
  const on = usePlaying();
  const small = useMedia("(max-width: 720px)");
  const [near, setNear] = useState(eager);
  const file = `/films/${name}${phone && small ? "-sm" : ""}`;

  useEffect(() => {
    if (near) return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "500px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near]);

  useEffect(() => {
    const v = ref.current;
    if (!near || !on) { v.pause(); return undefined; }
    let seen = false;
    let seeks = 0;
    const align = () => {
      if (v.paused || v.seeking || !v.duration || v.readyState < 3) return;
      if (!anchored) { base = performance.now() - v.currentTime * 1000; anchored = true; return; }
      /* Loops are a whole number of twelve seconds, even if a file is a frame short. */
      const d = Math.max(1, Math.round(v.duration / 12)) * 12;
      const goal = Math.min(seconds() % d, v.duration - 0.05);
      let gap = goal - v.currentTime;
      if (gap > d / 2) gap -= d;
      if (gap < -d / 2) gap += d;
      if (Math.abs(gap) > 0.7) {
        const { seekable } = v;
        if (seekable.length && seekable.end(seekable.length - 1) >= goal) {
          if (seeks < 4) { seeks += 1; v.currentTime = goal; }
          return;
        }
        /* Some hosts cannot jump inside a file, so run forward to the beat instead. */
        v.playbackRate = Math.min(8, 1 + ((goal - v.currentTime + d) % d) / 0.4);
        return;
      }
      v.playbackRate = Math.abs(gap) > 0.05 ? 1 + Math.max(-0.15, Math.min(0.15, gap)) : 1;
    };
    const run = () => { if (seen && !document.hidden) v.play().then(align, () => {}); else v.pause(); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) seeks = 0; run(); });
    io.observe(v);
    document.addEventListener("visibilitychange", run);
    const id = setInterval(align, 400);
    return () => { io.disconnect(); clearInterval(id); document.removeEventListener("visibilitychange", run); };
  }, [near, on, file]);

  return (
    <video ref={ref} key={file} className={`film ${className}`.trim()} poster={`${file}.webp`} muted loop playsInline disablePictureInPicture preload={near && on ? "auto" : "none"} aria-hidden="true" tabIndex={-1}>
      {near && <><source src={`${file}.mp4`} type="video/mp4" /><source src={`${file}.webm`} type="video/webm" /></>}
    </video>
  );
}
