import { useEffect, useMemo, useRef, useState } from 'react';
import './FoldText.css';

/* FoldText by React Bits, cut down to the paper fold this page uses. The unfolding runs
   in CSS, so it needs no animation library and plays before any script has loaded. */
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function FoldText({
  text,
  splitBy = 'char',
  hinge = 'top',
  duration = 0.65,
  stagger = 0.045,
  trigger = 'mount',
  hoverRefold = false,
  refoldRadius = 140,
  refoldAngle = 45
}) {
  const rootRef = useRef(null);
  const [fold, setFold] = useState(trigger === 'mount' ? 'open' : undefined);

  const segments = useMemo(() => {
    let n = 0;
    const piece = (content, key) => (
      <span className="fold-text-segment" key={key}>
        <span className="fold-text-piece" data-fold-text={content} style={{ '--n': n++ }}>
          {content}
        </span>
      </span>
    );
    return text.split(/(\s+)/).map((part, i) => {
      if (/^\s*$/.test(part)) return part;
      if (splitBy === 'word') return piece(part, i);
      return (
        <span className="fold-text-word" key={i}>
          {Array.from(part).map(piece)}
        </span>
      );
    });
  }, [text, splitBy]);

  /* A title that is already on screen stays as it is; one further down folds up and
     opens when it is reached. */
  useEffect(() => {
    if (trigger !== 'scroll' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const root = rootRef.current;
    if (root.getBoundingClientRect().top < window.innerHeight) return undefined;
    setFold('shut');
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setFold('open');
    }, { rootMargin: '0px 0px -14% 0px' });
    io.observe(root);
    return () => io.disconnect();
  }, [trigger]);

  /* Letters near the pointer bend away from it. */
  useEffect(() => {
    if (!hoverRefold || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const root = rootRef.current;
    const pieces = Array.from(root.querySelectorAll('.fold-text-piece'), element => ({ element, r: 0, aim: 0 }));
    let centers = null;
    let measured = null;
    let pointer = null;
    let raf = 0;
    let last = 0;

    const relax = now => {
      raf = 0;
      const step = Math.min(now - last, 64) / 1000;
      last = now;
      let moving = false;
      pieces.forEach(piece => {
        piece.r += (piece.aim - piece.r) * (1 - Math.exp(-(piece.aim > piece.r ? 14 : 6) * step));
        if (Math.abs(piece.aim - piece.r) > 0.001) moving = true;
        else piece.r = piece.aim;
        const tilt = piece.r * refoldAngle;
        piece.element.style.transform = tilt ? `rotateX(${hinge === 'top' ? -tilt : tilt}deg)` : '';
        piece.element.style.setProperty('--fold-crease', 0.55 * clamp(tilt / 90, 0, 1));
      });
      if (moving) raf = requestAnimationFrame(relax);
    };
    const aim = () => {
      const box = root.getBoundingClientRect();
      const near =
        pointer &&
        pointer.x > box.left - refoldRadius &&
        pointer.x < box.right + refoldRadius &&
        pointer.y > box.top - refoldRadius &&
        pointer.y < box.bottom + refoldRadius;
      if (near && (!centers || measured.width !== box.width || measured.height !== box.height)) {
        measured = { width: box.width, height: box.height };
        centers = pieces.map(({ element }) => {
          const r = element.parentElement.getBoundingClientRect();
          return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
        });
      }
      let changed = false;
      pieces.forEach((piece, i) => {
        let value = 0;
        if (near) {
          const d = Math.hypot(box.left + centers[i].x - pointer.x, box.top + centers[i].y - pointer.y) / refoldRadius;
          if (d < 1) value = 1 - d * d * (3 - 2 * d);
        }
        if (value !== piece.aim) changed = true;
        piece.aim = value;
      });
      if (changed && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(relax);
      }
    };
    const move = e => {
      if (e.pointerType !== 'mouse') return;
      pointer = { x: e.clientX, y: e.clientY };
      aim();
    };
    const leave = () => {
      pointer = null;
      aim();
    };
    const scroll = () => pointer && aim();
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', scroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scroll);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [hoverRefold, refoldRadius, refoldAngle, hinge, segments]);

  return (
    <span ref={rootRef} className="fold-text" data-fold={fold} data-hinge={hinge} style={{ '--fold-time': `${duration}s`, '--fold-gap': `${stagger}s` }}>
      <span className="fold-text-sr-only">{text}</span>
      <span className="fold-text-visual" aria-hidden="true">
        {segments}
      </span>
    </span>
  );
}
