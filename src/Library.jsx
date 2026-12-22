import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FiArrowLeft, FiBook, FiGrid, FiSearch, FiX } from "react-icons/fi";
import Book from "./Book.jsx";
import Heading from "./Heading.jsx";
import Shelf, { inOrder } from "./Shelf.jsx";
import PixelSwap from "./reactbits/PixelSwap.jsx";
import { TECH } from "./techIcons.jsx";
import { groups, projects } from "./data.js";
import glow from "./glow.json";

/* The projects as a library: a shelf to browse, a book to read. */
const PREFIX = "#projects/";
/* Each group has its paper. */
const PAPER = { Agents: "var(--lilac)", Products: "var(--bone)", "Open source": "var(--mint)", Models: "var(--sky)" };
const small = (src) => src.replace(".webp", "-sm.webp");
const order = inOrder(projects);
const names = order.map((p) => p.slug);
const fromHash = () => projects.find((p) => PREFIX + p.slug === window.location.hash)?.slug ?? null;
/* Some embeds refuse history changes; the library still works without them. */
const push = (hash) => { try { window.history.pushState(null, "", hash); } catch { /* stay on this address */ } };
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function matches(p, q) {
  const hay = [p.name, p.group, p.line, ...p.tags, ...p.stack.map((k) => TECH[k]?.name)].join(" ").toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

function Card({ p, onOpen, morph }) {
  const [hot, setHot] = useState(false);
  return (
    <li>
      <a
        className="card" href={PREFIX + p.slug}
        onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onOpen(p.slug); }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHot(true)} onPointerLeave={() => setHot(false)}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHot(true)} onBlur={() => setHot(false)}
      >
          <span className="shot" style={morph ? { viewTransitionName: "shot" } : undefined}>
            <PixelSwap
              active={hot} trigger="none" intro={false} pattern="diagonal" pixelSize={22} duration={260} pixelDuration={220} bounce={0} aspectRatio="1.965"
              firstContent={<img src={small(p.img)} alt={`${p.name} screenshot`} width="640" height="326" loading="lazy" />}
              secondContent={
                <span className="flip" style={{ background: PAPER[p.group] }}>
                  <span>{p.line}</span>
                  <span className="flip-stack">{p.stack.slice(0, 6).map((k) => { const t = TECH[k]; return t && <t.Icon key={k} />; })}</span>
                </span>
              }
            />
          </span>
          <span className="card-text"><strong>{p.name}</strong><span>{p.status === "Award" ? "NASA winner" : p.group}</span></span>
      </a>
    </li>
  );
}

/* The light in the section comes from whichever screenshot is on top. */
function Glow({ img, paper }) {
  const [layers, setLayers] = useState([img]);
  useEffect(() => { setLayers((l) => (l[l.length - 1] === img ? l : [l[l.length - 1], img])); }, [img]);
  return <div className="glow" style={{ "--paper": paper }} aria-hidden="true">{layers.map((src) => <i key={src} style={{ backgroundImage: `url(${glow[src]})` }} />)}</div>;
}

export default function Library() {
  const [slug, setSlug] = useState(null);
  const [group, setGroup] = useState("All");
  const [q, setQ] = useState("");
  const [morph, setMorph] = useState(null);
  const rootRef = useRef(null);
  const headRef = useRef(null);
  const [view, setView] = useState("shelf");
  const [turn, setTurn] = useState(0);
  const [front, setFront] = useState(projects[0].slug);
  const searchRef = useRef(null);
  const current = projects.find((p) => p.slug === slug);
  const found = useMemo(() => projects.filter((p) => matches(p, q)), [q]);
  const shown = group === "All" ? found : found.filter((p) => p.group === group);
  const top = current ?? shown.find((p) => p.slug === front) ?? shown[0] ?? projects[0];

  const show = useCallback((next, from, way = 0) => {
    const swap = () => {
      flushSync(() => { setTurn(way); setSlug(next); setFront(next ?? from); });
      const edge = rootRef.current.getBoundingClientRect().top;
      if (next || edge < 0) rootRef.current.scrollIntoView({ behavior: "instant", block: "start" });
      if (next) headRef.current?.focus({ preventScroll: true });
      else rootRef.current.querySelector(`a[href="${PREFIX + from}"]`)?.focus({ preventScroll: true });
    };
    /* from page to page the book turns a sheet by itself */
    if ((next && from) || !document.startViewTransition || calm()) return swap();
    flushSync(() => setMorph(next ?? from));
    document.startViewTransition(swap).finished.finally(() => setMorph(null));
  }, []);

  const open = useCallback((next, way) => {
    if (next === slug) return;
    push(next ? PREFIX + next : "#projects");
    show(next, slug, way);
  }, [slug, show]);

  useEffect(() => {
    const back = () => { const next = fromHash(); if (next !== slug) show(next, slug, next && slug ? Math.sign(names.indexOf(next) - names.indexOf(slug)) : 0); };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [slug, show]);

  /* An address that names a project opens the library at that book. */
  useEffect(() => {
    const first = fromHash();
    if (!first) return;
    setSlug(first);
    setFront(first);
    rootRef.current.scrollIntoView({ behavior: "instant" });
  }, []);

  /* "/" jumps to the filter, as it does on the docs this borrows from. */
  useEffect(() => {
    const focus = () => { searchRef.current?.focus({ preventScroll: true }); rootRef.current.scrollIntoView({ block: "start" }); };
    const key = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      e.preventDefault();
      focus();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("find-project", focus);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("find-project", focus); };
  }, []);

  const search = (value) => {
    setQ(value);
    if (value && slug) { push("#projects"); setSlug(null); }
    if (value) setGroup("All");
  };

  return (
    <section className="work" id="projects" aria-label="Projects">
      <Glow img={top.img} paper={PAPER[top.group]} />
      <div className="lib wrap" ref={rootRef}>
        <header className={current ? "lib-head reading" : "lib-head"}>
          {current ? <button type="button" className="back" onClick={() => open(null)}><FiArrowLeft aria-hidden="true" />All projects</button>
            : <div className="lib-title"><Heading>Projects</Heading><p role="status">{shown.length === projects.length ? "From agent platforms to fine-tuned models." : `${shown.length} of ${projects.length}`}</p></div>}
          <div className="lib-tools">
            <label className="find">
              <FiSearch aria-hidden="true" />
              <input ref={searchRef} type="search" value={q} onChange={(e) => search(e.target.value)} placeholder={`Filter ${projects.length} projects`} aria-label="Filter projects" />
              {q ? <button type="button" onClick={() => { setQ(""); searchRef.current?.focus(); }} aria-label="Clear filter"><FiX aria-hidden="true" /></button> : <kbd aria-hidden="true">/</kbd>}
            </label>
            {!current && <>
              <div className="tabs" role="group" aria-label="Show a category">
                {["All", ...groups].map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}
              </div>
              <div className="tabs views" role="group" aria-label="Layout">
                <button type="button" aria-pressed={view === "shelf"} onClick={() => setView("shelf")} aria-label="Shelf"><FiBook aria-hidden="true" /></button>
                <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")} aria-label="All at once"><FiGrid aria-hidden="true" /></button>
              </div>
            </>}
          </div>
        </header>
        <div className="main">
          {current ? <Book p={current} order={order} turn={turn} onOpen={open} headRef={headRef} paper={PAPER} small={small} />
            : !shown.length ? <div className="none"><p>Nothing here matches “{q}”.</p><button type="button" className="btn" onClick={() => { setQ(""); setGroup("All"); }}>Show all projects</button></div>
            : view === "shelf" ? <Shelf projects={projects} shown={shown} front={top.slug} onFront={setFront} onOpen={open} small={small} morph={morph} />
            : <ul className="cards">{shown.map((p) => <Card key={p.slug} p={p} onOpen={open} morph={morph === p.slug} />)}</ul>}
        </div>
      </div>
    </section>
  );
}
