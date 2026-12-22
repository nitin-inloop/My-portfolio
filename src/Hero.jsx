import { useEffect, useState } from "react";
import { FaGithub, FaLinkedinIn, FaRegFileLines, FaXTwitter } from "react-icons/fa6";
import Film, { useMedia, useStep } from "./Film.jsx";
import Mail from "./Mail.jsx";
import FlipCard from "./reactbits/FlipCard.jsx";
import FoldText from "./reactbits/FoldText.jsx";
import SplitFlapText from "./reactbits/SplitFlapText.jsx";
import { profile, bio } from "./data.js";

const links = [
  { href: profile.github, label: "GitHub", Icon: FaGithub },
  { href: profile.linkedin, label: "LinkedIn", Icon: FaLinkedinIn },
  { href: profile.twitter, label: "Twitter", Icon: FaXTwitter },
  { href: profile.resume, label: "Résumé", Icon: FaRegFileLines },
].filter((l) => l.href);

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const parts = now.toLocaleTimeString("en-GB", { timeZone: profile.timezone, hour12: false }).split(":");
  return (
    <div className="clock" role="img" aria-label={`${parts[0]}:${parts[1]} in ${profile.location}`}>
      <span className="clock-tiles">
        {parts.map((p, i) => (
          <SplitFlapText
            key={i} text={p} padTo={2} loop={false} charset="numeric" flipsPerChar={0} flipDuration={0.34} stagger={0.08}
            fontSize="var(--flap)" gap={3} tileRadius={6} tileColor="#141216" textColor="#f1eee6" depth={0.8}
          />
        ))}
      </span>
      <span className="clock-place">{profile.location}</span>
    </div>
  );
}

/* The three panels of the film are these three words, and each word lights up
   while its panel is the one moving. */
const VERBS = ["reason", "perceive", "act"];
function Line({ text }) {
  const beat = useStep(12, 4);
  return text.split(/\b(reason|perceive|act)\b/).map((part, i) => (
    VERBS.includes(part) ? <span key={i} className={VERBS[beat] === part ? "verb lit" : "verb"}>{part}</span> : part
  ));
}

export default function Hero() {
  const phone = useMedia("(max-width: 720px)");
  const side = phone ? 92 : 124;
  return (
    <section className="hero" id="top">
      <div className="wrap">
        <div className="stage">
          <Film name="hero" phone eager />
          <Clock />
        </div>
      </div>

      <div className="id wrap">
        <div className="avatar">
          <FlipCard
            width={side} height={side} radius={12} shadow={false} background="#b7a6f6" ariaLabel="Photo of Nitin, turn it over"
            front={<img src={profile.photo} alt="Nitin at a laptop, running a live demo on the screen behind him" width="400" height="400" />}
            back={<img src="/art/nitin-print.webp" alt="" width="600" height="600" />}
          />
        </div>
        <div className="id-name">
          <h1>
            <FoldText text={profile.name} trigger="mount" duration={0.8} stagger={0.028} fontSize="inherit" fontWeight="inherit" color="currentColor" />
            <svg className="badge" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M12 1.500l2.600 2.100 3.300-.4 1.200 3.100 3.100 1.200-.4 3.300L23.900 13l-2.100 2.600.4 3.300-3.100 1.200-1.200 3.100-3.300-.4L12 24.900l-2.600-2.100-3.300.4-1.200-3.100-3.100-1.200.4-3.300L.1 13l2.100-2.600-.4-3.300 3.100-1.200 1.200-3.100 3.300.4z" transform="translate(0 -1.200)" />
              <path d="M7.400 12.200l3.200 3.200 6-6.400" fill="none" stroke="#000" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </h1>
          <p className="role">{profile.role}</p>
          <p className="live"><i aria-hidden="true" />{profile.available}</p>
        </div>
        <div className="id-more">
          {bio.map((b) => <p key={b.text} className={b.strong ? "strong" : undefined}><Line text={b.text} /></p>)}
          <div className="cta">
            <a className="btn solid" href="#projects">My work</a>
            <Mail />
          </div>
          <ul className="links">
            {links.map(({ href, label, Icon }) => (
              <li key={label}><a href={href} target="_blank" rel="noopener noreferrer"><Icon aria-hidden="true" />{label}</a></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
