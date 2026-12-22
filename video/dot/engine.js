import * as THREE from "./node_modules/three/build/three.module.js";

/* A small renderer for one kind of picture: matt, solid things under a wide light.
   Every frame is the mean of many: each is taken at its own moment within the shutter, from its own spot
   within the pixel, with the sun at its own place on its disc and the sky seen in its own direction. So the edges,
   the blur of movement, the soft shadows and the dark in the corners all come out of the same sum. */
export const W = 1080, H = 1350;
export const lin = (hex) => new THREE.Color(hex);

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
uniform vec3 uCam, uSunDir, uSun, uSkyDir, uSky, uAmb, uBg, uVoid, uBall, uBallLight, uSpot; uniform float uSpotR, uNight, uFogD;
uniform mat4 uSunM, uSkyM; uniform sampler2DShadow uSunMap, uSkyMap; uniform vec2 uJit;
uniform vec3 uFloorA, uFloorB; uniform vec4 uFlood; uniform vec4 uHole;
uniform vec4 uRing[6]; uniform float uRingA[6]; uniform vec3 uRingC;
float lit(sampler2DShadow m, mat4 M, float px, float bias) {
  vec4 q = M * vec4(vW + normalize(vN) * bias, 1.0); vec3 p = q.xyz / q.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float s = 0.0; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + 0.6; s += texture(m, vec3(p.xy + vec2(cos(a), sin(a)) * px, p.z)); } return s * 0.25;
}
vec3 around(vec3 r) {          /* what a shiny thing sees: a sky, a floor, one long window */
  vec3 c = mix(uBg * 0.75, uBg * 1.15 + 0.12, smoothstep(-0.2, 0.7, r.y)); float w = smoothstep(0.03, 0.0, abs(r.x * 0.7 + r.y * 0.5 - 0.62) - 0.16) * smoothstep(-0.1, 0.25, r.z);
  return mix(c, vec3(1.9), w * mix(0.9, 0.35, uNight));
}
void main() {
  if (uIsFloor > 0.5 && uHole.w > 0.0 && abs(vW.y - uHole.y) < 0.05 && distance(vW.xz, uHole.xz) < uHole.w) discard;
  vec3 N = normalize(vN), V = normalize(uCam - vW); if (dot(N, V) < 0.0) N = -N;
  vec3 al = uColor; float em = uEmit;
  if (uIsFloor > 0.5) { float f = smoothstep(0.12, -0.12, distance(vW, uFlood.xyz) - uFlood.w); al = mix(uFloorA, uFloorB, f); }
  #ifdef MAP
  vec4 tx = texture(uMap, vUv); float ta = tx.a * uAlpha; al = tx.rgb;
  #ifdef CUT
  if (ta < fract(52.98 * fract(dot(gl_FragCoord.xy + uJit * 61.0, vec2(0.0671, 0.00584))))) discard;
  #endif
  #endif
  float nk = max(dot(N, uSunDir), 0.0), ns = max(dot(N, uSkyDir), 0.0);
  vec3 L = uAmb * (0.72 + 0.28 * N.y);
  float far = distance(vW, uCam);
  if (nk > 0.0) { float s = lit(uSunMap, uSunM, 0.0011, 0.03); float sp = mix(1.0, smoothstep(uSpotR, uSpotR * 0.35, distance(vW.xz + vW.y * uSunDir.xz * -0.0, uSpot.xz)), uNight); L += uSun * nk * s * sp; }
  if (ns > 0.0) L += uSky * ns * lit(uSkyMap, uSkyM, 0.0022, 0.05);
  vec3 b = uBall - vW; float d2 = dot(b, b); L += uBallLight * max(dot(N, b) / sqrt(d2) * 0.8 + 0.2, 0.0) / (0.5 + d2 * 0.42);
  vec3 c = al * L * (1.0 - uFlat);
  float fr = pow(1.0 - max(dot(N, V), 0.0), 5.0); vec3 R = reflect(-V, N);
  c += around(R) * (0.035 + 0.5 * fr) * uGloss * (uIsFloor > 0.5 ? 0.0 : 1.0);
  vec3 h = normalize(normalize(b) + V); c += uBallLight * pow(max(dot(N, h), 0.0), 60.0) * uGloss * 0.5 / (1.0 + d2 * 0.12);
  for (int i = 0; i < 6; i++) if (uRingA[i] > 0.002) { float d = distance(vW, uRing[i].xyz) - uRing[i].w; float w = 0.05 + uRing[i].w * 0.035; float r = exp(-d * d / (w * w)) + 0.25 * smoothstep(-uRing[i].w * 0.9, 0.0, d) * step(d, 0.0); c = mix(c, uRingC, 0.0) + (uNight > 0.5 ? uRingC * (0.12 + al) : (vec3(1.0) - c) * 0.55) * r * uRingA[i]; }
  c += al * em;
  vec3 dir = normalize(vW - uCam); vec3 fogc = mix(uVoid, uBg, smoothstep(-0.002, 0.002, uIsFloor > 0.5 ? uCam.y - vW.y : 1.0));
  c = mix(c, fogc, 1.0 - exp(-pow(max(0.0, far - 16.0) / uFogD, 2.0)));
  o = vec4(c, 1.0);
}`;

const DEPTH_F = /* glsl */ `precision highp float; out vec4 o; void main() { o = vec4(1.0); }`;
const U = { uCam: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3() }, uSun: { value: new THREE.Color() }, uSkyDir: { value: new THREE.Vector3() }, uSky: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uBg: { value: new THREE.Color() }, uVoid: { value: new THREE.Color() },
  uBall: { value: new THREE.Vector3() }, uBallLight: { value: new THREE.Color() }, uSpot: { value: new THREE.Vector3() }, uSpotR: { value: 14 }, uNight: { value: 0 }, uFogD: { value: 90 }, uSunM: { value: new THREE.Matrix4() }, uSkyM: { value: new THREE.Matrix4() }, uSunMap: { value: null }, uSkyMap: { value: null }, uJit: { value: new THREE.Vector2() },
  uFloorA: { value: new THREE.Color() }, uFloorB: { value: new THREE.Color() }, uFlood: { value: new THREE.Vector4(0, 0, 0, -1) }, uHole: { value: new THREE.Vector4() }, uRing: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uRingA: { value: [0, 0, 0, 0, 0, 0] }, uRingC: { value: new THREE.Color() } };
export const uniforms = U;

export function stuff({ color = "#ffffff", map = null, emit = 0, gloss = 1, floor = false, cut = false, side = THREE.FrontSide, alpha = 1, flat = false } = {}) {
  const own = { uColor: { value: lin(color) }, uEmit: { value: emit }, uGloss: { value: gloss }, uIsFloor: { value: floor ? 1 : 0 }, uFlat: { value: flat ? 1 : 0 } };
  if (map) { own.uMap = { value: map }; own.uAlpha = { value: alpha }; }
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, ...own }, defines: { ...(map ? { MAP: 1 } : {}), ...(cut ? { CUT: 1 } : {}) }, side });
}

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export class Studio {
  constructor(canvas, { samples = 12, scale = 1 } = {}) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = false; this.r.info.autoReset = true;
    this.w = Math.round(W * scale); this.h = Math.round(H * scale); this.r.setPixelRatio(1); this.r.setSize(this.w, this.h, false); this.n = samples;
    const map = (s) => { const t = new THREE.WebGLRenderTarget(s, s, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return t; };
    this.sunT = map(1536); this.skyT = map(1024); U.uSunMap.value = this.sunT.depthTexture; U.uSkyMap.value = this.skyT.depthTexture;
    const hf = (depth) => new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, depthBuffer: depth, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.one = hf(true); this.sum = hf(false);
    this.depth = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: DEPTH_F, side: THREE.DoubleSide, colorWrite: false });
    this.cam = new THREE.PerspectiveCamera(32, W / H, 0.5, 400); this.lamp = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160);
    const quad = new THREE.PlaneGeometry(2, 2); const full = "out vec2 q; void main() { q = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }"; this.flat = new THREE.Camera();
    this.add = new THREE.Mesh(quad, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: full, fragmentShader: "precision highp float; in vec2 q; out vec4 o; uniform sampler2D t; uniform float k; void main() { o = vec4(min(texture(t, q).rgb, vec3(6.0)) * k, 1.0); }", uniforms: { t: { value: this.one.texture }, k: { value: 1 / samples } }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation }));
    this.sky = new THREE.Mesh(quad, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: full, uniforms: { ...U, inv: { value: new THREE.Matrix4() } }, depthTest: false, depthWrite: false,
      fragmentShader: "precision highp float; in vec2 q; out vec4 o; uniform vec3 uBg, uVoid, uCam; uniform mat4 inv; void main() { vec4 a = inv * vec4(q * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(a.xyz / a.w - uCam); o = vec4(mix(uVoid, uBg, smoothstep(-0.002, 0.002, d.y)), 1.0); }" }));
    this.out = new THREE.Mesh(quad, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: full, uniforms: { t: { value: this.sum.texture }, seed: { value: 0 }, night: U.uNight, fade: { value: 1 } }, depthTest: false, depthWrite: false,
      fragmentShader: `precision highp float; in vec2 q; out vec4 o; uniform sampler2D t; uniform float seed, night, fade;
      float h(vec2 p) { vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33 + seed); return fract((a.x + a.y) * a.z); }
      void main() { vec3 c = texture(t, q).rgb; vec2 e = (q - 0.5) * vec2(0.8, 1.0); c *= 1.0 - dot(e, e) * mix(0.16, 0.6, night);
        vec3 k = max(c - 0.72, 0.0); c = min(c, 0.72) + 0.28 * (1.0 - exp(-k / 0.28)); c *= fade;
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c += (h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 71.0) - 1.0) * mix(0.007, 0.012, night); o = vec4(c, 1.0); }` }));
    this.solo = (m) => { const s = new THREE.Scene(); s.add(m); return s; }; this.sAdd = this.solo(this.add); this.sSky = this.solo(this.sky); this.sOut = this.solo(this.out);
    this.sky.frustumCulled = this.add.frustumCulled = this.out.frustumCulled = false;
    this.tries = Array.from({ length: samples }, (_, i) => ({ t: (i + 0.5) / samples, x: halton(i + 1, 2) - 0.5, y: halton(i + 1, 3) - 0.5, a: halton(i + 1, 5) * 6.2832, d: Math.sqrt(halton(i + 1, 7)), sa: i * 2.39996, sz: 1 - (i + 0.5) / samples }));
  }
  shine(from, at, half, target, M, scene) {
    const l = this.lamp; l.left = l.bottom = -half; l.right = l.top = half; l.updateProjectionMatrix(); l.position.copy(at).addScaledVector(from, 70); l.up.set(0, Math.abs(from.y) > 0.95 ? 0 : 1, Math.abs(from.y) > 0.95 ? 1 : 0); l.lookAt(at); l.updateMatrixWorld();
    M.multiplyMatrices(l.projectionMatrix, l.matrixWorldInverse); scene.overrideMaterial = this.depth; this.r.setRenderTarget(target); this.r.clear(true, true, false); this.r.render(scene, l); scene.overrideMaterial = null;
  }
  /* world.pose(beat) puts everything in place and says where camera and light are */
  shoot(world, beat, shutter, seed) {
    const r = this.r; r.setClearColor(0x000000, 1); r.setRenderTarget(this.sum); r.clear();
    const dir = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); let p;
    for (const s of this.tries) {
      p = world.pose(beat + shutter * s.t); const c = this.cam; c.fov = p.fov; c.position.copy(p.eye); c.up.set(Math.sin(p.roll), Math.cos(p.roll), 0); c.lookAt(p.at); c.setViewOffset(this.w, this.h, s.x, s.y, this.w, this.h); c.updateProjectionMatrix(); c.updateMatrixWorld(); U.uCam.value.copy(c.position); U.uJit.value.set(s.t, s.x + 0.5);
      world.scene.updateMatrixWorld();
      dir.copy(p.sun).normalize(); a.crossVectors(dir, up).normalize(); b.crossVectors(dir, a); dir.addScaledVector(a, Math.cos(s.a) * s.d * p.soft).addScaledVector(b, Math.sin(s.a) * s.d * p.soft).normalize(); U.uSunDir.value.copy(dir);
      this.shine(dir, p.focus, p.half, this.sunT, U.uSunM.value, world.scene);
      const z = 0.25 + 0.75 * s.sz, q = Math.sqrt(1 - z * z); dir.set(Math.cos(s.sa) * q, z, Math.sin(s.sa) * q); if (p.skyFrom) dir.lerp(p.skyFrom, 0.65).normalize(); U.uSkyDir.value.copy(dir);
      this.shine(dir, p.focus, p.half, this.skyT, U.uSkyM.value, world.scene);
      r.setRenderTarget(this.one); r.clear(true, true, false); this.sky.material.uniforms.inv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); r.render(this.sSky, this.flat); r.render(world.scene, c);
      r.setRenderTarget(this.sum); r.render(this.sAdd, this.flat);
    }
    this.out.material.uniforms.seed.value = seed % 97; this.out.material.uniforms.fade.value = p.fade ?? 1; r.setRenderTarget(null); r.render(this.sOut, this.flat);
  }
}
export { THREE };
