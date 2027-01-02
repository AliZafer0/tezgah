import { tablo, tayf, tepe, KALINLIK, DALGALAR, dalgaRengi } from './sedef.js';
import { maske, parcaTablosu, DESEN_ADLARI, EN, BOY } from './desen.js';

const $ = (id) => document.getElementById(id);
const tuval = $('pano');
const gl = tuval.getContext('webgl', { antialias: true, preserveDrawingBuffer: false });
const durumEl = $('durum');

// ---------- ayarlar ----------
const SEDEFLER = {
  inci: { ad: 'İnci sedefi', kalin: 470, yayil: 0.18, egim: 0.28 },
  denizkulagi: { ad: 'Deniz kulağı', kalin: 380, yayil: 0.55, egim: 0.45 },
};
const ayar = { desen: 'yildiz', sedef: 'inci', kalin: 470, yayil: 0.18, egim: 0.28 };
const panoEn = 1.6;
const panoBoy = panoEn * (BOY / EN);
const gorus = { rx: -0.22, ry: 0.3 };       // pano eğimi (radyan): x ekseni çevresinde, y ekseni çevresinde
const lamba = [0.55, 0.65, 1.1];            // dünya koordinatı
const kamera = [0, 0, 2.6];
const parcalar = parcaTablosu();
let maskeTuval = null;

if (!gl) {
  durumEl.textContent = 'Bu tarayıcı WebGL desteklemiyor; sedef çizilemiyor.';
  // WebGL yoksa sahne kurulamaz: yedek mesaj görünür kalır, çalışmayan denetimler kapatılır ve modül burada
  // bekler. (Önceden hata fırlatılıyordu; konsolda yakalanmamış hata kalıyor, denetimler etkin görünüyordu.)
  for (const e of document.querySelectorAll('button, input, select, textarea')) e.disabled = true;
  await new Promise(() => {});
}

// ---------- gölgelendirici ----------
const KOSE = `
attribute vec2 aKose;
uniform mat3 uDon;
uniform mat4 uIz;
uniform vec2 uBoyut;
varying vec2 vUv;
varying vec3 vKonum;
void main() {
  vec3 yerel = vec3(aKose * uBoyut * 0.5, 0.0);
  vec3 dunya = uDon * yerel;
  vKonum = dunya;
  vUv = vec2(aKose.x * 0.5 + 0.5, 0.5 - aKose.y * 0.5);
  gl_Position = uIz * vec4(dunya, 1.0);
}`;

const PARCA = `
precision highp float;
varying vec2 vUv;
varying vec3 vKonum;
uniform sampler2D uMaske, uTablo, uParca;
uniform vec3 uKamera, uLamba, uN, uTx, uTy;
uniform float uKalin, uYayil, uEgim;

float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gurultu(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
vec3 tablo(float cosA, float t) {
  vec4 c = texture2D(uTablo, vec2(clamp((cosA - 0.04) / 0.96, 0.0, 1.0), clamp(t, 0.0, 1.0)));
  vec3 v = c.rgb * c.rgb; // kare kökle kodlanmıştı
  // çok sayıda tabletin kalınlık dağınıklığı rengi bir miktar beyaza çeker: sedefin pastel, sütlü parıltısı
  return mix(v, vec3(dot(v, vec3(0.3, 0.55, 0.15))), 0.3);
}
// oda: üstte serin pencere ışığı, altta sıcak loş zemin
vec3 ortam(vec3 r) {
  float y = r.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.10, 0.07, 0.05), vec3(0.55, 0.62, 0.75), smoothstep(0.35, 0.9, y));
  c += vec3(1.2, 1.15, 1.05) * smoothstep(0.93, 0.99, dot(r, normalize(vec3(-0.5, 0.75, 0.45))));
  return c;
}
void main() {
  vec4 m = texture2D(uMaske, vUv);
  vec3 V = normalize(uKamera - vKonum);
  vec3 L = normalize(uLamba - vKonum);
  float uzak = length(uLamba - vKonum);
  vec3 isik = vec3(1.0, 0.93, 0.82) * 2.2 / (0.4 + uzak * uzak);
  vec3 renk;
  if (m.r > 0.5) {
    // sedef: parçanın kendi eğimi + tabletlerin dalgalı yüzeyi
    vec4 p = texture2D(uParca, vec2((floor(m.g * 255.0 + 0.5) + 0.5) / 256.0, 0.5));
    vec2 dalga = vec2(gurultu(vUv * vec2(90.0, 70.0)), gurultu(vUv * vec2(70.0, 90.0) + 7.0)) - 0.5;
    vec2 e = (p.xy - 0.5) * uEgim + dalga * 0.12;
    vec3 n = normalize(uN + uTx * e.x + uTy * e.y);
    float t = uKalin + (p.z - 0.5) * uYayil + (gurultu(vUv * 14.0 + p.xy * 9.0) - 0.5) * uYayil * 0.7;
    vec3 H = normalize(L + V);
    // aynasal yansımada geliş açısı, ışığı bakışa yansıtan yüzeyciğe göre: cos = L·H
    vec3 lambaRenk = tablo(dot(L, H), t) * isik * pow(max(dot(n, H), 0.0), 40.0) * 9.0;
    vec3 R = reflect(-V, n);
    vec3 ortamRenk = tablo(max(dot(n, V), 0.05), t) * ortam(R) * 2.6;
    // tabletlerden geçip dağılan ışık: sedefin sütlü beyazı
    vec3 sut = vec3(0.86, 0.84, 0.80) * (0.16 + 0.32 * max(dot(n, L), 0.0) * isik);
    renk = lambaRenk + ortamRenk + sut;
  } else if (m.b > 0.5) {
    // abanoz fitil
    vec3 H = normalize(L + V);
    renk = vec3(0.025, 0.018, 0.014) * (0.3 + max(dot(uN, L), 0.0) * isik) + isik * 0.25 * pow(max(dot(uN, H), 0.0), 60.0);
  } else {
    // ceviz: damar ve vernik
    float d = gurultu(vec2(vUv.x * 3.0, vUv.y * 40.0 + gurultu(vUv * 4.0) * 6.0));
    vec3 ceviz = mix(vec3(0.16, 0.08, 0.035), vec3(0.32, 0.17, 0.08), d);
    ceviz *= 0.85 + 0.3 * gurultu(vUv * vec2(400.0, 20.0));
    vec3 H = normalize(L + V);
    vec3 R = reflect(-V, uN);
    renk = ceviz * (0.18 + max(dot(uN, L), 0.0) * isik)
      + isik * 0.18 * pow(max(dot(uN, H), 0.0), 80.0) + ortam(R) * 0.04;
  }
  renk = renk / (1.0 + renk);                   // ton eşleme
  gl_FragColor = vec4(pow(renk, vec3(1.0 / 2.2)), 1.0);
}`;

function derle(tur, kaynak) {
  const s = gl.createShader(tur);
  gl.shaderSource(s, kaynak);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, derle(gl.VERTEX_SHADER, KOSE));
gl.attachShader(prog, derle(gl.FRAGMENT_SHADER, PARCA));
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const U = {};
for (const ad of ['uDon', 'uIz', 'uBoyut', 'uMaske', 'uTablo', 'uParca', 'uKamera', 'uLamba', 'uN', 'uTx', 'uTy', 'uKalin', 'uYayil', 'uEgim']) U[ad] = gl.getUniformLocation(prog, ad);

const tampon = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const aKose = gl.getAttribLocation(prog, 'aKose');
gl.enableVertexAttribArray(aKose);
gl.vertexAttribPointer(aKose, 2, gl.FLOAT, false, 0, 0);

function doku(birim, yakin) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + birim);
  gl.bindTexture(gl.TEXTURE_2D, t);
  const f = yakin ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
const maskeDoku = doku(0, true);
const tabloDoku = doku(1, false);
const parcaDoku = doku(2, true);
gl.uniform1i(U.uMaske, 0);
gl.uniform1i(U.uTablo, 1);
gl.uniform1i(U.uParca, 2);

// arama tablosu (fizik): bir kez
const TABLO = 80;
gl.activeTexture(gl.TEXTURE1);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TABLO, TABLO, 0, gl.RGBA, gl.UNSIGNED_BYTE, tablo(TABLO, 8));
// parça tablosu
const pv = new Uint8Array(256 * 4);
parcalar.forEach(([a, b, c], i) => pv.set([(a + 0.5) * 255, (b + 0.5) * 255, (c + 0.5) * 255, 255].map(Math.round), i * 4));
gl.activeTexture(gl.TEXTURE2);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, pv);

function deseniYukle() {
  const { tuval: mt, parca } = maske(ayar.desen, maskeTuval ?? undefined);
  maskeTuval = mt;
  gl.activeTexture(gl.TEXTURE0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mt);
  $('parca-sayi').textContent = parca;
}

// ---------- geometri ----------
function donme() {
  // önce y çevresinde, sonra x çevresinde; sütun sıralı mat3
  const [cx, sx, cy, sy] = [Math.cos(gorus.rx), Math.sin(gorus.rx), Math.cos(gorus.ry), Math.sin(gorus.ry)];
  // Rx * Ry
  return [
    cy, sx * sy, -cx * sy,
    0, cx, sx,
    sy, -sx * cy, cx * cy,
  ];
}
const sutun = (m, k) => [m[k * 3], m[k * 3 + 1], m[k * 3 + 2]];
function izdusum() {
  const en = tuval.width / tuval.height;
  const f = 1 / Math.tan((36 * Math.PI) / 360);
  // panonun sığması için kamerayı yaklaştır/uzaklaştır
  const sig = Math.max(panoEn / en, panoBoy) * 0.5 * 1.25;
  kamera[2] = sig * f;
  const n = 0.1;
  const u = 20;
  const z = kamera[2];
  // perspektif * görünüş (kamera z ekseninde, orijine bakar)
  return [
    f / en, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (u + n) / (n - u), -1,
    0, 0, ((2 * u * n) / (n - u)) - z * ((u + n) / (n - u)), z,
  ];
}

let bekliyor = false;
function ciz() {
  if (bekliyor) return;
  bekliyor = true;
  requestAnimationFrame(() => {
    bekliyor = false;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const w = Math.round(tuval.clientWidth * dpr);
    const hh = Math.round(tuval.clientHeight * dpr);
    if (tuval.width !== w || tuval.height !== hh) { tuval.width = w; tuval.height = hh; }
    gl.viewport(0, 0, w, hh);
    gl.clearColor(0.05, 0.035, 0.03, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const D = donme();
    gl.uniformMatrix3fv(U.uDon, false, D);
    gl.uniformMatrix4fv(U.uIz, false, izdusum());
    gl.uniform2f(U.uBoyut, panoEn, panoBoy);
    gl.uniform3fv(U.uKamera, kamera);
    gl.uniform3fv(U.uLamba, lamba);
    gl.uniform3fv(U.uTx, sutun(D, 0));
    gl.uniform3fv(U.uTy, sutun(D, 1).map((v) => -v)); // doku v aşağı doğru artar
    gl.uniform3fv(U.uN, sutun(D, 2));
    gl.uniform1f(U.uKalin, (ayar.kalin - KALINLIK[0]) / (KALINLIK[1] - KALINLIK[0]));
    gl.uniform1f(U.uYayil, ayar.yayil);
    gl.uniform1f(U.uEgim, ayar.egim);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    tayfCiz();
  });
}

// ---------- imleç altındaki parçanın tayfı ----------
let imlecUv = null;
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

/** Ekran noktasından panoya ışın: panodaki (u, v) ve dünya konumu ya da null. */
function panoNoktasi(x, y) {
  const r = tuval.getBoundingClientRect();
  const nx = ((x - r.left) / r.width) * 2 - 1;
  const ny = 1 - ((y - r.top) / r.height) * 2;
  const en = r.width / r.height;
  const f = 1 / Math.tan((36 * Math.PI) / 360);
  const yon = norm([nx * en / f, ny / f, -1]);
  const D = donme();
  const n = sutun(D, 2);
  const t = -dot(kamera, n) / dot(yon, n);
  if (!(t > 0)) return null;
  const p = kamera.map((v, i) => v + yon[i] * t);
  const lx = dot(p, sutun(D, 0));
  const ly = dot(p, sutun(D, 1));
  const u = lx / panoEn + 0.5;
  const v = 0.5 - ly / panoBoy;
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;
  return { u, v, p };
}

const tayfTuval = $('tayf');
const tg = tayfTuval.getContext('2d');
function tayfCiz() {
  const W = tayfTuval.width;
  const H = tayfTuval.height;
  tg.clearRect(0, 0, W, H);
  const uv = imlecUv ?? { u: 0.5, v: 0.5, p: [0, 0, 0] };
  let bilgi = '';
  let id = 0;
  if (maskeTuval) {
    const px = maskeTuval.getContext('2d').getImageData(Math.min(EN - 1, Math.floor(uv.u * EN)), Math.min(BOY - 1, Math.floor(uv.v * BOY)), 1, 1).data;
    if (px[0] > 127) id = px[1];
  }
  if (!id) {
    tg.fillStyle = '#9d8a76';
    tg.font = '12px ui-sans-serif, system-ui, sans-serif';
    tg.fillText('İmleci bir sedef parçasının üstüne getir.', 10, H / 2);
    $('tayf-bilgi').textContent = '';
    return;
  }
  const [ex, ey, ek] = parcalar[id];
  const D = donme();
  const n = norm(sutun(D, 2).map((v, i) => v + sutun(D, 0)[i] * ex * ayar.egim - sutun(D, 1)[i] * ey * ayar.egim));
  const V = norm(sub(kamera, uv.p));
  const L = norm(sub(lamba, uv.p));
  const H2 = norm(L.map((v, i) => v + V[i]));
  const cos = Math.max(0.05, dot(L, H2));
  // gölgelendiricideki gibi: tablo aralığına sıkıştırılmış kalınlık
  const kalin = Math.max(KALINLIK[0], Math.min(KALINLIK[1], ayar.kalin + ek * ayar.yayil * (KALINLIK[1] - KALINLIK[0])));
  const R = tayf(cos, kalin, 8);
  const max = Math.max(0.5, ...R);
  // tayf şeridi
  const adim = W / (DALGALAR.length - 1);
  tg.beginPath();
  tg.moveTo(0, H);
  R.forEach((r, i) => tg.lineTo(i * adim, H - 6 - (r / max) * (H - 14)));
  tg.lineTo(W, H);
  tg.closePath();
  const gr = tg.createLinearGradient(0, 0, W, 0);
  DALGALAR.forEach((l, i) => { const [r, g, b] = dalgaRengi(l); gr.addColorStop(i / (DALGALAR.length - 1), `rgb(${r},${g},${b})`); });
  tg.fillStyle = gr;
  tg.globalAlpha = 0.85;
  tg.fill();
  tg.globalAlpha = 1;
  tg.strokeStyle = '#f4ead8';
  tg.lineWidth = 1.2;
  tg.stroke();
  const aci = Math.round((Math.acos(cos) * 180) / Math.PI);
  bilgi = `Parça ${id} · geliş açısı ${aci}° · tablet ${Math.round(kalin)} nm · en parlak ${tepe(R)} nm`;
  $('tayf-bilgi').textContent = bilgi;
}

// ---------- etkileşim ----------
let surukle = null;
let isikKipi = false;
const SINIR = 0.7;
const sinirla = (v) => Math.max(-SINIR, Math.min(SINIR, v));

tuval.addEventListener('pointerdown', (e) => {
  tuval.setPointerCapture(e.pointerId);
  surukle = { x: e.clientX, y: e.clientY, rx: gorus.rx, ry: gorus.ry, isik: isikKipi || e.shiftKey };
  if (surukle.isik) lambayiTasi(e);
});
tuval.addEventListener('pointermove', (e) => {
  if (surukle) {
    if (surukle.isik) lambayiTasi(e);
    else {
      const r = tuval.getBoundingClientRect();
      gorus.ry = sinirla(surukle.ry + ((e.clientX - surukle.x) / r.width) * 2.2);
      gorus.rx = sinirla(surukle.rx + ((e.clientY - surukle.y) / r.height) * 2.2);
    }
  }
  imlecUv = panoNoktasi(e.clientX, e.clientY);
  ciz();
});
const birak = () => { surukle = null; };
tuval.addEventListener('pointerup', birak);
tuval.addEventListener('pointercancel', birak);
tuval.addEventListener('pointerleave', () => { if (!surukle) { imlecUv = null; ciz(); } });

function lambayiTasi(e) {
  const r = tuval.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 2 - 1;
  const y = 1 - ((e.clientY - r.top) / r.height) * 2;
  lamba[0] = x * 1.2;
  lamba[1] = y * 0.9;
}

tuval.addEventListener('keydown', (e) => {
  const adim = 0.05;
  const k = e.key;
  if (!k.startsWith('Arrow')) return;
  e.preventDefault();
  if (e.shiftKey) {
    if (k === 'ArrowLeft') lamba[0] -= 0.1;
    if (k === 'ArrowRight') lamba[0] += 0.1;
    if (k === 'ArrowUp') lamba[1] += 0.1;
    if (k === 'ArrowDown') lamba[1] -= 0.1;
  } else {
    if (k === 'ArrowLeft') gorus.ry = sinirla(gorus.ry - adim);
    if (k === 'ArrowRight') gorus.ry = sinirla(gorus.ry + adim);
    if (k === 'ArrowUp') gorus.rx = sinirla(gorus.rx - adim);
    if (k === 'ArrowDown') gorus.rx = sinirla(gorus.rx + adim);
  }
  durumEl.textContent = `Eğim ${Math.round((gorus.rx * 180) / Math.PI)}°, ${Math.round((gorus.ry * 180) / Math.PI)}°`;
  ciz();
});

// telefonu eğmek panoyu eğer (izin isteyen tarayıcılarda düğmeyle)
const egDugme = $('telefon');
async function egimAc() {
  try {
    if (typeof DeviceOrientationEvent?.requestPermission === 'function') {
      const izin = await DeviceOrientationEvent.requestPermission();
      if (izin !== 'granted') { durumEl.textContent = 'Eğim izni verilmedi.'; return; }
    }
    addEventListener('deviceorientation', (e) => {
      if (e.beta == null) return;
      gorus.rx = sinirla(((e.beta - 45) * Math.PI) / 180);
      gorus.ry = sinirla((e.gamma * Math.PI) / 180);
      ciz();
    });
    egDugme.setAttribute('aria-pressed', 'true');
    durumEl.textContent = 'Telefonu eğdikçe pano da eğiliyor.';
  } catch {
    durumEl.textContent = 'Bu cihazda eğim algılayıcı kullanılamıyor.';
  }
}
if ('DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches) egDugme.hidden = false;
egDugme.addEventListener('click', egimAc);

$('isik').addEventListener('click', (e) => {
  isikKipi = !isikKipi;
  e.currentTarget.setAttribute('aria-pressed', String(isikKipi));
  durumEl.textContent = isikKipi ? 'Sürükleyince lamba taşınır.' : 'Sürükleyince pano eğilir.';
});
$('sifirla').addEventListener('click', () => {
  gorus.rx = -0.22; gorus.ry = 0.3;
  lamba[0] = 0.55; lamba[1] = 0.65;
  ciz();
});

const desenSec = $('desen');
for (const [k, v] of Object.entries(DESEN_ADLARI)) desenSec.add(new Option(v, k));
desenSec.addEventListener('change', () => { ayar.desen = desenSec.value; deseniYukle(); ciz(); });

const sedefSec = $('sedef');
for (const [k, v] of Object.entries(SEDEFLER)) sedefSec.add(new Option(v.ad, k));
sedefSec.addEventListener('change', () => {
  const s = SEDEFLER[sedefSec.value];
  Object.assign(ayar, { sedef: sedefSec.value, kalin: s.kalin, yayil: s.yayil, egim: s.egim });
  kaydiraclariYaz();
  ciz();
});

const kaydiraclar = {
  kalin: [(v) => `${v} nm`, (v) => v],
  yayil: [(v) => `%${Math.round(v * 100)}`, (v) => v],
  egim: [(v) => `${Math.round((Math.atan(v * 0.5) * 180) / Math.PI)}°`, (v) => v],
};
for (const [ad, [yaz]] of Object.entries(kaydiraclar)) {
  const el = $(ad);
  el.addEventListener('input', () => { ayar[ad] = Number(el.value); $(`${ad}-o`).textContent = yaz(ayar[ad]); ciz(); });
}
function kaydiraclariYaz() {
  for (const [ad, [yaz]] of Object.entries(kaydiraclar)) { $(ad).value = ayar[ad]; $(`${ad}-o`).textContent = yaz(ayar[ad]); }
}

new ResizeObserver(ciz).observe(tuval);
kaydiraclariYaz();
deseniYukle();
ciz();
