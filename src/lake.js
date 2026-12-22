/* The banner: Upper Lake, Bhopal, drawn in halftone dots.
   The picture is painted small on a 2D canvas (one pixel per dot) and a shader turns each
   pixel into a dot. On load it resolves out of noise, the way a diffusion model paints. */

const STEPS = 34;

function paint(x, w, h, night) {
  const ink = (v) => `rgb(${Math.round(v * 255)},0,0)`;
  const shore = h * 0.735;
  x.fillStyle = "#000";
  x.fillRect(0, 0, w, h);

  // haze gathering towards the horizon
  const haze = x.createLinearGradient(0, h * 0.3, 0, shore);
  haze.addColorStop(0, ink(0));
  haze.addColorStop(1, ink(0.13));
  x.fillStyle = haze;
  x.fillRect(0, h * 0.3, w, shore - h * 0.3);

  // by day a low sun, left as clean paper; at night a moon, printed solid
  x.fillStyle = ink(night ? 0.9 : 0);
  x.beginPath();
  if (night) x.arc(w * 0.5, shore - h * 0.24, h * 0.055, 0, 7);
  else x.arc(w * 0.5, shore - h * 0.13, h * 0.12, 0, 7);
  x.fill();

  // Shyamla and Idgah hills, far to near
  const ridge = (base, amp, seed, v) => {
    x.fillStyle = ink(v);
    x.beginPath();
    x.moveTo(0, shore);
    for (let i = 0; i <= w; i += 2) {
      const u = i / h;
      const y =
        Math.sin(u * 0.9 + seed) * 0.5 + Math.sin(u * 2.1 + seed * 2.3) * 0.27 + Math.sin(u * 5.3 + seed * 5.1) * 0.09 + Math.sin(u * 13 + seed) * 0.03;
      x.lineTo(i, shore - (base + amp * (y * 0.5 + 0.5)) * h);
    }
    x.lineTo(w, shore);
    x.fill();
  };
  ridge(0.07, 0.17, 1.7, 0.2);
  ridge(0.03, 0.12, 4.4, 0.32);
  ridge(0.0, 0.055, 2.2, 0.5);

  const wide = w / h > 1.6;
  const u = (h / 115) * (wide ? 1 : 0.74); // landmarks shrink a little on narrow screens
  const rect = (cx, base, rw, rh, v) => {
    x.fillStyle = ink(v);
    x.fillRect(cx - (rw * u) / 2, base - rh * u, rw * u, rh * u);
  };
  const dome = (cx, base, r, v) => {
    x.fillStyle = ink(v);
    x.beginPath();
    x.ellipse(cx, base, r * u, r * 1.12 * u, 0, Math.PI, 0);
    x.fill();
    rect(cx, base - r * 1.05 * u, 0.9, r * 0.7, v);
  };

  // Taj-ul-Masajid on the far shore: three domes between two minarets
  const tx = w * (wide ? 0.335 : 0.375);
  const deckY = shore - 7 * u;
  rect(tx, shore, 30, 9, 0.62);
  dome(tx, shore - 9 * u, 5.2, 0.66);
  dome(tx - 9 * u, shore - 9 * u, 3.7, 0.62);
  dome(tx + 9 * u, shore - 9 * u, 3.7, 0.62);
  for (const s of [-1, 1]) {
    rect(tx + s * 17.5 * u, shore, 3, 27, 0.72);
    rect(tx + s * 17.5 * u, shore - 20 * u, 4.4, 1.2, 0.8);
    dome(tx + s * 17.5 * u, shore - 27 * u, 2, 0.75);
  }

  // Raja Bhoj on his bastion, standing in the water
  const bx = w * (wide ? 0.155 : 0.12);
  x.fillStyle = ink(0.86);
  x.beginPath();
  x.moveTo(bx - 8 * u, shore + 2.5 * u);
  x.lineTo(bx - 6 * u, shore - 8 * u);
  x.lineTo(bx + 6 * u, shore - 8 * u);
  x.lineTo(bx + 8 * u, shore + 2.5 * u);
  x.fill();
  rect(bx, shore - 8 * u, 14.5, 1.6, 0.95);
  const feet = shore - 9.6 * u;
  const poly = (pts, v) => {
    x.fillStyle = ink(v);
    x.beginPath();
    for (const [i, j] of pts) x.lineTo(bx + i * u, feet - j * u);
    x.fill();
  };
  poly([[-4.4, 0], [-2.7, 10], [-4.8, 17], [-3.2, 19.6], [-0.9, 20], [-0.9, 22], [0.9, 22], [0.9, 20], [3.2, 19.6], [4.8, 17], [2.7, 10], [4.4, 0]], 0.94);
  x.beginPath();
  x.arc(bx, feet - 22.8 * u, 2.1 * u, 0, 7);
  x.fill();
  poly([[-1.9, 24], [0, 28.4], [1.9, 24]], 0.98); // crown
  x.strokeStyle = ink(0.95);
  x.lineWidth = 1.3 * u;
  x.beginPath(); // arm, then the sword resting point down
  x.moveTo(bx + 4 * u, feet - 17.4 * u);
  x.lineTo(bx + 7.6 * u, feet - 12.4 * u);
  x.moveTo(bx + 7.6 * u, feet - 14.6 * u);
  x.lineTo(bx + 7.6 * u, feet);
  x.moveTo(bx + 5.8 * u, feet - 11.4 * u);
  x.lineTo(bx + 9.4 * u, feet - 11.4 * u);
  x.stroke();

  // cable-stayed bridge
  const px = w * (wide ? 0.735 : 0.79);
  const topY = shore - 53 * u;
  const from = w * (wide ? 0.46 : 0.6);
  x.lineWidth = 0.62 * u;
  x.strokeStyle = ink(0.62);
  for (let i = 1; i <= 9; i++) {
    const reach = (i / 9) * Math.min(px - from, 92 * u) * 0.96;
    const y0 = topY + (i < 9 ? (9 - i) * 2.5 * u : 0) + 2 * u;
    x.beginPath();
    x.moveTo(px, y0);
    x.lineTo(px - reach, deckY);
    x.moveTo(px, y0);
    x.lineTo(px + reach, deckY);
    x.stroke();
  }
  rect(px, shore + 1.5 * u, 3.4, 56, 0.98);
  rect(px, topY - u, 5, 1.6, 0.98);
  x.fillStyle = ink(0.95);
  x.fillRect(from, deckY, w - from, 1.9 * u);
  for (let i = from + 12 * u; i < w; i += 24 * u) if (Math.abs(i - px) > 10 * u) rect(i, shore + u, 2, 7, 0.8);
  x.beginPath(); // approach ramp
  x.moveTo(from, deckY);
  x.lineTo(from, deckY + 1.9 * u);
  x.lineTo(from - 22 * u, shore + 0.5 * u);
  x.lineTo(from - 26 * u, shore + 0.5 * u);
  x.fill();
  return { shore: shore / h, deck: deckY, from, u, wide };
}

/* two small cars and a boat are the only things that move above the water */
function traffic(x, w, s, t) {
  const { deck, from, u, wide } = s;
  const span = w - from;
  for (const [speed, offset, dir] of [[7.5, 0, 1], [5.6, 0.55, -1]]) {
    let k = (t * speed * u) / span + offset;
    k = ((k % 1.25) + 1.25) % 1.25;
    const cx = dir > 0 ? from + k * span : w - k * span;
    x.fillStyle = "rgb(255,0,0)";
    x.fillRect(cx - 3.6 * u, deck - 2.3 * u, 7.2 * u, 1.8 * u);
    x.fillRect(cx - 1.9 * u, deck - 3.8 * u, 3.8 * u, 1.6 * u);
  }
  const y = s.shore * s.h + (wide ? 15 : 10.5) * u + Math.sin(t * 1.1) * 0.3 * u;
  const bx = w * (wide ? 0.255 : 0.35) + Math.sin(t * 0.05) * w * 0.03;
  const at = (i, j) => [bx + i * u, y + j * u];
  x.fillStyle = "rgb(250,0,0)";
  x.beginPath(); // hull, bow and stern lifted
  x.moveTo(...at(-12, -3.2));
  x.quadraticCurveTo(...at(-8, 2.6), ...at(0, 2.6));
  x.quadraticCurveTo(...at(8, 2.6), ...at(12, -3.2));
  x.quadraticCurveTo(...at(5, -0.6), ...at(0, -0.6));
  x.quadraticCurveTo(...at(-5, -0.6), ...at(-12, -3.2));
  x.fill();
  x.beginPath(); // rower
  x.moveTo(...at(-4.6, 0));
  x.lineTo(...at(-3.4, -5.6));
  x.lineTo(...at(-0.8, -5.6));
  x.lineTo(...at(0.4, 0));
  x.fill();
  x.beginPath();
  x.arc(...at(-2, -7.3), 1.6 * u, 0, 7);
  x.fill();
  x.strokeStyle = "rgb(250,0,0)";
  x.lineWidth = 1.05 * u;
  x.beginPath();
  x.moveTo(...at(-1.6, -4.4));
  x.lineTo(...at(5.6 + Math.sin(t * 1.6) * 1.2, 4.2));
  x.stroke();
}

const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
const FRAG = `precision highp float;
uniform sampler2D map; uniform vec2 res, grid; uniform float cell, shore, t, tick, left, shine; uniform vec3 ink, blue; uniform vec3 ptr;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / cell;
  vec2 id = floor(px); vec2 f = fract(px) - .5;
  vec2 uv = (id + .5) / grid;
  float water = step(shore, uv.y) ;
  float d = (uv.y - shore) / (1. - shore);
  float v = texture2D(map, uv).r;
  if (uv.y > shore) {
    // reflection, pulled sideways by the swell, over slow bands of light
    float wob = sin(uv.y * 210. - t * 1.7) * (.0016 + d * .006) + sin(uv.y * 87. + t * .9) * d * .004;
    float r = texture2D(map, vec2(uv.x + wob, shore - (uv.y - shore) * 1.15 - .004)).r;
    float swell = sin(uv.x * 34. + sin(uv.y * 60. + t * .5) * 2.4 + t * .55) * sin(uv.y * 150. - t * 1.2 + uv.x * 9.);
    float glint = 1. - smoothstep(.0, .11 + d * .05, abs(uv.x - .5 + wob * 3.));
    float w = .30 + .10 * swell + r * .46 * (1. - d * .65) + glint * shine;
    float solid = step(.42, v);
    water *= 1. - solid;
    v = mix(clamp(w, .0, .9) * (1. - d * .30), v, solid);
  }
  // sampling: fresh noise every step, less of it each time; the pointer stirs some back in
  float near = ptr.z * (1. - smoothstep(6., 26., distance(id, ptr.xy)));
  float sigma = max(left, near * .85);
  float n = hash(id + floor(tick) * 17.31);
  // the sky behind the name stays clean, so it can be read from the first frame
  v = mix(v, n * .82 * smoothstep(.27, .52, uv.y), smoothstep(0., 1., sigma));
  float rad = sqrt(clamp(v, 0., 1.)) * .60;
  float a = 1. - smoothstep(rad - .75 / cell, rad + .75 / cell, length(f));
  a *= smoothstep(.0, .09, v);
  gl_FragColor = vec4(mix(ink, blue, water), 1.) * a;
}`;

export function mountLake(canvas, { onStep } = {}) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    console.error("Banner shader failed:", gl.getProgramInfoLog(pr));
    return null;
  }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const U = Object.fromEntries(["res", "grid", "cell", "shore", "t", "tick", "left", "shine", "ink", "blue", "ptr"].map((n) => [n, gl.getUniformLocation(pr, n)]));

  const base = document.createElement("canvas"), live = document.createElement("canvas");
  const bx = base.getContext("2d"), lx = live.getContext("2d");
  let scene = null, cell = 4, dpr = 1;

  const rgb = (name) => {
    const c = getComputedStyle(canvas).getPropertyValue(name).trim();
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  const isNight = () => document.documentElement.dataset.theme === "dark";
  function theme() {
    scene = { ...paint(bx, base.width, base.height, isNight()), h: base.height };
    gl.uniform1f(U.shore, scene.shore);
    gl.uniform1f(U.shine, isNight() ? 0.42 : -0.24);
    gl.uniform3fv(U.ink, rgb("--dot"));
    gl.uniform3fv(U.blue, rgb("--dot-water"));
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    cell = dpr > 1.4 ? 3 : 4; // finer screen on sharper displays
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    base.width = live.width = Math.ceil(w / cell);
    base.height = live.height = Math.ceil(h / cell);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform2f(U.grid, base.width, base.height);
    gl.uniform1f(U.cell, cell * dpr);
    theme();
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const ptr = { x: -99, y: -99, k: 0, want: 0 };
  const born = performance.now();
  let raf = 0, last = 0, shown = -1, seen = true;

  function draw(now) {
    if (!scene) return;
    const t = (now - born) / 1000;
    const k = still.matches ? 1 : Math.min(1, t / 2.1);
    const n = Math.floor(k * STEPS);
    if (n !== shown) onStep?.((shown = n), STEPS);
    ptr.k += (ptr.want - ptr.k) * 0.12;
    lx.drawImage(base, 0, 0);
    traffic(lx, live.width, scene, still.matches ? 6 : t + 6);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, live);
    gl.uniform1f(U.t, still.matches ? 0 : t);
    gl.uniform1f(U.tick, k < 1 ? n : Math.floor(t * 14));
    gl.uniform1f(U.left, k < 1 ? Math.pow(1 - n / STEPS, 1.25) : 0);
    gl.uniform3f(U.ptr, ptr.x, ptr.y, ptr.k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!seen || document.hidden || now - last < 30) return; // halftone does not need 60
    last = now;
    draw(now);
  }

  const redraw = () => still.matches && draw(performance.now());
  const move = (e) => {
    if (e.pointerType !== "mouse" || still.matches) return;
    const r = canvas.getBoundingClientRect();
    ptr.x = (e.clientX - r.left) / cell;
    ptr.y = (e.clientY - r.top) / cell;
    ptr.want = 1;
  };
  const leave = () => (ptr.want = 0);
  const ro = new ResizeObserver(() => (size(), redraw()));
  const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
  const mo = new MutationObserver(() => (theme(), redraw()));
  const run = () => {
    cancelAnimationFrame(raf);
    if (still.matches) draw(performance.now());
    else raf = requestAnimationFrame(loop);
  };
  size();
  ro.observe(canvas);
  io.observe(canvas);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  still.addEventListener("change", run);
  const host = canvas.parentElement;
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave);
  run();

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    mo.disconnect();
    still.removeEventListener("change", run);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
  };
}
