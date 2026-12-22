import { useEffect, useRef, useState } from "react";
import Film, { useMedia } from "./Film.jsx";
import Heading from "./Heading.jsx";
import FlipCard from "./reactbits/FlipCard.jsx";
import { experience, education } from "./data.js";

const PAPER = ["var(--lilac)", "var(--bone)", "var(--mint)", "var(--sky)"];
const after = (i) => (i + 1) % experience.length;
const when = (x) => [x.years, x.location, x.type].filter(Boolean).join(", ");

function Face({ i }) {
  const x = experience[i];
  return (
    <div className="face" style={{ background: PAPER[i % PAPER.length] }}>
      <p>{x.detail}</p>
      <div>
        <img src={x.logo} alt="" width="160" height="160" draggable="false" />
        <span><strong>{x.org}</strong>{when(x) && <span>{when(x)}</span>}</span>
      </div>
    </div>
  );
}

/* One card for all eight roles. The side facing away always holds the next one,
   so picking a role, clicking the card or dragging it all just turn it over. */
export default function Experience() {
  const [open, setOpen] = useState(0);
  const [faces, setFaces] = useState([0, 1]);
  const [back, setBack] = useState(false);
  const wide = useMedia("(min-width: 961px)");
  const timer = useRef(0);
  const hover = useRef(0);
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(hover.current); }, []);

  const refill = (side, i) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFaces((f) => (side ? [after(i), f[1]] : [f[0], after(i)])), 700);
  };
  const pick = (i) => {
    if (i === open) return;
    setOpen(i);
    setFaces((f) => (back ? [i, f[1]] : [f[0], i]));
    setBack(!back);
    refill(!back, i);
  };
  const turned = (side) => {
    const i = faces[side ? 1 : 0];
    setBack(side);
    setOpen(i);
    refill(side, i);
  };

  return (
    <section className="xp scene" id="experience">
      <Film name="walk" className="bg" />
      <div className="wrap">
        <Heading>Experience</Heading>
        <div className="xp-body">
          <ul>
            {experience.map((x, i) => {
              const on = i === open;
              return (
                <li key={x.org} className={on ? "on" : undefined}>
                  <button
                    type="button" {...(wide ? { "aria-pressed": on } : { "aria-expanded": on, "aria-controls": `xp-${i}` })}
                    onClick={() => (wide ? pick(i) : setOpen(on ? -1 : i))}
                    onPointerEnter={(e) => { if (wide && e.pointerType === "mouse") { clearTimeout(hover.current); hover.current = setTimeout(() => pick(i), 140); } }}
                    onPointerLeave={() => clearTimeout(hover.current)}
                  >
                    <img src={x.logo} alt="" width="44" height="44" loading="lazy" />
                    <strong>{x.org}</strong>
                    <span>{x.role}</span>
                  </button>
                  {!wide && (
                    <div className="xp-read" id={`xp-${i}`} inert={on ? undefined : ""}>
                      <div><p>{x.detail}</p>{when(x) && <span>{when(x)}</span>}</div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {wide && (
            <div className="xp-card">
              <FlipCard
                front={<Face i={faces[0]} />} back={<Face i={faces[1]} />} flipped={back} onFlipChange={turned}
                ariaLabel={`${experience[Math.max(open, 0)].org}. ${experience[Math.max(open, 0)].detail} Turn over for ${experience[after(Math.max(open, 0))].org}.`}
                background="transparent" tiltMax={5} hoverScale={1.01} glareOpacity={0.16} perspective={1800} stiffness={120} damping={19} radius={0} shadow={false}
              />
            </div>
          )}
        </div>
        <p className="edu"><strong>{education.school}</strong> <span>{education.degree.replace(" — ", ", ")}</span> <span>{education.years}</span></p>
      </div>
    </section>
  );
}
