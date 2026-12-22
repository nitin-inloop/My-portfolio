import { lazy, useState } from "react";
import { FiSearch } from "react-icons/fi";
import Fx from "./Fx.jsx";
import Hero from "./Hero.jsx";
import Library from "./Library.jsx";
import Experience from "./Experience.jsx";
import Achievements from "./Achievements.jsx";
import Mascot from "./Mascot.jsx";
import { Oneko } from "./oneko/index.js";
import { profile, quote } from "./data.js";

const MetallicPaint = lazy(() => import("./reactbits/MetallicPaint.jsx"));

function Pets() {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem("oneko-enabled") !== "false";
    } catch {
      return true;
    }
  });
  const flip = () => {
    window.dispatchEvent(new CustomEvent("oneko-toggle", { detail: { enabled: !on } }));
    setOn(!on);
  };
  return <button type="button" className="pets" aria-pressed={on} onClick={flip}>{on ? "Send the pets home" : "Call the pets back"}</button>;
}

export default function App() {
  return (
    <>
      <a className="skip" href="#projects">Skip to projects</a>
      <Oneko />
      <header className="top">
        <a className="mark" href="#top">Nitin</a>
        <nav aria-label="Sections">
          <a href="#projects">Projects</a>
          <a href="#experience">Experience</a>
          <a href="#achievements">Achievements</a>
        </nav>
        <button type="button" className="hunt" onClick={() => window.dispatchEvent(new Event("find-project"))}><FiSearch aria-hidden="true" /><span>Search projects</span><kbd aria-hidden="true">/</kbd></button>
        <a className="btn solid" href={`mailto:${profile.email}`}>Get in touch</a>
      </header>
      <main>
        <Hero />
        <Library />
        <Experience />
        <Achievements />
        <section className="end" id="contact">
          <h2>{quote}</h2>
          <a className="btn solid" href={`mailto:${profile.email}`}>Send an email</a>
          <Fx className="chrome" fallback={<span aria-hidden="true">Nitin</span>}>
            <MetallicPaint text="Nitin" fontFamily="'Albert Sans Variable', sans-serif" fontWeight={600} density={1.8} softness={0.5} dispersion={0.18} speed={0.8} scale={0.9} mouseTilt={0.7} />
          </Fx>
          <Mascot />
        </section>
      </main>
      <footer>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>Built in India</span>
        <Pets />
        <a href="#top">Back to top</a>
      </footer>
    </>
  );
}
