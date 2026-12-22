import { useState } from "react";
import { FiPause, FiPlay, FiSearch } from "react-icons/fi";
import Crossing from "./Crossing.jsx";
import { toggleFilms, usePlaying } from "./Film.jsx";
import Heading from "./Heading.jsx";
import Mail from "./Mail.jsx";
import Hero from "./Hero.jsx";
import Library from "./Library.jsx";
import Experience from "./Experience.jsx";
import Achievements from "./Achievements.jsx";
import Mascot from "./Mascot.jsx";
import { Oneko } from "./oneko/index.js";
import { profile, quote } from "./data.js";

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

function Films() {
  const on = usePlaying();
  return <button type="button" className="films" onClick={toggleFilms} aria-label={on ? "Pause the background films" : "Play the background films"}>{on ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />}</button>;
}

export default function App() {
  return (
    <>
      <a className="skip" href="#projects">Skip to projects</a>
      <Oneko />
      <header className="top"><div className="wrap">
        <a className="mark" href="#top">Nitin</a>
        <nav aria-label="Sections">
          <a href="#projects">Projects</a>
          <a href="#experience">Experience</a>
          <a href="#achievements">Achievements</a>
        </nav>
        <Films />
        <button type="button" className="hunt" onClick={() => window.dispatchEvent(new Event("find-project"))}><FiSearch aria-hidden="true" /><span>Search projects</span><kbd aria-hidden="true">/</kbd></button>
        <a className="btn solid" href={`mailto:${profile.email}`}>Get in touch</a>
      </div></header>
      <main>
        <Hero />
        <Library />
        <Experience />
        <Achievements />
        <section className="end scene" id="contact">
          <Crossing />
          <div className="wrap">
            <Heading splitBy="word" hoverRefold>{quote}</Heading>
            <Mail background="#f3f1ec" color="#0b0a0d" successColor="#1d7a3a" errorColor="#b3261e" width={196} height={54} />
          </div>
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
