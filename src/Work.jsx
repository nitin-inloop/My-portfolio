import { useRef, useState } from "react";
import { projects, profile } from "./data.js";

const BIG = 2;
const CARDS = 5;
const ext = { target: "_blank", rel: "noopener noreferrer" };
const small = (src) => src.replace(".webp", "-sm.webp");

function Links({ p }) {
  return (
    <span className="links">
      {p.live && <a href={p.live} {...ext} aria-label={`Visit ${p.name}`}>Visit</a>}
      {p.repo && <a href={p.repo} {...ext} aria-label={`${p.name} source code`}>Code</a>}
    </span>
  );
}

function Card({ p, big, onOpen }) {
  return (
    <li className={big ? "card big" : "card"}>
      <button type="button" className="shot" onClick={() => onOpen(p)} aria-label={`${p.name}, read more`}>
        <img src={p.img} alt="" width="1800" height="910" loading={big ? "eager" : "lazy"} decoding="async" />
      </button>
      <div className="card-text">
        <h3>{p.name}</h3>
        <Links p={p} />
        <p>{p.line}</p>
      </div>
    </li>
  );
}

export default function Work({ onOpen }) {
  const cards = projects.slice(0, CARDS);
  const rest = projects.slice(CARDS);
  const peek = useRef(null);
  const [over, setOver] = useState(null);

  // the screenshot follows the pointer over the list; touch and keyboard users open the row instead
  const follow = (e) => {
    const el = peek.current;
    if (e.pointerType !== "mouse" || !el) return;
    const r = e.currentTarget.getBoundingClientRect();
    el.style.transform = `translate3d(${Math.min(e.clientX - r.left + 28, r.width - 340)}px, ${e.clientY - r.top - 86}px, 0)`;
  };

  return (
    <section className="work" id="work">
      <div className="sec-head">
        <h2>Work</h2>
        <a href={profile.github} {...ext}>All repositories</a>
      </div>

      <ul className="cards">
        {cards.map((p, i) => <Card key={p.name} p={p} big={i < BIG} onOpen={onOpen} />)}
      </ul>

      <div className="index" onPointerMove={follow} onPointerLeave={() => setOver(null)}>
        <ul>
          {rest.map((p) => (
            <li key={p.name} onPointerEnter={(e) => e.pointerType === "mouse" && setOver(p)}>
              <button type="button" onClick={() => onOpen(p)}>
                <strong>{p.name}</strong>
                <span>{p.line}</span>
              </button>
              <Links p={p} />
            </li>
          ))}
        </ul>
        <div className={over ? "peek on" : "peek"} ref={peek} aria-hidden="true">
          {rest.map((p) => <img key={p.name} src={small(p.img)} alt="" loading="lazy" className={over === p ? "on" : ""} />)}
        </div>
      </div>
    </section>
  );
}
