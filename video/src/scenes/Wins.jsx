import { staticFile } from "remotion";
import { program, vertices } from "../gl.js";
import { Box, clamp, Drawn, fit, GREY, H, LEFT, Letters, LILAC, MINT, mix, PALE, rand, smooth, W, Words } from "../lib.jsx";
import { FOOT } from "./Experience.jsx";

/* 26 to 32: the figure falls to dust, and the dust builds every win in turn. The shaders are the site's. */
export const VERT = `#version 300 es
precision highp float;
in vec2 a_uv; in vec4 a_col; in vec4 a_rnd;
uniform vec2 u_res, u_tilt, u_push;
uniform vec3 u_tile, u_big, u_ptr;
uniform float u_dpr, u_t, u_p, u_in;
out vec4 v_col; out float v_soft;
vec2 flow(vec2 p, float t) {
  vec2 v = vec2(0.); float a = 1.;
  for (int i = 0; i < 3; i++) {
    v += a * vec2(sin(p.y + t) + cos(p.y * .7 - p.x * .4 + t * .6), cos(p.x - t * .8) + sin(p.x * .6 + p.y * .5 - t));
    p = p * 2.1 + 3.7; t *= 1.3; a *= .52;
  }
  return v * .5;
}
void main() {
  float line = clamp((a_uv.x - a_uv.y * .4) * .36 + .5, 0., 1.);
  float wait = (line * .68 + a_rnd.x * .32) * 1.35;
  float q = u_in > .5 ? clamp(u_p * 2.35 - wait, 0., 1.) : 1. - clamp((1. - u_p) * 2.35 - wait, 0., 1.);
  if (q <= 0.) { gl_Position = vec4(9.); gl_PointSize = 0.; return; }
  float e = q * q * q * (q * (q * 6. - 15.) + 10.), mid = sin(3.14159 * q);
  float lum = dot(a_col.rgb, vec3(.3, .6, .1));
  vec2 A = u_tile.xy + a_uv * u_tile.z * .5;
  vec2 B = u_big.xy + (a_uv + u_tilt * (lum * .06 + (a_rnd.y - .5) * .028)) * u_big.z * .5;
  B += flow(a_uv * 3., u_t * .5) * u_big.z * .0035 * (.4 + a_rnd.z);
  vec2 wind = flow(B * .0052 + a_rnd.xy * .9, u_t * .55 + a_rnd.w * .7) + vec2(.55, -.42);
  vec2 pos = mix(A, B, e) + wind * u_big.z * (.05 + .46 * a_rnd.z * a_rnd.z) * mid;
  float alpha = smoothstep(0., .04, q);
  if (a_rnd.w > .962 && q >= 1.) {
    float k = fract(u_t * (.13 + a_rnd.y * .1) + a_rnd.x * 7.);
    pos += vec2(60. * k + 26. * sin(k * 7. + a_rnd.z * 9.), u_big.z * .62 * k * k);
    alpha *= smoothstep(0., .08, k) * (1. - k);
  }
  vec2 d = pos - u_ptr.xy; float near = exp(-dot(d, d) / (u_big.z * u_big.z * .036)) * u_ptr.z * e;
  pos += (normalize(d + .01) * (18. + 120. * a_rnd.z * a_rnd.z) + u_push * (.3 + a_rnd.y)) * near;
  float size = mix(1.5, 1.35 + 1.15 * a_rnd.x, e) * u_big.z / 460.;
  float far = step(.988, a_rnd.z) * max(mid, near);
  size *= 1. + 6. * far; alpha *= 1. - .82 * far;
  v_col = vec4(mix(a_col.rgb, vec3(.90, .84, .72), max(mid, near) * .5) * (.74 + .42 * a_rnd.y), alpha);
  v_soft = mix(.22, .5, far);
  gl_PointSize = max(size, .9) * u_dpr;
  gl_Position = vec4(pos.x / u_res.x * 2. - 1., 1. - pos.y / u_res.y * 2., 0., 1.);
}`;
/* loose motes in the air around the form */
const AIR = `#version 300 es
precision highp float;
in vec4 a_rnd;
uniform vec2 u_res; uniform vec3 u_big; uniform float u_dpr, u_t;
out vec4 v_col; out float v_soft;
void main() {
  float sp = .006 + a_rnd.z * .016;
  vec2 p = fract(a_rnd.xy + vec2(u_t * sp + sin(u_t * .21 + a_rnd.w * 40.) * .012, -u_t * sp * .45 + cos(u_t * .17 + a_rnd.z * 50.) * .014)) * u_res;
  vec2 d = (p - u_big.xy) / u_big.z;
  float lit = exp(-dot(d, d) * 1.1), big = step(.965, a_rnd.w);
  v_col = vec4(.93, .87, .76, (.10 + .75 * lit) * mix(.55 + .45 * sin(u_t * (.5 + a_rnd.z) + a_rnd.x * 60.), .16, big));
  v_soft = mix(.3, .5, big);
  gl_PointSize = mix(1. + a_rnd.z * 1.5, 7. + a_rnd.z * 14., big) * u_dpr;
  gl_Position = vec4(p.x / u_res.x * 2. - 1., 1. - p.y / u_res.y * 2., 0., 1.);
}`;


const BIG = [540, 770, 830];
/* [picture or word, starts to form, starts to leave, glow, rank, title, note] */
export const WINS = [
  { src: "nasa", at: 26, in: 25.62, out: 27.46, glow: "122,92,24", rank: "Winner", title: "NASA Space Apps Challenge '25", note: "Regional winner, Global nominee" },
  { src: "openai", at: 28, in: 27.58, out: 28.54, glow: "90,84,74", rank: "Finalist", title: "OpenAI Builders Hackathon", note: "Among the best developers around the globe" },
  { src: "harvard", at: 29, in: 28.58, out: 29.54, glow: "120,30,44", rank: "Delegate", title: "Harvard HPAIR Asia Conference '26", note: "Harvard University" },
  { word: "10\u00d7", ink: LILAC, at: 30, in: 29.58, out: 30.54, glow: "84,66,150", title: "Hackathon wins", note: "National and university level" },
  { word: "19\u00d7", ink: MINT, at: 31, in: 30.58, out: 31.56, glow: "36,110,66", title: "Hackathon finalist", note: "Shortlisted from open national pools" },
];
const COUNT = 150000;

async function grains(win, n, dice) {
  const w = 640;
  const c = Object.assign(document.createElement("canvas"), { width: w, height: w }).getContext("2d", { willReadFrequently: true });
  if (win.src) { const img = new Image(); img.src = staticFile(`dust/${win.src}.webp`); await img.decode(); c.drawImage(img, 0, 0, w, w); } else { c.fillStyle = win.ink; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 340px Albert"; c.letterSpacing = "-14px"; c.fillText(win.word, w / 2, w / 2 + 18); }
  const { data } = c.getImageData(0, 0, w, w);
  const buf = new ArrayBuffer(n * 12); const pos = new Int16Array(buf); const byte = new Uint8Array(buf);
  for (let i = 0; i < n;) {
    const x = dice() * w; const y = dice() * w; const k = (Math.floor(y) * w + Math.floor(x)) * 4;
    if (data[k + 3] < 26 + dice() * 215) continue;
    pos[i * 6] = (x / w * 2 - 1) * 32767; pos[i * 6 + 1] = (y / w * 2 - 1) * 32767;
    byte.set([data[k], data[k + 1], data[k + 2], 255], i * 12 + 4);
    for (let j = 8; j < 12; j++) byte[i * 12 + j] = dice() * 256;
    i += 1;
  }
  return buf;
}
async function make(gl) {
  const dice = rand(7); const dust = program(gl, VERT); const air = program(gl, AIR);
  const motes = vertices(gl, Uint16Array.from({ length: 1400 * 4 }, () => dice() * 65535), 8, [[2, 4, gl.UNSIGNED_SHORT]]);
  const forms = [];
  for (const w of WINS) forms.push(vertices(gl, await grains(w, COUNT, dice), 12, [[0, 2, gl.SHORT], [1, 4, gl.UNSIGNED_BYTE], [2, 4, gl.UNSIGNED_BYTE]]));
  return { dust, air, motes, forms };
}
function draw(gl, t, { dust, air, motes, forms }) {
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (const g of [air, dust]) { gl.useProgram(g.p); gl.uniform2f(g.u("u_res"), W, H); gl.uniform3f(g.u("u_big"), ...BIG); gl.uniform1f(g.u("u_dpr"), 1); gl.uniform1f(g.u("u_t"), t * 1.3); if (g === air && t > 25.9 && t < 32.2) { gl.bindVertexArray(motes); gl.drawArrays(gl.POINTS, 0, 1400); } }
  gl.uniform2f(dust.u("u_tilt"), Math.sin(t * 1.9) * 0.9, Math.cos(t * 1.5) * 0.5);
  gl.uniform3f(dust.u("u_ptr"), -999, -999, 0); gl.uniform2f(dust.u("u_push"), 0, 0);
  WINS.forEach((w, i) => {
    const inn = clamp((t - w.in) / (i ? 0.66 : 0.86)); const out = clamp((t - w.out) / 0.6);
    if (inn <= 0 || out >= 1) return;
    gl.uniform3f(dust.u("u_tile"), ...(i === 0 && !out ? [FOOT[0], FOOT[1], 300] : BIG));
    gl.uniform1f(dust.u("u_p"), out > 0 ? 1 - out : inn); gl.uniform1f(dust.u("u_in"), out > 0 ? 0 : 1);
    gl.bindVertexArray(forms[i]); gl.drawArrays(gl.POINTS, 0, COUNT);
  });
}

export function Wins({ t }) {
  if (t < 25.5 || t > 32.6) return null;
  const now = WINS.findLastIndex((w) => t >= w.at - 0.3);
  const glow = WINS[Math.max(0, now)].glow;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle 860px at 540px 770px, rgba(${glow},.55), rgba(${glow},0))`, opacity: smooth((t - 25.8) / 0.5) * (1 - smooth((t - 31.8) / 0.5)) }} />
      <Drawn t={t} gl make={make} draw={draw} />
      {WINS.map((w, i) => {
        const end = (WINS[i + 1]?.at ?? 32.1) - 0.32;
        if (t < w.at - 0.12 || t > end + 0.2) return null;
        const size = w.rank ? fit(w.rank, 750, 920, 236) : 0;
        const big = fit(w.title, 700, 920, w.rank ? 62 : 118);
        return (
          <div key={w.title}>
            {w.rank && <Box x={LEFT - size * 0.04} y={1176}><Letters text={w.rank} t={t} at={w.at - 0.1} step={0.018} dur={0.42} size={size} weight={750} out={end - 0.04} /></Box>}
            <Box x={LEFT - 3} y={w.rank ? 1440 : 1262} w={960}><Words text={w.title} t={t} at={w.at + (w.rank ? 0.02 : -0.1)} step={0.035} dur={0.36} out={end} style={{ fontSize: big, lineHeight: 1.08, fontWeight: 700, color: PALE, whiteSpace: "nowrap", letterSpacing: "-0.03em" }} /></Box>
            <Box x={LEFT - 2} y={w.rank ? 1516 : 1404} w={960}><Words text={w.note} t={t} at={w.at + 0.08} step={0.02} dur={0.36} out={end} style={{ fontSize: 43, lineHeight: 1.1, fontWeight: 500, color: GREY, whiteSpace: "nowrap" }} /></Box>
          </div>
        );
      })}
    </div>
  );
}
