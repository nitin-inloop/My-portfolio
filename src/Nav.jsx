import { useEffect, useState } from "react";
import { FaGithub, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import { profile } from "./data.js";

export default function Nav() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101217" : "#ffffff");
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* the choice just won't persist */
    }
  }, [theme]);
  const dark = theme === "dark";

  return (
    <header className="nav">
      <div className="nav-in">
        <a className="mark" href="#top" aria-label="Nitin, back to top">Nitin</a>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#achievements">Achievements</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="nav-end">
          <a className="icon social" href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><FaGithub /></a>
          <a className="icon social" href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><FaLinkedinIn /></a>
          <a className="icon social" href={profile.twitter} target="_blank" rel="noopener noreferrer" aria-label="X"><FaXTwitter /></a>
          <button type="button" className="icon" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Switch to light" : "Switch to dark"}>
            {dark ? (
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" /><path d="M10 1.800v2.400M10 15.800v2.400M1.800 10h2.400M15.800 10h2.400M4.200 4.200l1.700 1.700M14.100 14.100l1.700 1.700M4.200 15.800l1.700-1.700M14.100 5.900l1.700-1.700" /></svg>
            ) : (
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.800 12.100A7.200 7.200 0 0 1 7.900 3.200a7.200 7.200 0 1 0 8.900 8.900z" /></svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
