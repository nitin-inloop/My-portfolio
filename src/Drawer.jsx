import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { usePlaying, useStep } from "./Film.jsx";
import { TECH } from "./techIcons.jsx";

/* The projects as a card index: every card stands in the drawer with its name on a tab.
   Turning one drops it forward and files it again at the back, so all of them stay in reach. */
const DOWN = "rotateX(-74deg) translate3d(0, 30px, 60px)";
const stand = (d, y = 0) => `translate3d(0, calc(${d} * var(--rise) * -1 + ${y}px), calc(${d} * -36px))`;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Drawer({ projects, shown, front, onFront, onOpen, paper, small, morph }) {
  const root = useRef(null);
  const playing = usePlaying();
  const [dealt, setDealt] = useState(!playing);
  const [auto, setAuto] = useState(true);
  const [over, setOver] = useState(false);
  const beat = useStep(60 * 4, 4);
  const start = useRef(null);
  const drag = useRef(null);
  const cards = useRef({});
  const last = useRef({ at: 0, key: "" });
  const sharp = useRef(new Set());
  const n = shown.length;
  const at = Math.max(0, shown.findIndex((p) => p.slug === front));
  const key = shown.map((p) => p.slug).join();

  useLayoutEffect(() => {
    const was = last.current;
    last.current = { at, key };
    if (!dealt || was.key !== key || was.at === at || calm()) return;
    /* the shorter way round */
    let by = at - was.at;
    if (Math.abs(by) > n / 2) by -= Math.sign(by) * n;
    for (let k = 0; k < Math.abs(by); k += 1) {
      const i = (by > 0 ? was.at + k : was.at - 1 - k + n) % n;
      const el = cards.current[shown[i].slug];
      const s = (i - was.at + n) % n;
      const z = by > 0 ? 300 - k : 300 + k;
      el.turn?.cancel();
      el.turn = el.animate(by > 0 ? [
        { transform: stand(s), opacity: 1, zIndex: z, easing: "cubic-bezier(.5, 0, .85, .6)" },
        { opacity: 1, offset: 0.37 },
        { transform: DOWN, opacity: 0, zIndex: z, offset: 0.46 },
        { transform: stand("var(--d)", 44), opacity: 0, zIndex: 0, offset: 0.461, easing: "cubic-bezier(.2, .8, .2, 1)" },
        {},
      ] : [
        { transform: stand(s), opacity: 1, zIndex: 0 },
        { transform: stand(s, 30), opacity: 0, zIndex: 0, offset: 0.22 },
        { transform: DOWN, opacity: 0, zIndex: z, offset: 0.221, easing: "cubic-bezier(.3, .9, .3, 1)" },
        { opacity: 1, offset: 0.42 },
        {},
      ], { duration: 1050, delay: k * 55, fill: "backwards" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, key, dealt]);

  /* On first sight the whole index is riffled upright, last card to first. */
  useEffect(() => {
    if (dealt) return undefined;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return;
      io.disconnect();
      setDealt(true);
      if (calm()) return;
      shown.forEach((p, i) => cards.current[p.slug].animate(
        [{ transform: DOWN, opacity: 0, easing: "cubic-bezier(.2, .9, .3, 1)" }, { opacity: 1, offset: 0.3 }, {}],
        { duration: 640, delay: (n - 1 - i) * 80, fill: "backwards" },
      ));
    }, { threshold: 0.4 });
    io.observe(root.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealt]);

  /* Then it turns a card on every beat, until someone takes over. The first card gets a full one. */
  useEffect(() => {
    if (beat < 0 || !dealt || !auto || over || n < 2) { start.current = null; return; }
    start.current ??= { beat, rest: 1 };
    const s = start.current;
    if (beat === s.beat) return;
    s.beat = beat;
    if (s.rest) s.rest = 0; else onFront(shown[(at + 1) % n].slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat, auto, over, dealt]);

  const go = (i) => { setAuto(false); onFront(shown[(i + n) % n].slug); };
  const tilt = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = root.current.getBoundingClientRect();
    root.current.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
  };
  const swipe = {
    onPointerDown: (e) => { drag.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY }; },
    onPointerUp: (e) => {
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      const x = e.clientX - d.x;
      if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(e.clientY - d.y) * 1.4) { go(at + (x < 0 ? 1 : -1)); root.current.dataset.swiped = "1"; setTimeout(() => delete root.current?.dataset.swiped, 60); }
    },
  };
  const now = shown[at];

  return (
    <div
      className={dealt ? "drawer" : "drawer shut"} ref={root} style={{ "--n": n }}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)} onPointerLeave={() => { setOver(false); root.current.style.setProperty("--mx", 0); }}
      onPointerMove={tilt} onFocus={(e) => e.target.matches(":focus-visible") && setAuto(false)}
    >
      <ul className="recs" {...swipe}>
        {projects.map((p) => {
          const i = shown.indexOf(p);
          const out = i < 0;
          const d = out ? 0 : (i - at + n) % n;
          if (!out && (d < 2 || d === n - 1)) sharp.current.add(p.slug);
          return (
            <li
              key={p.slug} ref={(el) => { cards.current[p.slug] = el; }} className={out ? "rec out" : d === 0 ? "rec front" : "rec"}
              style={{ "--d": d, "--four": out ? 0 : i % 4, "--three": out ? 0 : i % 3, "--paper": paper[p.group], zIndex: out ? 0 : 100 - d }}
            >
              <a
                href={`#projects/${p.slug}`} tabIndex={out ? -1 : 0} aria-hidden={out || undefined}
                onFocus={(e) => { if (d !== 0 && e.target.matches(":focus-visible")) onFront(p.slug); }}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  if (root.current.dataset.swiped) return;
                  if (d === 0) onOpen(p.slug); else go(i);
                }}
              >
                <span className="rec-tab">{p.name}</span>
                <span className="rec-body">
                  <span className="rec-head">
                    <span className="rec-line">{p.line}</span>
                    <span className="rec-stack" aria-hidden="true">{p.stack.slice(0, 5).map((k) => { const t = TECH[k]; return t && <t.Icon key={k} />; })}</span>
                  </span>
                  <span className="rec-shot" style={morph === p.slug ? { viewTransitionName: "shot" } : undefined}>
                    <img src={sharp.current.has(p.slug) ? p.img : small(p.img)} style={{ backgroundImage: `url(${small(p.img)})` }} alt={`${p.name} screenshot`} loading="lazy" draggable="false" />
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <div className="lip">
        <button type="button" onClick={() => go(at - 1)} aria-label="Previous project"><FiArrowLeft aria-hidden="true" /></button>
        <div className="riffle">
          <div aria-hidden="true">{shown.map((p, i) => <i key={p.slug} className={i === at ? "on" : undefined} style={{ background: paper[p.group] }} />)}</div>
          <input type="range" min="0" max={n - 1} step="1" value={at} onChange={(e) => go(+e.target.value)} aria-label="Browse projects" aria-valuetext={now.name} disabled={n < 2} />
        </div>
        <button type="button" onClick={() => go(at + 1)} aria-label="Next project"><FiArrowRight aria-hidden="true" /></button>
        <button type="button" className="btn solid" onClick={() => onOpen(now.slug)}>Open project<FiArrowUpRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}
