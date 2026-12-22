import { useEffect, useRef, useState } from "react";
import { mountLake } from "./lake.js";
import { profile } from "./data.js";

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(id);
  }, []);
  return <time>{now.toLocaleTimeString("en-GB", { timeZone: profile.timezone, hour: "2-digit", minute: "2-digit" })}</time>;
}

export default function Hero() {
  const canvas = useRef(null);
  const [step, setStep] = useState(null);

  useEffect(() => mountLake(canvas.current, { onStep: (n, of) => setStep(n < of ? `Denoising, step ${n} of ${of}` : null) }) ?? undefined, []);

  return (
    <section className="hero" id="top">
      <canvas ref={canvas} role="img" aria-label="Halftone drawing of Upper Lake in Bhopal: the Raja Bhoj statue, Taj-ul-Masajid and the cable-stayed bridge" />
      <div className="hero-head">
        <h1>{profile.name}</h1>
        <p>{profile.role.replace(" · ", ". ").replace("Multimodal & Agentic Systems", "Multimodal and agentic systems.")}</p>
      </div>
      <div className="hero-actions">
        <a className="btn blue" href={`mailto:${profile.email}`}>Send an email</a>
        <a className="btn white" href={profile.resume} target="_blank" rel="noopener noreferrer">Résumé</a>
      </div>
      <p className="hero-note">{step ?? <>Upper Lake, Bhopal <Clock /></>}</p>
    </section>
  );
}
