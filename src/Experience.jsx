import { useState } from "react";
import { useMedia } from "./Fx.jsx";
import { experience, education } from "./data.js";

/* One list for every size: beside it the open role is read in large type, and on
   a phone the same text opens underneath its row. */
export default function Experience() {
  const [open, setOpen] = useState(0);
  const wide = useMedia("(min-width: 961px)");
  return (
    <section className="xp" id="experience">
      <h2>Experience</h2>
      <ul>
        {experience.map((x, i) => {
          const on = i === open;
          const where = [x.location, x.type].filter(Boolean).join(", ");
          return (
            <li key={x.org} className={on ? "on" : undefined}>
              <button
                type="button" aria-expanded={on} aria-controls={`xp-${i}`}
                onClick={() => setOpen(on && !wide ? -1 : i)} onPointerEnter={(e) => wide && e.pointerType === "mouse" && setOpen(i)} onFocus={(e) => wide && e.currentTarget.matches(":focus-visible") && setOpen(i)}
              >
                <img src={x.logo} alt="" width="44" height="44" loading="lazy" />
                <strong>{x.org}</strong>
                <span>{x.role}</span>
              </button>
              <div className="xp-read" id={`xp-${i}`} style={{ "--tint": x.tint }} inert={on ? undefined : ""}>
                <div>
                  <p>{x.detail}</p>
                  <img src={x.logo} alt="" width="160" height="160" loading="lazy" />
                  {(x.years || where) && <span>{[x.years, where].filter(Boolean).join(", ")}</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="edu"><strong>{education.school}</strong> <span>{education.degree.replace(" — ", ", ")}</span> <span>{education.years}</span></p>
    </section>
  );
}
