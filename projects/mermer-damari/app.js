// Mermer Damarı: Gray–Scott tepkime–yayınımı GPU'da (WebGL2, iki RGBA16F doku arasında ping-pong).
import { DA, DB, DESENLER, baslangic, akisAlani, tasZemini, akisKatsayilari, adresYaz, adresOku } from './gs.js';
import { VERT, ADIM, GORUNTU } from './shaders.js';

const $ = (s) => document.querySelector(s);
const cv = $('#tas');
const azalt = matchMedia('(prefers-reduced-motion: reduce)');
const say = (m) => { $('#status').textContent = m; };

const S = { ...adresOku(location.hash, { desen: 'beyaz', tohum: (Math.random() * 1e9) >>> 0 }), hiz: 14, firca: 1, dur: false };

// ── WebGL2 ──
const gl = cv.getContext('webgl2', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
if (!gl || !gl.getExtension('EXT_color_buffer_float')) {
  $('#nogl').hidden = false;
  say('Bu tarayıcıda WebGL2 kayan noktalı çizim yok.');
  // WebGL yoksa sahne kurulamaz: yedek mesaj görünür kalır, çalışmayan denetimler kapatılır ve modül burada
  // bekler. (Önceden hata fırlatılıyordu; konsolda yakalanmamış hata kalıyor, denetimler etkin görünüyordu.)
  for (const e of document.querySelectorAll('button, input, select, textarea')) e.disabled = true;
  await new Promise(() => {});
}
function program(fs) {
  const derle = (tur, kaynak) => {
    const s = gl.createShader(tur); gl.shaderSource(s, kaynak); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, derle(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, derle(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const ad = gl.getActiveUniform(p, i).name; u[ad] = gl.getUniformLocation(p, ad); }
  return { p, u };
}
const adim = program(ADIM), goruntu = program(GORUNTU);
const vb = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, vb);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

// Izgara: ekranın üçte biri çözünürlükte (bir hücre ≈ 3 CSS pikseli); desen ölçeği cihazdan bağımsız kalır
let W = 0, H = 0, dokular = [], cerceveler = [], yonDokusu = null, zeminDokusu = null, sira = 0, adimSayisi = 0;
function doku(ic, bicim, tur, w, h, veri) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, ic, w, h, 0, bicim, tur, veri);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return t;
}
function yonYukle() {
  if (yonDokusu) gl.deleteTexture(yonDokusu);
  yonDokusu = doku(gl.RG16F, gl.RG, gl.FLOAT, W, H, akisAlani(W, H, S.yon, S.tohum));
}
function kur() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  W = Math.max(64, Math.round(innerWidth / 3)); H = Math.max(64, Math.round(innerHeight / 3));
  dokular.forEach((t) => gl.deleteTexture(t)); cerceveler.forEach((f) => gl.deleteFramebuffer(f));
  const ilk = baslangic(W, H, S.tohum, S.desen);
  dokular = [0, 1].map(() => doku(gl.RGBA16F, gl.RGBA, gl.FLOAT, W, H, ilk));
  cerceveler = dokular.map((t) => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  yonYukle();
  if (zeminDokusu) gl.deleteTexture(zeminDokusu);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  zeminDokusu = doku(gl.RG8, gl.RG, gl.UNSIGNED_BYTE, W, H, tasZemini(W, H, S.tohum));
  sira = 0; adimSayisi = 0; kirli = true;
}

// ── Benzetim ve çizim ──
let firca = null; // { x, y } uv; bir sonraki adımda uygulanır
let kirli = true; // yeniden çizim gerekiyor mu (durgunken boşuna çizme)
function ilerlet(n) {
  const { p, u } = adim;
  gl.useProgram(p);
  gl.viewport(0, 0, W, H);
  gl.uniform2f(u.hucre, 1 / W, 1 / H);
  gl.uniform2f(u.en, W, H);
  gl.uniform1f(u.F, S.f); gl.uniform1f(u.K, S.k);
  gl.uniform1f(u.Da, DA); gl.uniform1f(u.Db, DB);
  gl.uniform2f(u.akis, ...akisKatsayilari(S.akis));
  gl.uniform1i(u.durum, 0); gl.uniform1i(u.yonler, 1);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, yonDokusu);
  gl.activeTexture(gl.TEXTURE0);
  for (let i = 0; i < n; i++) {
    if (firca && i === 0) gl.uniform4f(u.firca, firca.x, firca.y, firca.r, S.firca);
    else if (i === 1 || (!firca && i === 0)) gl.uniform4f(u.firca, 0, 0, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, dokular[sira]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cerceveler[1 - sira]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    sira = 1 - sira;
  }
  firca = null;
  adimSayisi += n; kirli = true;
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function ciz() {
  const { p, u } = goruntu;
  const D = DESENLER[S.desen];
  gl.useProgram(p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, cv.width, cv.height);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, zeminDokusu);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dokular[sira]);
  gl.uniform1i(u.durum, 0); gl.uniform1i(u.zemin, 1);
  gl.uniform2f(u.hucre, 1 / W, 1 / H);
  gl.uniform2f(u.en, W, H);
  gl.uniform3f(u.acik, ...hex(D.renk[0])); gl.uniform3f(u.koyu, ...hex(D.renk[1])); gl.uniform3f(u.damar, ...hex(D.renk[2]));
  gl.uniform1f(u.bant, D.kip === 'bant' ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ── Arayüz ──
const ui = {
  f: $('#f'), k: $('#k'), akis: $('#akis'), yon: $('#yon'), hiz: $('#hiz'),
  dur: $('#dur'), yeni: $('#yeni'), indir: $('#indir'), adim: $('#adim'),
};
const desenDugmeleri = Object.entries(DESENLER).map(([anahtar, D], i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.desen = anahtar; b.title = `${D.ad} (${i + 1})`;
  b.innerHTML = `<i style="background:linear-gradient(135deg, ${D.renk[0]} 50%, ${D.renk[2]} 50%)"></i><span>${D.ad}</span>`;
  b.addEventListener('click', () => desenSec(anahtar));
  $('.desenler').appendChild(b);
  return b;
});
function arayuz() {
  desenDugmeleri.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.desen === S.desen)));
  ui.f.value = Math.round(S.f * 1e4); $('#f-o').textContent = S.f.toFixed(4).replace('.', ',');
  ui.k.value = Math.round(S.k * 1e4); $('#k-o').textContent = S.k.toFixed(4).replace('.', ',');
  ui.akis.value = S.akis; $('#akis-o').textContent = S.akis ? `%${Math.round(S.akis)}` : 'yok';
  ui.yon.value = S.yon; $('#yon-o').textContent = `${Math.round(S.yon)}°`;
  ui.hiz.value = S.hiz; $('#hiz-o').textContent = `${S.hiz} adım/kare`;
  ui.dur.setAttribute('aria-pressed', String(S.dur)); ui.dur.textContent = S.dur ? 'Sürdür' : 'Duraklat';
  document.querySelectorAll('[data-firca]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.firca) === S.firca)));
  kirli = true;
  const adres = adresYaz(S);
  if (location.hash !== adres) history.replaceState(null, '', adres);
}
function desenSec(anahtar) {
  const D = DESENLER[anahtar];
  Object.assign(S, { desen: anahtar, f: D.f, k: D.k, akis: D.akis, yon: D.yon, tohum: (Math.random() * 1e9) >>> 0 });
  kur(); arayuz(); onBuyut();
  say(`${D.ad}: F ${D.f.toFixed(4).replace('.', ',')}, k ${D.k.toFixed(4).replace('.', ',')}. Desen büyüyor.`);
}
function yeniden() {
  S.tohum = (Math.random() * 1e9) >>> 0;
  kur(); arayuz(); onBuyut();
  say('Yeni tohumlar ekildi.');
}
function durdur(d = !S.dur) { S.dur = d; arayuz(); say(d ? 'Duraklatıldı.' : 'Sürüyor.'); }

ui.f.addEventListener('input', () => { S.f = ui.f.value / 1e4; arayuz(); });
ui.k.addEventListener('input', () => { S.k = ui.k.value / 1e4; arayuz(); });
ui.akis.addEventListener('input', () => { S.akis = Number(ui.akis.value); arayuz(); });
ui.yon.addEventListener('input', () => { S.yon = Number(ui.yon.value); arayuz(); });
ui.yon.addEventListener('change', () => { yonYukle(); });
ui.hiz.addEventListener('input', () => { S.hiz = Number(ui.hiz.value); arayuz(); });
ui.dur.addEventListener('click', () => durdur());
ui.yeni.addEventListener('click', yeniden);
ui.indir.addEventListener('click', indir);
document.querySelectorAll('[data-firca]').forEach((b) => b.addEventListener('click', () => { S.firca = Number(b.dataset.firca); arayuz(); }));

// Fırça: sürükledikçe tohum ek ya da sil (her karede bir damga)
let basili = false;
function damga(e) {
  const r = cv.getBoundingClientRect();
  firca = { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, r: 6 / W };
}
cv.addEventListener('pointerdown', (e) => { basili = true; cv.setPointerCapture(e.pointerId); damga(e); if (S.dur || azalt.matches) { ilerlet(1); ciz(); } });
cv.addEventListener('pointermove', (e) => { if (basili) { damga(e); if (S.dur || azalt.matches) { ilerlet(1); ciz(); } } });
const birak = () => { if (!basili) return; basili = false; if (azalt.matches && !S.dur) { ilerlet(400); ciz(); } };
cv.addEventListener('pointerup', birak);
cv.addEventListener('pointercancel', birak);

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target instanceof HTMLInputElement && e.key.length === 1 && !/[1-5rse ]/i.test(e.key)) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); durdur(); }
  else if (k === 'r') yeniden();
  else if (k === 's') indir();
  else if (k === 'e') { S.firca = -S.firca; arayuz(); say(S.firca > 0 ? 'Fırça: tohum.' : 'Fırça: silgi.'); }
  else if (/^[1-5]$/.test(k)) desenSec(Object.keys(DESENLER)[Number(k) - 1]);
});
addEventListener('hashchange', () => {
  const y = adresOku(location.hash, S);
  if (adresYaz(y) === adresYaz(S)) return;
  Object.assign(S, y); kur(); arayuz(); onBuyut();
});
let boyZaman = 0;
addEventListener('resize', () => { clearTimeout(boyZaman); boyZaman = setTimeout(() => { kur(); onBuyut(); }, 250); });

function indir() {
  ciz(); // çizim tamponu aynı görevde okunur
  const kaydet = (href, birak) => {
    const a = document.createElement('a'); a.href = href; a.download = `mermer-${S.desen}-${S.tohum}.png`; a.hidden = true;
    document.body.append(a); a.click();
    // Opak kökenli (sandbox) belgede bağlantı hemen kaldırılırsa indirme iptal olabiliyor
    setTimeout(() => { a.remove(); if (birak) URL.revokeObjectURL(href); }, 30000);
    say('Taş PNG olarak indirildi.');
  };
  cv.toBlob((b) => (b ? kaydet(URL.createObjectURL(b), true) : kaydet(cv.toDataURL('image/png'), false)), 'image/png');
}

// Hareket azaltma: desen bir kerede, görünmeden büyütülür ve durgun gösterilir; fırça izi bırakınca yerleşir
function onBuyut() {
  if (!azalt.matches) return;
  ilerlet(3000); ciz();
}

let son = 0;
function kare(t) {
  if (!S.dur && !azalt.matches && !document.hidden) ilerlet(S.hiz);
  else if (firca) ilerlet(1);
  if (kirli) { ciz(); kirli = false; }
  if (t - son > 250) { ui.adim.textContent = `· ${adimSayisi.toLocaleString('tr-TR')} adım`; son = t; }
  cv.dataset.adim = adimSayisi;
  requestAnimationFrame(kare);
}

kur(); arayuz(); onBuyut();
say(`${DESENLER[S.desen].ad} büyüyor.`);
requestAnimationFrame(kare);
