import gait from "../../../src/gait.json";
import { FiArrowUpRight } from "react-icons/fi";
import { program, vertices } from "../gl.js";
import { back, Badge, BLACK, BONE, Box, Dot, END, Drawn, fit, GREY, H, in3, INK, io3, LEFT, Letters, LILAC, lin, MINT, mix, out3, out5, PALE, rand, smooth, URL_TEXT, W, Words } from "../lib.jsx";

/* 32 to the end: the site's own last picture. Land in firm line behind the walker, dust ahead; when the address is
   pressed, the rest of the land settles too. */
const LAND = `
uniform float u_t, u_aspect, u_lift, u_done; uniform vec3 u_ptr;
const float F = 2.05, EYE = 2.55, BACK = 9.6, SPEED = 1.2;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float ridge(vec2 p) {
  float s = 0., a = .55;
  for (int i = 0; i < 4; i++) { float n = 1. - abs(noise(p) * 2. - 1.); s += a * n * n; p = p * 2.07 + 11.3; a *= .46; }
  return s;
}
float height(float x, float z) {
  float far = max(0., -z - 2.5);
  return ridge(vec2(x * .05, z * .052)) * smoothstep(0., 46., far) * 15. + (noise(vec2(x, z) * .7) - .5) * .34 * smoothstep(.5, 2.6, abs(z)) - max(0., z) * .06;
}
float row(float k) { return BACK - 4.4 * pow(17., k); }
vec4 lens(vec3 p) { float d = BACK - p.z; return vec4(F * p.x / u_aspect, F * (p.y - EYE) + u_lift * d, (d - 2.) / 90. * 2. * d - d, d); }
/* 0 is dust, 1 is ground; the edge travels with the walker */
float settled(float sx, float r) { return smoothstep(.6, .06, sx - u_done + (r - .5) * .34); }
float light(float x, float z, float y, float d) { float w = .02 * d; return clamp(.36 - (height(x + w, z) - y) / w * .9, .07, 1.3); }
`;
const GROUND = `#version 300 es
precision highp float;
in vec2 a_uv; in vec4 a_rnd;
uniform float u_dpr, u_h;
out vec4 v_col; out float v_soft;
${LAND}
void main() {
  float k = floor(a_uv.y * 92.) / 91., z = row(k), d = BACK - z, half_ = u_aspect * d / F * 1.12;
  float s = u_t * SPEED, x = mod(a_uv.x * half_ * 2. - s, half_ * 2.) - half_, w = x + s;
  float y = height(w, z);
  float q = settled(x / half_, a_rnd.x);
  vec4 flatp = lens(vec3(x, y, z)); vec2 at = flatp.xy / flatp.w;
  vec2 gap = (at - u_ptr.xy) * vec2(u_aspect, 1.);
  q = max(q, u_ptr.z * exp(-dot(gap, gap) * 9.) * (.75 + .5 * a_rnd.y));
  q = clamp(q, 0., 1.); float e = q * q * (3. - 2. * q), o = 1. - e;
  float up = a_rnd.y * a_rnd.y;
  vec3 p = vec3(x, y, z);
  p.y += o * (up * d * .52 + .1 * d * a_rnd.z) + o * sin(u_t * (.3 + a_rnd.z * .5) + a_rnd.x * 40.) * .02 * d;
  p.x += o * (a_rnd.z - .5) * d * .22 + o * cos(u_t * .37 + a_rnd.w * 40.) * .025 * d;
  gl_Position = lens(p); gl_Position.z -= .0016 * gl_Position.w;
  float haze = exp(-max(0., d - 9.) * .021);
    vec3 land = mix(vec3(.93, .90, .84), vec3(.70, .64, .90), 1. - haze) * light(w, z, y, d);
  vec3 air = mix(vec3(.72, .65, .96), mix(vec3(.61, .78, 1.), vec3(1., .86, .62), step(.72, a_rnd.w)), a_rnd.z);
  float far = step(.985, a_rnd.w) * o;
  v_col = vec4(mix(air, land, e), mix(.62 * (.5 + .5 * sin(u_t * (.6 + a_rnd.z) + a_rnd.w * 50.)) + .16, .4, e) * mix(.45, 1., haze) * (1. - .8 * far));
  v_soft = mix(.3, .5, far);
  gl_PointSize = u_dpr * u_h / 900. * (mix(1.5 + a_rnd.z * .9, 1.55, e) * mix(.95, 1.5, clamp((13. - d) / 8., 0., 1.)) + 9. * far);
}`;
/* the land once it is certain: one firm line for every row */
const LINE = `#version 300 es
precision highp float;
uniform float u_cols, u_dpr, u_h;
out vec4 v_ink;
${LAND}
void main() {
  float k = float(gl_InstanceID) / 91., z = row(k), d = BACK - z, half_ = u_aspect * d / F * 1.12;
  float sx = float(gl_VertexID >> 1) / u_cols * 2. - 1., x = sx * half_, w = x + u_t * SPEED, y = height(w, z);
  vec4 p = lens(vec3(x, y, z)); vec2 gap = (p.xy / p.w - u_ptr.xy) * vec2(u_aspect, 1.);
  float sure = max(smoothstep(.2, -.06, sx - u_done), .8 * u_ptr.z * smoothstep(.35, .9, exp(-dot(gap, gap) * 9.)));
  float haze = exp(-max(0., d - 9.) * .021), thick = mix(.8, 1.5, clamp((14. - d) / 9., 0., 1.));
  p.y += (float(gl_VertexID & 1) * 2. - 1.) * thick * u_dpr / (u_h * u_dpr) * p.w; p.z -= .0012 * p.w;
  gl_Position = p;
  vec3 c = mix(vec3(.95, .92, .86), vec3(.70, .64, .90), 1. - haze) * (light(w, z, y, d) + .5 * exp(-z * z * 3.));
  v_ink = vec4(c, 1.) * sure * mix(.35, .95, haze) * smoothstep(1., .9, abs(sx));
}`;
const INK_FRAG = `#version 300 es
precision mediump float; in vec4 v_ink; out vec4 o; void main() { o = v_ink; }`;
/* the same land as an invisible solid, so hills hide what is behind them */
const SOLID = `#version 300 es
precision highp float;
uniform float u_cols;
${LAND}
void main() {
  float k = (float(gl_InstanceID) + float(gl_VertexID & 1)) / 91., z = row(k), half_ = u_aspect * (BACK - z) / F * 1.12;
  float sx = float(gl_VertexID >> 1) / u_cols * 2. - 1., x = sx * half_;
  float gone = smoothstep(.12, -.02, sx - u_done);
  gl_Position = lens(vec3(x, height(x + u_t * SPEED, z) - (1. - gone) * 40., z));
}`;
const NOTHING = `#version 300 es
precision lowp float; out vec4 o; void main() { o = vec4(0.); }`;
const BODY = `#version 300 es
precision highp float;
in vec2 a_uv; in vec4 a_rnd;
uniform vec2 u_joint[13]; uniform float u_dpr, u_h;
out vec4 v_col; out float v_soft;
${LAND}
const int A[13] = int[](0, 0, 1, 2, 0, 3, 4, 0, 6, 7, 1, 9, 1);
const int B[13] = int[](1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11);
void main() {
  int b = int(a_uv.x * 14.); b = min(b, 13);
  int i0 = b == 13 ? 11 : A[b], i1 = b == 13 ? 12 : B[b];
  float along = a_rnd.x, turn = a_rnd.y * 6.2832, r;
  float side = (b >= 7 && b <= 9) || b >= 12 ? -1. : (b >= 4 ? 1. : 0.);
  float cap = sqrt(max(0., 1. - pow(abs(a_rnd.x * 2. - 1.), 18.))); if (b > 3 && b != 6 && b != 9) along = mix(-.05, 1.05, along);
  if (b < 2) { along = mix(-.1, 1.06, along); r = mix(.112, .13, along) * sqrt(max(0., 1. - pow(abs(a_rnd.x * 2. - 1.), 6.))) * (1. - .1 * sin(along * 5.)); }
  else if (b == 2) r = .058; else if (b == 3) r = .112;
  else if (b == 4 || b == 7) r = mix(.098, .066, along) * cap; else if (b == 5 || b == 8) r = mix(.066, .042, along) * (1. + .2 * sin(clamp(along, 0., 1.) * 3.1)) * cap;
  else if (b == 6 || b == 9) r = .04 * cap; else if (b == 10 || b == 12) r = mix(.056, .042, along) * cap; else r = mix(.042, .032, along) * cap;
  vec2 p0 = u_joint[i0], p1 = u_joint[i1], axis = b == 3 ? vec2(0, 1) : normalize(p1 - p0 + 1e-4), across = vec2(axis.y, -axis.x);
  vec2 c = mix(p0, p1, along); vec3 n = vec3(across * cos(turn), sin(turn));
  if (b == 3) { float v = along * 2. - 1.; n = vec3(vec2(1, 0) * cos(turn) * sqrt(1. - v * v) + vec2(0, 1.18) * v, sin(turn) * sqrt(1. - v * v)); c = mix(p1, p0, .9); }
  float wide = b < 2 ? 1.45 : 1.;
  vec3 p = vec3(c + n.xy * r, n.z * r * wide + side * (b >= 10 ? .18 : .08));
  float leave = step(.955, a_rnd.w), k = fract(u_t * (.22 + a_rnd.z * .2) + a_rnd.x * 9.);
  p += leave * vec3(-k * (1. + 2.4 * a_rnd.z), .35 * k * sin(k * 5. + a_rnd.z * 20.) + .25 * k, (a_rnd.y - .5) * k);
  gl_Position = lens(p);
  float lit = pow(clamp(dot(normalize(n), normalize(vec3(.92, .34, .3))), 0., 1.), .8);
  float rim = pow(1. - abs(n.z), 2.) * .25;
  v_col = vec4(mix(vec3(.30, .26, .42), vec3(1., .965, .90), clamp(lit + rim, 0., 1.)), mix(1., (1. - k) * .8, leave));
  v_soft = .28;
  gl_PointSize = u_dpr * u_h / 900. * (1.25 + a_rnd.z * .7);
}`;


const COUNT = 230000; const BODY_N = 30000; const COLS = 420;
export const PRESS = 33;
const ROLE = "AI Engineer \u00b7 Multimodal & Agentic Systems";
function make(gl) {
  const dice = rand(21); const random = (n) => Uint16Array.from({ length: n * 6 }, () => dice() * 65535);
  const layout = [[0, 2, gl.UNSIGNED_SHORT], [2, 4, gl.UNSIGNED_SHORT]];
  return { ground: program(gl, GROUND), solid: program(gl, SOLID, NOTHING), line: program(gl, LINE, INK_FRAG), person: program(gl, BODY), dots: vertices(gl, random(COUNT), 12, layout), limbs: vertices(gl, random(BODY_N), 12, layout), bare: gl.createVertexArray() };
}
function draw(gl, time, { ground, solid, line, person, dots, limbs, bare }) {
  const t = 6 + (time - 32) * 1.15; const aspect = W / H;
  const cycle = (t * 1.2 / gait.stride) % 1 * gait.frames.length;
  const a = gait.frames[Math.floor(cycle)]; const b = gait.frames[(Math.floor(cycle) + 1) % gait.frames.length]; const m = cycle % 1;
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const done = 1.7 * io3((time - PRESS - 0.02) / 1.5) - 1.5 * (1 - out3((time - 31.7) / 1.3));
  const at = (g) => { gl.useProgram(g.p); gl.uniform1f(g.u("u_t"), t); gl.uniform1f(g.u("u_aspect"), aspect); gl.uniform1f(g.u("u_lift"), -0.27 + 0.05 * smooth((time - 32) / 5)); gl.uniform1f(g.u("u_dpr"), 1); gl.uniform1f(g.u("u_h"), H); gl.uniform1f(g.u("u_done"), done); gl.uniform3f(g.u("u_ptr"), 0, 0, 0); };
  gl.enable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false); at(solid); gl.uniform1f(solid.u("u_cols"), COLS); gl.bindVertexArray(bare); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (COLS + 1) * 2, 91); gl.colorMask(true, true, true, true);
  at(person); gl.uniform2fv(person.u("u_joint"), a.map((v, i) => (v + (b[i] - v) * m) / 100)); gl.bindVertexArray(limbs); gl.drawArrays(gl.POINTS, 0, BODY_N);
  gl.depthMask(false); at(line); gl.uniform1f(line.u("u_cols"), COLS); gl.bindVertexArray(bare); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (COLS + 1) * 2, 92);
  at(ground); gl.bindVertexArray(dots); gl.drawArrays(gl.POINTS, 0, COUNT); gl.depthMask(true);
}

const Cursor = ({ style }) => <svg viewBox="0 0 24 24" width="104" height="104" style={{ position: "absolute", ...style }}><path d="M5 2.5l14.2 10.7-6.3.9 3.6 6.9-2.8 1.4-3.6-7-4.6 4.5z" fill={INK} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>;

export function Close({ t }) {
  if (t < 31.6) return null;
  const name = fit("Nitin Mishra", 750, 815, 150);
  const down = Math.max(0, 1 - Math.abs(t - PRESS) / 0.09);
  const lit = lin((t - PRESS) / 0.12);
  const url = fit(URL_TEXT, 650, 770, 92, -0.03);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: smooth((t - 31.6) / 0.7) }}><Drawn t={t} gl make={make} draw={draw} /></div>
      {t > 31.9 && (
        <>
          <Box x={LEFT - 6} y={322}><div style={{ display: "flex", alignItems: "center", gap: 24 }}><Letters text="Nitin Mishra" t={t} at={31.98} step={0.02} dur={0.55} size={name} weight={750} from={100} /><Badge size={name * 0.62} style={{ transform: `translateY(6px) scale(${back(2.2)((t - 32.36) / 0.35)})` }} /></div></Box>
          <Words text={ROLE} t={t} at={32.16} step={0.03} style={{ position: "absolute", left: LEFT - 2, top: 330 + name * 1.16, fontSize: fit(ROLE, 500, 915, 60, -0.015), fontWeight: 500, color: GREY, whiteSpace: "nowrap" }} />
          <Box x={LEFT} y={596} w={920} h={150} style={{ borderRadius: 30, background: lit ? MINT : BONE, color: INK, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 40px", boxSizing: "border-box", overflow: "hidden", transform: `translateY(${(1 - out5((t - 32.38) / 0.5)) * 160}px) scale(${(0.86 + 0.14 * back(1.4)((t - 32.38) / 0.42)) * (1 - 0.045 * down)})`, opacity: lin((t - 32.38) / 0.1) }}>
            {lit > 0 && lit < 1 && <span style={{ position: "absolute", inset: 0, background: BONE, clipPath: "none", opacity: 1 - lit }} />}
            <span style={{ position: "relative", fontSize: url, fontWeight: 650, letterSpacing: "-0.03em", whiteSpace: "nowrap" }}>{URL_TEXT}</span>
            <FiArrowUpRight style={{ position: "relative", width: 76, height: 76, strokeWidth: 2.4 }} />
          </Box>
          <Box x={LEFT + 6} y={784} style={{ display: "flex", alignItems: "center", gap: 22, opacity: lin((t - 32.62) / 0.15) }}><Dot t={t} size={26} /><Words text="Products before Pitch Decks!" t={t} at={32.62} style={{ fontSize: 54, fontWeight: 620, color: PALE, letterSpacing: "-0.02em" }} /></Box>
          <Cursor style={{ left: mix(1120, 800, out3((t - 32.42) / 0.55)), top: mix(1250, 690, out3((t - 32.42) / 0.55)), opacity: t > 32.42 ? 1 - lin((t - 33.7) / 0.3) : 0, transform: `scale(${1 - 0.14 * down})`, transformOrigin: "20% 10%" }} />
        </>
      )}
    </div>
  );
}

/* reel only: the picture closes round the walker, and the voice begins again out of the dark */
export function Iris({ t }) {
  const k = in3((t - END + 0.34) / 0.3);
  if (k <= 0) return null;
  const r = mix(1500, 0, k);
  return <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 540px 1390px, transparent ${r - 1}px, ${BLACK} ${r}px)` }} />;
}
