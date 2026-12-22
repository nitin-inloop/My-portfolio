import { FaGithub, FaLinkedinIn, FaRegFileLines, FaXTwitter } from "react-icons/fa6";
import { FiArrowDown, FiArrowUp, FiGrid, FiMoon, FiPlay, FiPause, FiSun, FiVolume2, FiVolumeX, FiX } from "react-icons/fi";
import { ORDER, STOPS } from "./stops.js";
import { profile, bio, experience, education, achievements, projects, quote } from "../data.js";

/* The whole page as plain HTML. It is written out once, at build time: no React reaches the browser.
   Without the film it reads from top to bottom; with it, each .stop comes up when the ball gets there. */
const links = [
  { href: profile.github, label: "GitHub", Icon: FaGithub }, { href: profile.linkedin, label: "LinkedIn", Icon: FaLinkedinIn },
  { href: profile.twitter, label: "Twitter", Icon: FaXTwitter }, { href: profile.resume, label: "Résumé", Icon: FaRegFileLines },
].filter((l) => l.href);
const shown = ORDER.map((slug) => projects.find((p) => p.slug === slug));
const wins = ["Winner", "Delegate", "Finalist", "10×", "19×"].map((r) => achievements.find((a) => a.rank === r));
const first = (part) => STOPS.findIndex((s) => s.part === part);
const units = (part) => STOPS.filter((s) => s.part === part).reduce((n, s) => n + (s.light ? 0.5 : 1), 0);

const Out = ({ href, children, ...p }) => <a href={href} target="_blank" rel="noopener noreferrer" {...p}>{children}</a>;
const Links = () => <ul className="links">{links.map(({ href, label, Icon }) => <li key={label}><Out href={href}><Icon aria-hidden="true" />{label}</Out></li>)}</ul>;
const Part = ({ part, id, title, children }) => <section id={id} className={`part ${part}`} style={{ "--n": units(part) }} aria-label={title}>{title && <h2>{title}</h2>}{children}</section>;
const Mail = ({ label = "Send an email" }) => <a className="btn" href={`mailto:${profile.email}`} data-mail>{label}</a>;

function Work({ p, i, n }) {
  return (
    <article className="stop" data-stop={n} id={p.slug}>
      <h3>{p.name}</h3>
      <img src={p.img.replace(".webp", "-md.webp")} alt="" loading="lazy" width="1080" height="546" />
      <p className="line">{p.line}</p>
      <div className="more"><p>{p.desc}</p><ul className="tags">{p.tags.map((t) => <li key={t}>{t}</li>)}</ul></div>
      <p className="count"><b>{i + 1}</b> of {shown.length}</p>
      <div className="go">
        {p.live && <Out className="btn" href={p.live}>Visit site</Out>}
        {p.repo && <Out className={p.live ? "btn line-btn" : "btn"} href={p.repo}>Code</Out>}
        <button type="button" className="open" aria-expanded="false">Details</button>
      </div>
    </article>
  );
}

export default function Page() {
  let n = 0; const at = {}; STOPS.forEach((s, i) => { (at[s.part] ??= []).push(i); });
  return (
    <>
      <a className="skip" href="#projects">Skip to projects</a>
      <div id="stage" aria-hidden="true"><picture><source media="(max-aspect-ratio: 1/1)" srcSet="/one/poster-tall.webp" /><img src="/one/poster-wide.webp" alt="" fetchPriority="high" /></picture><canvas /></div>
      <header className="bar">
        <a className="mark" href="#top">Nitin</a>
        <nav aria-label="Sections"><a href="#projects" data-for="work">Projects</a><a href="#experience" data-for="path">Experience</a><a href="#achievements" data-for="wins">Achievements</a></nav>
        <button type="button" className="ico play" aria-label="Play the whole film"><FiPlay aria-hidden="true" /><FiPause aria-hidden="true" /></button>
        <button type="button" className="ico sound" aria-label="Sound" aria-pressed="false"><FiVolumeX aria-hidden="true" /><FiVolume2 aria-hidden="true" /></button>
        <button type="button" className="ico look" aria-label="Night" aria-pressed="false"><FiMoon aria-hidden="true" /><FiSun aria-hidden="true" /></button>
        <button type="button" className="ico all" aria-haspopup="dialog" aria-label="All projects"><FiGrid aria-hidden="true" /><span>All projects</span></button>
        <a className="btn hello-btn" href={`mailto:${profile.email}`} data-mail>Get in touch</a>
      </header>
      <main>
        <Part part="top" id="top">
          <div className="stop" data-stop={at.top[0]}>
            <h1>Nitin Mishra</h1>
            <div className="who"><img src={profile.photo} alt="Nitin at a laptop, running a live demo on the screen behind him" width="372" height="372" /><p><b>{profile.role}</b><span>{profile.location}</span></p></div>
            <div className="go"><a className="btn" href="#projects">My work</a><Mail /></div>
            <Links />
          </div>
        </Part>
        <Part part="what" title="">{bio.map((b, i) => <div className="stop" data-stop={at.what[i]} key={b.text}><p className="big">{b.text}</p></div>)}</Part>
        <Part part="work" id="projects" title="Projects">{shown.map((p, i) => <Work key={p.slug} p={p} i={i} n={at.work[i]} />)}</Part>
        <Part part="path" id="experience" title="Experience">
          {experience.map((e, i) => (
            <article className="stop" data-stop={at.path[i]} key={e.org}>
              <h3>{e.org}</h3><p className="told">{e.role}</p><p className="line">{e.detail}</p><p className="when">{[e.years, e.type, e.location].filter(Boolean).join(" · ")}</p>
            </article>
          ))}
          <article className="stop" data-stop={at.path[experience.length]}><h3>{education.school}</h3><p className="line">{education.degree}</p><p className="when">{education.years}</p></article>
        </Part>
        <Part part="motto" title=""><div className="stop" data-stop={at.motto[0]}><p className="said">{profile.available}</p></div></Part>
        <Part part="wins" id="achievements" title="Achievements">
          {wins.map((a, i) => <article className="stop" data-stop={at.wins[i]} key={a.title}><h3>{a.rank}</h3><p className="told">{a.title}</p><p className="line">{a.note}</p></article>)}
        </Part>
        <Part part="hello" id="contact" title="">
          <div className="stop" data-stop={at.hello[0]}>
            <p className="big">{quote}</p>
            <div className="go"><Mail /><button type="button" className="btn line-btn copy" data-copy={profile.email}>{profile.email}</button></div>
            <Links />
            <p className="foot">© {new Date(__BUILT__).getFullYear()} Nitin Mishra · Built in India</p>
          </div>
        </Part>
      </main>
      <div className="rail">
        <button type="button" className="ico prev" aria-label="One stop back"><FiArrowUp aria-hidden="true" /></button>
        <div className="ticks">{STOPS.map((s, i) => <i key={i} className={s.light ? "light" : i === first(s.part) ? "first" : undefined} />)}<b /><input type="range" min="0" max={STOPS.length - 1} defaultValue="0" step="1" aria-label="Place in the film" /></div>
        <button type="button" className="ico next" aria-label="One stop on"><FiArrowDown aria-hidden="true" /></button>
      </div>
      <dialog aria-label="All projects">
        <button type="button" className="ico shut" aria-label="Close"><FiX aria-hidden="true" /></button>
        <nav aria-label="Sections of the page"><a href="#projects">Projects</a><a href="#experience">Experience</a><a href="#achievements">Achievements</a><a href="#contact">Contact</a></nav>
        <ul>{shown.map((p) => <li key={p.slug}><a href={`#${p.slug}`}><img src={p.img.replace(".webp", "-sm.webp")} alt="" loading="lazy" width="540" height="273" /><b>{p.name}</b><span>{p.group}</span></a></li>)}</ul>
      </dialog>
    </>
  );
}
