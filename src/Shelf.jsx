import { useEffect, useRef, useState } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { isPlaying, useMedia, useStep } from "./Film.jsx";
import { TECH } from "./techIcons.jsx";
import { groups } from "./data.js";

/* Cloth for the spines: a family of colours for every group. */
const CLOTH = {
  Agents: ["#b7a6f6", "#5a45b8", "#d9cffd", "#8d78e0"],
  Products: ["#e9e0c9", "#a88d5c"],
  "Open source": ["#7fe79f", "#1f6b45"],
  Models: ["#9cc7ff", "#2b57ad", "#d4e6ff", "#5f95e6"],
};
const DARK = ["#5a45b8", "#1f6b45", "#2b57ad"];
const WIDE = [38, 34, 40, 35, 38, 34, 36, 40, 34, 38, 36, 37];
const TALL = [100, 95, 98, 92, 97, 100, 94, 99, 96, 100, 93, 98];
const GAP = 22;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const inOrder = (projects) => groups.flatMap((g) => projects.filter((p) => p.group === g));

/* The projects as a shelf of books. One is always turned to show its cover, which is
   the screenshot. On a phone the same books lie in a pile. */
export default function Shelf({ projects, shown, front, onFront, onOpen, small, morph }) {
  const root = useRef(null);
  const books = useRef({});
  const start = useRef(null);
  const intent = useRef(0);
  const wide = useMedia("(min-width: 721px)");
  const [set, setSet] = useState(true);
  const [near, setNear] = useState(false);
  const [auto, setAuto] = useState(true);
  const [over, setOver] = useState(false);
  const beat = useStep(240, 4);
  const all = inOrder(projects);
  const list = all.filter((p) => shown.includes(p));
  const spines = WIDE.slice(0, all.length).reduce((a, b) => a + b, 0);

  /* A shelf that is still further down is cleared, and every other cover waits
     until it comes into view. */
  useEffect(() => {
    if (isPlaying() && !calm() && root.current.getBoundingClientRect().top > window.innerHeight) setSet(false);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setNear(true); } });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  /* On first sight the books are put on it, one after another. */
  useEffect(() => {
    if (set) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setSet(true);
      if (calm()) return;
      all.forEach((p, i) => books.current[p.slug]?.animate([
        { transform: "translateY(-46px) rotate(5deg)", opacity: 0, easing: "cubic-bezier(.4, 0, .9, .6)" },
        { transform: "translateY(0) rotate(3deg)", opacity: 1, offset: 0.55, easing: "cubic-bezier(.2, .8, .3, 1)" },
        { transform: "none" },
      ], { duration: 520, delay: i * 55, fill: "backwards" }));
    }, { threshold: 0.2 });
    io.observe(root.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);

  /* Then the next book turns on every beat, unless someone is looking at one. */
  useEffect(() => {
    if (beat < 0 || !set || !auto || over || !wide || list.length < 2) { start.current = null; return; }
    start.current ??= { beat, rest: 1 };
    const s = start.current;
    if (beat === s.beat) return;
    s.beat = beat;
    if (s.rest) s.rest = 0;
    else onFront(list[(list.findIndex((p) => p.slug === front) + 1) % list.length].slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat, set, auto, over, wide]);
  useEffect(() => () => clearTimeout(intent.current), []);

  return (
    <div
      className={set ? "shelf" : "shelf bare"} ref={root} style={{ "--spines": spines, "--gaps": `${(groups.length - 1) * GAP + all.length * 2}px` }}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)} onPointerLeave={() => setOver(false)}
    >
      <ul className="books">
        {all.map((p, i) => {
          const c = CLOTH[p.group][all.filter((q) => q.group === p.group).indexOf(p) % CLOTH[p.group].length];
          const out = !list.includes(p);
          const on = !out && p.slug === front;
          const Mark = TECH[p.stack[0]]?.Icon;
          const first = all.find((q) => q.group === p.group) === p;
          return (
            <li
              key={p.slug} ref={(el) => { books.current[p.slug] = el; }} className={`book${on ? " on" : ""}${out ? " out" : ""}${first ? " first" : ""}`}
              style={{ "--w": WIDE[i % WIDE.length], "--p": TALL[i % TALL.length] / 100, "--c": c, "--k": DARK.includes(c) ? "var(--text)" : "var(--ink)", "--lie": `${(i * 37) % 11}px` }}
            >
              <a
                href={`#projects/${p.slug}`} tabIndex={out ? -1 : 0} aria-hidden={out || undefined} aria-label={`${p.name}. ${p.line}`}
                onPointerEnter={(e) => { if (e.pointerType !== "mouse" || on || !wide) return; clearTimeout(intent.current); intent.current = setTimeout(() => onFront(p.slug), 110); }}
                onPointerLeave={() => clearTimeout(intent.current)}
                onFocus={(e) => { if (e.target.matches(":focus-visible")) { setAuto(false); onFront(p.slug); } }}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  clearTimeout(intent.current);
                  setAuto(false);
                  if (on) onOpen(p.slug); else onFront(p.slug);
                }}
              >
                <span className="spine"><span>{p.name}</span>{Mark && <Mark aria-hidden="true" />}</span>
                <span className="cover">
                  <span className="cover-in">
                    <img {...((on || near) && { src: small(p.img), srcSet: `${small(p.img)} 640w, ${p.img.replace(".webp", "-md.webp")} 1080w`, sizes: "(max-width: 720px) calc(100vw - 48px), 540px" })} alt="" width="640" height="326" loading="lazy" draggable="false" style={morph === p.slug ? { viewTransitionName: "shot" } : undefined} />
                    <span className="plate"><span><strong>{p.name}</strong><span>{p.line}</span></span><FiArrowUpRight aria-hidden="true" /></span>
                  </span>
                </span>
              </a>
              {first && <span className={list.some((q) => q.group === p.group) ? "group" : "group off"}>{p.group}</span>}
            </li>
          );
        })}
      </ul>
      <div className="plank" aria-hidden="true" />
    </div>
  );
}
