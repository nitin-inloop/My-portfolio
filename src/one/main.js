import { STOPS } from "./stops.js";

/* The page itself: which stop the scroll is at, whose words are showing, and the buttons.
   The film is fetched once the first screen is up; until then, and without it, everything here still works. */
const root = document.documentElement, body = document.body, one = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), LAST = STOPS.length - 1, at = []; STOPS.reduce((s, x) => { at.push(s); return s + (x.light ? 0.5 : 1); }, 0);
const panels = STOPS.map((_, i) => one(`[data-stop="${i}"]`)), ticks = all(".ticks i"), dot = one(".ticks b"), slide = one(".ticks input"), sheet = one("dialog");
const GROUND = { day: { top: "#f0e9db", what: "#f0e9db", work: "#2f49f5", path: "#ffc72e", motto: "#ff8db6", wins: "#79e2ae", hello: "#f0e9db" }, night: { top: "#17151d", what: "#17151d", work: "#131a3a", path: "#23163a", motto: "#080a14", wins: "#0f2a25", hello: "#17151d" } };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const state = { want: 0, lean: 0, playing: false, sound: false, look: root.dataset.look, calm: calm.matches };
let film = null, step = 150; calm.addEventListener("change", () => { state.calm = calm.matches; });

const measure = () => { step = parseFloat(getComputedStyle(root).getPropertyValue("--step")) || 150; };
const near = (p) => { let i = 0; while (i < LAST && p >= (at[i] + at[i + 1]) / 2) i++; return i; };
function scrolled() { if (state.playing || !root.classList.contains("film")) return; const p = scrollY / step, i = near(p); state.lean = clamp(p - at[i], -0.5, 0.5); if (i !== state.want) { state.want = i; shut(); } if (film) film.stir(); else beat(STOPS[i].b); }
export function go(i, look = true) {
  i = clamp(i, 0, LAST); stopPlay(); state.want = i; state.lean = 0;
  if (root.classList.contains("film")) { scrollTo({ top: at[i] * step, behavior: "instant" }); film ? film.stir() : beat(STOPS[i].b); } else panels[i]?.scrollIntoView();
  if (look) history.replaceState(null, "", i ? `#${panels[i]?.id || panels[i]?.closest("section").id || ""}` : " ");
}
const shut = () => all(".wide").forEach((p) => { p.classList.remove("wide"); one(".open", p).setAttribute("aria-expanded", "false"); one(".open", p).textContent = "Details"; });

/* called by the film with the beat the ball is at */
let part = "", here = -1;
export function beat(b) {
  const now = b < 7.6 ? "top" : b < 16 ? "what" : b < 34 ? "work" : b < 48 ? "path" : b < 56 ? "motto" : b < 68 ? "wins" : "hello";
  if (now !== part) { part = now; body.dataset.part = now; paint(); all(".bar nav a").forEach((a) => (a.dataset.for === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }
  let i = 0; while (i < LAST && b >= (STOPS[i].b + STOPS[i + 1].b) / 2) i++; const on = Math.abs(b - STOPS[i].b) < 0.42 ? i : -1;
  if (on !== here) { panels[here]?.classList.remove("on"); panels[on]?.classList.add("on"); here = on; }
  let j = 0; while (j < LAST - 1 && b >= STOPS[j + 1].b) j++; const s = clamp((b - STOPS[j].b) / (STOPS[j + 1].b - STOPS[j].b), 0, 1), x = (k) => ticks[k].offsetLeft + 1.5;
  dot.style.transform = `translate(${x(j) + (x(j + 1) - x(j)) * s}px, ${-26 * s * (1 - s)}px)`; ticks.forEach((t, k) => t.classList.toggle("here", k === i)); if (document.activeElement !== slide) slide.value = i;
}
const paint = () => { root.style.setProperty("--ground", GROUND[state.look][part || "top"]); one("meta[name=theme-color]").content = GROUND[state.look][part || "top"]; };

function startPlay() { if (!film) return; if (state.want >= LAST) go(0); state.playing = true; root.classList.add("playing"); one(".play").setAttribute("aria-label", "Stop the film"); shut(); film.stir(); }
export function stopPlay() { if (!state.playing) return; state.playing = false; root.classList.remove("playing"); one(".play").setAttribute("aria-label", "Play the whole film"); }
/* while the film plays by itself the page keeps up with it */
export function follow(b) { let i = 0; while (i < LAST && b >= STOPS[i + 1].b - 1e-3) i++; state.want = i; const k = i < LAST ? (b - STOPS[i].b) / (STOPS[i + 1].b - STOPS[i].b) : 0; scrollTo({ top: (at[i] + (i < LAST ? (at[i + 1] - at[i]) * k : 0)) * step, behavior: "instant" }); }

addEventListener("scroll", scrolled, { passive: true }); addEventListener("resize", () => { measure(); scrolled(); });
["wheel", "touchstart"].forEach((e) => addEventListener(e, (ev) => { if (!ev.target.closest?.(".bar")) stopPlay(); }, { passive: true }));
addEventListener("keydown", (e) => {
  if (sheet.open || e.target.closest?.("input") || e.metaKey || e.ctrlKey || e.altKey || !root.classList.contains("film")) return;
  const by = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (by) { e.preventDefault(); go(state.want + by, false); }
  if (e.key === "Home" || e.key === "End") { e.preventDefault(); go(e.key === "End" ? LAST : 0, false); } if (e.key === "Escape") { shut(); stopPlay(); }
});
/* somebody who goes from link to link takes the film along */
document.addEventListener("focusin", (e) => { const p = e.target.closest(".stop"); if (p && !p.classList.contains("on")) go(+p.dataset.stop, false); });
document.addEventListener("click", async (e) => {
  const a = e.target.closest("a, button"); if (!a) return; const hash = a.getAttribute("href");
  if (hash?.startsWith("#")) { const el = document.getElementById(hash.slice(1)); if (!el) return; e.preventDefault(); if (sheet.open) sheet.close(); go(+(el.dataset.stop ?? one("[data-stop]", el).dataset.stop)); }
  else if (a.matches(".all")) sheet.showModal(); else if (a.matches(".shut")) sheet.close(); else if (a.matches(".prev")) go(state.want - 1, false); else if (a.matches(".next")) go(state.want + 1, false);
  else if (a.matches(".play")) state.playing ? stopPlay() : startPlay();
  else if (a.matches(".sound")) { state.sound = !state.sound; a.setAttribute("aria-pressed", state.sound); film?.sound(state.sound); }
  else if (a.matches(".look")) { state.look = state.look === "day" ? "night" : "day"; a.setAttribute("aria-pressed", state.look === "night"); try { localStorage.setItem("look", state.look); } catch {} if (film) await film.look(a); root.dataset.look = state.look; paint(); }
  else if (a.matches(".open")) { const p = a.closest(".stop"), on = p.classList.toggle("wide"); a.setAttribute("aria-expanded", on); a.textContent = on ? "Close" : "Details"; }
  else if (a.matches(".copy")) { const was = a.dataset.copy; try { await navigator.clipboard.writeText(was); a.textContent = "Copied"; } catch { getSelection().selectAllChildren(a); return; } setTimeout(() => { a.textContent = was; }, 1400); }
});
slide.addEventListener("input", () => go(+slide.value, false)); slide.addEventListener("change", () => slide.blur());

measure(); one(".look").setAttribute("aria-pressed", state.look === "night");
{ const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), s = el && (el.dataset.stop ?? one("[data-stop]", el)?.dataset.stop); history.scrollRestoration = "manual"; beat(STOPS[0].b); if (s) go(+s); else scrolled(); }

if (root.classList.contains("film")) {
  /* The first picture is a photograph of the first stop. The film itself wakes up when somebody is there: at the
     first move, touch, key or scroll. Its code is already in the cache by then. */
  const awake = new Promise((done) => { if (location.hash.length > 1 || root.dataset.look === "night") return done(); ["pointerdown", "pointermove", "touchstart", "wheel", "keydown", "scroll"].forEach((e) => addEventListener(e, done, { once: true, passive: true })); });
  awake.then(() => import("./film.js")).then((m) => m.start({ canvas: one("#stage canvas"), state, beat, follow, go, stopPlay })).then((f) => { film = globalThis.film = f; root.classList.add("ready"); setTimeout(() => root.classList.add("gone"), 500); f.stir(); })
    .catch((e) => { console.warn("No film here:", e); root.classList.remove("film"); });
}
