import { Suspense, lazy } from "react";

/* The page arrives as finished HTML. The code that makes a section move is fetched
   once the first screen is up and the browser is idle, or at the first touch. */
const FIRST = ["pointerdown", "pointermove", "touchstart", "wheel", "keydown", "scroll"];
export const settled = typeof window === "undefined" ? Promise.resolve() : new Promise((done) => {
  if (window.location.hash) { done(); return; }
  const idle = () => (window.requestIdleCallback ? window.requestIdleCallback(done, { timeout: 1500 }) : setTimeout(done, 300));
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
  FIRST.forEach((e) => window.addEventListener(e, done, { once: true, passive: true }));
});

const pause = () => new Promise((done) => { if (window.requestIdleCallback) window.requestIdleCallback(done, { timeout: 400 }); else setTimeout(done, 30); });

/* The files come all at once, the sections wake one after another. */
let line = settled;
export default function later(load) {
  const Part = lazy(() => {
    const mine = Promise.all([settled.then(load), line]).then(([part]) => part);
    if (typeof window !== "undefined") line = mine.then(pause, pause);
    return mine;
  });
  return function Later(props) {
    return <Suspense fallback={null}><Part {...props} /></Suspense>;
  };
}
