import * as THREE from "../dot/node_modules/three/build/three.module.js";

/* Eighty blocks, their pictures and three coloured lamps.
   A frame is the mean of many looks, each at its own moment within the shutter and with every lamp at its own spot on
   its disc, so blur, soft shadows and smooth edges come out of the same sum. By day the three lamps are red, green and
   blue and make white together: wherever a block stands in the way of one of them its shadow has a colour.
   By night the blocks are black glass, their pictures give the light, and the lamps only draw the edges. */
export const W = 1080, H = 1350, COUNT = 80;

const LIGHT = /* glsl */ `
uniform sampler2DShadow uMap0, uMap1, uMap2, uMap3; uniform mat4 uM0, uM1, uM2, uM3; uniform vec3 uDir[4]; uniform vec3 uCol[3]; uniform vec3 uSky, uAmb, uCam; uniform float uNight;
float lit(sampler2DShadow m, mat4 M, vec3 w) { vec4 q = M * vec4(w, 1.0); vec3 p = q.xyz / q.w * 0.5 + 0.5; if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0; return texture(m, p); }
vec3 light(vec3 w, vec3 N) {
  vec3 s = w + N * 0.035, L = uAmb; float n;
  n = dot(N, uDir[0]); if (n > 0.0) L += uCol[0] * n * lit(uMap0, uM0, s);
  n = dot(N, uDir[1]); if (n > 0.0) L += uCol[1] * n * lit(uMap1, uM1, s);
  n = dot(N, uDir[2]); if (n > 0.0) L += uCol[2] * n * lit(uMap2, uM2, s);
  n = dot(N, uDir[3]); if (n > 0.0) L += uSky * n * lit(uMap3, uM3, s);
  return L;
}
float p32(float x) { x *= x; x *= x; x *= x; x *= x; return x * x; }                  /* pow costs half the frame here */
vec3 shine(vec3 N, vec3 V) { if (uNight < 0.5) { float a = p32(max(dot(N, normalize(uDir[1] + V)), 0.0)); return vec3(a * a); }
  return uCol[0] * p32(max(dot(N, normalize(uDir[0] + V)), 0.0)) + uCol[1] * p32(max(dot(N, normalize(uDir[1] + V)), 0.0)) + uCol[2] * p32(max(dot(N, normalize(uDir[2] + V)), 0.0)); }`;

const U = { uMap0: { value: null }, uMap1: { value: null }, uMap2: { value: null }, uMap3: { value: null }, uM0: { value: new THREE.Matrix4() }, uM1: { value: new THREE.Matrix4() }, uM2: { value: new THREE.Matrix4() }, uM3: { value: new THREE.Matrix4() },
  uDir: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uCol: { value: [0, 1, 2].map(() => new THREE.Color()) }, uSky: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uCam: { value: new THREE.Vector3() }, uNight: { value: 0 },
  uPics: { value: null }, uWide: { value: null }, uPhone: { value: null }, uScroll: { value: new THREE.Vector2() }, uSpan: { value: new THREE.Vector2(1, 1) }, uBody: { value: new THREE.Color() }, uBack: { value: new THREE.Color() }, uGlow: { value: 1 }, uShare: { value: 1 }, uAura: { value: new THREE.Vector4(-1, -1, 0, 0) }, uFrame: { value: new THREE.Vector4(0, 0, 8, 10) } };
export const uniforms = U;

/* a block with soft edges; every side knows which it is and where on it a point lies */
function block(r = 0.045, n = 2) {
  const g = new THREE.BoxGeometry(1, 1, 1, n * 2 + 1, n * 2 + 1, n * 2 + 1), p = g.attributes.position, nn = g.attributes.normal, side = [], at = []; const cell = 2 * n + 1;
  const v = new THREE.Vector3(), c = new THREE.Vector3(), k = 0.5 - r; const S = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const warp = (x) => { const i = Math.round((x + 0.5) * cell); return i <= n ? -0.5 + r * (1 - Math.cos((i / n) * Math.PI / 2)) * 1.0 : 0.5 - r * (1 - Math.cos(((cell - i) / n) * Math.PI / 2)); };
  for (let i = 0; i < p.count; i++) {
    const m = [nn.getX(i), nn.getY(i), nn.getZ(i)], s = S.findIndex((q) => q.every((e, j) => Math.abs(e - m[j]) < 0.1)); v.set(warp(p.getX(i)), warp(p.getY(i)), warp(p.getZ(i)));
    const u = { 0: [0.5 - v.z, 0.5 + v.y], 1: [0.5 + v.z, 0.5 + v.y], 2: [0.5 + v.x, 0.5 - v.z], 3: [0.5 + v.x, 0.5 + v.z], 4: [0.5 + v.x, 0.5 + v.y], 5: [0.5 - v.x, 0.5 + v.y] }[s];
    c.copy(v).clampScalar(-k, k); const d = v.clone().sub(c); if (d.length() < 1e-5) d.set(...S[s]); d.normalize(); v.copy(c).addScaledVector(d, r); p.setXYZ(i, v.x, v.y, v.z); nn.setXYZ(i, d.x, d.y, d.z); side.push(s); at.push(...u);
  }
  g.setAttribute("side", new THREE.Float32BufferAttribute(side, 1)); g.setAttribute("at", new THREE.Float32BufferAttribute(at, 2)); g.deleteAttribute("uv"); g.clearGroups(); return g;
}

const BLOCK_V = /* glsl */ `
invariant gl_Position; in float side; in vec2 at; in vec4 iA; in vec4 iB; in vec4 iL; in vec4 iT; out vec3 vW; out vec3 vN; out vec2 vUv; flat out float vL; flat out vec4 vT; flat out float vG; flat out float vK; out vec2 vAt;
void main() { mat4 M = modelMatrix * instanceMatrix; vec4 w = M * vec4(position, 1.0); vW = w.xyz; vN = mat3(M) * normal; vAt = at;
  float b = iL.z; bool front = side > 3.5 && side < 4.5, turn = b > 0.5 && abs(side - (b - 1.0)) < 0.25, rear = side > 4.5 && iL.y > -0.5 && b > 5.5;
  vL = front ? iL.x : (turn || rear) ? iL.y : -1.0; vec4 r = front ? iA : iB; vUv = r.xy + at * r.zw; vT = iT; vG = iL.w; vK = side; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BLOCK_F = /* glsl */ `
precision highp float; precision highp sampler2DShadow; precision highp sampler2DArray;
in vec3 vW; in vec3 vN; in vec2 vUv; in vec2 vAt; flat in float vL; flat in vec4 vT; flat in float vG; flat in float vK; out vec4 o;
uniform sampler2DArray uPics; uniform sampler2D uWide, uPhone; uniform vec2 uScroll, uSpan; uniform vec3 uBody; uniform float uGlow, uShare; ${LIGHT}
void main() {
  vec3 N = normalize(vN), V = normalize(uCam - vW); vec3 al = mix(uBody, vT.rgb, vT.a), em = vec3(0.0); float pic = 0.0;
  if (vL > -0.5) { pic = 1.0; vec3 t;
#if PAGE == 2
    t = texture(uPhone, vec2(vUv.x, (1.0 - vUv.y) * uSpan.y + uScroll.y)).rgb;
#elif PAGE == 1
    t = vL < 89.5 ? texture(uPics, vec3(vUv.x, 1.0 - vUv.y, floor(vL + 0.5))).rgb : texture(uWide, vec2(vUv.x, (1.0 - vUv.y) * uSpan.x + uScroll.x)).rgb;
#else
    t = texture(uPics, vec3(vUv.x, 1.0 - vUv.y, floor(vL + 0.5))).rgb;
#endif
   
    al = t; em = t * mix(0.13, 0.86, uNight) * uGlow; }
  vec3 L = uNight > 0.5 && pic > 0.5 ? vec3(0.03) : light(vW, N); vec3 c = al * L + em;
  float fr = 1.0 - max(dot(N, V), 0.0), f2 = fr * fr; fr *= f2 * f2; c += shine(N, V) * mix(0.05, pic > 0.5 ? 0.13 : 0.42, uNight) + uSky * (0.02 + 0.5 * fr) * mix(0.3, 1.0, uNight);
  c += (pic > 0.5 ? al * 1.2 + 0.05 : mix(vec3(0.5), vT.rgb, vT.a)) * vG;
  o = vec4(min(c, vec3(5.0)) * uShare, 1.0);
}`;
const PLANE_V = "invariant gl_Position; out vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
const PLANE_F = /* glsl */ `
precision highp float; precision highp sampler2DShadow; precision highp sampler2DArray; in vec3 vW; out vec4 o; uniform vec3 uBack; uniform float uShare; uniform vec4 uAura, uFrame; uniform sampler2DArray uPics; ${LIGHT}
void main() { vec3 N = vec3(0.0, 0.0, 1.0), V = normalize(uCam - vW); vec3 L = light(vW, N); vec3 c = uBack * L;
  if (uNight > 0.5) { c += shine(N, V) * 0.05;                                              /* the pictures light the wall behind them */
    vec2 p = (vW.xy - uFrame.xy) / uFrame.zw + 0.5, q = clamp(p, 0.06, 0.94); float d = length((p - clamp(p, 0.0, 1.0)) * uFrame.zw);
    if (uAura.z > 0.0) c += mix(textureLod(uPics, vec3(q.x, 1.0 - q.y, max(uAura.x, 0.0)), 8.0).rgb, textureLod(uPics, vec3(q.x, 1.0 - q.y, max(uAura.y, 0.0)), 8.0).rgb, uAura.w) * uAura.z * exp(-d * 0.42); }
  float far = length(vW.xy); c *= mix(1.0, exp(-max(0.0, far - 11.0) * 0.1), uNight); o = vec4(min(c, vec3(5.0)) * uShare, 1.0); }`;

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export class Studio {
  constructor(canvas, { samples = 12, scale = 1 } = {}) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true })); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false;
    this.w = Math.round(W * scale); this.h = Math.round(H * scale); r.setPixelRatio(1); r.setSize(this.w, this.h, false); this.n = samples; this.scene = new THREE.Scene();
    const ADD = { depthFunc: THREE.EqualDepth, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation }, BLIND = { fragmentShader: "precision highp float; out vec4 o; void main() { o = vec4(0.0); }", colorWrite: false, uniforms: U, glslVersion: THREE.GLSL3 }; const g = block(); const inst = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.at = { iA: inst("iA"), iB: inst("iB"), iL: inst("iL"), iT: inst("iT") };
    this.blocks = new THREE.InstancedMesh(g, null, COUNT); this.kinds = [0, 1, 2].map((PAGE) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BLOCK_V, fragmentShader: BLOCK_F, uniforms: U, defines: { PAGE }, ...ADD })); this.blocks.material = this.kinds[0]; this.blocks.frustumCulled = false; this.plain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.985, 0.985, 0.985), null, COUNT); this.plain.instanceMatrix = this.blocks.instanceMatrix; this.plain.frustumCulled = false; this.shades = new THREE.Scene();
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PLANE_V, fragmentShader: PLANE_F, uniforms: U, ...ADD })); this.back.position.z = -1.15; this.scene.add(this.blocks, this.back);
    this.paint = [this.blocks.material, this.back.material]; this.blind = [new THREE.ShaderMaterial({ vertexShader: BLOCK_V, ...BLIND }), new THREE.ShaderMaterial({ vertexShader: PLANE_V, ...BLIND })]; U.uShare.value = 1 / samples;
    this.maps = [0, 1, 2, 3].map((i) => { const s = i < 3 ? 1024 : 768, t = new THREE.WebGLRenderTarget(s, s, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; U["uMap" + i].value = t.depthTexture; return t; });
    this.dark = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }", fragmentShader: "precision highp float; out vec4 o; void main() { o = vec4(1.0); }", colorWrite: false }); this.plain.material = this.dark; this.shades.add(this.plain);
    const hf = (w, h, depth, f = THREE.NearestFilter) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: depth, minFilter: f, magFilter: f }); this.sum = hf(this.w, this.h, true, THREE.LinearFilter);
    const bw = Math.round(this.w / 5), bh = Math.round(this.h / 5); this.b1 = hf(bw, bh, false, THREE.LinearFilter); this.b2 = hf(bw, bh, false, THREE.LinearFilter);
    this.cam = new THREE.PerspectiveCamera(32, W / H, 0.2, 3000); this.lamp = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 140); this.flat = new THREE.Camera(); const quad = new THREE.PlaneGeometry(2, 2);
    const pass = (uniforms, body, extra = {}) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "out vec2 q; void main() { q = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "precision highp float; in vec2 q; out vec4 o; " + body, uniforms, depthTest: false, depthWrite: false, ...extra })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); s.u = uniforms; return s; };
    this.blur = pass({ t: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } }, "uniform sampler2D t; uniform vec2 d; uniform float cut; void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -9; i <= 9; i++) { float x = float(i), g = exp(-x * x / 34.0); vec3 c = texture(t, q + d * x).rgb; if (cut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(cut, cut + 0.7, l); } s += c * g; w += g; } o = vec4(s / w, 1.0); }");
    this.out = pass({ t: { value: this.sum.texture }, bl: { value: this.b1.texture }, seed: { value: 0 }, night: U.uNight, fade: { value: 1 }, flash: { value: 0 }, bloom: { value: 0 } }, `uniform sampler2D t, bl; uniform float seed, night, fade, flash, bloom;
      float h(vec2 p) { vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33 + seed); return fract((a.x + a.y) * a.z); }
      void main() { vec3 c = texture(t, q).rgb + texture(bl, q).rgb * bloom; vec2 e = (q - 0.5) * vec2(0.8, 1.0); c *= 1.0 - dot(e, e) * mix(0.12, 0.45, night); c = c * (1.0 + 2.4 * flash) + flash * 0.16;
        vec3 k = max(c - 0.74, 0.0); c = min(c, 0.74) + 0.26 * (1.0 - exp(-k / 0.26)); c *= fade; c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c += (h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 71.0) - 1.0) * mix(0.007, 0.013, night); o = vec4(c, 1.0); }`);
    this.lists = {}; this.looks = (n) => this.lists[n] ??= Array.from({ length: n }, (_, i) => ({ t: (i + 0.5) / n, x: halton(i + 1, 2) - 0.5, y: halton(i + 1, 3) - 0.5, a: halton(i + 1, 5) * 6.2832, d: Math.sqrt(halton(i + 1, 7)), sa: i * 2.39996, sz: 1 - (i + 0.5) / n })); this.tries = this.looks(samples);
  }
  shine(i, from, at, half) {
    const l = this.lamp; l.left = l.bottom = -half; l.right = l.top = half; l.updateProjectionMatrix(); l.position.copy(at).addScaledVector(from, 60); l.up.set(0, 1, 0); if (Math.abs(from.y) > 0.95) l.up.set(0, 0, 1); l.lookAt(at); l.updateMatrixWorld();
    U["uM" + i].value.multiplyMatrices(l.projectionMatrix, l.matrixWorldInverse); this.r.setRenderTarget(this.maps[i]); this.r.clear(false, true, false); this.r.render(this.shades, l);
  }
  draw(s, to) { this.r.setRenderTarget(to); this.r.render(s, this.flat); }
  /* pose(beat, start) fills the blocks and returns camera and lamps; start is the frame's own beat, so no cut falls inside a frame */
  /* how far, in pixels of the full picture, anything moves while the shutter is open: quick frames get more looks */
  travel(pose, beat, shutter) {
    const v = new THREE.Vector3(), c = this.cam, m = this.blocks.instanceMatrix.array, see = (t) => { const p = pose(beat + shutter * t, beat, this), o = []; c.fov = p.fov; c.position.copy(p.eye); c.up.copy(p.up); c.lookAt(p.at); c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
      for (let i = 0; i < COUNT; i++) for (const s of [-0.5, 0.5]) { const k = i * 16, w = (r) => m[k + r] * s + m[k + 4 + r] * s + m[k + 8 + r] * 0.5 + m[k + 12 + r]; v.set(w(0), w(1), w(2)).project(c); o.push(v.x * 540, v.y * 675, v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15); }
      return [o, U.uScroll.value.x / U.uSpan.value.x, U.uScroll.value.y / U.uSpan.value.y, p.page]; };
    const [a, ax, ay, page] = see(0), [b, bx, by] = see(1); let d = page === 1 ? Math.abs(bx - ax) * 1350 : page === 2 ? Math.abs(by - ay) * 1350 : 0;
    for (let i = 0; i < a.length; i += 3) if (a[i + 2] || b[i + 2]) d = Math.max(d, Math.hypot(b[i] - a[i], b[i + 1] - a[i + 1]));
    return d;
  }
  shoot(pose, beat, shutter, seed) {
    const least = this.n, n = this.fixed ? least : Math.round(Math.min(least * 3, Math.max(least, this.travel(pose, beat, shutter) / 3))); this.tries = this.looks(n); U.uShare.value = 1 / n; this.used = n;
    const r = this.r; r.setClearColor(0x000000, 1); r.setRenderTarget(this.sum); r.clear(); const dir = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); let p;
    for (const s of this.tries) {
      p = pose(beat + shutter * s.t, beat, this); const c = this.cam; c.fov = p.fov; c.position.copy(p.eye); c.up.copy(p.up); if (p.lens) { dir.copy(p.at).sub(p.eye).normalize(); a.crossVectors(dir, p.up).normalize(); b.crossVectors(a, dir); const lr = p.lens * Math.sqrt(halton(this.tries.indexOf(s) + 1, 11)), la = s.sa * 1.7; c.position.addScaledVector(a, Math.cos(la) * lr).addScaledVector(b, Math.sin(la) * lr); } c.lookAt(p.at); if (p.roll) c.rotateZ(p.roll); c.setViewOffset(this.w, this.h, s.x, s.y, this.w, this.h); c.updateProjectionMatrix(); c.updateMatrixWorld(); U.uCam.value.copy(c.position);
      this.blocks.instanceMatrix.needsUpdate = true; for (const k in this.at) this.at[k].needsUpdate = true;
      p.lamps.forEach((l, i) => { dir.copy(l.from).normalize(); a.crossVectors(dir, up).normalize(); b.crossVectors(dir, a); const w = s.a + i * 2.1; dir.addScaledVector(a, Math.cos(w) * s.d * p.soft).addScaledVector(b, Math.sin(w) * s.d * p.soft).normalize(); U.uDir.value[i].copy(dir); U.uCol.value[i].copy(l.color); this.shine(i, dir, p.focus, p.half); });
      const z = 0.3 + 0.7 * s.sz, q = Math.sqrt(1 - z * z); dir.set(Math.cos(s.sa) * q, Math.sin(s.sa) * q, z); U.uDir.value[3].copy(dir); this.shine(3, dir, p.focus, p.half);
      this.paint[0] = this.kinds[p.page]; r.setRenderTarget(this.sum); r.clear(false, true, false); [this.blocks.material, this.back.material] = this.blind; r.render(this.scene, c); [this.blocks.material, this.back.material] = this.paint; r.render(this.scene, c);   /* depth first, then only what is seen is painted, straight into the sum */
    }
    const u = this.blur.u; u.t.value = this.sum.texture; u.cut.value = p.cut; u.d.value.set(1.2 / this.b1.width, 0); this.draw(this.blur, this.b2); u.cut.value = 0; u.t.value = this.b2.texture; u.d.value.set(0, 1.2 / this.b1.height); this.draw(this.blur, this.b1); u.t.value = this.b1.texture; u.d.value.set(2.6 / this.b1.width, 0); this.draw(this.blur, this.b2); u.t.value = this.b2.texture; u.d.value.set(0, 2.6 / this.b1.height); this.draw(this.blur, this.b1);
    const o = this.out.u; o.seed.value = seed % 97; o.fade.value = p.fade ?? 1; o.flash.value = p.flash ?? 0; o.bloom.value = p.bloom; this.draw(this.out, null);
  }
}
export { THREE };
