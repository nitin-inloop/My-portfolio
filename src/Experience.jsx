import { useEffect, useMemo, useRef, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { useMedia, usePlaying, useStep } from "./Film.jsx";
import Heading from "./Heading.jsx";
import Walker from "./Walker.jsx";
import FlipCard from "./reactbits/FlipCard.jsx";
import { experience, education } from "./data.js";

const PAPER = ["var(--lilac)", "var(--bone)", "var(--mint)", "var(--sky)"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const thisMonth = (d) => d.getFullYear() * 12 + d.getMonth() + 1;

/* "Mar 2026 – Present" as months; an end month counts whole. A year alone starts in January. */
function month(text, end, now) {
  if (/present/i.test(text)) return now;
  const y = +text.match(/\d{4}/)[0];
  const m = MONTHS.findIndex((q) => text.includes(q));
  return y * 12 + (m < 0 ? (end ? 11 : 0) : m) + (end ? 1 : 0);
}

/* Everything the line needs to know, drawn up to the month `now`. */
function plan(now) {
  const jobs = experience.map((x, i) => {
    const [a, b] = x.years.split("–");
    return { ...x, i, from: month(a, false, now), to: month(b, true, now), soft: /^\s*\d{4}\s*$/.test(a), on: /present/i.test(b), paper: PAPER[i % PAPER.length], when: [x.years, x.location, x.type].filter(Boolean).join(", ") };
  });
  const dated = [...jobs].sort((a, b) => a.from - b.from || a.i - b.i);
  const first = dated[0].from;
  const span = Math.max(now, ...jobs.map((j) => j.to)) - first;
  /* Jobs that overlap get their own row; ones that follow each other share it. */
  const rows = [];
  dated.forEach((j) => { const r = rows.find((q) => q[q.length - 1].to <= j.from); if (r) r.push(j); else rows.push([j]); });
  return {
    jobs, rows, order: dated.map((j) => j.i),
    pct: (m) => (m - first) / span * 100,
    ticks: Array.from({ length: span }, (_, k) => first + k).filter((m) => m % 3 === 0 && (m === first || m - first > 1)),
  };
}

function Face({ j }) {
  return (
    <div className="face" style={{ background: j.paper }}>
      <img src={j.logo} alt="" width="160" height="160" loading="lazy" draggable="false" />
      <span><strong>{j.org}</strong><span>{j.role}</span><span>{j.when}</span></span>
      <p>{j.detail}</p>
    </div>
  );
}

/* The jobs on a time line, every strip as long as the job was, with the degree
   running underneath all of them. A figure walks to the start of whichever one is
   being read, and the card at its feet turns over to it. */
export default function Experience() {
  /* drawn as of the build first, then as of the visitor's month */
  const [now, setNow] = useState(() => thisMonth(new Date(__BUILT__)));
  useEffect(() => setNow(thisMonth(new Date())), []);
  const { jobs, rows, order, pct, ticks } = useMemo(() => plan(now), [now]);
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

  const read = useRef(0);
  /* where the line stands until the figure takes it along */
  const [begin] = useState(() => `${pct(jobs[0].from)}%`);
  if (open >= 0) read.current = open;
  const job = jobs[read.current];
  const place = (j) => ({ left: `${pct(j.from)}%`, width: `calc(${pct(j.to) - pct(j.from)}% - 3px)` });
  const degree = education.degree.replace(" — ", ", ");

  return (
    <section className="xp wrap" id="experience">
      <Heading>Experience</Heading>
      <div className="line" ref={chart} style={{ "--at": begin }} data-playing={playing || undefined}>
        <Walker to={pct(job.from) / 100} mark={chart} />
        <i className="needle" aria-hidden="true" />
        <div className="rows">
          {rows.map((r) => (
            <div key={r[0].org}>
              {r.map((j) => (
                <button
                  key={j.org} type="button" className={`clip${open === j.i ? " on" : ""}${j.on ? " runs" : ""}${j.soft ? " soft" : ""}`} aria-pressed={open === j.i}
                  style={{ "--paper": j.paper, ...place(j) }}
                  onClick={() => pick(j.i)} onPointerEnter={(e) => e.pointerType === "mouse" && hold(j.i)} onPointerLeave={() => hold(null)} onFocus={(e) => e.target.matches(":focus-visible") && pick(j.i)}
                >
                  <b className="who"><img src={j.logo} alt="" width="48" height="48" loading="lazy" /><strong>{j.org}</strong></b><span>{j.role}</span>
                </button>
              ))}
            </div>
          ))}
          <p className="edu"><strong>{education.school}</strong><span>{degree}</span><span>{education.years}</span></p>
        </div>
        <div className="ticks" aria-hidden="true">{ticks.map((m, k) => <span key={m} style={{ left: `${pct(m)}%` }}>{MONTHS[m % 12]}{(k === 0 || m % 12 === 0) && ` ${Math.floor(m / 12)}`}</span>)}</div>

        {/* on a phone the same jobs are a list */}
        <ul className="stackd">
          {jobs.map((j) => {
            const on = j.i === open;
            return (
              <li key={j.org} className={on ? "on" : undefined} style={{ "--paper": j.paper }}>
                <button type="button" aria-expanded={on} aria-controls={`xp-${j.i}`} onClick={() => { setAuto(false); show(on ? -1 : j.i); }}>
                  <img src={j.logo} alt="" width="48" height="48" loading="lazy" /><strong>{j.org}</strong><span>{j.role}</span><FiPlus aria-hidden="true" />
                </button>
                <i className="bit" style={place(j)} aria-hidden="true" />
                <div className="xp-read" id={`xp-${j.i}`} inert={on ? undefined : ""}><div><p>{j.detail}</p><span>{j.when}</span></div></div>
              </li>
            );
          })}
          <li className="edu"><strong>{education.school}</strong><span>{degree}</span><span>{education.years}</span></li>
        </ul>
      </div>
      <div className="xp-card" onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)}>
        <FlipCard
          axis="x" front={<Face j={jobs[faces[0]]} />} back={<Face j={jobs[faces[1]]} />} flipped={back} onFlipChange={() => { setAuto(false); step(); }} draggable={false}
          ariaLabel={`${job.org}, ${job.role}. ${job.detail} Turn over for the next one.`}
          background="transparent" tilt={false} hoverScale={1} glare={false} perspective={1400} stiffness={120} damping={18} radius={0} shadow={false}
        />
      </div>
    </section>
  );
}
