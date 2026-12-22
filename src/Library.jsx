import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FiGrid, FiLayers, FiSearch, FiX } from "react-icons/fi";
import Drawer from "./Drawer.jsx";
import Heading from "./Heading.jsx";
import Project from "./Project.jsx";
import PixelSwap from "./reactbits/PixelSwap.jsx";
import { TECH } from "./techIcons.jsx";
import { groups, projects } from "./data.js";
import glow from "./glow.json";

/* The projects, browsed the way reactbits.dev browses components. */
const PREFIX = "#projects/";
/* Each group has its paper. */
const PAPER = { Agents: "var(--lilac)", Products: "var(--bone)", "Open source": "var(--mint)", Models: "var(--sky)" };
const small = (src) => src.replace(".webp", "-sm.webp");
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
              firstContent={<img src={small(p.img)} alt={`${p.name} screenshot`} loading="lazy" />}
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
  return <div className="glow" style={{ "--paper": paper }} aria-hidden="true">{layers.map((src) => <img key={src} src={glow[src]} alt="" />)}</div>;
}

export default function Library() {
  const [slug, setSlug] = useState(fromHash);
  const [group, setGroup] = useState("All");
  const [q, setQ] = useState("");
  const [morph, setMorph] = useState(null);
  const rootRef = useRef(null);
  const headRef = useRef(null);
  const [view, setView] = useState("drawer");
  const [front, setFront] = useState(slug ?? projects[0].slug);
  const searchRef = useRef(null);
  const current = projects.find((p) => p.slug === slug);
  const found = useMemo(() => projects.filter((p) => matches(p, q)), [q]);
  const shown = group === "All" ? found : found.filter((p) => p.group === group);
  const top = current ?? shown.find((p) => p.slug === front) ?? shown[0] ?? projects[0];

  const show = useCallback((next, from) => {
    const swap = () => {
      flushSync(() => { setSlug(next); setFront(next ?? from); });
      const edge = rootRef.current.getBoundingClientRect().top;
      if (next || edge < 0) rootRef.current.scrollIntoView({ behavior: "instant", block: "start" });
      if (next) headRef.current?.focus({ preventScroll: true });
      else rootRef.current.querySelector(`a[href="${PREFIX + from}"]`)?.focus({ preventScroll: true });
    };
    if (!document.startViewTransition || calm()) return swap();
    flushSync(() => setMorph(next ?? from));
    document.startViewTransition(swap).finished.finally(() => setMorph(null));
  }, []);

  const open = useCallback((next) => {
    if (next === slug) return;
    push(next ? PREFIX + next : "#projects");
    show(next, slug);
  }, [slug, show]);

  useEffect(() => {
    const back = () => { const next = fromHash(); if (next !== slug) show(next, slug); };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [slug, show]);

  useEffect(() => {
    if (fromHash()) rootRef.current.scrollIntoView({ behavior: "instant" });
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
      <aside className="side">
        <button type="button" className={slug ? "all" : "all on"} onClick={() => { setGroup("All"); setQ(""); open(null); }}><FiGrid aria-hidden="true" />All projects</button>
        <label className="find">
          <FiSearch aria-hidden="true" />
          <input ref={searchRef} type="search" value={q} onChange={(e) => search(e.target.value)} placeholder={`Filter ${projects.length} projects`} aria-label="Filter projects" />
          {q ? <button type="button" onClick={() => { setQ(""); searchRef.current?.focus(); }} aria-label="Clear filter"><FiX aria-hidden="true" /></button> : <kbd aria-hidden="true">/</kbd>}
        </label>
        <nav className="tree" aria-label="Project list">
          {groups.map((g) => {
            const list = found.filter((p) => p.group === g);
            return list.length > 0 && (
              <div key={g}>
                <h3><i style={{ background: PAPER[g] }} aria-hidden="true" />{g}</h3>
                <ul>
                  {list.map((p) => (
                    <li key={p.slug}>
                      <button type="button" className={p === top ? "reading" : undefined} style={{ "--paper": PAPER[g] }} aria-current={p.slug === slug ? "page" : undefined}
                        onPointerEnter={(e) => { if (!slug && e.pointerType === "mouse") setFront(p.slug); }} onClick={() => open(p.slug)}>{p.name}</button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>

      <div className="main">
        {current ? <Project key={current.slug} p={current} projects={projects} onOpen={open} headRef={headRef} paper={PAPER} small={small} /> : (
          <>
            <header className="lib-head">
              <div><Heading>Projects</Heading><p role="status">{shown.length === projects.length ? "From agent platforms to fine-tuned models." : `${shown.length} of ${projects.length}`}</p></div>
              <div className="lib-tools">
                <div className="tabs" role="group" aria-label="Show a category">
                  {["All", ...groups].map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}
                </div>
                <div className="tabs views" role="group" aria-label="Layout">
                  <button type="button" aria-pressed={view === "drawer"} onClick={() => setView("drawer")} aria-label="Card index"><FiLayers aria-hidden="true" /></button>
                  <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")} aria-label="All at once"><FiGrid aria-hidden="true" /></button>
                </div>
              </div>
            </header>
            {shown.length ? view === "drawer" ? (
              <Drawer projects={projects} shown={shown} front={top.slug} onFront={setFront} onOpen={open} paper={PAPER} small={small} morph={morph} />
            ) : (
              <ul className="cards">{shown.map((p) => <Card key={p.slug} p={p} onOpen={open} morph={morph === p.slug} />)}</ul>
            ) : (
              <div className="none"><p>Nothing here matches “{q}”.</p><button type="button" className="btn" onClick={() => { setQ(""); setGroup("All"); }}>Show all projects</button></div>
            )}
          </>
        )}
      </div>
      </div>
    </section>
  );
}
