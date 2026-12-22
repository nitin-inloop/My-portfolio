import { useEffect, useRef, useState } from "react";
import { TechRow } from "./techIcons.jsx";

const ext = { target: "_blank", rel: "noopener noreferrer" };

export default function ProjectSheet({ project, onClose }) {
  const ref = useRef(null);
  const [p, setP] = useState(project);

  useEffect(() => {
    const d = ref.current;
    if (project) {
      setP(project);
      if (!d.open) d.showModal();
    } else if (d.open) d.close();
  }, [project]);

  return (
    <dialog ref={ref} className="sheet" aria-label={p?.name} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      {p && (
        <div className="sheet-in" key={p.name}>
          <button type="button" className="icon close" aria-label="Close" onClick={() => ref.current.close()}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.500 4.500l11 11M15.500 4.500l-11 11" /></svg>
          </button>
          <img src={p.img} alt={`${p.name} screenshot`} width="1800" height="910" />
          <h2>{p.name}</h2>
          <p className="tags">{p.tags.join(", ")}</p>
          <p>{p.desc}</p>
          {p.stack.length > 0 && <TechRow keys={p.stack} />}
          <div className="sheet-actions">
            {p.live && <a className="btn blue" href={p.live} {...ext}>Visit site</a>}
            {p.repo && <a className={p.live ? "btn white" : "btn blue"} href={p.repo} {...ext}>View code</a>}
          </div>
        </div>
      )}
    </dialog>
  );
}
