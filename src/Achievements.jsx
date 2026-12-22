import Film from "./Film.jsx";
import Heading from "./Heading.jsx";
import { achievements } from "./data.js";

export default function Achievements() {
  return (
    <section className="wins scene" id="achievements">
      <Film name="launch" className="bg" />
      <div className="wrap">
        <Heading>Achievements</Heading>
        <ul>
          {achievements.map((a) => (
            <li key={a.title}>
              <img src={a.logo} alt="" width="320" height="320" loading="lazy" />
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
