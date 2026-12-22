import { Raycaster, Vector2, Vector3 } from "three";
import { Stage, setTaps } from "./stage.js";
import { make } from "./world.js";
import { STOPS } from "./stops.js";
import glyphs from "./glyphs.json";

/* Runs the film between the stop the ball lies at and the stop the page asks for, at the speed of the music
   it was made to, and faster when it has far to go. When it stands, the picture settles and then nothing runs. */
const BPS = 130 / 60, LAST = STOPS.length - 1, END = STOPS[LAST].b, G = 12.8;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

function band() {                          // the ball's own sounds: a marimba, more or less
  let ctx, out; const scale = [0, 3, 5, 7, 10, 12, 15, 17];
  return {
    on(yes) { if (yes && !ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.5; const c = ctx.createDynamicsCompressor(); out.connect(c).connect(ctx.destination); } if (ctx) yes ? ctx.resume() : ctx.suspend(); },
    play(h) {
      if (!ctx || ctx.state !== "running") return; const t = ctx.currentTime, loud = clamp(0.25 + 0.5 * h.s, 0.2, 0.9), f = 220 * 2 ** (scale[(h.note ?? 0) % 8] / 12);
      const tone = (hz, g, len, to = hz) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(hz, t); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, t + len * 0.5); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(a).connect(out); o.start(t); o.stop(t + len + 0.02); };
      if (h.s > 1) tone(150, 0.9 * loud, 0.5, 42); if (h.kind !== "drop") { tone(f, 0.5 * loud, 0.7); tone(f * 3.93, 0.16 * loud, 0.16); tone(f * 9.2, 0.05 * loud, 0.05); }
    },
  };
}

export async function start({ canvas, state, beat, follow, go, stopPlay }) {
  const phone = matchMedia("(pointer: coarse)").matches; setTaps(phone ? 6 : 8);
  await Promise.all([document.fonts.load("800 20px Albert"), document.fonts.load("500 20px Albert")]);
  const looks = phone ? 1 : 2, stage = new Stage(canvas, { shadow: phone ? 1024 : 1536, looks, msaa: 4 }), music = band();
  let dirty = true, raf = 0, last = 0, b = STOPS[state.want].b, after = 0, live = 0, ripple = 0, lean = 0, solo = 0, px = 0, py = 0, tx = 0, ty = 0, wipe = null, quality = null, start0 = 1, frames = 0, slow = 0, p = null;
  const stir = () => { dirty = true; if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const build = (look) => make({ look, glyphs, sharp: phone ? 0.75 : 1, changed: stir });
  let world = build(state.look);

  function fit() { const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio || 1, 2, Math.sqrt((phone ? 2.2e6 : 3.6e6) / (w * h))); const W = Math.round(w * k), H = Math.round(h * k); start0 = Math.min(1, Math.sqrt((phone ? 1.1e6 : 1.9e6) / (W * H))); quality ??= start0; if (stage.size(W, H, quality)) stir(); }
  const pose = () => world.pose(b, { q: b + after, cam: b + lean * 0.22, live, ripple, solo, soon: STOPS[state.want].b, aspect: stage.w / stage.h, px, py });

  /* Too slow? Fewer looks, then fewer pixels. If that does not help, the pixels were not the reason (a phone that saves
     its battery draws 30 pictures a second whatever they are), and they come back. */
  let first = 0, tries = 0, done = false;
  function easier(mean) {
    if (done || mean < 22) return; if (!tries) first = mean; else if (tries === 3 && mean > first * 0.88) { done = true; if (mean > 90) { state.calm = true; return; } quality = start0; stage.looks = looks; stage.size(stage.w, stage.h, quality); return; }
    tries++; if (stage.looks > 1) stage.looks = 1; else if (quality > 0.42) { quality *= 0.8; stage.size(stage.w, stage.h, quality); } else { done = true; if (mean > 90) state.calm = true; }
  }

  /* the ball on the name: it hops to whatever letter is touched */
  const hops = [], spot = new Vector3(); let home = null;
  const topOf = (k) => new Vector3(k.x, k.top + 0.4, k.z), hopTo = (k, T = 0.95) => { hops.push({ k, T }); stir(); };
  function hop(dt) { const h = hops[0]; if (!h) return false; const g = world.guest; if (!h.from) { h.from = g.p.clone(); h.to = topOf(h.k); h.t = 0; } h.t += dt * BPS; const s = clamp(h.t / h.T); g.on = 1; g.p.lerpVectors(h.from, h.to, s); g.p.y += 0.5 * G * h.T * h.T * s * (1 - s); if (s >= 1) { h.k.speed = (h.k.speed ?? 0) + 11 * h.T; if (state.sound) music.play({ s: 0.6 * h.T, note: h.k.note }); hops.shift(); home = h.k; } return true; }
  const rest = () => { world.guest.on = 1; home ??= world.keys[1]; world.guest.p.copy(topOf(home)); };
  function springs(dt) { let busy = false; for (const { key: k } of world.targets) if (k) { k.speed ??= 0; const n = Math.ceil(dt * 120), s = dt / n; for (let i = 0; i < n; i++) { k.speed += ((k.want - k.push) * 300 - k.speed * 13) * s; k.push = clamp(k.push + k.speed * s, -0.6, 1.5); } if (Math.abs(k.want - k.push) > 0.004 || Math.abs(k.speed) > 0.05) busy = true; else { k.push = k.want; k.speed = 0; } } return busy; }

  function tick(now) {
    raf = 0; const dt = last ? Math.min(0.09, (now - last) / 1000) : 1 / 60, gap = last ? now - last : 0; last = now; let moving = dirty; dirty = false;
    const goal = state.playing ? END : STOPS[state.want].b, d = goal - b;
    if (Math.abs(d) > 1e-5) {
      const from = b; if (state.calm && !state.playing) { b = goal; after = 0; live = ripple = 0; }
      else { const rate = state.playing ? BPS : 2.4 + Math.max(0, Math.abs(d) - 2.1) * 2.3, by = Math.min(Math.abs(d), rate * dt); b += Math.sign(d) * by; after = Math.max(0, after - by); live += (1 - live) * Math.min(1, dt * 14); ripple = Math.max(ripple, live); if (d > 0 && rate < 9 && state.sound) for (const h of world.hits) if (h.b > from && h.b <= b && h.s > 0.1) music.play(h); }
      if (state.playing) { follow(b); if (b >= END - 1e-5) stopPlay(); } beat(b); moving = true;
    } else {
      const next = world.hits.find((h) => h.b > b + 0.02), room = Math.max(0, Math.min(0.45, (next?.b ?? 99) - b - 0.05));
      if (after < room && !state.calm) { after = Math.min(room, after + BPS * dt); moving = true; } if (live > 0) { live = Math.max(0, live - dt * 5); moving = true; } if (ripple > 0) { ripple = Math.max(0, ripple - dt * 1.7); moving = true; }
    }
    if (springs(dt)) moving = true; if (b < 3 && hop(dt)) moving = true;
    const ease1 = (a, z, k) => (Math.abs(z - a) < 0.0015 ? z : a + (z - a) * Math.min(1, dt * k)); const was = [px, py, lean, solo]; px = ease1(px, tx, 5); py = ease1(py, ty, 5); lean = ease1(lean, state.calm ? 0 : state.lean, 9); solo = ease1(solo, state.playing ? 1 : 0, 4); if (was.some((v, i) => v !== [px, py, lean, solo][i])) moving = true;
    if (wipe) { wipe.t += dt / 0.75; stage.wipe = ease(wipe.t) * wipe.far; if (wipe.t >= 1) { wipe = null; stage.wipe = -1; } moving = true; }
    if (moving) {
      p = pose(); stage.move(world.scene, p);
      if (gap && gap < 400) { frames++; slow += gap; if (frames === 24) { easier(slow / frames); frames = slow = 0; } }
      raf = requestAnimationFrame(tick);
    } else if (stage.rest(world.scene, p)) raf = requestAnimationFrame(tick);
    if (dirty && !raf) raf = requestAnimationFrame(tick);
  }

  /* fingers and mice */
  const ray = new Raycaster(), at = new Vector2(); ray.layers.enableAll(); let over = null, down = null;
  const touch = (e) => { if (!p) return null; at.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(at, stage.cam); let best = null; for (const t of world.targets) { if (b < t.from || b > t.to) continue; const [h] = ray.intersectObject(t.mesh, false); if (h && (!best || h.distance < best.h.distance)) best = { t, h }; } return best?.t ?? null; };
  const letGo = () => { if (over?.key) over.key.want = 0; if (over?.kind === "card") world.cards[over.i].on = 0; over = null; canvas.style.cursor = ""; stir(); };
  if (!phone) addEventListener("pointermove", (e) => { if (state.calm) return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; stir(); }, { passive: true });
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" && down) return; const t = touch(e); if (t === over) return; letGo(); over = t; if (t) { canvas.style.cursor = "pointer"; if (t.key) t.key.want = 0.35; if (t.kind === "card") world.cards[t.i].on = 1; } });
  canvas.addEventListener("pointerleave", letGo);
  canvas.addEventListener("pointerdown", (e) => { const t = touch(e); down = t && { t, x: e.clientX, y: e.clientY }; if (t?.key) { t.key.want = 1; stir(); } });
  const up = (e) => { const d = down; down = null; if (d?.t.key) { d.t.key.want = 0; stir(); } if (!d || e.type === "pointercancel" || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return; const { t } = d;
    if (t.key) { if (b < 3 && Math.abs(b - STOPS[0].b) < 0.01) { if (!hops.length) rest(); hopTo(t.key); hopTo(t.key, 0.4); } else if (state.sound) music.play({ s: 0.6, note: t.key.note }); }
    if (t.kind === "card") go(STOPS.findIndex((s) => s.part === "path") + t.i); };
  canvas.addEventListener("click", (e) => { const t = touch(e); if (t?.kind !== "project") return; const i = STOPS.findIndex((s) => s.slug === t.slug); if (i !== state.want) return go(i); const a = document.querySelector(`#${CSS.escape(t.slug)} .go a`); a ? a.click() : go(i + 1); });
  addEventListener("pointerup", up); addEventListener("pointercancel", up);
  addEventListener("resize", fit); canvas.addEventListener("webglcontextlost", () => location.reload());
  document.addEventListener("visibilitychange", () => { if (!document.hidden) stir(); });

  const ready = async (w, beat0) => { const t = performance.now(); w.wake(beat0, true); while (!w.awake(beat0) && performance.now() - t < 900) { await new Promise((r) => setTimeout(r, 16)); w.wake(beat0, true); } };
  fit(); await ready(world, b); beat(b); p = pose(); stage.move(world.scene, p);
  /* a first hop, to show that it can */
  if (!state.calm && b < 1) { rest(); setTimeout(() => { if (b < 1 && !hops.length) { hopTo(world.keys[1], 1); hopTo(world.keys[1], 0.5); } }, 450); }

  return {
    stir, sound: (yes) => music.on(yes),
    async look(button) {
      const next = build(state.look), r = button.getBoundingClientRect(); await ready(next, b); const x = (r.left + r.width / 2) / innerWidth, y = 1 - (r.top + r.height / 2) / innerHeight, a = stage.w / stage.h;
      stage.hold(x, y); const old = world; world = next; world.guest.on = old.guest.on; world.guest.p.copy(old.guest.p); if (home) home = world.keys[home.note] ?? null; hops.length = 0; if (state.calm) stage.wipe = -1; else wipe = { t: 0, far: Math.hypot(Math.max(x, 1 - x) * a, Math.max(y, 1 - y)) + 0.02 }; setTimeout(old.dispose, 1500); stir();
    },
    /* for looking at it from outside */
    probe: { stage, get world() { return world; }, get b() { return b; }, still: () => !raf, async jump(i, over = {}) { state.want = i; b = STOPS[i].b; after = 0.45; live = ripple = 0; Object.assign(state, over); await ready(world, b); beat(b); stir(); } },
  };
}
