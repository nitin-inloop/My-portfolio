import { lazy, useEffect, useState } from "react";
import { FaGithub, FaLinkedinIn, FaRegFileLines, FaXTwitter } from "react-icons/fa6";
import Fx, { useMedia } from "./Fx.jsx";
import SplitFlapText from "./reactbits/SplitFlapText.jsx";
import { profile, bio } from "./data.js";

const DitherVeil = lazy(() => import("./reactbits/DitherVeil.jsx"));
const CrystalizedBall = lazy(() => import("./reactbits/CrystalizedBall.jsx"));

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
            fontSize="var(--flap)" gap={3} tileRadius={6} tileColor="#0e1512" textColor="#7dff95" depth={0.8}
          />
        ))}
      </span>
      <span className="clock-place">{profile.location}</span>
    </div>
  );
}

export default function Hero() {
  const phone = useMedia("(max-width: 720px)");
  const hands = phone ? "/art/hands-sm.webp" : "/art/hands.webp";
  return (
    <section className="hero" id="top">
      <div className="banner">
        <Fx className="veil" fallback={<img src={hands} alt="" />}>
          <DitherVeil
            key={hands} src={hands} fit="cover" pattern="floyd" pixelSize={phone ? 1.5 : 2} palette="duotone" inkColor="#000000" paperColor="#46e05f"
            contrast={1.2} brightness={0.06} revealRadius={phone ? 90 : 170} softness={0.75} linger={1.6} wander
          />
        </Fx>
        <Fx className="orb">
          <CrystalizedBall preset="nebula" color="#8f7dff" size={0.74} glow={0.9} sparks={0.9} hoverStrength={1} />
        </Fx>
        <Clock />
      </div>

      <div className="id">
        <img className="avatar" src={profile.photo} alt="Nitin at a laptop, running a live demo on the screen behind him" width="400" height="400" />
        <div className="id-name">
          <h1>
            {profile.name}
            <svg className="badge" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M12 1.500l2.600 2.100 3.300-.4 1.200 3.100 3.100 1.200-.4 3.300L23.900 13l-2.100 2.600.4 3.300-3.100 1.200-1.200 3.100-3.300-.4L12 24.900l-2.600-2.100-3.300.4-1.200-3.100-3.100-1.200.4-3.300L.1 13l2.100-2.600-.4-3.300 3.100-1.200 1.200-3.100 3.300.4z" transform="translate(0 -1.200)" />
              <path d="M7.400 12.200l3.200 3.200 6-6.400" fill="none" stroke="#04120a" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </h1>
          <p className="role">{profile.role}</p>
          <p className="live"><i aria-hidden="true" />{profile.available}</p>
        </div>
        <div className="id-more">
          {bio.map((b) => <p key={b.text} className={b.strong ? "strong" : undefined}>{b.text}</p>)}
          <div className="cta">
            <a className="btn solid" href="#projects">My work</a>
            <a className="btn" href={`mailto:${profile.email}`}>Send an email</a>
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
