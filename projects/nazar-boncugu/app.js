// Nazar Boncuğu: cam atölyesi. Fizik cam.js'te, çizim golge.js'te; burada döngü, kamera ve arayüz.
import { GOVDE, DAMLA, yeniBoncuk, adim, akis, durumAdi, damlaKoy, kureYonu, hazirNazar, ters, uzun } from './cam.js';
import { KOSE, PARCA } from './golge.js';

const $ = (s) => document.querySelector(s);
const cv = $('#atolye');
const say = (m) => { $('#status').textContent = m; };
const ipucu = (m) => { $('#ipucu').textContent = m; };
const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;

const gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
if (!gl) {
  $('#yok').hidden = false;
  // WebGL yoksa sahne kurulamaz: yedek mesaj görünür kalır, çalışmayan denetimler kapatılır ve modül burada
  // bekler. (Önceden hata fırlatılıyordu; konsolda yakalanmamış hata kalıyor, denetimler etkin görünüyordu.)
  for (const e of document.querySelectorAll('button, input, select, textarea')) e.disabled = true;
  await new Promise(() => {});
}

// ── Gölgelendirici ──
function derle(tur, kaynak) {
  const s = gl.createShader(tur);
  gl.shaderSource(s, kaynak); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, derle(gl.VERTEX_SHADER, KOSE));
gl.attachShader(prog, derle(gl.FRAGMENT_SHADER, PARCA));
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const kl = gl.getAttribLocation(prog, 'k');
gl.enableVertexAttribArray(kl); gl.vertexAttribPointer(kl, 2, gl.FLOAT, false, 0, 0);
const U = {};
for (const ad of ['uCoz', 'uMerkez', 'uZaman', 'uKamPos', 'uKamS', 'uKamY', 'uKamI', 'uTeta', 'uR', 'uLip', 'uT', 'uAtes', 'uCatlak', 'uCatlakTohum', 'uOpak', 'uBters', 'uSark', 'uGovde', 'uN', 'uDamla', 'uDamlaR', 'uDamlaO']) U[ad] = gl.getUniformLocation(prog, ad);

// ── Durum ──
let B = yeniBoncuk('lacivert');
const K = { yaw: 0.32, pitch: 0.16, uzak: 4 };
let teta = 0, cevir = !azalt, hizli = false, govdeSec = 'lacivert', damlaSec = 'beyaz';
let olc = 1, merkez = [0, 0], atesIsik = 0;

// Renk düğmeleri
const dugme = (ad, r, adi, isim) => `<label><input type="radio" name="${isim}" value="${ad}"${ad === (isim === 'damla' ? damlaSec : govdeSec) ? ' checked' : ''} aria-label="${adi}"><i style="background:rgb(${r.map((v) => Math.round(Math.min(1, v * 1.1) * 255)).join(',')})"></i><b>${adi.split(' ')[0]}</b></label>`;
$('#damlalar').innerHTML = Object.entries(DAMLA).map(([ad, d]) => dugme(ad, d.renk, d.ad, 'damla')).join('');
$('#govdeler').innerHTML = Object.entries(GOVDE).map(([ad, d]) => dugme(ad, d.renk, d.ad, 'govde')).join('');

// ── Kamera ──
function kamera() {
  const cp = Math.cos(K.pitch);
  const pos = [Math.sin(K.yaw) * cp * K.uzak, Math.sin(K.pitch) * K.uzak, Math.cos(K.yaw) * cp * K.uzak];
  const I = pos.map((v) => -v / K.uzak);
  const S = [I[2], 0, -I[0]].map((v, _, a) => v / Math.hypot(a[0], a[2]) * -1);
  const Y = [S[1] * I[2] - S[2] * I[1], S[2] * I[0] - S[0] * I[2], S[0] * I[1] - S[1] * I[0]];
  return { pos, I, S, Y };
}

function yerlesim() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  olc = Math.min(dpr, 1.5) * (innerWidth * innerHeight > 1.5e6 ? 0.7 : 0.85);
  cv.width = Math.round(innerWidth * olc); cv.height = Math.round(innerHeight * olc);
  gl.viewport(0, 0, cv.width, cv.height);
  const p = $('.panel').getBoundingClientRect();
  const yan = p.width < innerWidth - 40;
  let x, y;
  if (yan) { x = (p.right + innerWidth) / 2; y = innerHeight / 2; }
  else { x = innerWidth / 2; y = Math.max(60, p.top / 2 + 16); }
  merkez = [x * olc, (innerHeight - y) * olc];
  const bos = yan ? Math.min(innerWidth - p.right, innerHeight) : Math.min(innerWidth, Math.max(160, p.top - 40));
  K.uzak = 4 * Math.max(1, (innerHeight / bos) * 0.85);
}

/** Bters'in en büyük tekil değeri (kuvvet yinelemesi): uzaklık alanını Lipschitz'e indirmek için. */
function enBuyuk(M) {
  const MtM = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => M[i] * M[j] + M[3 + i] * M[3 + j] + M[6 + i] * M[6 + j]));
  let v = [0.6, 0.5, 0.62];
  for (let k = 0; k < 10; k++) { const w = [0, 1, 2].map((i) => MtM[i * 3] * v[0] + MtM[i * 3 + 1] * v[1] + MtM[i * 3 + 2] * v[2]); const l = uzun(w); v = w.map((x) => x / l); }
  const w = [0, 1, 2].map((i) => MtM[i * 3] * v[0] + MtM[i * 3 + 1] * v[1] + MtM[i * 3 + 2] * v[2]);
  return Math.sqrt(uzun(w));
}

const dA = new Float32Array(48), dR = new Float32Array(48), dO = new Float32Array(12);
function ciz(zaman) {
  const k = kamera(), Bi = ters(B.B), g = GOVDE[B.govde];
  gl.uniform2f(U.uCoz, cv.width, cv.height);
  gl.uniform2f(U.uMerkez, merkez[0], merkez[1]);
  gl.uniform1f(U.uZaman, zaman);
  gl.uniform3fv(U.uKamPos, k.pos); gl.uniform3fv(U.uKamS, k.S); gl.uniform3fv(U.uKamY, k.Y); gl.uniform3fv(U.uKamI, k.I);
  gl.uniform1f(U.uTeta, teta); gl.uniform1f(U.uR, B.R); gl.uniform1f(U.uLip, 1 / enBuyuk(Bi));
  gl.uniform1f(U.uT, B.T); gl.uniform1f(U.uAtes, atesIsik);
  gl.uniform1f(U.uCatlak, B.catlak); gl.uniform1f(U.uCatlakTohum, B.catlakTohum);
  gl.uniformMatrix3fv(U.uBters, true, Bi);
  gl.uniform3fv(U.uSark, B.sark); gl.uniform3fv(U.uGovde, g.renk); gl.uniform1f(U.uOpak, g.opak);
  B.damlalar.forEach((d, i) => {
    const r = DAMLA[d.ad];
    dA.set([...d.yon, Math.cos(d.aci)], i * 4); dR.set([...r.renk, d.kabarik], i * 4); dO[i] = r.opak;
  });
  gl.uniform1i(U.uN, B.damlalar.length);
  gl.uniform4fv(U.uDamla, dA); gl.uniform4fv(U.uDamlaR, dR); gl.uniform1fv(U.uDamlaO, dO);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ── Döngü ──
let son = performance.now(), sonGosterge = 0, sonIpucu = '';
function gosterge(simdi) {
  if (simdi - sonGosterge < 120) return;
  sonGosterge = simdi;
  const m = akis(B.T);
  $('#derece').textContent = `${Math.round(B.T)} °C`;
  $('#durum').textContent = B.catlak > 0.5 ? 'çatlak' : durumAdi(B.T, m);
  $('#gerilim-m').value = B.gerilim;
  let ip = '';
  if (B.ates && B.T > 1180) ip = 'Cam akıyor. Bastır, damla bırak ya da ateşten çek.';
  else if (!cevir && m > 0.2 && uzun(B.sark) > 0.12 * B.R) ip = 'Boncuk sarkıyor: çevir!';
  else if (B.catlak > 0.5) ip = 'Çatlak: yeniden ateşe tutarsan kaynar.';
  else if (!B.ates && B.T > 300 && B.T < 600 && B.sogut === 'hava' && B.R > 0.6) ip = 'Büyük boncuk havada çatlayabilir; küle göm.';
  else if (B.hazir) ip = 'Boncuk hazır. Nazar değmesin.';
  if (ip !== sonIpucu) { ipucu(ip); sonIpucu = ip; }
}
function dongu(simdi) {
  let dt = Math.max(0, Math.min(0.05, (simdi - son) / 1000));
  son = simdi;
  if (cevir) teta += dt * 1.7;
  atesIsik += ((B.ates ? 1 : 0) - atesIsik) * Math.min(1, dt * 6);
  let fiz = dt * (hizli ? 8 : 1);
  const bakis = kamera().pos.map((v) => v / K.uzak);
  while (fiz > 0) {
    const a = Math.min(fiz, 0.02);
    for (const o of adim(B, a, teta, bakis)) {
      if (o === 'catladi') say('Çatladı! Gerinim aralığında çok hızlı soğudu.');
      if (o === 'hazir') say('Boncuk soğudu, renkler ortaya çıktı.');
    }
    fiz -= a;
  }
  if (B.sogut === 'su' && B.T < 60) { secSogut('hava'); }
  ciz(simdi / 1000);
  gosterge(simdi);
  requestAnimationFrame(dongu);
}

// ── Eylemler ──
function bas(id, acik) { $(id).setAttribute('aria-pressed', String(acik)); }
function ates(ac = !B.ates) { B.ates = ac; bas('#ates', ac); say(ac ? 'Boncuk ateşte.' : 'Ateşten çekildi.'); }
function cevirAc(ac = !cevir) { cevir = ac; bas('#cevir', ac); say(ac ? 'Maşa dönüyor.' : 'Maşa durdu.'); }
function secSogut(v) { B.sogut = v; const i = document.querySelector(`input[name="sogut"][value="${v}"]`); if (i) i.checked = true; }
function damlaBirak(yon) {
  if (B.T < 620) { say('Cam soğuk; damla tutmaz. Önce ateşe tut.'); ipucu('Cam soğuk; damla tutmaz. Önce ateşe tut.'); return; }
  damlaKoy(B, damlaSec, yon);
  say(`${DAMLA[damlaSec].ad} damla bırakıldı.`);
}
function ortayaDamla() {
  const k = kamera();
  damlaBirak(kureYonu(B, k.pos.map((v) => (v / K.uzak) * B.R), teta));
}
function yeni() { B = yeniBoncuk(govdeSec); secSogut('hava'); bas('#ates', false); say(`Potadan yeni ${GOVDE[govdeSec].ad.toLowerCase()} cam alındı.`); }
function goz() { B = hazirNazar(); teta = 0; K.yaw = 0.32; secSogut('kul'); bas('#ates', false); cevirAc(false); say('Klasik göz küle gömüldü, tavlanıyor.'); }
function indir() {
  cv.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'nazar-boncugu.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say('PNG indirildi.');
  }, 'image/png');
}

/** Ekrandaki noktadan boncuğa ışın: sınır küresiyle kesişme. */
function boncuktaNokta(e) {
  const r = cv.getBoundingClientRect();
  const px = (e.clientX - r.left) * olc, py = (r.bottom - e.clientY) * olc;
  const u = (px - merkez[0]) / cv.height, v = (py - merkez[1]) / cv.height;
  const k = kamera();
  const d = [0, 1, 2].map((i) => k.I[i] * 1.9 + k.S[i] * u + k.Y[i] * v), l = uzun(d), rd = d.map((x) => x / l);
  const ro = k.pos, Rb = B.R * 1.05;
  const b = ro[0] * rd[0] + ro[1] * rd[1] + ro[2] * rd[2], c = uzun(ro) ** 2 - Rb * Rb, h = b * b - c;
  if (h < 0) return null;
  const t = -b - Math.sqrt(h);
  return ro.map((x, i) => x + rd[i] * t);
}

// ── İşaretçi ──
let surukle = null;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  surukle = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, cevirdi: false };
});
cv.addEventListener('pointermove', (e) => {
  if (!surukle) return;
  const dx = e.clientX - surukle.x, dy = e.clientY - surukle.y;
  surukle.x = e.clientX; surukle.y = e.clientY;
  if (Math.hypot(e.clientX - surukle.x0, e.clientY - surukle.y0) > 6) surukle.cevirdi = true;
  teta += dy * 0.012;
  K.yaw = Math.max(-1.3, Math.min(1.3, K.yaw - dx * 0.006));
});
const birak = (e) => {
  if (surukle && !surukle.cevirdi && e.type === 'pointerup') {
    const p = boncuktaNokta(e);
    if (p) damlaBirak(kureYonu(B, p, teta));
  }
  surukle = null;
};
cv.addEventListener('pointerup', birak);
cv.addEventListener('pointercancel', birak);
cv.addEventListener('wheel', (e) => { e.preventDefault(); K.uzak = Math.max(2, Math.min(7, K.uzak * (e.deltaY > 0 ? 1.08 : 0.93))); }, { passive: false });

// basılı tutulan düğmeler
function tut(id, alan) {
  const el = $(id);
  const ac = (v) => { B[alan] = v ? true : null; if (alan === 'sar') B.sar = v; bas(id, v); };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); ac(true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => ac(false));
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); ac(true); } });
  el.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') ac(false); });
  return ac;
}
const bastirAc = tut('#bastir', 'bastir');
const sarAc = tut('#sar', 'sar');

$('#ates').addEventListener('click', () => ates());
$('#cevir').addEventListener('click', () => cevirAc());
$('#damla').addEventListener('click', ortayaDamla);
$('#yeni').addEventListener('click', yeni);
$('#goz').addEventListener('click', goz);
$('#indir').addEventListener('click', indir);
$('#hizli').addEventListener('click', () => { hizli = !hizli; bas('#hizli', hizli); say(hizli ? 'Zaman sekiz kat hızlı.' : 'Zaman normal.'); });
document.querySelectorAll('input[name="sogut"]').forEach((i) => i.addEventListener('change', () => { B.sogut = i.value; say({ hava: 'Havada soğuyacak.', kul: 'Küle gömüldü: yavaş soğur, gerilim birikmez.', su: 'Suya atıldı!' }[i.value]); if (i.value === 'su' && B.ates) ates(false); }));
document.querySelectorAll('input[name="damla"]').forEach((i) => i.addEventListener('change', () => { damlaSec = i.value; }));
document.querySelectorAll('input[name="govde"]').forEach((i) => i.addEventListener('change', () => { govdeSec = i.value; say(`Yeni boncuk ${GOVDE[govdeSec].ad.toLowerCase()} olacak. "Yeni"ye bas.`); }));

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest && e.target.closest('button, input')) { if (e.key === ' ' || e.key === 'Enter') return; }
  const t = e.key.toLowerCase();
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    if (e.key === 'ArrowUp') teta -= 0.25; else if (e.key === 'ArrowDown') teta += 0.25;
    else K.yaw = Math.max(-1.3, Math.min(1.3, K.yaw + (e.key === 'ArrowLeft' ? 0.15 : -0.15)));
    return;
  }
  if (e.repeat && t !== 'm' && t !== 'a') return;
  if (t === 'f') ates();
  else if (e.key === ' ') { e.preventDefault(); cevirAc(); }
  else if (t === 'm') bastirAc(true);
  else if (t === 'a') sarAc(true);
  else if (t === 'd') ortayaDamla();
  else if (/^[1-6]$/.test(e.key)) { damlaSec = Object.keys(DAMLA)[+e.key - 1]; document.querySelector(`input[name="damla"][value="${damlaSec}"]`).checked = true; say(DAMLA[damlaSec].ad); }
  else if (t === 'k') { secSogut(B.sogut === 'kul' ? 'hava' : 'kul'); say(B.sogut === 'kul' ? 'Küle gömüldü.' : 'Havada soğuyacak.'); }
  else if (t === 'h') $('#hizli').click();
  else if (t === 'n') yeni();
  else if (t === 'g') goz();
  else if (t === 's') indir();
});
addEventListener('keyup', (e) => { const t = e.key.toLowerCase(); if (t === 'm') bastirAc(false); if (t === 'a') sarAc(false); });

bas('#cevir', cevir);
addEventListener('resize', yerlesim);
yerlesim();
say('Cam ateşten yeni çıktı. Çevirmeyi bırakırsan sarkar.');
requestAnimationFrame(dongu);

// test ve kapak için: durumu dışarıdan okuma
cv.dataset.hazir = '1';
Object.defineProperty(window, '__boncuk', { get: () => ({ T: B.T, catlak: B.catlak, damla: B.damlalar.length, sark: uzun(B.sark), teta, B: B.B }) });
