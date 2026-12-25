// Çömlek: WebGL2 çizimi. Kil, çark başlığı ve çamur teknesi; kil profilinden döner yüzey (torna) ağı.
import { K, yukseklik } from './comlek.js';

const A = 72; // çevre bölmesi

const KOSE = `#version 300 es
in vec3 aP; in vec3 aN; in vec2 aUV; in float aM;
uniform mat4 uVP; uniform float uDon; uniform float uOlcek; uniform float uSarsinti;
out vec3 vP; out vec3 vN; out vec2 vUV; out float vM; out vec3 vYerel;
void main() {
  float c = cos(uDon), s = sin(uDon);
  vec3 p = aP; vec3 n = aN;
  if (aM < 2.5) p *= uOlcek;
  vYerel = p;
  mat2 r = mat2(c, -s, s, c);
  if (aM < 3.5) { p.xz = r * p.xz; n.xz = r * n.xz; }
  p.x += uSarsinti;
  vP = p; vN = n; vUV = aUV; vM = aM;
  gl_Position = uVP * vec4(p, 1.0);
}`;

const PARCA = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in vec2 vUV; in float vM; in vec3 vYerel;
uniform vec3 uGoz; uniform float uIslak, uKuru, uPis, uIsi, uYuk, uRaf;
uniform sampler2D uSir;
uniform vec4 uCatlak[8]; uniform int uCatlakN;
out vec4 renk;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gur(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec3 V = normalize(uGoz - vP);
  vec3 N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
  vec3 L = normalize(vec3(-0.55, 0.75, 0.55));
  vec3 alb; float parlak = 0.0, pur = 16.0, isima = 0.0;
  float aci = atan(vYerel.z, vYerel.x);
  if (vM > 3.5) {
    // çamur teknesi
    float r = length(vYerel.xz);
    alb = vec3(0.16, 0.15, 0.15) + 0.04 * gur(vec2(aci * 8.0, r));
    alb = mix(alb, vec3(0.32, 0.2, 0.15), smoothstep(0.55, 0.8, gur(vec2(aci * 3.0, vYerel.y * 0.6))) * 0.6);
    parlak = 0.15; pur = 30.0;
  } else if (vM > 2.5 && uRaf > 0.5) {
    // fırın rafı: ateş tuğlası, benekli
    float r = length(vYerel.xz);
    alb = vec3(0.62, 0.56, 0.5) * (0.85 + 0.15 * gur(vYerel.xz * 3.0)) * (0.92 + 0.08 * gur(vYerel.xz * 0.4));
    parlak = 0.03; pur = 8.0;
  } else if (vM > 2.5) {
    // çark başlığı: döküm alüminyum, çamur lekeli
    float r = length(vYerel.xz);
    alb = vec3(0.5, 0.5, 0.52) * (0.9 + 0.1 * sin(r * 9.0));
    float leke = smoothstep(0.45, 0.75, gur(vec2(aci * 5.0, r * 0.8)));
    alb = mix(alb, vec3(0.3, 0.17, 0.12), leke * 0.75 * (1.0 - uPis));
    parlak = mix(0.5, 0.25, leke); pur = 40.0;
  } else {
    vec3 yas = vec3(0.37, 0.2, 0.13), kuru = vec3(0.74, 0.56, 0.45), pismis = vec3(0.79, 0.39, 0.22);
    alb = mix(yas, kuru, uKuru);
    alb = mix(alb, pismis, uPis);
    // çark izleri: parmakların bıraktığı sarmal çizgiler
    float iz = sin(vYerel.y * 11.4 + aci * 0.6 + gur(vec2(aci * 2.0, vYerel.y * 0.7)) * 2.5);
    alb *= 1.0 - 0.07 * iz * (vM < 0.5 ? 1.0 : 0.6);
    // ıslak çamur (slip) lekeleri
    alb = mix(alb, alb * 1.18, uIslak * (1.0 - uKuru) * smoothstep(0.55, 0.9, gur(vec2(aci * 4.0, vYerel.y * 0.9))));
    // sır
    vec4 g = texture(uSir, vec2(vUV.x, vM > 0.5 && vM < 1.5 ? 0.75 : 0.25));
    float t = g.a * 4.0;
    if (uPis > 0.5 && t > 2.6) {
      // kalın sır erirken aşağı akar: damlalar
      float damla = gur(vec2(aci * 18.0, vYerel.y * 0.15 + uPis));
      t += (damla - 0.4) * (t - 2.6) * 2.0;
    }
    float kapla = smoothstep(0.08, 0.7, t);
    vec3 ham = mix(g.rgb, vec3(0.92, 0.9, 0.86), 0.6);
    vec3 cam = g.rgb * (0.82 + 0.18 * gur(vec2(aci * 6.0, vYerel.y * 2.0)));
    if (g.r > 0.8 && g.g < 0.7) cam = mix(alb, vec3(1.0, 0.8, 0.6), 0.25); // şeffaf: altındaki kil görünür, biraz ışır
    vec3 sir = mix(ham, cam, smoothstep(0.55, 1.0, uPis));
    alb = mix(alb, sir, kapla);
    parlak = mix(0.55 * uIslak * (1.0 - uKuru), 0.03, uPis);
    parlak = mix(parlak, mix(0.04, 0.9, smoothstep(0.6, 1.0, uPis)), kapla);
    pur = mix(18.0, 90.0, kapla * uPis);
    // çatlaklar
    for (int i = 0; i < 8; i++) {
      if (i >= uCatlakN) break;
      vec4 c = uCatlak[i];
      float d;
      if (c.w > 1.5) {
        // dipte S çatlağı (yalnız iç yüzde)
        if (vM < 0.5 || vYerel.y > c.x + 0.3) continue;
        vec2 q = vec2(cos(c.y) * vYerel.x + sin(c.y) * vYerel.z, -sin(c.y) * vYerel.x + cos(c.y) * vYerel.z);
        if (abs(q.y) > c.z) continue;
        d = abs(q.x - 0.5 * sin(q.y * 2.2)) ;
      } else {
        float r = length(vYerel.xz);
        float da = mod(aci - c.y + 3.14159, 6.28318) - 3.14159;
        float dy = c.w > 0.5 ? c.x - vYerel.y : vYerel.y - c.x;
        if (dy < -0.1 || dy > c.z) continue;
        d = abs(da * r + 0.18 * sin(vYerel.y * 9.0 + c.y * 5.0) + 0.06 * sin(vYerel.y * 31.0)) - 0.04 * (c.z - dy);
      }
      alb *= mix(0.12, 1.0, smoothstep(0.02, 0.1, d));
    }
  }
  // ışık
  float dif = max(dot(N, L), 0.0);
  vec3 H = normalize(L + V);
  float spek = pow(max(dot(N, H), 0.0), pur) * parlak;
  vec3 gok = mix(vec3(0.18, 0.13, 0.1), vec3(0.42, 0.4, 0.42), N.y * 0.5 + 0.5);
  vec3 c = alb * (gok * 0.75 + vec3(1.0, 0.92, 0.82) * dif * 0.95) + vec3(1.0, 0.95, 0.88) * spek;
  // kenar ışığı (pencereden)
  c += vec3(0.25, 0.3, 0.38) * pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.35;
  // fırın akkoru
  c += vec3(1.0, 0.36, 0.08) * uIsi * (vM < 2.5 ? 1.0 : 0.25);
  // aşırı yük uyarısı: zorlanan kil kızarır
  if (vM < 2.5) c = mix(c, c * vec3(1.25, 0.8, 0.75), uYuk);
  renk = vec4(pow(c, vec3(1.0 / 1.1)), 1.0);
}`;

export function cizimKur(tuval) {
  const gl = tuval.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const derle = (tur, kaynak) => {
    const s = gl.createShader(tur);
    gl.shaderSource(s, kaynak); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, derle(gl.VERTEX_SHADER, KOSE));
  gl.attachShader(prog, derle(gl.FRAGMENT_SHADER, PARCA));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const U = {};
  for (const ad of ['uVP', 'uDon', 'uOlcek', 'uSarsinti', 'uGoz', 'uIslak', 'uKuru', 'uPis', 'uIsi', 'uYuk', 'uRaf', 'uSir', 'uCatlak', 'uCatlakN']) U[ad] = gl.getUniformLocation(prog, ad);
  const KAT = 9; // aP3 aN3 aUV2 aM1
  const nitelik = (vao, buf) => {
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    let o = 0;
    for (const [ad, n] of [['aP', 3], ['aN', 3], ['aUV', 2], ['aM', 1]]) {
      const l = gl.getAttribLocation(prog, ad);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, KAT * 4, o * 4);
      o += n;
    }
  };

  // ── Kil ağı: dış yüz K halka, iç yüz K halka, ağız 3 halka ──
  const HALKA = 2 * K + 3;
  const kilVeri = new Float32Array(HALKA * (A + 1) * KAT);
  const kilBuf = gl.createBuffer();
  const kilVao = gl.createVertexArray();
  gl.bindBuffer(gl.ARRAY_BUFFER, kilBuf);
  gl.bufferData(gl.ARRAY_BUFFER, kilVeri.byteLength, gl.DYNAMIC_DRAW);
  nitelik(kilVao, kilBuf);
  const sirasi = [];
  const serit = (h0, h1) => {
    for (let j = 0; j < A; j++) {
      const a = h0 * (A + 1) + j, b = h1 * (A + 1) + j;
      sirasi.push(a, b, a + 1, a + 1, b, b + 1);
    }
  };
  for (let k = 0; k < K - 1; k++) serit(k, k + 1);                 // dış
  for (let k = 0; k < K - 1; k++) serit(K + k + 1, K + k);         // iç
  serit(K - 1, 2 * K); serit(2 * K, 2 * K + 1); serit(2 * K + 1, 2 * K + 2); // ağız: dış üst → tepe → iç üst
  const kilIdx = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, kilIdx);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(sirasi), gl.STATIC_DRAW);
  const kilN = sirasi.length;

  // ── Çark ve tekne (sabit) ──
  const sabit = [];
  const sabitIdx = [];
  const dondur = (profil, m) => {
    // profil: [[r, y, nr, ny], ...] dönel yüzey
    const bas = sabit.length / KAT;
    for (const [r, y, nr, ny] of profil) {
      for (let j = 0; j <= A; j++) {
        const t = (j / A) * Math.PI * 2;
        sabit.push(r * Math.cos(t), y, r * Math.sin(t), nr * Math.cos(t), ny, nr * Math.sin(t), 0, t, m);
      }
    }
    for (let i = 0; i < profil.length - 1; i++) {
      for (let j = 0; j < A; j++) {
        const a = bas + i * (A + 1) + j, b = a + A + 1;
        sabitIdx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  };
  dondur([[0, 0, 0, 1], [14.5, 0, 0, 1], [15, -0.4, 1, 0], [15, -2.2, 1, 0], [14.2, -2.6, 0, -1]], 3);
  const carkN = sabitIdx.length;
  dondur([[19, -7, 1, 0], [19, 1.5, 1, 0], [20, 2.4, 0, 1], [21, 1.5, 1, 0], [21, -7, 1, 0]], 4);
  dondur([[19, -6, 0, 1], [15, -6, 0, 1]], 4);
  const sabitVao = gl.createVertexArray();
  const sabitBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sabitBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sabit), gl.STATIC_DRAW);
  nitelik(sabitVao, sabitBuf);
  const sabitI = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sabitI);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(sabitIdx), gl.STATIC_DRAW);
  const sabitN = sabitIdx.length;

  // ── Sır dokusu: K×2 (alt sıra dış, üst sıra iç) ──
  const sirTex = gl.createTexture();
  const sirVeri = new Uint8Array(K * 2 * 4);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, sirTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, K, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, sirVeri);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U.uSir, 0);

  let sonSurum = -1;
  const COS = Float32Array.from({ length: A + 1 }, (_, j) => Math.cos((j / A) * Math.PI * 2));
  const SIN = Float32Array.from({ length: A + 1 }, (_, j) => Math.sin((j / A) * Math.PI * 2));

  function agYap(P) {
    let o = 0;
    const H = yukseklik(P);
    const ex = Math.cos(P.faz), ez = Math.sin(P.faz);
    const yaz = (x, y, z, nx, ny, nz, s, t, m) => {
      kilVeri[o++] = x; kilVeri[o++] = y; kilVeri[o++] = z;
      kilVeri[o++] = nx; kilVeri[o++] = ny; kilVeri[o++] = nz;
      kilVeri[o++] = s; kilVeri[o++] = t; kilVeri[o++] = m;
    };
    // dalgalı ağız (ortalanmamış kil) ya da kırık ağız (patlama: dişli kopuk kenar)
    const dalga = (j) => (P.patladi
      ? -P.u * 2.4 * Math.abs(Math.sin(j * 1.7 + P.faz) * Math.sin(j * 0.37 + 1.3))
      : P.u * Math.sin(2 * (j / A) * Math.PI * 2 + P.faz * 3));
    const agizEgri = (j, k) => (k >= K - 4 ? dalga(j % A) * ((k - (K - 5)) / 4) : 0);
    const halka = (k, ic) => {
      const r = ic ? Math.max(P.I[k], 0.001) : P.R[k];
      const k0 = Math.max(0, k - 1), k1 = Math.min(K - 1, k + 1);
      const ri0 = ic ? P.I[k0] : P.R[k0], ri1 = ic ? P.I[k1] : P.R[k1];
      let dr = ri1 - ri0, dyy = P.y[k1] - P.y[k0];
      const l = Math.hypot(dr, dyy) || 1; dr /= l; dyy /= l;
      const kay = P.e + P.a[k];
      const s = k / (K - 1);
      for (let j = 0; j <= A; j++) {
        const c = COS[j], sn = SIN[j];
        const nx = dyy * c, ny = -dr, nz = dyy * sn;
        yaz(r * c + kay * ex, P.y[k] + agizEgri(j, k), r * sn + kay * ez, ic ? -nx : nx, ic ? -ny : ny, ic ? -nz : nz, s, (j / A) * 6.2832, ic ? 1 : 0);
      }
    };
    for (let k = 0; k < K; k++) halka(k, false);
    for (let k = 0; k < K; k++) halka(k, true);
    // ağız: yuvarlatılmış tepe
    const ro = P.R[K - 1], ri = Math.max(P.I[K - 1], 0.001);
    const kay = P.e + P.a[K - 1];
    const et = ro - ri;
    for (const [r, dyTepe, nr] of [[ro, 0, 0.6], [(ro + ri) / 2, Math.min(0.25, et * 0.45), 0], [ri, 0, -0.6]]) {
      const ny = nr === 0 ? 1 : 0.8;
      for (let j = 0; j <= A; j++) {
        const c = COS[j], sn = SIN[j];
        yaz(r * c + kay * ex, H + dyTepe + agizEgri(j, K - 1), r * sn + kay * ez, nr * c, ny, nr * sn, 1, (j / A) * 6.2832, 2);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, kilBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, kilVeri);
    // sır dokusu
    for (let k = 0; k < K; k++) {
      for (const [dizi, sira] of [[P.dis, 0], [P.ic, 1]]) {
        const i = (sira * K + k) * 4;
        sirVeri[i] = Math.round(dizi[k * 4] * 255); sirVeri[i + 1] = Math.round(dizi[k * 4 + 1] * 255);
        sirVeri[i + 2] = Math.round(dizi[k * 4 + 2] * 255); sirVeri[i + 3] = Math.round(Math.min(4, dizi[k * 4 + 3]) / 4 * 255);
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, sirTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, K, 2, gl.RGBA, gl.UNSIGNED_BYTE, sirVeri);
  }

  // ── Kamera ──
  const kam = { hedefY: 5, uzak: 48, egim: 0.32, fov: 0.62 };
  let VP = new Float32Array(16);
  let goz = [0, 0, 0];
  function kameraHesapla(gen, yuk) {
    const asp = gen / yuk;
    const f = 1 / Math.tan(kam.fov / 2);
    const yakin = 1, uzak = 400;
    const Pm = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (uzak + yakin) / (yakin - uzak), -1, 0, 0, (2 * uzak * yakin) / (yakin - uzak), 0];
    goz = [0, kam.hedefY + Math.sin(kam.egim) * kam.uzak, Math.cos(kam.egim) * kam.uzak];
    const ileri = norm([0 - goz[0], kam.hedefY - goz[1], 0 - goz[2]]);
    const sag = norm(capraz(ileri, [0, 1, 0]));
    const yukari = capraz(sag, ileri);
    const Vm = [sag[0], yukari[0], -ileri[0], 0, sag[1], yukari[1], -ileri[1], 0, sag[2], yukari[2], -ileri[2], 0,
      -nokta(sag, goz), -nokta(yukari, goz), nokta(ileri, goz), 1];
    VP = carp(Pm, Vm);
    kam.sag = sag; kam.yukari = yukari; kam.ileri = ileri; kam.f = f; kam.asp = asp;
  }

  /** Ekran noktasını eksenden geçen, kameraya bakan düzleme (z = 0) indir: { r (işaretli x), y }. */
  function duzleme(nx, ny) {
    // nx, ny: -1..1 (NDC)
    const d = norm([
      kam.ileri[0] + (nx * kam.asp / kam.f) * kam.sag[0] + (ny / kam.f) * kam.yukari[0],
      kam.ileri[1] + (nx * kam.asp / kam.f) * kam.sag[1] + (ny / kam.f) * kam.yukari[1],
      kam.ileri[2] + (nx * kam.asp / kam.f) * kam.sag[2] + (ny / kam.f) * kam.yukari[2],
    ]);
    const t = -goz[2] / d[2];
    return { x: goz[0] + d[0] * t, y: goz[1] + d[1] * t };
  }
  /** Model noktasını ekran NDC'sine çevir. */
  function ekrana(x, y, z = 0) {
    const m = VP;
    const X = m[0] * x + m[4] * y + m[8] * z + m[12];
    const Y = m[1] * x + m[5] * y + m[9] * z + m[13];
    const W = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [X / W, Y / W];
  }

  function ciz(P, { don, isi = 0, yuk = 0, sarsinti = 0, raf = false }) {
    const g = tuval.width, y = tuval.height;
    gl.viewport(0, 0, g, y);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    if (P.surum !== sonSurum) { agYap(P); sonSurum = P.surum; }
    kameraHesapla(g, y);
    gl.uniformMatrix4fv(U.uVP, false, VP);
    gl.uniform3fv(U.uGoz, goz);
    gl.uniform1f(U.uDon, don);
    gl.uniform1f(U.uOlcek, P.olcek);
    gl.uniform1f(U.uSarsinti, sarsinti);
    gl.uniform1f(U.uIslak, P.W);
    gl.uniform1f(U.uKuru, P.kuru);
    gl.uniform1f(U.uPis, P.pis);
    gl.uniform1f(U.uIsi, isi);
    gl.uniform1f(U.uYuk, yuk);
    gl.uniform1f(U.uRaf, raf ? 1 : 0);
    const c = new Float32Array(32);
    const n = Math.min(8, P.catlak.length);
    for (let i = 0; i < n; i++) {
      const k = P.catlak[i];
      c.set([k.y * P.olcek, k.teta, k.boy, k.tur === 'dip' ? 2 : k.tur === 'agiz' ? 1 : 0], i * 4);
    }
    gl.uniform4fv(U.uCatlak, c);
    gl.uniform1i(U.uCatlakN, n);
    gl.bindVertexArray(sabitVao);
    gl.drawElements(gl.TRIANGLES, raf ? carkN : sabitN, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(kilVao);
    gl.drawElements(gl.TRIANGLES, kilN, gl.UNSIGNED_INT, 0);
  }

  return { ciz, kam, duzleme, ekrana, yenile: () => { sonSurum = -1; } };
}

const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function carp(a, b) {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
    o[i * 4 + j] = s;
  }
  return o;
}
