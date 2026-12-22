import { achievements } from "./data.js";

export default function Achievements() {
  return (
    <section className="split" id="achievements">
      <h2>Achievements</h2>
      <ul className="wins">
        {achievements.map((a) => (
          <li key={a.title}>
            <img src={a.logo} alt="" width="40" height="40" loading="lazy" />
            <strong>{a.rank}</strong>
            <h3>{a.title}</h3>
            <p>{a.note.replace(" · ", ", ")}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
