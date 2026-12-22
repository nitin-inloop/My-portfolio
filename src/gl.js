import { seconds, isPlaying } from "./Film.jsx";

/* Round soft grains, shared by everything made of dust. */
const FRAG = `#version 300 es
precision mediump float;
in vec4 v_col; in float v_soft; out vec4 o;
void main() {
  float a = smoothstep(.5, .5 - v_soft, length(gl_PointCoord - .5)) * v_col.a;
  if (a < .01) discard;
  o = vec4(v_col.rgb * a, a);
}`;
const NAMES = ["a_uv", "a_col", "a_rnd"];

export function program(gl, vert, frag = FRAG) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    gl.attachShader(p, s);
  }
  NAMES.forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "program");
  const at = {};
  return { p, u: (n) => (at[n] ??= gl.getUniformLocation(p, n)) };
}

/* `layout` lists [slot, size, type] for each value packed in the buffer. */
export function vertices(gl, data, stride, layout) {
  const v = gl.createVertexArray();
  gl.bindVertexArray(v);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  let at = 0;
  for (const [slot, size, type] of layout) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, type, true, stride, at);
    at += size * (type === gl.UNSIGNED_BYTE ? 1 : 2);
  }
  return v;
}

/* Runs a canvas on the page's clock: built when near, drawn only while on screen,
   still when the films are paused, and thinned out on machines that fall behind. */
export function scene(canvas, { build, draw, flat, smooth = false }) {
  let gl;
  const host = canvas.parentElement;
  const ptr = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, force: 0, want: 0 };
  let raf = 0;
  let last = 0;
  let seen = false;
  let ready = false;
  let gone = false;
  let pace = 0.016;
  let thin = 1;

  const frame = (now) => {
    raf = 0;
    if (gone || !seen || !ready) return;
    const real = (now - last) / 1000 || 0.016;
    const dt = Math.min(0.05, real);
    last = now;
    pace += (Math.min(real, 0.1) - pace) * 0.04;
    if (pace > 0.027 && thin > 0.4) { thin *= 0.75; pace = 0.016; }
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(thin < 0.7 ? 1 : 2, window.devicePixelRatio || 1);
    const w = Math.round(box.width * dpr);
    const h = Math.round(box.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const k = 1 - Math.exp(-dt * 7);
    ptr.vx = ptr.x - ptr.px;
    ptr.vy = ptr.y - ptr.py;
    ptr.px += ptr.vx * k;
    ptr.py += ptr.vy * k;
    ptr.force += (ptr.want - ptr.force) * (1 - Math.exp(-dt * 4));
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const moving = isPlaying();
    draw({ gl, t: seconds() % 3600, dt, box, dpr, ptr, moving, thin });
    if (moving) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && !gone) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const move = (e) => {
    if (e.pointerType !== "mouse" || !isPlaying()) return;
    const r = canvas.getBoundingClientRect();
    ptr.x = e.clientX - r.left;
    ptr.y = e.clientY - r.top;
    if (!ptr.want) { ptr.px = ptr.x; ptr.py = ptr.y; ptr.want = 1; }
  };
  const leave = () => { ptr.want = 0; };
  const fail = () => { ready = false; delete host.dataset.dust; flat(); };
  const lost = (e) => { e.preventDefault(); fail(); };
  const view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: smooth, powerPreference: "high-performance" });
    if (!gl) { flat(); return; }
    try {
      await build(gl);
      if (gone) return;
      ready = true;
      host.dataset.dust = "on";
      wake();
    } catch (err) { console.warn(err); if (!gone) fail(); }
  }, { rootMargin: "600px" });
  view.observe(canvas);
  near.observe(canvas);
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave);
  window.addEventListener("resize", wake);
  canvas.addEventListener("webglcontextlost", lost);
  return {
    wake,
    stop() {
      gone = true;
      cancelAnimationFrame(raf);
      view.disconnect();
      near.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", wake);
      canvas.removeEventListener("webglcontextlost", lost);
      delete host.dataset.dust;
    },
  };
}
