import { useEffect, useState } from "react";
import { FaGithub, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import Nav from "./Nav.jsx";
import Hero from "./Hero.jsx";
import Work from "./Work.jsx";
import Experience from "./Experience.jsx";
import Achievements from "./Achievements.jsx";
import ProjectSheet from "./ProjectSheet.jsx";
import Mascot from "./Mascot.jsx";
import { Oneko } from "./oneko/index.js";
import { profile, bio, quote } from "./data.js";

const ext = { target: "_blank", rel: "noopener noreferrer" };

function CopyEmail() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setDone(false), 1800);
    return () => clearTimeout(id);
  }, [done]);
  return (
    <button type="button" className="copy" onClick={() => navigator.clipboard?.writeText(profile.email).then(() => setDone(true))}>
      {profile.email} <span role="status">{done ? "Copied" : "Copy"}</span>
    </button>
  );
}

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
  const [open, setOpen] = useState(null);
  return (
    <>
      <a className="skip" href="#work">Skip to work</a>
      <Oneko />
      <Nav />
      <main>
        <Hero />

        <section className="split intro" id="about">
          <img src={profile.photo} alt="Nitin at a laptop, running a live demo on the screen behind him" width="400" height="400" />
          <div>
            <h2>{profile.available.replace("Pitch Decks!", "pitch decks.")}</h2>
            <p>{bio.map((b) => (b.strong ? <strong key={b.text}>{b.text} </strong> : `${b.text} `))}</p>
            <div className="reach">
              <CopyEmail />
              <a href={profile.github} {...ext}><FaGithub aria-hidden="true" /> GitHub</a>
              <a href={profile.linkedin} {...ext}><FaLinkedinIn aria-hidden="true" /> LinkedIn</a>
              <a href={profile.twitter} {...ext}><FaXTwitter aria-hidden="true" /> Twitter</a>
            </div>
          </div>
        </section>

        <Work onOpen={setOpen} />
        <Experience />
        <Achievements />

        <section className="end" id="contact">
          <h2>{quote}</h2>
          <a className="btn blue" href={`mailto:${profile.email}`}>Get in touch</a>
          <Mascot />
        </section>
      </main>
      <footer>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>Built in India</span>
        <Pets />
        <a href="#top">Back to top</a>
      </footer>
      <ProjectSheet project={open} onClose={() => setOpen(null)} />
    </>
  );
}
