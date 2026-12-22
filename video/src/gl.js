/* From the site's src/gl.js. */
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

