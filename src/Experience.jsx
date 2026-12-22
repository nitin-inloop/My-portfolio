import { useId, useState } from "react";
import { experience, education } from "./data.js";

function Row({ x, first }) {
  const [open, setOpen] = useState(first);
  const id = useId();
  return (
    <li className={open ? "xp open" : "xp"}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <img src={x.logo} alt="" width="40" height="40" loading="lazy" />
        <span className="xp-main">
          <strong>{x.org}</strong>
          <span>{x.role}</span>
        </span>
        <span className="xp-when">
          <span>{x.years}</span>
          <span>{[x.location, x.type].filter(Boolean).join(", ")}</span>
        </span>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.500 6l4.500 4.500L12.500 6" /></svg>
      </button>
      <div className="xp-more" id={id} inert={open ? undefined : ""}>
        <p>{x.detail}</p>
      </div>
    </li>
  );
}

export default function Experience() {
  return (
    <section className="split" id="experience">
      <h2>Experience</h2>
      <div>
        <ul className="xps">
          {experience.map((x, i) => <Row key={x.org} x={x} first={i === 0} />)}
        </ul>
        <div className="edu">
          <span className="xp-main">
            <strong>{education.school}</strong>
            <span>{education.degree.replace(" — ", ", ")}</span>
          </span>
          <span className="xp-when"><span>{education.years}</span></span>
        </div>
      </div>
    </section>
  );
}
