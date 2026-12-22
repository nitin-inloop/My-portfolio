import { useEffect, useRef, useState } from "react";
import Dust from "./Dust.jsx";
import Heading from "./Heading.jsx";
import { isPlaying, usePlaying, useStep } from "./Film.jsx";
import FoldText from "./reactbits/FoldText.jsx";
import { achievements } from "./data.js";

const LAST = achievements.length;
const forms = achievements.map((a) => a.logo.replace("/achievements/", "/dust/"));

/* One achievement at a time turns to dust and is rebuilt large. It moves on with the
   page's four second beat; pointing at one keeps it up. */
export default function Achievements() {
  const playing = usePlaying();
  const beat = useStep(LAST * 4, 4);
  const [held, setHeld] = useState(null);
  const [auto, setAuto] = useState(0);
  const stage = useRef(null);
  const tiles = useRef([]);
  const timer = useRef(0);
  useEffect(() => { if (beat >= 0 && held === null) setAuto(beat); }, [beat, held]);
  useEffect(() => () => clearTimeout(timer.current), []);
  /* while paused, the one last picked stays */
  useEffect(() => { if (playing) setHeld(null); }, [playing]);
  const active = held ?? auto;

  const hold = (i, ms) => {
    clearTimeout(timer.current);
    setHeld(i);
    if (ms) timer.current = setTimeout(() => { if (isPlaying()) setHeld(null); }, ms);
  };

  return (
    <section className="wins scene" id="achievements" style={{ "--tint": achievements[active].tint }}>
      <Dust sources={forms} active={active} stage={stage} tiles={tiles} />
      <div className="wrap">
        <div className="wins-stage">
          <Heading>Achievements</Heading>
          <p className="wins-rank" aria-hidden="true">
            <FoldText key={active} text={achievements[active].rank} trigger="mount" hinge="bottom" duration={0.6} stagger={0.035} fontSize="inherit" fontWeight="inherit" color="currentColor" />
          </p>
          <div className="wins-form" ref={stage} aria-hidden="true"><img key={active} src={forms[active]} alt="" width="512" height="512" /></div>
        </div>
        <ul className={held === null && playing ? "auto" : undefined}>
          {achievements.map((a, i) => (
            <li
              key={a.title} className={i === active ? "on" : undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && hold(i)} onPointerLeave={(e) => e.pointerType === "mouse" && hold(i, 900)}
            >
              <button type="button" aria-pressed={i === active} aria-label={`Show the ${a.title} logo large`} onClick={() => hold(i, 12000)} ref={(el) => { tiles.current[i] = el; }}>
                <img src={a.logo} alt="" width="320" height="320" loading="lazy" />
              </button>
              <div>
                <h3>{a.title}</h3>
                <p>{a.note.replace(" · ", ", ")}</p>
              </div>
              <strong>{a.rank}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
