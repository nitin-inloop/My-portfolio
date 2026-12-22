import { useEffect, useRef, useState } from "react";
import { usePlaying } from "./Film.jsx";
import { program, scene, vertices } from "./gl.js";

/* Logos made of dust. Every grain knows two places, its spot on the small logo tile
   and its spot on the big form, and the shader blows it from one to the other. */
const VERT = `#version 300 es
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

/* Scatter `n` grains over the opaque part of a picture: 12 bytes each. */
async function grains(src, n) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const w = 320;
  const c = Object.assign(document.createElement("canvas"), { width: w, height: w }).getContext("2d", { willReadFrequently: true });
  c.drawImage(img, 0, 0, w, w);
  const { data } = c.getImageData(0, 0, w, w);
  const buf = new ArrayBuffer(n * 12);
  const pos = new Int16Array(buf);
  const byte = new Uint8Array(buf);
  for (let i = 0; i < n;) {
    const x = Math.random() * w;
    const y = Math.random() * w;
    const k = (Math.floor(y) * w + Math.floor(x)) * 4;
    if (data[k + 3] < 26 + Math.random() * 215) continue;
    pos[i * 6] = (x / w * 2 - 1) * 32767;
    pos[i * 6 + 1] = (y / w * 2 - 1) * 32767;
    byte.set([data[k], data[k + 1], data[k + 2], 255], i * 12 + 4);
    for (let j = 8; j < 12; j++) byte[i * 12 + j] = Math.random() * 256;
    i += 1;
  }
  return buf;
}

export default function Dust({ sources, active, stage, tiles }) {
  const ref = useRef(null);
  const on = usePlaying();
  const now = useRef(active);
  const run = useRef(null);
  const [flat, setFlat] = useState(false);
  now.current = active;

  useEffect(() => {
    const phone = window.innerWidth < 720;
    const count = phone ? 34000 : 84000;
    const motes = phone ? 420 : 1100;
    const parts = sources.map(() => ({ p: 0, rising: true }));
    const tilt = { x: 0, y: 0 };
    let dust;
    let air;
    let motesAt;
    run.current = scene(ref.current, {
      flat: () => setFlat(true),
      async build(gl) {
        dust = program(gl, VERT);
        air = program(gl, AIR);
        motesAt = vertices(gl, Uint16Array.from({ length: motes * 4 }, () => Math.random() * 65535), 8, [[2, 4, gl.UNSIGNED_SHORT]]);
        await Promise.all(sources.map(async (src, i) => {
          parts[i].at = vertices(gl, await grains(src, count), 12, [[0, 2, gl.SHORT], [1, 4, gl.UNSIGNED_BYTE], [2, 4, gl.UNSIGNED_BYTE]]);
        }));
      },
      draw({ gl, t, dt, box, dpr, ptr, moving, thin }) {
        const place = (el) => { const r = el.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2, Math.min(r.width, r.height)]; };
        const big = place(stage.current);
        parts.forEach((s, i) => {
          const goal = i === now.current ? 1 : 0;
          if (s.p === goal) return;
          if (!moving) { s.p = goal; return; }
          if (s.p === 0 || s.p === 1) s.rising = goal === 1;
          s.p = Math.max(0, Math.min(1, s.p + (goal ? dt / 1.75 : -dt / 1.6)));
        });
        const k = 1 - Math.exp(-dt * 3);
        tilt.x += (ptr.want * (ptr.x - big[0]) / box.width - tilt.x) * k;
        tilt.y += (ptr.want * (ptr.y - big[1]) / box.height - tilt.y) * k;
        const push = ptr.force * Math.min(1, 0.35 + Math.hypot(ptr.vx, ptr.vy) / 60);

        gl.disable(gl.DEPTH_TEST);
        for (const g of [air, dust]) {
          gl.useProgram(g.p);
          gl.uniform2f(g.u("u_res"), box.width, box.height);
          gl.uniform3f(g.u("u_big"), ...big);
          gl.uniform1f(g.u("u_dpr"), dpr);
          gl.uniform1f(g.u("u_t"), t);
          if (g === air) { gl.bindVertexArray(motesAt); gl.drawArrays(gl.POINTS, 0, motes); }
        }
        gl.uniform2f(dust.u("u_tilt"), tilt.x * 1.6 + (moving ? Math.sin(t * 0.52) * 0.5 : 0), tilt.y * 1.6 + (moving ? Math.cos(t * 0.41) * 0.3 : 0));
        gl.uniform3f(dust.u("u_ptr"), ptr.px, ptr.py, push);
        gl.uniform2f(dust.u("u_push"), ptr.vx * 1.4, ptr.vy * 1.4);
        parts.forEach((s, i) => {
          if (s.p <= 0) return;
          gl.uniform3f(dust.u("u_tile"), ...place(tiles.current[i]));
          gl.uniform1f(dust.u("u_p"), s.p);
          gl.uniform1f(dust.u("u_in"), s.rising ? 1 : 0);
          gl.bindVertexArray(s.at);
          gl.drawArrays(gl.POINTS, 0, Math.round(count * thin));
        });
      },
    });
    return () => run.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { run.current?.wake(); }, [active, on]);

  return <canvas ref={ref} className="dust" aria-hidden="true" hidden={flat} />;
}
