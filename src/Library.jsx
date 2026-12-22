import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FaGithub } from "react-icons/fa6";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiCheck, FiCode, FiCopy, FiEye, FiGrid, FiSearch, FiX } from "react-icons/fi";
import Film, { useStep } from "./Film.jsx";
import Heading from "./Heading.jsx";
import PixelSwap from "./reactbits/PixelSwap.jsx";
import { TECH } from "./techIcons.jsx";
import { groups, projects } from "./data.js";

/* The projects, browsed the way reactbits.dev browses components. */
const PREFIX = "#projects/";
/* Each group has its paper, the same one its cards are printed on in the film. */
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

function Stack({ keys }) {
  return (
    <ul className="stack">
      {keys.map((k) => {
        const t = TECH[k];
        return t && <li key={k}><t.Icon style={{ color: t.color }} aria-hidden="true" />{t.name}</li>;
      })}
    </ul>
  );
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

function Clone({ repo }) {
  const [done, setDone] = useState(false);
  const cmd = `git clone ${repo.replace(/(\.git)?$/, ".git")}`;
  useEffect(() => {
    if (!done) return undefined;
    const id = setTimeout(() => setDone(false), 1800);
    return () => clearTimeout(id);
  }, [done]);
  return (
    <div className="clone">
      <p>Get the source</p>
      <div>
        <code>{cmd}</code>
        <button type="button" onClick={() => navigator.clipboard?.writeText(cmd).then(() => setDone(true), () => {})}>
          {done ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}<span role="status">{done ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <a href={repo.replace(/\.git$/, "")} target="_blank" rel="noopener noreferrer"><FaGithub aria-hidden="true" />Read it on GitHub</a>
    </div>
  );
}

function Page({ p, onOpen, headRef }) {
  const [tab, setTab] = useState("preview");
  const i = projects.indexOf(p);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const tabs = [["preview", "Preview", FiEye], ...(p.repo ? [["code", "Code", FiCode]] : [])];
  return (
    <article className="proj">
      <button type="button" className="back" onClick={() => onOpen(null)}><FiArrowLeft aria-hidden="true" />All projects</button>
      <h3 ref={headRef} tabIndex={-1}>{p.name}</h3>
      <p className="proj-line">{p.line}</p>
      {(p.repo || p.live) && <div className="bar">
        {tabs.length > 1 && <div className="tabs" role="tablist" aria-label={`${p.name} views`}>
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="proj-panel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}
              onKeyDown={(e) => {
                if ((e.key !== "ArrowRight" && e.key !== "ArrowLeft") || tabs.length < 2) return;
                const other = id === "preview" ? "code" : "preview";
                setTab(other);
                document.getElementById(`tab-${other}`)?.focus();
              }}
            ><Icon aria-hidden="true" />{label}</button>
          ))}
        </div>}
        <div className="acts">
          {p.repo && <a className="btn" href={p.repo.replace(/\.git$/, "")} target="_blank" rel="noopener noreferrer"><FaGithub aria-hidden="true" />GitHub</a>}
          {p.live && <a className="btn solid" href={p.live} target="_blank" rel="noopener noreferrer">Visit site<FiArrowUpRight aria-hidden="true" /></a>}
        </div>
      </div>}
      <div className="frame" id="proj-panel" {...(tabs.length > 1 && { role: "tabpanel", "aria-labelledby": `tab-${tab}` })}>
          {tab === "preview"
            ? <img key={p.slug} className="big" src={p.img} alt={`${p.name}, full screenshot`} style={{ viewTransitionName: "shot", backgroundImage: `url(${small(p.img)})` }} />
            : <Clone repo={p.repo} />}
      </div>
      <div className="about">
        <p>{p.desc}</p>
        <div>
          {p.stack.length > 0 && <><h4>Built with</h4><Stack keys={p.stack} /></>}
          <h4>Tags</h4>
          <p className="tags">{p.tags.join(", ")}</p>
        </div>
      </div>
      <nav className="pager" aria-label="More projects">
        <button type="button" onClick={() => onOpen(prev.slug)}><FiArrowLeft aria-hidden="true" /><span>Previous<strong>{prev.name}</strong></span></button>
        <button type="button" onClick={() => onOpen(next.slug)}><span>Next<strong>{next.name}</strong></span><FiArrowRight aria-hidden="true" /></button>
      </nav>
    </article>
  );
}

export default function Library() {
  const [slug, setSlug] = useState(fromHash);
  const [group, setGroup] = useState("All");
  const [q, setQ] = useState("");
  const [morph, setMorph] = useState(null);
  const rootRef = useRef(null);
  const headRef = useRef(null);
  const step = useStep(projects.length * 2, 2);
  const reading = step < 0 ? null : projects[(step + 1) % projects.length];
  const searchRef = useRef(null);
  const current = projects.find((p) => p.slug === slug);
  const found = useMemo(() => projects.filter((p) => matches(p, q)), [q]);
  const shown = group === "All" ? found : found.filter((p) => p.group === group);

  const show = useCallback((next, from) => {
    const swap = () => {
      flushSync(() => setSlug(next));
      const top = rootRef.current.getBoundingClientRect().top;
      if (next || top < 0) rootRef.current.scrollIntoView({ behavior: "instant", block: "start" });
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
      <div className="deck"><Film name="cards" /></div>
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
                      <button type="button" className={p === reading ? "reading" : undefined} aria-current={p.slug === slug ? "page" : undefined} onClick={() => open(p.slug)}>{p.name}</button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>

      <div className="main">
        {current ? <Page key={current.slug} p={current} onOpen={open} headRef={headRef} /> : (
          <>
            <header className="lib-head">
              <div><Heading>Projects</Heading><p role="status">{shown.length === projects.length ? "From agent platforms to fine-tuned models." : `${shown.length} of ${projects.length}`}</p></div>
              <div className="tabs" role="group" aria-label="Show a category">
                {["All", ...groups].map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}
              </div>
            </header>
            {shown.length ? (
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
