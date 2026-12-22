import { AddEquation, Camera, Color, CustomBlending, DepthTexture, DoubleSide, FrontSide, GLSL3, HalfFloatType, LessEqualCompare, LinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, NearestFilter, OneFactor, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget } from "three";

/* Draws matt, solid things under a wide light. While something moves, a frame is a few quick looks with blurred
   shadows; as soon as everything stands still, more and more exact looks are added to it, each with the sun at another
   place on its disc and the sky seen in another direction, until the picture is as soft as a photograph. */
export const lin = (hex) => new Color(hex);

const VERT = /* glsl */ `
out vec3 vW; out vec3 vN; out vec2 vUv;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;

const FRAG = /* glsl */ `
precision highp float; precision highp sampler2DShadow;
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 uColor; uniform float uEmit; uniform float uGloss; uniform float uIsFloor; uniform float uFlat;
#ifdef MAP
uniform sampler2D uMap; uniform float uAlpha;
#endif
uniform vec3 uCam, uSunDir, uSun, uSkyDir, uSky, uAmb, uBg, uVoid, uBall, uBallLight, uSpot; uniform float uSpotR, uNight, uFogD, uPlane;
uniform mat4 uSunM, uSkyM; uniform sampler2DShadow uSunMap, uSkyMap; uniform vec2 uJit, uBlur;
uniform vec3 uFloorA, uFloorB; uniform vec4 uFlood; uniform vec4 uHole;
uniform vec4 uRing[6]; uniform float uRingA[6]; uniform vec3 uRingC;
float grain;
/* how much of the light reaches this point: TAPS looks around it in the shadow map, each on the plane it lies in */
float lit(sampler2DShadow m, mat4 M, float px, float bias) {
  vec3 N = normalize(vN); vec4 q = M * vec4(vW + N * bias, 1.0); vec3 p = q.xyz * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  vec3 n = mat3(M) * N; vec2 slope = clamp(-n.xy / (abs(n.z) < 1e-5 ? 1e-5 : n.z) * uPlane, vec2(-0.6), vec2(0.6));
  float s = 0.0; for (int i = 0; i < TAPS; i++) { float r = sqrt((float(i) + 0.5) / float(TAPS)) * px, a = float(i) * 2.39996 + grain * 6.2832; vec2 d = vec2(cos(a), sin(a)) * r; s += texture(m, vec3(p.xy + d, p.z + dot(slope, d) - 0.0002)); }
  float e = 0.5 - max(abs(p.x - 0.5), abs(p.y - 0.5)); return mix(1.0, s / float(TAPS), smoothstep(0.0, 0.06, e));
}
vec3 around(vec3 r) {          /* what a shiny thing sees: a sky, a floor, one long window */
  vec3 c = mix(uBg * 0.75, uBg * 1.15 + 0.12, smoothstep(-0.2, 0.7, r.y)); float w = smoothstep(0.03, 0.0, abs(r.x * 0.7 + r.y * 0.5 - 0.62) - 0.16) * smoothstep(-0.1, 0.25, r.z);
  return mix(c, vec3(1.9), w * mix(0.9, 0.35, uNight));
}
void main() {
  grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uJit * 61.0, vec2(0.06711056, 0.00583715))));
  if (uIsFloor > 0.5 && uHole.w > 0.0 && abs(vW.y - uHole.y) < 0.05 && distance(vW.xz, uHole.xz) < uHole.w) discard;
  vec3 N = normalize(vN), V = normalize(uCam - vW); if (dot(N, V) < 0.0) N = -N;
  vec3 al = uColor; float em = uEmit;
  if (uIsFloor > 0.5) { float f = smoothstep(0.12, -0.12, distance(vW, uFlood.xyz) - uFlood.w); al = mix(uFloorA, uFloorB, f); }
  float a = 1.0;
  #ifdef MAP
  vec4 tx = texture(uMap, vUv); a = tx.a * uAlpha; if (a < 0.004) discard; al = tx.rgb / max(tx.a, 0.01);
  #endif
  float nk = max(dot(N, uSunDir), 0.0), ns = max(dot(N, uSkyDir), 0.0);
  vec3 L = uAmb * (0.72 + 0.28 * N.y);
  float far = distance(vW, uCam);
  if (nk > 0.0) { float sp = mix(1.0, smoothstep(uSpotR, uSpotR * 0.35, distance(vW.xz, uSpot.xz)), uNight); L += uSun * nk * lit(uSunMap, uSunM, uBlur.x, 0.03) * sp; }
  if (ns > 0.0) L += uSky * ns * lit(uSkyMap, uSkyM, uBlur.y, 0.05);
  vec3 b = uBall - vW; float d2 = dot(b, b); L += uBallLight * max(dot(N, b) / sqrt(d2) * 0.8 + 0.2, 0.0) / (0.5 + d2 * 0.42);
  vec3 c = al * L * (1.0 - uFlat);
  float fr = pow(1.0 - max(dot(N, V), 0.0), 5.0); vec3 R = reflect(-V, N);
  c += around(R) * (0.035 + 0.5 * fr) * uGloss * (uIsFloor > 0.5 ? 0.0 : 1.0);
  vec3 h = normalize(normalize(b) + V); c += uBallLight * pow(max(dot(N, h), 0.0), 60.0) * uGloss * 0.5 / (1.0 + d2 * 0.12);
  for (int i = 0; i < 6; i++) if (uRingA[i] > 0.002) { float d = distance(vW, uRing[i].xyz) - uRing[i].w; float w = 0.05 + uRing[i].w * 0.035; float r = exp(-d * d / (w * w)) + 0.25 * smoothstep(-uRing[i].w * 0.9, 0.0, d) * step(d, 0.0); c += (uNight > 0.5 ? uRingC * (0.12 + al) : (vec3(1.0) - c) * 0.55) * r * uRingA[i]; }
  c += al * em;
  vec3 fogc = mix(uVoid, uBg, smoothstep(-0.002, 0.002, uIsFloor > 0.5 ? uCam.y - vW.y : 1.0));
  c = mix(c, fogc, 1.0 - exp(-pow(max(0.0, far - 16.0) / uFogD, 2.0)));
  if (uIsFloor > 0.5 && uCam.y < vW.y) c = uVoid;
  o = vec4(c * a, a);
}`;

const v3 = () => ({ value: new Vector3() }), col = () => ({ value: new Color() });
const U = { uCam: v3(), uSunDir: v3(), uSun: col(), uSkyDir: v3(), uSky: col(), uAmb: col(), uBg: col(), uVoid: col(), uBall: v3(), uBallLight: col(), uSpot: v3(), uSpotR: { value: 14 }, uNight: { value: 0 }, uFogD: { value: 90 }, uPlane: { value: 0 },
  uSunM: { value: new Matrix4() }, uSkyM: { value: new Matrix4() }, uSunMap: { value: null }, uSkyMap: { value: null }, uJit: { value: new Vector2() }, uBlur: { value: new Vector2() }, uFloorA: col(), uFloorB: col(), uFlood: { value: new Vector4(0, 0, 0, -1) }, uHole: { value: new Vector4() },
  uRing: { value: Array.from({ length: 6 }, () => new Vector4()) }, uRingA: { value: [0, 0, 0, 0, 0, 0] }, uRingC: col() };
export const uniforms = U;
let taps = 8; export const setTaps = (n) => { taps = n; };

export function stuff({ color = "#ffffff", map = null, emit = 0, gloss = 1, floor = false, side = FrontSide, alpha = 1, flat = false, over = false } = {}) {
  const own = { uColor: { value: lin(color) }, uEmit: { value: emit }, uGloss: { value: gloss }, uIsFloor: { value: floor ? 1 : 0 }, uFlat: { value: flat ? 1 : 0 } };
  if (map) { own.uMap = { value: map }; own.uAlpha = { value: alpha }; }
  return new ShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, ...own }, defines: { TAPS: taps, ...(map ? { MAP: 1 } : {}) }, side, transparent: over, premultipliedAlpha: over, depthWrite: !over });
}

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const STILL = 28, FIRST = 8;             // exact looks for a still picture, and how many there must be before any is shown
const FULL = "out vec2 q; void main() { q = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";

export class Stage {
  constructor(canvas, { shadow = 1536, msaa = 4, looks = 2 } = {}) {
    this.r = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    this.r.outputColorSpace = LinearSRGBColorSpace; this.r.autoClear = false; this.r.setPixelRatio(1); this.looks = looks; this.scale = 1; this.count = 0;
    const map = (s) => { const t = new WebGLRenderTarget(s, s, { depthBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter }); t.depthTexture = new DepthTexture(s, s, UnsignedIntType); t.depthTexture.compareFunction = LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = LinearFilter; return t; };
    this.sunT = map(shadow); this.skyT = map(shadow >> 1); U.uSunMap.value = this.sunT.depthTexture; U.uSkyMap.value = this.skyT.depthTexture;
    const hf = (depthBuffer, samples = 0) => new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer, samples, minFilter: LinearFilter, magFilter: LinearFilter });
    /* fast and last: the moving picture. fine and sum: the still one. held: what was there before the light changed */
    this.fast = hf(true, msaa); this.last = hf(false); this.fine = hf(true); this.sum = hf(false); this.held = hf(false);
    this.depth = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "precision highp float; out vec4 o; void main() { o = vec4(1.0); }", side: DoubleSide, colorWrite: false });
    this.cam = new PerspectiveCamera(32, 1, 0.5, 400); this.cam.layers.enable(1); this.lamp = new OrthographicCamera(-1, 1, 1, -1, 1, 160); this.flat = new Camera();
    const quad = new PlaneGeometry(2, 2), pass = (fragmentShader, uniforms, more = {}) => { const m = new Mesh(quad, new ShaderMaterial({ glslVersion: GLSL3, vertexShader: FULL, fragmentShader: "precision highp float; in vec2 q; out vec4 o; " + fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more })); m.frustumCulled = false; const s = new Scene(); s.add(m); s.u = uniforms; return s; };
    this.add = pass("uniform sampler2D t; uniform float k; void main() { o = vec4(min(texture(t, q).rgb, vec3(6.0)) * k, 1.0); }", { t: { value: null }, k: { value: 1 } }, { transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendEquation: AddEquation });
    this.sky = pass("uniform vec3 uBg, uVoid, uCam; uniform mat4 inv; void main() { vec4 a = inv * vec4(q * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(a.xyz / a.w - uCam); o = vec4(mix(uVoid, uBg, smoothstep(-0.002, 0.002, d.y)), 1.0); }", { ...U, inv: { value: new Matrix4() } });
    this.mix = pass("uniform sampler2D a, b; uniform float kb, m; void main() { vec3 c = texture(a, q).rgb; if (m > 0.0) c = mix(c, texture(b, q).rgb * kb, m); o = vec4(c, 1.0); }", { a: { value: this.last.texture }, b: { value: this.sum.texture }, kb: { value: 1 }, m: { value: 0 } });
    this.out = pass(`uniform sampler2D a, b, held; uniform float kb, m, wipe, night, was; uniform vec2 size, from;
      float h(vec2 p) { vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
      void main() { vec3 c = texture(a, q).rgb; if (m > 0.0) c = mix(c, texture(b, q).rgb * kb, m); float n = night;
        if (wipe >= 0.0) { float w = smoothstep(wipe + 0.004, wipe - 0.004, distance(q * size, from * size) / size.y); c = mix(texture(held, q).rgb, c, w); n = mix(was, night, w); }
        vec2 e = (q - 0.5) * min(vec2(size.x / size.y, 1.0), vec2(1.15)); c *= 1.0 - dot(e, e) * mix(0.12, 0.55, n);
        vec3 s = max(c - 0.72, 0.0); c = min(c, 0.72) + 0.28 * (1.0 - exp(-s / 0.28));
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c += (h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 71.0) - 1.0) * mix(0.006, 0.010, n); o = vec4(c, 1.0); }`, { a: { value: this.last.texture }, b: { value: this.sum.texture }, held: { value: this.held.texture }, kb: { value: 1 }, m: { value: 0 }, wipe: { value: -1 }, was: { value: 0 }, from: { value: new Vector2(0.5, 0.5) }, night: U.uNight, size: { value: new Vector2(1, 1) } });
    this.exact = Array.from({ length: STILL }, (_, i) => ({ x: halton(i + 1, 2) - 0.5, y: halton(i + 1, 3) - 0.5, a: halton(i + 1, 5) * 6.2832, d: Math.sqrt(halton(i + 1, 7)), sa: i * 2.39996 + 0.7, sz: 1 - (i + 0.5) / STILL }));
    /* the quick looks: the sky from the same few sides every time, so that nothing flickers */
    this.quick = [1, 2, 3].map((n) => Array.from({ length: n }, (_, i) => ({ x: n > 1 ? (i + 0.5) / n - 0.5 : 0, y: n > 1 ? halton(i + 1, 2) - 0.5 : 0, a: 0, d: 0, sa: 0.9 + i * 6.2832 / n, sz: n > 1 ? 0.72 : 0.92 })));
    this.dir = new Vector3(); this.a = new Vector3(); this.b = new Vector3(); this.up = new Vector3(0, 1, 0);
  }
  /* w and h in real pixels; the moving picture may be smaller */
  size(w, h, scale = this.scale) {
    if (this.w === w && this.h === h && this.scale === scale) return false;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.fine.setSize(w, h); this.sum.setSize(w, h); this.held.setSize(w, h); this.out.u.size.value.set(w, h); this.cam.aspect = w / h; }
    this.scale = scale; const a = Math.max(2, Math.round(w * scale)), b = Math.max(2, Math.round(h * scale)); this.fast.setSize(a, b); this.last.setSize(a, b); this.count = 0; return true;
  }
  shine(from, at, half, target, M, scene) {
    const l = this.lamp; l.left = l.bottom = -half; l.right = l.top = half; l.updateProjectionMatrix(); l.position.copy(at).addScaledVector(from, 70); l.up.set(0, Math.abs(from.y) > 0.95 ? 0 : 1, Math.abs(from.y) > 0.95 ? 1 : 0); l.lookAt(at); l.updateMatrixWorld();
    M.multiplyMatrices(l.projectionMatrix, l.matrixWorldInverse); scene.overrideMaterial = this.depth; this.r.setRenderTarget(target); this.r.clear(true, true, false); this.r.render(scene, l); scene.overrideMaterial = null;
  }
  look(scene, p, s, exact, n, into) {
    const { r, cam: c, dir, a, b } = this, w = into.width, h = into.height; c.fov = p.fov; c.position.copy(p.eye); c.up.set(Math.sin(p.roll), Math.cos(p.roll), 0); c.lookAt(p.at); c.setViewOffset(w, h, s.x - p.shift.x * w, s.y + p.shift.y * h, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld();
    U.uCam.value.copy(c.position); U.uJit.value.set(s.x + 0.5, s.y + 0.5); U.uPlane.value = (p.half * 2 / 159) ** 2; U.uBlur.value.set(exact ? 0.0011 : 0.0045, exact ? 0.004 : n > 1 ? 0.03 : 0.05);
    dir.copy(p.sun).normalize(); a.crossVectors(dir, this.up).normalize(); b.crossVectors(dir, a); dir.addScaledVector(a, Math.cos(s.a) * s.d * p.soft).addScaledVector(b, Math.sin(s.a) * s.d * p.soft).normalize(); U.uSunDir.value.copy(dir); this.shine(dir, p.focus, p.half, this.sunT, U.uSunM.value, scene);
    const z = 0.25 + 0.75 * s.sz, q = Math.sqrt(1 - z * z); dir.set(Math.cos(s.sa) * q, z, Math.sin(s.sa) * q); if (p.skyFrom) dir.lerp(p.skyFrom, 0.65).normalize(); U.uSkyDir.value.copy(dir); this.shine(dir, p.focus, p.half, this.skyT, U.uSkyM.value, scene);
    r.setRenderTarget(into); r.clear(true, true, false); this.sky.u.inv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); r.render(this.sky, this.flat); r.render(scene, c);
  }
  pour(from, into, k) { this.add.u.t.value = from.texture; this.add.u.k.value = k; this.r.setRenderTarget(into); this.r.render(this.add, this.flat); }
  show() { this.r.setRenderTarget(null); this.r.render(this.out, this.flat); }
  /* something moved: a few quick looks */
  move(scene, p) {
    scene.updateMatrixWorld(); const q = this.quick[this.looks - 1]; this.count = 0; this.out.u.m.value = 0; this.r.setClearColor(0, 1); this.r.setRenderTarget(this.last); this.r.clear();
    for (const s of q) { this.look(scene, p, s, false, q.length, this.fast); this.pour(this.fast, this.last, 1 / q.length); }
    this.show();
  }
  /* nothing moved: one more exact look; false once there are enough */
  rest(scene, p) {
    if (this.count >= STILL) return false;
    if (!this.count) { scene.updateMatrixWorld(); this.r.setRenderTarget(this.sum); this.r.clear(); }
    this.look(scene, p, this.exact[this.count++], true, 1, this.fine); this.pour(this.fine, this.sum, 1);
    if (this.count >= FIRST) { const x = (this.count - FIRST + 1) / (STILL - FIRST + 1); this.out.u.kb.value = 1 / this.count; this.out.u.m.value = Math.min(1, x * 1.6); this.show(); }
    return true;
  }
  /* keep this picture, so that the next one can open over it from a point (0 to 1, from below) */
  hold(x, y) { const m = this.mix.u; m.kb.value = this.out.u.kb.value; m.m.value = this.out.u.m.value; this.r.setRenderTarget(this.held); this.r.render(this.mix, this.flat); this.out.u.was.value = U.uNight.value; this.out.u.from.value.set(x, y); this.out.u.wipe.value = 0; this.count = 0; }
  set wipe(v) { this.out.u.wipe.value = v; }
}
