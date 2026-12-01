// Tavla Zarı: WebGL2 çizimi. Tahta (ahşap, üçgen haneler, bar), ceviz çerçeve, fildişi zarlar ve yumuşak gölgeler.
// Bütün desenler gölgelendiricide üretilir; doku dosyası yoktur.

const VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUv;
layout(location=3) in float aFace;
uniform mat4 uProj, uView, uModel;
out vec3 vPos, vNor, vLocal; out vec2 vUv; flat out int vFace;
void main(){
  vec4 wp = uModel * vec4(aPos, 1.0);
  vPos = wp.xyz; vLocal = aPos;
  vNor = mat3(uModel) * aNor;
  vUv = aUv; vFace = int(aFace + 0.5);
  gl_Position = uProj * uView * wp;
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vPos, vNor, vLocal; in vec2 vUv; flat in int vFace;
uniform int uMat;          // 0 tahta, 1 çerçeve, 2 zar, 3 gölge, 4 masa
uniform vec3 uEye;
uniform float uW, uD, uGlow, uTime, uShadow;
out vec4 frag;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float grain(vec2 p){ float n = noise(vec2(p.x*0.6, p.y*9.0)) * 0.6 + noise(vec2(p.x*2.1, p.y*31.0)) * 0.4; return n; }

vec3 light(vec3 base, vec3 n, float shin, float specAmt){
  vec3 L = normalize(vec3(-0.45, 1.0, 0.35));
  vec3 V = normalize(uEye - vPos);
  float dif = max(dot(n, L), 0.0);
  float hemi = 0.5 + 0.5 * n.y;
  float spec = pow(max(dot(n, normalize(L + V)), 0.0), shin) * specAmt;
  return base * (0.32 * hemi + 0.12 + 0.78 * dif) + vec3(1.0, 0.95, 0.85) * spec;
}

// Tahta yüzeyi: açık ahşap, iki yarıda 6'şar üçgen hane (üstte ve altta), ortada bar
vec3 board(vec2 p){
  vec3 maple = mix(vec3(0.80, 0.64, 0.42), vec3(0.70, 0.52, 0.32), grain(p * vec2(1.0, 0.7)));
  vec3 col = maple;
  float bar = 0.32;
  if (abs(p.x) < bar) return mix(vec3(0.30, 0.17, 0.09), vec3(0.22, 0.12, 0.06), grain(p * 2.0));
  float hw = uW - bar;
  float u = (abs(p.x) - bar) / hw * 6.0;        // 0..6: hane sütunu
  float col_i = floor(u);
  float fx = fract(u) - 0.5;
  float depth = (p.y < 0.0 ? p.y + uD : uD - p.y) / (uD * 0.86); // kenardan uca 0..1
  float tri = step(abs(fx), 0.46 * (1.0 - depth)) * step(depth, 1.0);
  float idx = col_i + (p.y < 0.0 ? 0.0 : 1.0) + (p.x < 0.0 ? 0.0 : 1.0);
  vec3 dark = vec3(0.24, 0.13, 0.07), red = vec3(0.56, 0.12, 0.10);
  vec3 tc = mod(idx, 2.0) < 1.0 ? dark : red;
  tc *= 0.85 + 0.3 * grain(p * 3.0);
  float edge = smoothstep(0.0, 0.025, 0.46 * (1.0 - depth) - abs(fx));
  col = mix(col, tc, tri * edge);
  col += vec3(1.0, 0.72, 0.30) * uGlow * tri * (0.45 + 0.25 * sin(uTime * 9.0 - depth * 6.0));
  return col;
}

// Zar yüzü: fildişi, yuvarlatılmış kenar, değerine göre noktalar
float pips(vec2 uv, int f){
  vec2 c = uv - 0.5; float r = 0.085, d = 1.0;
  vec2 P[7]; int k = 0;
  if (f == 1) { P[0] = vec2(0); k = 1; }
  else if (f == 2) { P[0] = vec2(-0.22, 0.22); P[1] = vec2(0.22, -0.22); k = 2; }
  else if (f == 3) { P[0] = vec2(-0.24, 0.24); P[1] = vec2(0); P[2] = vec2(0.24, -0.24); k = 3; }
  else if (f == 4) { P[0] = vec2(-0.22); P[1] = vec2(0.22); P[2] = vec2(-0.22, 0.22); P[3] = vec2(0.22, -0.22); k = 4; }
  else if (f == 5) { P[0] = vec2(-0.24); P[1] = vec2(0.24); P[2] = vec2(-0.24, 0.24); P[3] = vec2(0.24, -0.24); P[4] = vec2(0); k = 5; }
  else { P[0] = vec2(-0.22, -0.26); P[1] = vec2(-0.22, 0.0); P[2] = vec2(-0.22, 0.26); P[3] = vec2(0.22, -0.26); P[4] = vec2(0.22, 0.0); P[5] = vec2(0.22, 0.26); k = 6; }
  for (int i = 0; i < 6; i++) { if (i >= k) break; d = min(d, length(c - P[i]) - (f == 1 ? 0.13 : r)); }
  return 1.0 - smoothstep(-0.012, 0.012, d);
}

void main(){
  vec3 n = normalize(vNor);
  if (uMat == 3) { // gölge: yumuşak elips
    float d = length(vLocal.xz) * 2.0;
    float a = (1.0 - smoothstep(0.35, 1.0, d)) * uShadow;
    frag = vec4(0.05, 0.03, 0.02, a * 0.62);
    return;
  }
  vec3 col;
  if (uMat == 0) {
    col = light(board(vPos.xz), n, 40.0, 0.06);
  } else if (uMat == 4) {
    // masa: koyu, sıcak tonlu deri; tahtadan uzaklaştıkça kararır
    vec3 leather = mix(vec3(0.115, 0.072, 0.045), vec3(0.10, 0.062, 0.04), noise(vPos.xz * 1.5));
    col = light(leather, n, 20.0, 0.04);
  } else if (uMat == 1) {
    vec2 g = abs(n.x) > 0.5 ? vPos.zy : vPos.xz;
    vec3 walnut = mix(vec3(0.27, 0.15, 0.08), vec3(0.17, 0.09, 0.05), grain(g * vec2(0.8, 1.6)));
    col = light(walnut, n, 60.0, 0.22);
  } else {
    vec2 e = min(vUv, 1.0 - vUv);
    float edge = min(e.x, e.y);
    vec3 ivory = vec3(0.94, 0.91, 0.84);
    float p = pips(vUv, vFace);
    vec3 base = mix(ivory, vec3(0.08, 0.06, 0.05), p);
    // kenara yaklaştıkça hafif kararma: yuvarlatılmış köşe (pah) izlenimi
    float b = 1.0 - smoothstep(0.0, 0.09, edge);
    col = light(base, n, 70.0, 0.35 * (1.0 - p));
    col *= 1.0 - 0.22 * b;
  }
  // hafif sıcak ışık ve kenar kararması
  float vig = smoothstep(14.0, 4.0, length(vPos.xz * vec2(0.8, 1.2)));
  col *= 0.72 + 0.28 * vig;
  frag = vec4(pow(col, vec3(0.92)), 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function mesh(gl, data) {
  // data: { pos, nor, uv, face, idx }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const put = (loc, arr, size) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  put(0, data.pos, 3);
  put(1, data.nor, 3);
  put(2, data.uv, 2);
  put(3, data.face, 1);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data.idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, count: data.idx.length };
}

/** Eksenlere hizalı kutu; faces: her yüzün değeri (zar için), uv her yüzde 0..1. */
function box(sx, sy, sz, faceValues = [0, 0, 0, 0, 0, 0]) {
  const d = { pos: [], nor: [], uv: [], face: [], idx: [] };
  const F = [
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
  ];
  // physics.FACES ile aynı sıra: +y 1, -y 6, +x 2, -x 5, +z 3, -z 4
  const order = [2, 3, 0, 1, 4, 5];
  const hs = [sx / 2, sy / 2, sz / 2];
  F.forEach(([n, u, v], fi) => {
    const base = d.pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      for (let k = 0; k < 3; k++) d.pos.push((n[k] + u[k] * a + v[k] * b) * hs[k]);
      d.nor.push(...n);
      d.uv.push((a + 1) / 2, (b + 1) / 2);
      d.face.push(faceValues[order.indexOf(fi)] ?? 0);
    }
    d.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return d;
}

// ---------- matris yardımcıları ----------
export function perspective(fovy, aspect, near, far, shiftX = 0, shiftY = 0) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, shiftX, shiftY, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
export function lookAt(e, c, up) {
  let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]];
  let l = Math.hypot(...z); z = z.map((v) => v / l);
  let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]];
  l = Math.hypot(...x); x = x.map((v) => v / l);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
}
function model(q, t, s = 1) {
  const [x, y, z, w] = q;
  return [
    (1 - 2 * (y * y + z * z)) * s, 2 * (x * y + z * w) * s, 2 * (x * z - y * w) * s, 0,
    2 * (x * y - z * w) * s, (1 - 2 * (x * x + z * z)) * s, 2 * (y * z + x * w) * s, 0,
    2 * (x * z + y * w) * s, 2 * (y * z - x * w) * s, (1 - 2 * (x * x + y * y)) * s, 0,
    t[0], t[1], t[2], 1,
  ];
}
const I = [0, 0, 0, 1];

export function createRenderer(canvas, world) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const U = {};
  for (const n of ['uProj', 'uView', 'uModel', 'uMat', 'uEye', 'uW', 'uD', 'uGlow', 'uTime', 'uShadow']) U[n] = gl.getUniformLocation(prog, n);

  const { W, D } = world;
  const R = 0.55, RH = 0.85; // çerçeve kalınlığı ve yüksekliği
  const floor = mesh(gl, box(2 * W, 0.02, 2 * D));
  const table = mesh(gl, box(60, 0.02, 60));
  const rimX = mesh(gl, box(2 * W + 2 * R, RH, R));
  const rimZ = mesh(gl, box(R, RH, 2 * D));
  const die = mesh(gl, box(1, 1, 1, [1, 6, 2, 5, 3, 4]));
  const shadow = mesh(gl, box(1, 0.001, 1));

  const state = { w: 1, h: 1, shift: 0, shiftY: 0, eye: [0, 13.6, 10.6] };
  function resize(w, h, dpr, panelPx, panelBottomPx = 0) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    state.w = w;
    state.h = h;
    state.shift = panelPx / w; // panelin kapladığı kadar sahneyi sağa kaydır
    state.shiftY = panelBottomPx / h; // telefonda alttaki panel kadar yukarı
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function draw({ glow = 0, time = 0, world: wd = world } = {}) {
    const aspect = state.w / state.h;
    const portrait = aspect < 1;
    // Dikey ekranda tahta 90° döner: uzun kenar dikey, zarlar alttan yukarı atılır
    const eye = portrait ? [-7.5, 19, 0] : state.eye;
    const proj = portrait
      ? perspective(1.02, aspect, 0.1, 100, 0, -state.shiftY)
      : perspective(0.8, aspect, 0.1, 100, -state.shift);
    const view = portrait ? lookAt(eye, [0.6, 0, 0], [1, 0, 0]) : lookAt(eye, [0, 0, 0.5], [0, 1, 0]);
    gl.clearColor(0.06, 0.04, 0.03, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(U.uProj, false, proj);
    gl.uniformMatrix4fv(U.uView, false, view);
    gl.uniform3fv(U.uEye, eye);
    gl.uniform1f(U.uW, W);
    gl.uniform1f(U.uD, D);
    gl.uniform1f(U.uGlow, glow);
    gl.uniform1f(U.uTime, time);
    const put = (m, mat, M) => {
      gl.uniform1i(U.uMat, mat);
      gl.uniformMatrix4fv(U.uModel, false, M);
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    };
    put(table, 4, model(I, [0, -0.06, 0]));
    put(floor, 0, model(I, [0, -0.01, 0]));
    put(rimX, 1, model(I, [0, RH / 2 - 0.02, -D - R / 2]));
    put(rimX, 1, model(I, [0, RH / 2 - 0.02, D + R / 2]));
    put(rimZ, 1, model(I, [-W - R / 2, RH / 2 - 0.02, 0]));
    put(rimZ, 1, model(I, [W + R / 2, RH / 2 - 0.02, 0]));
    // gölgeler (derinlik yazmadan, harmanlanarak)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const d of wd.dice) {
      const h = Math.max(0, d.x[1] - 0.5);
      gl.uniform1f(U.uShadow, Math.max(0.15, 1 - h * 0.22));
      put(shadow, 3, model(I, [d.x[0] + h * 0.18, 0.004, d.x[2] - h * 0.12], 1.5 + h * 0.35));
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    for (const d of wd.dice) put(die, 2, model(d.q, d.x));
  }

  return { gl, resize, draw };
}
