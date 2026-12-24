// Kapadokya Balonları: WebGL2 çizimi. Gökyüzü ve uzak dağlar, iki halkalı arazi, örnekli peri bacaları,
// balon zarfları, sepetler, halatlar ve yakıcı alevi. Dünya (x doğu, y kuzey, z yukarı) → GL (x, z, −y).

const GOK = /* glsl */`
uniform vec3 uGunes; uniform float uGun; uniform float uSabah;
vec3 gok(vec3 d) {
  float y = clamp(d.y, -0.2, 1.0);
  float sg = max(dot(d, uGunes), 0.0);
  vec3 ufuk = mix(vec3(0.98, 0.72, 0.56), vec3(0.80, 0.84, 0.90), uGun);
  vec3 tepe = mix(vec3(0.20, 0.30, 0.55), vec3(0.28, 0.50, 0.84), uGun);
  vec3 c = mix(ufuk, tepe, pow(max(y, 0.0), 0.5));
  c = mix(c, mix(vec3(0.78, 0.66, 0.62), vec3(0.72, 0.74, 0.76), uGun), smoothstep(0.0, -0.2, d.y));
  c += vec3(1.0, 0.52, 0.22) * pow(sg, 10.0) * 0.32 * (1.0 - 0.6 * uGun);
  c += vec3(1.0, 0.78, 0.5) * pow(sg, 90.0) * 0.45;
  return c;
}
vec3 sis(vec3 renk, vec3 p, vec3 kam) {
  vec3 d = p - kam; float l = length(d);
  float f = 1.0 - exp(-l * mix(0.00034, 0.00022, uGun));
  vec3 g = gok(d / l);
  float vadiSisi = uSabah * exp(-max(p.y - 1046.0, 0.0) / 18.0) * smoothstep(0.0, 400.0, l);
  renk = mix(renk, vec3(0.93, 0.86, 0.82), vadiSisi * 0.55);
  return mix(renk, g, f);
}
`;

const ISIK = /* glsl */`
uniform vec3 uGunesRenk; uniform vec4 uKure[24]; uniform int uKureN;
float golge(vec3 p) {
  float s = 1.0;
  for (int i = 0; i < 24; i++) {
    if (i >= uKureN) break;
    vec3 c = uKure[i].xyz - p;
    float t = dot(c, uGunes);
    if (t <= 0.0) continue;
    float d = length(c - uGunes * t);
    s *= mix(0.32, 1.0, smoothstep(uKure[i].w * 0.72, uKure[i].w * 1.08, d));
  }
  return s;
}
vec3 aydinlat(vec3 alb, vec3 n, vec3 p) {
  float dif = max(dot(n, uGunes), 0.0) * smoothstep(-0.03, 0.08, uGunes.y);
  vec3 gokIsik = mix(vec3(0.42, 0.40, 0.50), vec3(0.45, 0.52, 0.62), uGun) * (0.6 + 0.4 * n.y);
  vec3 sek = vec3(0.30, 0.24, 0.20) * (0.5 - 0.5 * n.y);
  return alb * (uGunesRenk * dif * golge(p) * 1.2 + gokIsik * 0.9 + sek * 0.4);
}
`;

const ARAZI_K = `#version 300 es
in vec3 aP; in vec3 aN; in vec3 aR;
uniform mat4 uVP; uniform vec4 uIc; uniform float uDis;
out vec3 vP; out vec3 vN; out vec3 vR;
void main() {
  vec3 p = aP;
  if (uDis > 0.5 && abs(p.x - uIc.x) < uIc.z - 180.0 && abs(p.z - uIc.y) < uIc.z - 180.0) p.y -= 90.0;
  vP = p; vN = aN; vR = aR;
  gl_Position = uVP * vec4(p, 1.0);
}`;
const ARAZI_P = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in vec3 vR;
uniform vec3 uKam; uniform vec4 uHedef;
out vec4 o;
${GOK}
${ISIK}
void main() {
  vec3 n = normalize(vN);
  vec3 c = aydinlat(vR, n, vP);
  // Hedef: tarlaya serilmiş iniş haçı
  vec2 d = vP.xz - uHedef.xy;
  float r = length(d);
  if (uHedef.w > 0.5 && r < 70.0) {
    float halka = smoothstep(2.0, 0.0, abs(r - 55.0) - 3.0);
    vec2 q = abs(d);
    float hac = (q.x < 3.5 && q.y < 32.0) || (q.y < 3.5 && q.x < 32.0) ? 1.0 : 0.0;
    c = mix(c, vec3(1.0, 0.95, 0.9) * 1.1, hac);
    c = mix(c, vec3(0.92, 0.12, 0.10) * 1.2, halka);
  }
  o = vec4(sis(c, vP, uKam), 1.0);
}`;

const BACA_K = `#version 300 es
in vec2 aP; in vec2 aN; in float aA; in float aS;
in vec3 iP; in vec4 iB;
uniform mat4 uVP;
out vec3 vP; out vec3 vN; out float vS; out float vT;
void main() {
  float h = iB.x, r = iB.y, sap = iB.z;
  float rr, y;
  if (aS < 0.5) { rr = aP.x * r; y = aP.y * h; }
  else { float rs = r * max(sap, 0.001) * 0.95; rr = aP.x * rs; y = h - 0.15 * r + aP.y * rs * 0.85; }
  if (aS > 0.5 && sap < 0.01) { rr = 0.0; y = h; }
  float ca = cos(aA), sa = sin(aA);
  vec3 p = iP + vec3(ca * rr, y, sa * rr);
  vP = p; vS = aS; vT = iB.w;
  vN = normalize(vec3(ca * aN.x, aN.y, sa * aN.x));
  gl_Position = uVP * vec4(p, 1.0);
}`;
const BACA_P = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in float vS; in float vT;
uniform vec3 uKam;
out vec4 o;
${GOK}
${ISIK}
void main() {
  vec3 alb;
  if (vS > 0.5) alb = mix(vec3(0.27, 0.25, 0.24), vec3(0.36, 0.30, 0.26), vT);
  else {
    float b = vP.y / 13.0 + vT * 2.0;
    float f = smoothstep(0.55, 0.9, fract(b));
    vec3 a = mix(vec3(0.91, 0.85, 0.73), vec3(0.86, 0.71, 0.62), step(0.5, fract(floor(b) * 0.5)));
    alb = mix(a, vec3(0.83, 0.70, 0.52), f * 0.6);
    alb *= 0.96 + 0.04 * sin(vP.y * 3.1 + vT * 9.0);
  }
  o = vec4(sis(aydinlat(alb, normalize(vN), vP), vP, uKam), 1.0);
}`;

const ZARF_K = `#version 300 es
in vec2 aP; in vec2 aN; in float aA;
in vec3 iP; in vec3 iR1; in vec3 iR2; in vec3 iR3; in vec4 iD;
uniform mat4 uVP;
out vec3 vP; out vec3 vN; out vec2 vU; out vec3 vR1; out vec3 vR2; out vec3 vR3; out vec4 vD;
void main() {
  float ca = cos(aA + iD.w), sa = sin(aA + iD.w);
  vec3 p = iP + vec3(ca * aP.x * 13.5, 9.0 + aP.y * 29.0, sa * aP.x * 13.5);
  vP = p; vN = normalize(vec3(ca * aN.x, aN.y, sa * aN.x));
  vU = vec2(aA, aP.y); vR1 = iR1; vR2 = iR2; vR3 = iR3; vD = iD;
  gl_Position = uVP * vec4(p, 1.0);
}`;
const ZARF_P = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in vec2 vU; in vec3 vR1; in vec3 vR2; in vec3 vR3; in vec4 vD;
uniform vec3 uKam;
out vec4 o;
${GOK}
${ISIK}
void main() {
  float gore = vU.x / 6.2831853 * 24.0;
  float gi = floor(gore), gf = fract(gore);
  float y = vU.y;
  int desen = int(vD.x + 0.5);
  vec3 c;
  if (desen == 0) c = mod(gi, 2.0) < 1.0 ? vR1 : vR2;
  else if (desen == 1) c = y > 0.78 ? vR3 : (y > 0.42 ? (mod(gi, 2.0) < 1.0 ? vR1 : vR2) : vR3);
  else if (desen == 2) { float z = abs(fract(gore * 0.5 + y * 3.0) - 0.5); c = z < 0.17 ? vR3 : (mod(floor(y * 6.0), 2.0) < 1.0 ? vR1 : vR2); }
  else { c = mod(gi, 3.0) < 1.0 ? vR1 : (mod(gi, 3.0) < 2.0 ? vR2 : vR3); if (y > 0.52 && y < 0.62) c = vec3(0.95, 0.93, 0.88); }
  float dikis = smoothstep(0.035, 0.0, min(gf, 1.0 - gf)) + smoothstep(0.006, 0.0, abs(fract(y * 9.0) - 0.5) - 0.49);
  c *= 1.0 - 0.35 * clamp(dikis, 0.0, 1.0);
  vec3 n = normalize(vN);
  vec3 v = normalize(uKam - vP);
  vec3 renk = aydinlat(c, n, vP);
  // Kumaşın ardından gelen ışık (sabahın siluet parlaması) ve yakıcının içeriden yaktığı zarf
  float arka = pow(max(dot(-v, uGunes), 0.0), 3.0) * smoothstep(-0.03, 0.1, uGunes.y);
  renk += c * uGunesRenk * arka * 0.55 + c * 0.12;
  float ic = vD.y * (0.35 + 1.4 * pow(1.0 - y, 2.2));
  renk += c * vec3(1.0, 0.72, 0.42) * ic;
  o = vec4(sis(renk, vP, uKam), 1.0);
}`;

const NESNE_K = `#version 300 es
in vec3 aP; in vec3 aN;
in vec3 iP; in vec4 iD;
uniform mat4 uVP;
out vec3 vP; out vec3 vN;
void main() {
  float ca = cos(iD.w), sa = sin(iD.w);
  vec3 q = vec3(ca * aP.x - sa * aP.z, aP.y, sa * aP.x + ca * aP.z);
  vP = iP + q; vN = vec3(ca * aN.x - sa * aN.z, aN.y, sa * aN.x + ca * aN.z);
  gl_Position = uVP * vec4(vP, 1.0);
}`;
const NESNE_P = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN;
uniform vec3 uKam; uniform vec3 uRenk;
out vec4 o;
${GOK}
${ISIK}
void main() {
  vec3 n = length(vN) > 0.1 ? normalize(vN) : vec3(0.0, 1.0, 0.0);
  o = vec4(sis(aydinlat(uRenk, n, vP), vP, uKam), 1.0);
}`;

const ALEV_K = `#version 300 es
in vec3 iP; in vec4 iD;
uniform mat4 uVP; uniform float uOlc;
out float vI;
void main() {
  vec4 p = uVP * vec4(iP + vec3(0.0, 6.6, 0.0), 1.0);
  gl_Position = p;
  vI = iD.y;
  gl_PointSize = iD.y < 0.04 ? 0.0 : uOlc * 5.5 * iD.y / max(p.w, 1.0);
}`;
const ALEV_P = `#version 300 es
precision highp float;
in float vI;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  q.y = -q.y;
  float r = length(vec2(q.x * 1.6, q.y * 0.8 + 0.25));
  float a = smoothstep(1.0, 0.0, r);
  vec3 c = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.92, 0.7), smoothstep(0.55, 0.0, r));
  c = mix(c, vec3(0.45, 0.6, 1.0), smoothstep(0.25, 0.0, length(q - vec2(0.0, -0.55))));
  o = vec4(c * a * vI, 0.0);
}`;

const GOK_K = `#version 300 es
in vec2 k; out vec2 vK;
void main() { vK = k; gl_Position = vec4(k, 0.9999, 1.0); }`;
const GOK_P = `#version 300 es
precision highp float;
in vec2 vK;
uniform vec3 uKamI; uniform vec3 uKamS; uniform vec3 uKamY; uniform vec2 uTan; uniform float uKamZ;
out vec4 o;
${GOK}
float dag(float az, float merkez, float yuk, float gen, float tohum) {
  float d = abs(atan(sin(az - merkez), cos(az - merkez))) / gen;
  float h = yuk * pow(max(1.0 - d, 0.0), 1.7);
  h += yuk * 0.05 * sin(az * 90.0 + tohum) * (1.0 - d);
  return h;
}
void main() {
  vec3 d = normalize(uKamI + vK.x * uTan.x * uKamS + vK.y * uTan.y * uKamY);
  vec3 c = gok(d);
  float az = atan(d.x, -d.z);
  float el = asin(clamp(d.y, -1.0, 1.0)) + max(uKamZ - 1100.0, 0.0) * 0.000012;
  float erciyes = dag(az, 1.22, 0.046, 0.33, 1.0);
  float hasan = dag(az, 4.08, 0.026, 0.2, 4.0);
  float tepeler = 0.0022 + 0.0016 * abs(sin(az * 3.1 + 0.7) + 0.6 * sin(az * 7.3 + 2.1) + 0.35 * sin(az * 17.9 + 0.3) + 0.2 * sin(az * 41.0));
  float m = max(max(erciyes, hasan), tepeler);
  if (el < m && el > -0.02) {
    vec3 ufuk = gok(normalize(vec3(d.x, 0.02, d.z)));
    vec3 dc = mix(vec3(0.45, 0.42, 0.52), vec3(0.50, 0.56, 0.66), uGun);
    float kar = smoothstep(m * 0.72, m * 0.8, el) * step(0.02, m);
    dc = mix(dc, vec3(0.96, 0.88, 0.86) * (0.8 + 0.4 * uGun), kar * 0.85);
    c = mix(dc, ufuk, (m > 0.012 ? 0.5 : 0.72) - 0.2 * smoothstep(0.0, m, el));
  }
  float sg = dot(d, uGunes);
  c = mix(c, vec3(1.0, 0.93, 0.78) * 1.6, smoothstep(0.99982, 0.99992, sg) * step(-0.01, d.y));
  o = vec4(c, 1.0);
}`;

// ── Yardımcılar ──
export function perspektif(fy, asp, n, f) {
  const t = 1 / Math.tan(fy / 2);
  return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
}
export function bakis(goz, hedef) {
  let z = [goz[0] - hedef[0], goz[1] - hedef[1], goz[2] - hedef[2]];
  const lz = Math.hypot(...z); z = z.map((v) => v / lz);
  let x = [z[2], 0, -z[0]];   // yukarı (0,1,0) × z
  const lx = Math.hypot(...x) || 1; x = x.map((v) => v / lx);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const nok = (a) => a[0] * goz[0] + a[1] * goz[1] + a[2] * goz[2];
  return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -nok(x), -nok(y), -nok(z), 1]), S: x, Y: y, I: z.map((v) => -v) };
}
export function carp(a, b) {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
    o[i * 4 + j] = s;
  }
  return o;
}

function torna(profil, dilim) {
  // profil: [[r, y, nr, ny], …] → üçgen şeridi; açı ayrı nitelik
  const v = [], idx = [];
  for (let s = 0; s <= dilim; s++) {
    const a = s / dilim * Math.PI * 2;
    for (const [r, y, nr, ny] of profil) v.push(r, y, nr, ny, a);
  }
  const P = profil.length;
  for (let s = 0; s < dilim; s++) for (let i = 0; i < P - 1; i++) {
    const a = s * P + i, b = a + P;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { v: new Float32Array(v), i: new Uint16Array(idx) };
}

function profilNormal(noktalar) {
  return noktalar.map(([r, y], i) => {
    const a = noktalar[Math.max(0, i - 1)], b = noktalar[Math.min(noktalar.length - 1, i + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
    return [r, y, dy / l, -dr / l];
  });
}

/** Zarf: tepeden ağza doğal biçim (ters damla). */
function zarfProfili() {
  const p = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;                      // 0 tepe, 1 ağız
    const y = 1 - t;
    let r;
    if (t < 0.42) { const u = t / 0.42; r = Math.sin(u * Math.PI / 2) * (1 - 0.05 * (1 - u)); }
    else { const u = (t - 0.42) / 0.58; r = 1 - u * u * 0.62 - u * 0.2; }
    p.push([Math.max(0.17, r), y]);
  }
  p[0][0] = 0;
  return profilNormal(p);
}

export function kur(gl) {
  const derle = (tur, k) => {
    const s = gl.createShader(tur); gl.shaderSource(s, k); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = (k, p) => {
    const pr = gl.createProgram();
    gl.attachShader(pr, derle(gl.VERTEX_SHADER, k)); gl.attachShader(pr, derle(gl.FRAGMENT_SHADER, p));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    const U = new Proxy({}, { get: (o, ad) => (ad in o ? o[ad] : (o[ad] = gl.getUniformLocation(pr, ad))) });
    return { pr, U, a: (ad) => gl.getAttribLocation(pr, ad) };
  };
  const P = {
    gok: program(GOK_K, GOK_P), arazi: program(ARAZI_K, ARAZI_P), baca: program(BACA_K, BACA_P),
    zarf: program(ZARF_K, ZARF_P), nesne: program(NESNE_K, NESNE_P), alev: program(ALEV_K, ALEV_P),
  };

  // Gök üçgeni
  const gokVao = gl.createVertexArray(); gl.bindVertexArray(gokVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(P.gok.a('k')); gl.vertexAttribPointer(P.gok.a('k'), 2, gl.FLOAT, false, 0, 0);

  // Arazi halkaları
  const halka = () => {
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    const st = 36;
    for (const [ad, n, o] of [['aP', 3, 0], ['aN', 3, 12], ['aR', 3, 24]]) { const l = P.arazi.a(ad); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, o); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    return { vao, vb, ib, n: 0, merkez: null, yari: 0 };
  };
  const ic = halka(), dis = halka();

  // Peri bacası: gövde + başlık
  const govde = profilNormal([[1, 0], [0.95, 0.12], [0.84, 0.32], [0.68, 0.55], [0.5, 0.78], [0.36, 0.94], [0.3, 1.0], [0.0, 1.0]]);
  const sapka = profilNormal([[0, -0.05], [0.55, 0.0], [0.95, 0.18], [1.0, 0.32], [0.82, 0.62], [0.45, 0.88], [0, 1.0]]);
  const g1 = torna(govde, 10), g2 = torna(sapka, 8);
  const bacaV = [], bacaI = [];
  const ekle = (m, s) => { const ofs = bacaV.length / 6; for (let i = 0; i < m.v.length; i += 5) bacaV.push(m.v[i], m.v[i + 1], m.v[i + 2], m.v[i + 3], m.v[i + 4], s); for (const i of m.i) bacaI.push(i + ofs); };
  ekle(g1, 0); ekle(g2, 1);
  const bacaVao = gl.createVertexArray(); gl.bindVertexArray(bacaVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bacaV), gl.STATIC_DRAW);
  for (const [ad, n, o] of [['aP', 2, 0], ['aN', 2, 8], ['aA', 1, 16], ['aS', 1, 20]]) { const l = P.baca.a(ad); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 24, o); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(bacaI), gl.STATIC_DRAW);
  const bacaN = bacaI.length;
  const bacaOrnek = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bacaOrnek);
  for (const [ad, n, o] of [['iP', 3, 0], ['iB', 4, 12]]) { const l = P.baca.a(ad); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, o); gl.vertexAttribDivisor(l, 1); }
  let bacaSay = 0;

  // Balonlar: örnek verisi [x y z | r1 | r2 | r3 | desen ışık ölçek dönüş] = 16 float
  const balonOrnek = gl.createBuffer();
  const ornekBagla = (prog, adlar) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, balonOrnek);
    const yer = { iP: 0, iR1: 12, iR2: 24, iR3: 36, iD: 48 };
    for (const ad of adlar) { const l = prog.a(ad); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, ad === 'iD' ? 4 : 3, gl.FLOAT, false, 64, yer[ad]); gl.vertexAttribDivisor(l, 1); }
  };
  const zm = torna(zarfProfili(), 48);
  const zarfVao = gl.createVertexArray(); gl.bindVertexArray(zarfVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, zm.v, gl.STATIC_DRAW);
  for (const [ad, n, o] of [['aP', 2, 0], ['aN', 2, 8], ['aA', 1, 16]]) { const l = P.zarf.a(ad); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 20, o); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, zm.i, gl.STATIC_DRAW);
  ornekBagla(P.zarf, ['iP', 'iR1', 'iR2', 'iR3', 'iD']);

  // Sepet (kutu + yakıcı çerçevesi) ve halatlar
  const kutu = (x0, y0, z0, x1, y1, z1) => {
    const v = [], f = [[[1, 0, 0], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]], [[-1, 0, 0], [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]]],
      [[0, 1, 0], [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]]], [[0, -1, 0], [[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]]],
      [[0, 0, 1], [[x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]]], [[0, 0, -1], [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]]]];
    for (const [n, q] of f) for (const i of [0, 1, 2, 0, 2, 3]) v.push(...q[i], ...n);
    return v;
  };
  const sepetV = new Float32Array([...kutu(-2.3, 0, -1.3, 2.3, 1.25, 1.3), ...kutu(-0.7, 5.6, -0.5, 0.7, 6.4, 0.5)]);
  const halatV = [];
  for (const [x, z] of [[-2.2, -1.2], [2.2, -1.2], [2.2, 1.2], [-2.2, 1.2], [0, -1.25], [0, 1.25]]) {
    const a = Math.atan2(z, x);
    halatV.push(x, 1.25, z, 0, 0, 0, Math.cos(a) * 2.4, 9.0, Math.sin(a) * 2.4, 0, 0, 0);
  }
  const nesneVao = (veri) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW);
    for (const [ad, o] of [['aP', 0], ['aN', 12]]) { const l = P.nesne.a(ad); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, o); }
    ornekBagla(P.nesne, ['iP', 'iD']);
    return { vao, n: veri.length / 6 };
  };
  const sepet = nesneVao(sepetV), halat = nesneVao(new Float32Array(halatV));
  const alevVao = gl.createVertexArray(); gl.bindVertexArray(alevVao); ornekBagla(P.alev, ['iP', 'iD']);
  let balonSay = 0;

  gl.bindVertexArray(null);

  const ortak = (p, s) => {
    gl.uniformMatrix4fv(p.U.uVP, false, s.vp);
    gl.uniform3fv(p.U.uKam, s.kam);
    gl.uniform3fv(p.U.uGunes, s.gunes); gl.uniform1f(p.U.uGun, s.gun); gl.uniform1f(p.U.uSabah, s.sabah);
    gl.uniform3fv(p.U.uGunesRenk, s.gunesRenk);
    gl.uniform4fv(p.U.uKure, s.kure); gl.uniform1i(p.U.uKureN, s.kureN);
  };

  return {
    /** Arazi halkası yükle (veri: Float32Array 9'lu, indis: Uint32Array). */
    arazi(hangi, veri, indis, merkez, yari) {
      const h = hangi === 'ic' ? ic : dis;
      gl.bindVertexArray(h.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, h.vb); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, h.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indis, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      h.n = indis.length; h.merkez = merkez; h.yari = yari;
    },
    bacalar(veri, sayi) { gl.bindBuffer(gl.ARRAY_BUFFER, bacaOrnek); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.DYNAMIC_DRAW); bacaSay = sayi; },
    balonlar(veri, sayi) { gl.bindBuffer(gl.ARRAY_BUFFER, balonOrnek); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.DYNAMIC_DRAW); balonSay = sayi; },

    ciz(s) {
      gl.viewport(0, 0, s.w, s.h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);

      // Arazi
      gl.useProgram(P.arazi.pr); ortak(P.arazi, s);
      gl.uniform4fv(P.arazi.U.uHedef, s.hedef);
      if (ic.merkez) gl.uniform4f(P.arazi.U.uIc, ic.merkez[0], -ic.merkez[1], ic.yari, 0);
      gl.disable(gl.CULL_FACE);
      for (const h of [ic, dis]) {
        if (!h.n) continue;
        gl.uniform1f(P.arazi.U.uDis, h === dis && ic.n ? 1 : 0);
        gl.bindVertexArray(h.vao); gl.drawElements(gl.TRIANGLES, h.n, gl.UNSIGNED_INT, 0);
      }
      gl.enable(gl.CULL_FACE);

      // Peri bacaları
      if (bacaSay) {
        gl.useProgram(P.baca.pr); ortak(P.baca, s);
        gl.bindVertexArray(bacaVao); gl.drawElementsInstanced(gl.TRIANGLES, bacaN, gl.UNSIGNED_SHORT, 0, bacaSay);
      }

      // Balonlar
      if (balonSay) {
        gl.useProgram(P.zarf.pr); ortak(P.zarf, s);
        gl.disable(gl.CULL_FACE);
        gl.bindVertexArray(zarfVao); gl.drawElementsInstanced(gl.TRIANGLES, zm.i.length, gl.UNSIGNED_SHORT, 0, balonSay);
        gl.useProgram(P.nesne.pr); ortak(P.nesne, s);
        gl.uniform3f(P.nesne.U.uRenk, 0.55, 0.38, 0.22);
        gl.bindVertexArray(sepet.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, sepet.n, balonSay);
        gl.uniform3f(P.nesne.U.uRenk, 0.12, 0.11, 0.1);
        gl.bindVertexArray(halat.vao); gl.drawArraysInstanced(gl.LINES, 0, halat.n, balonSay);
        gl.enable(gl.CULL_FACE);
      }

      // Gök (derinlik en arkada)
      gl.useProgram(P.gok.pr); ortak(P.gok, s);
      gl.uniform3fv(P.gok.U.uKamI, s.I); gl.uniform3fv(P.gok.U.uKamS, s.S); gl.uniform3fv(P.gok.U.uKamY, s.Y);
      gl.uniform2f(P.gok.U.uTan, s.tanX, s.tanY); gl.uniform1f(P.gok.U.uKamZ, s.kam[1]);
      gl.depthMask(false);
      gl.bindVertexArray(gokVao); gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Alevler (toplamalı)
      if (balonSay) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(P.alev.pr); ortak(P.alev, s);
        gl.uniform1f(P.alev.U.uOlc, s.h * 1.2);
        gl.bindVertexArray(alevVao); gl.drawArraysInstanced(gl.POINTS, 0, 1, balonSay);
        gl.disable(gl.BLEND);
      }
      gl.depthMask(true);
      gl.bindVertexArray(null);
    },
  };
}
