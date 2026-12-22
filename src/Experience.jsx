import { useEffect, useRef, useState } from "react";
import { useMedia, usePlaying, useStep } from "./Film.jsx";
import Heading from "./Heading.jsx";
import Walker from "./Walker.jsx";
import FlipCard from "./reactbits/FlipCard.jsx";
import { experience, education } from "./data.js";

const PAPER = ["var(--lilac)", "var(--bone)", "var(--mint)", "var(--sky)"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const today = new Date();
const NOW = today.getFullYear() * 12 + today.getMonth() + 1;

/* "Mar 2026 – Present" as months; an end month counts whole. A year alone starts in January. */
function month(text, end) {
  if (/present/i.test(text)) return NOW;
  const y = +text.match(/\d{4}/)?.[0];
  const m = MONTHS.findIndex((q) => text.includes(q));
  return y ? y * 12 + (m < 0 ? (end ? 11 : 0) : m) + (end ? 1 : 0) : null;
}
const jobs = experience.map((x, i) => {
  const [a, b] = x.years.split("–");
  return { ...x, i, from: a ? month(a, false) : null, to: b ? month(b, true) : null, soft: /^\s*\d{4}\s*$/.test(a ?? ""), on: /present/i.test(x.years), paper: PAPER[i % PAPER.length], when: [x.years, x.location, x.type].filter(Boolean).join(", ") };
});
const dated = jobs.filter((j) => j.from !== null).sort((a, b) => a.from - b.from || a.i - b.i);
const FIRST = dated[0].from;
const SPAN = Math.max(NOW, ...dated.map((j) => j.to)) - FIRST;
const pct = (m) => (m - FIRST) / SPAN * 100;

/* Jobs that overlap get their own row; ones that follow each other share it. */
const rows = [];
dated.forEach((j) => { const r = rows.find((q) => q[q.length - 1].to <= j.from); if (r) r.push(j); else rows.push([j]); });
const undated = jobs.filter((j) => j.from === null);
const order = [...dated, ...undated].map((j) => j.i);
const ticks = Array.from({ length: SPAN }, (_, k) => FIRST + k).filter((m) => m % 3 === 0 && (m === FIRST || m - FIRST > 1));

function Face({ i }) {
  const j = jobs[i];
  return (
    <div className="face" style={{ background: j.paper }}>
      <img src={j.logo} alt="" width="160" height="160" draggable="false" />
      <span><strong>{j.org}</strong><span>{j.role}</span>{j.when && <span>{j.when}</span>}</span>
      <p>{j.detail}</p>
    </div>
  );
}

function Clip({ j, open, onPick, onHold }) {
  const on = open === j.i;
  return (
    <button
      type="button" className={`clip${on ? " on" : ""}${j.on ? " runs" : ""}${j.soft ? " soft" : ""}${j.from === null ? " loose" : ""}`} aria-pressed={on}
      style={{ "--paper": j.paper, ...(j.from !== null && { left: `${pct(j.from)}%`, width: `calc(${pct(j.to) - pct(j.from)}% - 3px)` }) }}
      onClick={() => onPick(j.i)} onPointerEnter={(e) => e.pointerType === "mouse" && onHold(j.i)} onPointerLeave={() => onHold(null)} onFocus={(e) => e.target.matches(":focus-visible") && onPick(j.i)}
    >
      <img src={j.logo} alt="" width="48" height="48" loading="lazy" /><strong>{j.org}</strong><span>{j.role}</span>
    </button>
  );
}

/* The jobs on a time line, every strip as long as the job was. A figure walks to the
   start of whichever one is being read, and the card underneath turns over to it. */
export default function Experience() {
  const [open, setOpen] = useState(0);
  const [faces, setFaces] = useState([0, 1]);
  const [back, setBack] = useState(false);
  const [over, setOver] = useState(false);
  const [auto, setAuto] = useState(true);
  const [seen, setSeen] = useState(false);
  const wide = useMedia("(min-width: 721px)");
  const playing = usePlaying();
  const beat = useStep(240, 4);
  const start = useRef(null);
  const hover = useRef(0);
  const chart = useRef(null);
  const last = useRef(0);
  useEffect(() => () => clearTimeout(hover.current), []);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(chart.current);
    return () => io.disconnect();
  }, []);

  const show = (i) => {
    if (i < 0) { setOpen(-1); return; }
    if (i === open) return;
    setOpen(i);
    setFaces((f) => (back ? [i, f[1]] : [f[0], i]));
    setBack(!back);
  };
  const pick = (i) => { clearTimeout(hover.current); setAuto(false); show(i); };
  const hold = (i) => {
    clearTimeout(hover.current);
    setOver(i !== null);
    if (i !== null) hover.current = setTimeout(() => show(i), 120);
  };
  const step = () => show(order[(order.indexOf(open) + 1) % order.length]);

  useEffect(() => {
    if (beat < 0 || !seen || !auto || over || !wide) { start.current = null; return; }
    start.current ??= { beat, rest: 1 };
    const s = start.current;
    if (beat === s.beat) return;
    s.beat = beat;
    if (s.rest) s.rest = 0; else step();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat, seen, auto, over, wide]);

  /* A job without dates leaves the figure where it is. */
  if (open >= 0 && jobs[open].from !== null) last.current = pct(jobs[open].from) / 100;
  const school = <p className="edu"><strong>{education.school}</strong><span>{education.degree.replace(" — ", ", ")}</span><span>{education.years}</span></p>;
  const now = jobs[Math.max(open, 0)];

  return (
    <section className="xp wrap" id="experience">
      <Heading>Experience</Heading>
      <div className="line" ref={chart} data-playing={playing || undefined}>
        <Walker to={last.current} mark={chart} />
        <i className="needle" aria-hidden="true" />
        {wide ? (
          <div className="rows">
            {rows.map((r) => <div key={r[0].org}>{r.map((j) => <Clip key={j.org} j={j} open={open} onPick={pick} onHold={hold} />)}</div>)}
          </div>
        ) : (
          <ul className="stackd">
            {jobs.map((j) => {
              const on = j.i === open;
              return (
                <li key={j.org} className={on ? "on" : undefined} style={{ "--paper": j.paper }}>
                  <button type="button" aria-expanded={on} aria-controls={`xp-${j.i}`} onClick={() => { setAuto(false); show(on ? -1 : j.i); }}>
                    <img src={j.logo} alt="" width="48" height="48" loading="lazy" /><strong>{j.org}</strong><span>{j.role}</span>
                  </button>
                  <i className="bit" style={j.from === null ? undefined : { left: `${pct(j.from)}%`, width: `${pct(j.to) - pct(j.from)}%` }} hidden={j.from === null} aria-hidden="true" />
                  <div className="xp-read" id={`xp-${j.i}`} inert={on ? undefined : ""}><div><p>{j.detail}</p>{j.when && <span>{j.when}</span>}</div></div>
                </li>
              );
            })}
            <li>{school}</li>
          </ul>
        )}
        {wide && <div className="ticks" aria-hidden="true">{ticks.map((m, k) => <span key={m} style={{ left: `${pct(m)}%` }}>{MONTHS[m % 12]}{(k === 0 || m % 12 === 0) && ` ${Math.floor(m / 12)}`}</span>)}</div>}
      </div>
      {/* no dates, so not on the line */}
      {wide && <div className="aside">{undated.map((j) => <Clip key={j.org} j={j} open={open} onPick={pick} onHold={hold} />)}{school}</div>}
      {wide && (
        <div className="xp-card" onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)}>
          <FlipCard
            axis="x" front={<Face i={faces[0]} />} back={<Face i={faces[1]} />} flipped={back} onFlipChange={() => { setAuto(false); step(); }} draggable={false}
            ariaLabel={`${now.org}, ${now.role}. ${now.detail} Turn over for the next one.`}
            background="transparent" tilt={false} hoverScale={1} glare={false} perspective={1400} stiffness={120} damping={18} radius={0} shadow={false}
          />
        </div>
      )}
    </section>
  );
}
