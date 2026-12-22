import { useEffect, useState } from "react";
import { FiPause, FiPlay, FiSearch } from "react-icons/fi";
import { toggleFilms, useMedia, usePlaying } from "./Film.jsx";
import Heading from "./Heading.jsx";
import Hero from "./Hero.jsx";
import later from "./later.jsx";
import Mail from "./Mail.jsx";
import Mascot from "./Mascot.jsx";
import { profile, quote } from "./data.js";

const Library = later(() => import("./Library.jsx"));
const Experience = later(() => import("./Experience.jsx"));
const Achievements = later(() => import("./Achievements.jsx"));
const Crossing = later(() => import("./Crossing.jsx"));
const Oneko = later(() => import("./oneko/Oneko.jsx"));

/* There is no cursor to chase on a phone, so it never downloads them. */
function Chase() {
  return useMedia("(min-width: 768px)") && <Oneko />;
}

function Pets() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    try { setOn(localStorage.getItem("oneko-enabled") !== "false"); } catch { /* private mode */ }
  }, []);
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

/* The build year stands in the HTML; the visitor's own takes over. */
function Year() {
  const [year, setYear] = useState(new Date(__BUILT__).getFullYear());
  useEffect(() => setYear(new Date().getFullYear()), []);
  return year;
}

/* This never draws twice: a section still asleep must not be touched from above. */
export default function App() {
  return (
    <>
      <a className="skip" href="#projects">Skip to projects</a>
      <Chase />
      <header className="top"><div className="wrap">
        <a className="mark" href="#top">Nitin</a>
        <nav aria-label="Sections">
          <a href="#projects">Projects</a>
          <a href="#experience">Experience</a>
          <a href="#achievements">Achievements</a>
        </nav>
        <Films />
        <button type="button" className="hunt" aria-label="Search projects" onClick={() => window.dispatchEvent(new Event("find-project"))}><FiSearch aria-hidden="true" /><span>Search projects</span><kbd aria-hidden="true">/</kbd></button>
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
            <Mail background="#f3f1ec" color="#0b0a0d" successColor="#1d7a3a" errorColor="#b3261e" width={168} height={46} />
          </div>
          <Mascot />
        </section>
      </main>
      <footer>
        <span>© <Year /> {profile.name}</span>
        <span>Built in India</span>
        <Pets />
        <a href="#top">Back to top</a>
      </footer>
    </>
  );
}
