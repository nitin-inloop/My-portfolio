import cues from "../cues.json";
import level from "../../public/voice.json";
import { program, vertices } from "../gl.js";
import { BLACK, BONE, Box, clamp, Drawn, fit, H, in2, in3, knock, LEFT, Letters, LILAC, lin, mix, out3, PALE, Plate, PRE, rand, setting, smooth, W } from "../lib.jsx";
import { figure } from "./Experience.jsx";
import { VERT } from "./Wins.jsx";

/* Before the film: a voice asks where he went, and answers. Every word stands up as it is said; the times are
   those of the recording, in cues.json. `u` runs from 0 to PRE. */
const AT = cues.words; const EARLY = 0.05;
const X = LEFT - 10;
/* how loud the voice is just now, 0 to 1 */
const loud = (u) => { const i = u * 120; const a = level[clamp(Math.floor(i), 0, level.length - 1)]; const b = level[clamp(Math.floor(i) + 1, 0, level.length - 1)]; return a + (b - a) * (i % 1); };

/* ---- the question ---- */
const FLOOR = 1440; const BIG = 2.35; const SPEED = 262; const STOP = 590;
const where = (u) => STOP + (u - AT.dust) * SPEED;
const ASK = [["where did he", 416, PALE], ["vanish?", 580, LILAC]];
const asked = (text) => fit(text, 750, text === "vanish?" ? 930 : 900);

function walk(g, u) {
  g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = "round";
  const here = u < AT.dust; const left = 1 - lin((u - AT.dust) / 0.32);
  if (left <= 0) return;
  const x = where(Math.min(u, AT.dust)); const step = (1.45 * 100 * BIG) / 9;
  g.strokeStyle = LILAC;
  for (let n = Math.floor((x - 760) / step); n * step < x - 6; n++) { const far = (x - n * step) / 760; if (far > 0 && far < 1) figure(g, n * step, 0.5 * left * (1 - far) ** 1.6, 2.4, FLOOR, BIG, STOP); }
  if (here) { g.strokeStyle = PALE; figure(g, x, 1, 8, FLOOR, BIG, STOP); }
}

/* what is seen at "sh", as 190 000 grains, and the wind that takes it; the shader is the one of the wins */
const FIELD = [540, 940, 1080];
const GONE = VERT.replace(".0035 *", ".0008 *").replace("* u_big.z / 460.", "* 2.05").replace("(.05 + .46 *", "(.05 + .3 *").replace("a_rnd.w > .962", "a_rnd.w > 2.")
  .replace("u_tile.xy + a_uv * u_tile.z * .5;", "u_tile.xy + a_uv * u_tile.z * .5 + (a_rnd.zx - .5) * 1500.;").replace("smoothstep(0., .04, q);", "smoothstep(0., .42, q);");
function make(gl) {
  const s = FIELD[2]; const n = 190000; const dice = rand(31);
  const c = Object.assign(document.createElement("canvas"), { width: s, height: s }).getContext("2d", { willReadFrequently: true });
  c.translate(0, -(FIELD[1] - s / 2)); c.textBaseline = "alphabetic";
  for (const [text, y, ink] of ASK) { const size = asked(text); const { at, down } = setting(text, 750, size); c.font = `750 ${size}px Albert`; c.fillStyle = ink; [...text].forEach((q, i) => c.fillText(q, X + at[i], y + down)); }
  c.lineCap = c.lineJoin = "round"; c.strokeStyle = PALE; figure(c, STOP, 1, 8, FLOOR, BIG, STOP); c.globalAlpha = 1;
  const { data } = c.getImageData(0, 0, s, s); const spots = [];
  for (let i = 0; i < s * s; i++) if (data[i * 4 + 3] > 110) spots.push(i);
  const buf = new ArrayBuffer(n * 12); const pos = new Int16Array(buf); const byte = new Uint8Array(buf);
  for (let i = 0; i < n; i++) {
    const p = spots[Math.floor(dice() * spots.length)]; const x = (p % s) + dice(); const y = Math.floor(p / s) + dice();
    pos[i * 6] = (x / s * 2 - 1) * 32767; pos[i * 6 + 1] = (y / s * 2 - 1) * 32767;
    byte.set([data[p * 4], data[p * 4 + 1], data[p * 4 + 2], 255], i * 12 + 4);
    for (let j = 8; j < 12; j++) byte[i * 12 + j] = dice() * 256;
  }
  return { dust: program(gl, GONE), n, form: vertices(gl, buf, 12, [[0, 2, gl.SHORT], [1, 4, gl.UNSIGNED_BYTE], [2, 4, gl.UNSIGNED_BYTE]]) };
}
function blow(gl, u, { dust, form, n }) {
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const k = (u - AT.dust) / 0.86; if (k < 0 || k >= 1) return;
  gl.useProgram(dust.p); gl.uniform2f(dust.u("u_res"), W, H); gl.uniform3f(dust.u("u_big"), ...FIELD); gl.uniform1f(dust.u("u_dpr"), 1); gl.uniform1f(dust.u("u_t"), u * 1.3);
  gl.uniform2f(dust.u("u_tilt"), 0, 0); gl.uniform3f(dust.u("u_ptr"), -999, -999, 0); gl.uniform2f(dust.u("u_push"), 0, 0);
  gl.uniform3f(dust.u("u_tile"), 1010, 560, 1500); gl.uniform1f(dust.u("u_p"), 1 - k); gl.uniform1f(dust.u("u_in"), 0);
  gl.bindVertexArray(form); gl.drawArrays(gl.POINTS, 0, n);
}

function Question({ u }) {
  const x = where(Math.min(u, AT.dust)); const sound = loud(u);
  const dark = smooth((u - AT.dust) / 0.45);
  const top = [["People", 392, AT.people], ["wondered", 0, AT.wondered]].map(([text, y, at]) => ({ text, y, at, size: fit(text, 750, 920, 320) }));
  top[1].y = top[0].y + top[0].size * 0.95;
  const left = in2((u - AT.where + 0.2) / 0.16);
  const push = `scale(${1 + 0.014 * u + 0.008 * sound})`;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, opacity: smooth(u / 0.35) * (1 - dark), background: `radial-gradient(ellipse 620px 760px at ${x}px 1210px, rgba(128,106,206,${0.26 + 0.2 * sound}), rgba(128,106,206,0))` }} />
      <div style={{ position: "absolute", left: 0, width: W * smooth(u / 0.5), top: FLOOR, height: 3, background: `linear-gradient(90deg, #4a4452, #6a6078 ${clamp(x / W) * 100}%, #2a2531)`, opacity: 1 - dark }} />
      {u < AT.where && (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - left, transform: `translateY(${-150 * left}px) ${push}`, transformOrigin: "80px 700px" }}>
          {top.map(({ text, y, at, size }) => <Box key={text} x={X} y={y}><Letters text={text} t={u} at={at - EARLY} step={0.026} dur={0.42} size={size} weight={750} from={100}/></Box>)}
        </div>
      )}
      {u < AT.dust && (
        <>
          <Box x={X} y={ASK[0][1]} style={{ display: "flex" }}>
            {["where ", "did ", "he"].map((w, i) => <Letters key={w} text={w} t={u} at={[AT.where, AT.did, AT.he][i] - EARLY} step={0.022} dur={0.34} size={asked(ASK[0][0])} weight={750} from={100} />)}
          </Box>
          <Box x={X} y={ASK[1][1]}><Letters text="vanish?" t={u} at={AT.vanish - EARLY} step={0.024} dur={0.3} size={asked("vanish?")} weight={750} from={100} color={LILAC} /></Box>
        </>
      )}
      <Drawn t={u} draw={walk} />
      {u > AT.dust - 0.5 && <div style={{ position: "absolute", inset: 0, visibility: u < AT.dust ? "hidden" : "visible" }}><Drawn t={u} gl make={make} draw={blow} /></div>}
    </>
  );
}

/* ---- the answer ---- */
const WORD = "building"; const COURSES = 7;
function Answer({ u }) {
  const first = fit("He was", 750, 920, 288); const second = fit("just busy", 750, 920); const size = fit("building.", 750, 905);
  const y1 = 470; const y2 = y1 + first * 0.93; const y3 = y2 + second * 1.04;
  const { at: xs, wide, down } = setting(`${WORD}.`, 750, size);
  const base = y3 + down; const rise = size * 0.72; const mid = size * 0.5;
  const sound = loud(u);
  const plan = out3((u - AT.building + 0.34) / 0.4); const done = smooth((u - AT.stop + 0.12) / 0.16);
  const dim = mix(1, 0.34, smooth((u - AT.building + 0.2) / 0.25));
  /* the full stop: it falls last, and opens into the paper on which the eye is drawn */
  const r0 = size * 0.086; const cx = X + xs[WORD.length] + size * 0.262; const fall = in2((u - AT.stop + 0.3) / 0.3);
  const open = clamp((u - AT.stop - 0.13) / (PRE - AT.stop - 0.14)); const r = r0 + 1560 * (0.35 * in2(open) + 0.65 * in3(open));
  const cy = mix(-60, base - r0, fall);
  const shake = knock(u, AT.stop, 16, 0.24);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 900px 700px at 540px ${base - mid}px, rgba(128,106,206,${0.1 + 0.16 * sound}), rgba(128,106,206,0))`, opacity: smooth((u - AT.He + 0.1) / 0.3) }} />
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${shake}px) scale(${1 + 0.016 * (u - AT.He) + 0.006 * sound})`, transformOrigin: "80px 1000px" }}>
        <Box x={X} y={y1} style={{ display: "flex", opacity: dim }}>{["He ", "was"].map((w, i) => <Letters key={w} text={w} t={u} at={[AT.He, AT.was][i] - EARLY} step={0.022} dur={0.36} size={first} weight={750} from={100} />)}</Box>
        <Box x={X} y={y2} style={{ display: "flex", opacity: dim }}>{["just ", "busy"].map((w, i) => <Letters key={w} text={w} t={u} at={[AT.just, AT.busy][i] - EARLY} step={0.024} dur={0.36} size={second} weight={750} from={100} />)}</Box>
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <g stroke={LILAC} strokeWidth="2" opacity={0.75 * (1 - done)}>
            {[base, base - mid, base - rise].map((y, i) => <line key={y} x1={mix(540, -60, plan)} x2={mix(540, W + 60, plan)} y1={y} y2={y} strokeDasharray={i ? "3 11" : "none"} />)}
            {xs.map((x, i) => { const k = out3((u - AT.building + 0.24 - i * 0.022) / 0.2); return <line key={x} x1={X + x + size * 0.03} x2={X + x + size * 0.03} y1={base + 46 * k} y2={mix(base, base - rise - 46, k)} strokeDasharray="3 11" />; })}
          </g>
          {[...WORD].map((c, i) => {
            const at = AT.building - EARLY + i * 0.028;
            const line = lin((u - at + 0.12) / 0.22); const laid = Math.floor(clamp((u - at - 0.04) / 0.16) * COURSES) / COURSES;
            const x = X + xs[i]; const tall = size * 1.02; const foot = base + size * 0.24;
            const look = { fontFamily: "Albert", fontSize: size, fontWeight: 750 };
            return (
              <g key={i}>
                <clipPath id={`laid${i}`}><rect x={x - 20} y={foot - tall * laid} width={size} height={tall * laid + 2} /></clipPath>
                <text x={x} y={base} fill="none" stroke={LILAC} strokeWidth="3" strokeDasharray="1500" strokeDashoffset={1500 * (1 - line * 0.75) - 0} opacity={line > 0 ? 1 - done : 0} style={look}>{c}</text>
                <text x={x} y={base} fill={BONE} clipPath={`url(#laid${i})`} style={look}>{c}</text>
              </g>
            );
          })}
          {[[X + size * 0.03, base], [X + wide, base], [X + size * 0.03, base - rise], [X + wide, base - rise]].map(([x, y]) => <rect key={`${x}${y}`} x={x - 7} y={y - 7} width="14" height="14" fill={BLACK} stroke={LILAC} strokeWidth="2.5" opacity={plan * (1 - done)} />)}
        </svg>
      </div>
      {u > AT.stop - 0.3 && (
        open <= 0
          ? <div style={{ position: "absolute", left: cx - r0, top: cy - r0, width: r0 * 2, height: r0 * 2, borderRadius: "50%", background: BONE, transform: `translateY(${shake}px) scale(${1 - 0.16 * fall * (1 - fall) * 4}, ${1 + 0.3 * fall * (1 - fall) * 4})` }} />
          : <div style={{ position: "absolute", inset: 0, clipPath: `circle(${r}px at ${cx}px ${cy}px)`, background: BONE }}><Plate name="hook" t={0} last={119} style={{ opacity: smooth((open - 0.12) / 0.4) }} /></div>
      )}
    </>
  );
}

export function Voice({ t }) {
  const u = t + PRE;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: BLACK }}>
      {u < AT.dust + 0.9 && <Question u={u} />}
      {u > AT.He - 0.15 && <Answer u={u} />}
    </div>
  );
}
