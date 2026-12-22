import { useEffect, useRef, useState } from "react";
import { FaGithub } from "react-icons/fa6";
import { FiArrowLeft, FiArrowUpRight, FiCheck, FiCode, FiCopy, FiEye } from "react-icons/fi";
import FoldText from "./reactbits/FoldText.jsx";
import { TECH } from "./techIcons.jsx";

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

/* The screenshot, opened with one camera move from a close-up to the whole page.
   After that the pointer is a magnifier. */
function Shot({ p, small }) {
  const box = useRef(null);
  const img = useRef(null);
  const [lens, setLens] = useState(false);
  const move = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = box.current.getBoundingClientRect();
    const i = img.current;
    /* only where the file holds more detail than is already on show */
    const zoom = Math.min(2.2, i.naturalWidth / r.width * 1.15);
    if (!i.naturalWidth || zoom < 1.45) return;
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const h = r.width * i.naturalHeight / i.naturalWidth;
    const s = box.current.style;
    s.setProperty("--x", `${x}px`);
    s.setProperty("--y", `${y}px`);
    s.setProperty("--bg", `${r.width * zoom}px ${h * zoom}px`);
    s.setProperty("--bx", `${110 - x * zoom}px`);
    s.setProperty("--by", `${110 - y * zoom}px`);
    setLens(true);
  };
  return (
    <div className="shot-big" ref={box} style={{ viewTransitionName: "shot" }} onPointerMove={move} onPointerLeave={() => setLens(false)}>
      <img ref={img} src={p.img} alt={`${p.name}, full screenshot`} style={{ backgroundImage: `url(${small(p.img)})` }} />
      <i className={lens ? "lens on" : "lens"} style={{ backgroundImage: `url(${p.img})` }} aria-hidden="true" />
    </div>
  );
}

export default function Project({ p, projects, onOpen, headRef, paper, small }) {
  const [tab, setTab] = useState("preview");
  const i = projects.indexOf(p);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const tabs = [["preview", "Preview", FiEye], ["code", "Code", FiCode]];
  return (
    <article className="proj" style={{ "--paper": paper[p.group] }}>
      <button type="button" className="back" onClick={() => onOpen(null)}><FiArrowLeft aria-hidden="true" />All projects</button>
      <header className="proj-head">
        <div>
          <h3 ref={headRef} tabIndex={-1}><FoldText text={p.name} trigger="mount" hinge="bottom" duration={0.55} stagger={0.03} fontSize="inherit" fontWeight="inherit" color="currentColor" /></h3>
          <p className="proj-line">{p.line}</p>
        </div>
        {(p.repo || p.live) && <div className="acts">
          {p.repo && <a className="btn" href={p.repo.replace(/\.git$/, "")} target="_blank" rel="noopener noreferrer"><FaGithub aria-hidden="true" />GitHub</a>}
          {p.live && <a className="btn solid" href={p.live} target="_blank" rel="noopener noreferrer">Visit site<FiArrowUpRight aria-hidden="true" /></a>}
        </div>}
      </header>
      <div className="folder">
        {p.repo ? (
          <div className="folder-tabs" role="tablist" aria-label={`${p.name} views`}>
            {tabs.map(([id, label, Icon]) => (
              <button
                key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="proj-panel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                  const other = id === "preview" ? "code" : "preview";
                  setTab(other);
                  document.getElementById(`tab-${other}`)?.focus();
                }}
              ><Icon aria-hidden="true" />{label}</button>
            ))}
          </div>
        ) : <div className="folder-tabs"><span>{p.group}</span></div>}
        <div className="folder-in" id="proj-panel" {...(p.repo && { role: "tabpanel", "aria-labelledby": `tab-${tab}` })}>
          {tab === "preview" ? <Shot key={p.slug} p={p} small={small} /> : <Clone repo={p.repo} />}
        </div>
      </div>
      <div className="about">
        <p>{p.desc}</p>
        <div>
          {p.stack.length > 0 && <>
            <h4>Built with</h4>
            <ul className="stack">{p.stack.map((k) => { const t = TECH[k]; return t && <li key={k}><t.Icon style={{ color: t.color }} aria-hidden="true" />{t.name}</li>; })}</ul>
          </>}
          <h4>Tags</h4>
          <p className="tags">{p.tags.join(", ")}</p>
        </div>
      </div>
      <nav className="pager" aria-label="More projects">
        {[[prev, "Previous"], [next, "Next"]].map(([q, label]) => (
          <button key={label} type="button" onClick={() => onOpen(q.slug)} style={{ "--paper": paper[q.group] }}>
            <span className="peek"><span className="rec-tab">{q.name}</span><span className="peek-in"><img src={small(q.img)} alt="" loading="lazy" /></span></span>
            <span className="peek-label">{label}</span>
          </button>
        ))}
      </nav>
    </article>
  );
}
