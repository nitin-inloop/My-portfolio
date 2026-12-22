import { lazy } from "react";
import Fx from "./Fx.jsx";
import { achievements } from "./data.js";

const HoloCard = lazy(() => import("./reactbits/HoloCard.jsx"));
const FOIL = ["stars", "glitter", "glitter", "glitter", "glitter"];

export default function Achievements() {
  return (
    <section className="wins" id="achievements">
      <h2>Achievements</h2>
      <ul tabIndex={0} aria-label="Achievements, scrolls sideways on small screens">
        {achievements.map((a, i) => (
          <li key={a.title}>
            <Fx className="foil" fallback={<img src={a.card} alt={a.rank} width="640" height="895" loading="lazy" />}>
              <HoloCard image={a.card} alt={a.rank} preset={FOIL[i]} width={400} radius={18} intensity={0.32} edgeSparkle={0.8} glare={0.12} frame={0} tiltMax={12} style={{ width: "100%" }} />
            </Fx>
            <h3>{a.title}</h3>
            <p>{a.note.replace(" · ", ", ")}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
