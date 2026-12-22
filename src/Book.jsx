import { useEffect, useRef, useState } from "react";
import { FaGithub } from "react-icons/fa6";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiCheck, FiCopy } from "react-icons/fi";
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
      <code>{cmd}</code>
      <button type="button" onClick={() => navigator.clipboard?.writeText(cmd).then(() => setDone(true), () => {})}>
        {done ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}<span role="status">{done ? "Copied" : "Copy"}</span>
      </button>
    </div>
  );
}

/* The screenshot. The pointer is a magnifier wherever the file holds more detail than is on show. */
function Shot({ p, small, name }) {
  const box = useRef(null);
  const img = useRef(null);
  const [lens, setLens] = useState(false);
  const move = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = box.current.getBoundingClientRect();
    const i = img.current;
    const zoom = Math.min(2.4, i.naturalWidth / r.width * 0.9);
    if (!i.naturalWidth || zoom < 1.4) return;
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const s = box.current.style;
    s.setProperty("--x", `${x}px`);
    s.setProperty("--y", `${y}px`);
    s.setProperty("--bg", `${r.width * zoom}px ${r.width * i.naturalHeight / i.naturalWidth * zoom}px`);
    s.setProperty("--bx", `${84 - x * zoom}px`);
    s.setProperty("--by", `${84 - y * zoom}px`);
    setLens(true);
  };
  return (
    <div className="shot-big" ref={box} style={{ viewTransitionName: name }} onPointerMove={move} onPointerLeave={() => setLens(false)}>
      <img ref={img} src={p.img} alt={`${p.name}, full screenshot`} style={{ backgroundImage: `url(${small(p.img)})` }} />
      <i className={lens ? "lens on" : "lens"} style={{ backgroundImage: `url(${p.img})` }} aria-hidden="true" />
    </div>
  );
}

function Left({ p, small, name }) {
  return (
    <div className="leaf-in">
      <Shot p={p} small={small} name={name} />
      <div className="facts">
        {p.stack.length > 0 && <div>
          <h4>Built with</h4>
          <ul className="stack">{p.stack.map((k) => { const t = TECH[k]; return t && <li key={k}><t.Icon aria-hidden="true" />{t.name}</li>; })}</ul>
        </div>}
        <div>
          <h4>Tags</h4>
          <p className="tags">{p.tags.join(", ")}</p>
        </div>
      </div>
    </div>
  );
}

function Right({ p, headRef }) {
  return (
    <div className="leaf-in">
      <p className="chapter">{p.group}</p>
      <h3 ref={headRef} tabIndex={-1}>{p.name}</h3>
      <p className="proj-line">{p.line}</p>
      <p className="proj-desc">{p.desc}</p>
      {(p.repo || p.live) && <div className="acts">
        {p.live && <a className="btn ink" href={p.live} target="_blank" rel="noopener noreferrer">Visit site<FiArrowUpRight aria-hidden="true" /></a>}
        {p.repo && <a className="btn rule" href={p.repo.replace(/\.git$/, "")} target="_blank" rel="noopener noreferrer"><FaGithub aria-hidden="true" />GitHub</a>}
      </div>}
      {p.repo && <Clone repo={p.repo} />}
    </div>
  );
}

/* A project is a book lying open: the picture on the left page, the words on the right.
   Going on turns one sheet: the page being left is its front, the new one its back. */
export default function Book({ p, order, turn, onOpen, headRef, paper, small }) {
  const i = order.indexOf(p);
  const prev = order[(i - 1 + order.length) % order.length];
  const next = order[(i + 1) % order.length];
  const [last, setLast] = useState(p);
  const [old, setOld] = useState(null);
  if (last !== p) { setOld(turn ? last : null); setLast(p); }
  useEffect(() => {
    if (!old) return undefined;
    const id = setTimeout(() => setOld(null), 950);
    return () => clearTimeout(id);
  }, [old, p]);
  const page = (Side, q, cls, props) => (
    <div key={`${cls}${q.slug}`} className={`leaf ${cls}`} style={{ "--paper": paper[q.group] }} {...props}>
      <Side p={q} small={small} headRef={props ? undefined : headRef} name={props ? undefined : "shot"} />
    </div>
  );
  const keys = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight") onOpen(next.slug, 1);
    if (e.key === "ArrowLeft") onOpen(prev.slug, -1);
  };
  const gone = { "aria-hidden": true, inert: "" };
  return (
    <article className={`spread${old ? (turn < 0 ? " turn rev" : " turn") : ""}`} style={{ "--paper": paper[p.group] }} onKeyDown={keys}>
      {old && page(Left, old, "left old", gone)}
      {page(Left, p, "left")}
      {page(Right, p, "right")}
      {old && page(Right, old, "right old", gone)}
      <nav className="folios" aria-label="More projects">
        <button type="button" onClick={() => onOpen(prev.slug, -1)} aria-label={`Previous project: ${prev.name}`}><FiArrowLeft aria-hidden="true" />{prev.name}</button>
        <button type="button" onClick={() => onOpen(next.slug, 1)} aria-label={`Next project: ${next.name}`}>{next.name}<FiArrowRight aria-hidden="true" /></button>
      </nav>
    </article>
  );
}
