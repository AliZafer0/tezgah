// Ney Nefesi: mikrofona (ya da düğmeye) üflenen nefes, fiziksel ney modelini sürer; delikler perdeyi belirler.
import { Ney, PERDELER, BOYLAR, perdeIndeksi, desen, frekans } from './ney-dsp.js';

const $ = (s) => document.querySelector(s);
const azalt = matchMedia('(prefers-reduced-motion: reduce)');
const svg = $('#ney');
const NS = 'http://www.w3.org/2000/svg';
const el = (ad, oz = {}, ust = svg) => { const e = document.createElementNS(NS, ad); for (const k in oz) e.setAttribute(k, oz[k]); ust.appendChild(e); return e; };

// ── Durum ──
const durum = { boy: 'orta', acik: desen(0), dugme: false, mikNefes: 0, guc: 0.6, duy: 0.5 };
const perde = () => perdeIndeksi(durum.acik);

// ── Ney çizimi (viewBox 1000×200). Ağız solda, alt uç sağda. ──
const Y = 112, R = 15, BAS = 70, SON = 965;
const DELIK_X = [905, 855, 805, 705, 655, 605, 545]; // 0–5 önde (alttan yukarı), 6 arkada başparmak
const tanim = el('defs');
tanim.innerHTML = `
  <linearGradient id="kamis" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e9cf98"/><stop offset="0.35" stop-color="#c79a5a"/>
    <stop offset="0.75" stop-color="#8a6334"/><stop offset="1" stop-color="#4f3519"/>
  </linearGradient>
  <linearGradient id="boynuz" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f4ead6"/><stop offset="0.5" stop-color="#c9b896"/><stop offset="1" stop-color="#6f6047"/>
  </linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f5d991"/><stop offset="0.5" stop-color="#b98b3a"/><stop offset="1" stop-color="#5e4318"/>
  </linearGradient>
  <filter id="parilti" x="-5%" y="-80%" width="110%" height="260%"><feGaussianBlur stdDeviation="3"/></filter>`;
// gölge
el('ellipse', { cx: 520, cy: Y + 46, rx: 470, ry: 8, fill: 'rgba(0,0,0,0.45)', filter: 'url(#parilti)' });
// gövde: hafif daralan kamış
el('path', { d: `M${BAS} ${Y - R} L${SON} ${Y - R + 2} L${SON} ${Y + R - 2} L${BAS} ${Y + R} Z`, fill: 'url(#kamis)' });
// boğumlar: dokuz boğum, sekiz eklem çizgisi ve şişkinlik
for (let i = 1; i < 9; i++) {
  const x = BAS + ((SON - BAS) * i) / 9;
  el('rect', { x: x - 3, y: Y - R - 1.5, width: 6, height: 2 * R + 3, rx: 3, fill: '#a77b42' });
  el('line', { x1: x, y1: Y - R - 1, x2: x, y2: Y + R + 1, stroke: '#5a3d1c', 'stroke-width': 1.2, opacity: 0.7 });
}
// parazvaneler (uçtaki madeni halkalar) ve başpare (boynuz ağızlık)
el('rect', { x: BAS - 2, y: Y - R - 3, width: 22, height: 2 * R + 6, rx: 3, fill: 'url(#metal)' });
el('rect', { x: SON - 20, y: Y - R - 1, width: 22, height: 2 * R + 2, rx: 3, fill: 'url(#metal)' });
el('path', { d: `M${BAS} ${Y - R - 2} L28 ${Y - R + 3} Q18 ${Y} 28 ${Y + R - 3} L${BAS} ${Y + R + 2} Z`, fill: 'url(#boynuz)' });
el('ellipse', { cx: 27, cy: Y, rx: 4, ry: R - 4, fill: '#1a120a' });
// dalga: titreşen hava sütunu (ağızdan ilk açık deliğe)
const dalgaUst = el('path', { class: 'dalga' });
const dalgaAlt = el('path', { class: 'dalga', opacity: 0.5 });
// delikler
const delikler = DELIK_X.map((x, i) => {
  const arka = i === 6;
  const cy = arka ? Y - R - 34 : Y;
  const g = el('g', { class: `delik${arka ? ' arka' : ''}`, tabindex: 0, role: 'button' });
  el('circle', { class: 'isaret', cx: x, cy, r: 15 }, g);
  el('circle', { class: 'halka', cx: x, cy, r: 9.5 }, g);
  el('circle', { class: 'ic', cx: x, cy, r: 6.5 }, g);
  if (arka) {
    el('line', { x1: x, y1: cy + 15, x2: x, y2: Y - R - 2, stroke: '#a8977a', 'stroke-dasharray': '2 3', 'stroke-width': 1 }, g);
    el('text', { class: 'etiket', x, y: cy - 20 }, g).textContent = 'arka';
  }
  // büyük, görünmez dokunma alanı
  el('rect', { x: x - 22, y: cy - 22, width: 44, height: 44, fill: 'transparent' }, g);
  g.addEventListener('click', () => delikCevir(i));
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); delikCevir(i); } });
  return g;
});
el('text', { class: 'etiket', x: 40, y: Y + R + 34 }).textContent = 'başpare';

// ── Ses motoru ──
let ctx = null, gonder = () => {}, seviye = 0, kuruluyor = null;
function darbe(ac, sn) {
  // Kısa, yumuşak bir oda yankısı: üstel sönen gürültü
  const n = Math.floor(ac.sampleRate * sn), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  return b;
}
function motor() {
  if (kuruluyor) return kuruluyor;
  kuruluyor = (async () => {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    let dugum;
    try {
      await ctx.audioWorklet.addModule('ney-worklet.js');
      dugum = new AudioWorkletNode(ctx, 'ney', { numberOfInputs: 0, outputChannelCount: [2] });
      gonder = (m) => dugum.port.postMessage(m);
      dugum.port.onmessage = (e) => { seviye = e.data.seviye; };
      document.body.dataset.motor = 'worklet';
    } catch {
      document.body.dataset.motor = 'yedek';
      // AudioWorklet yoksa (eski tarayıcı ya da kısıtlı çerçeve): aynı model ana iş parçacığında
      const ney = new Ney(ctx.sampleRate, 12345); let nef = 0;
      dugum = ctx.createScriptProcessor(1024, 1, 1);
      gonder = (m) => { if (typeof m.f === 'number') ney.ayarlaFrekans(m.f); if (typeof m.nefes === 'number') nef = m.nefes; };
      dugum.onaudioprocess = (e) => {
        const o = e.outputBuffer.getChannelData(0), h = Ney.basinc(nef); let t = 0;
        for (let i = 0; i < o.length; i++) { o[i] = ney.tick(h); t += o[i] * o[i]; }
        seviye = Math.sqrt(t / o.length);
      };
    }
    const kuru = ctx.createGain(); kuru.gain.value = 0.85;
    const yanki = ctx.createConvolver(); yanki.buffer = darbe(ctx, 2.4);
    const islak = ctx.createGain(); islak.gain.value = 0.28;
    dugum.connect(kuru).connect(ctx.destination);
    dugum.connect(yanki).connect(islak).connect(ctx.destination);
    // Motor yüklenirken gönderilenler boşa gitti: güncel durumu bir kez daha yolla
    sonNefes = nefes();
    gonder({ f: frekans(perde(), durum.boy), nefes: sonNefes });
    if (ctx.state === 'suspended') await ctx.resume();
    document.body.dataset.ses = ctx.state;
  })();
  return kuruluyor;
}

// ── Mikrofon: düşük frekanslı rüzgâr gürültüsünün gücü = nefes ──
let mik = null;
async function mikAc() {
  await motor();
  try {
    const akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const kaynak = ctx.createMediaStreamSource(akis);
    // Üfleme 150 Hz altında güçlü gürültü üretir; neyin kendi sesi (≥196 Hz) büyük ölçüde süzülür.
    const alcak = ctx.createBiquadFilter(); alcak.type = 'lowpass'; alcak.frequency.value = 150; alcak.Q.value = 0.5;
    const analiz = ctx.createAnalyser(); analiz.fftSize = 1024;
    kaynak.connect(alcak).connect(analiz);
    mik = { akis, analiz, tampon: new Float32Array(analiz.fftSize) };
    $('#mik').setAttribute('aria-pressed', 'true');
    soyle('Mikrofon açık. Yakından üfle.');
  } catch (e) {
    const b = $('#mik');
    if (e && e.name === 'SecurityError') {
      // Tezgâh projeleri güvenlik için opak kökenli (sandbox) açılır; Chrome bu kökende mikrofon vermez.
      b.disabled = true; b.textContent = 'Mikrofon burada kapalı';
      $('#ufle-not').textContent = 'Tarayıcı, korumalı sayfada mikrofona izin vermiyor. Düğmeyi basılı tutup yukarı-aşağı sürükleyerek nefesi ayarla.';
      soyle('Bu sayfada mikrofon kullanılamıyor. Düğmeyi ya da Boşluk tuşunu kullan.');
    } else soyle('Mikrofon açılamadı. Düğmeyi ya da Boşluk tuşunu kullan.');
  }
}
function mikKapat() {
  if (mik) mik.akis.getTracks().forEach((t) => t.stop());
  mik = null; durum.mikNefes = 0;
  $('#mik').setAttribute('aria-pressed', 'false');
  soyle('Mikrofon kapalı.');
}
function mikOku() {
  if (!mik) return;
  mik.analiz.getFloatTimeDomainData(mik.tampon);
  let t = 0; for (const x of mik.tampon) t += x * x;
  const rms = Math.sqrt(t / mik.tampon.length);
  const kazanc = 4 + durum.duy * 40; // duyarlılık 0,5 → rms ~0,04 tam nefes
  const hedef = Math.max(0, Math.min(1, (rms - 0.003) * kazanc));
  // hızlı yükselme, daha yavaş sönme: nefes kesilince ses bir anda kopmasın
  durum.mikNefes += (hedef - durum.mikNefes) * (hedef > durum.mikNefes ? 0.5 : 0.15);
}

// ── Nefes ve perde güncellemesi ──
let sonNefes = -1, sonPerde = -1, sonBoy = '';
function nefes() { return Math.max(durum.dugme ? durum.guc : 0, durum.mikNefes); }
function gonderGuncel() {
  const n = nefes();
  if (Math.abs(n - sonNefes) > 0.005) { gonder({ nefes: n }); sonNefes = n; }
  const p = perde();
  if (p !== sonPerde || durum.boy !== sonBoy) { gonder({ f: frekans(p, durum.boy) }); }
}

// ── Arayüz ──
const perdeKutusu = $('.perdeler');
const TUSLAR = 'asdfghjk';
const perdeDugmeleri = PERDELER.map((p, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = p.ad; b.setAttribute('aria-pressed', 'false');
  b.title = `${p.ad} (${TUSLAR[i].toUpperCase()})`;
  b.addEventListener('click', () => { durum.acik = desen(i); ciz(); });
  perdeKutusu.appendChild(b);
  return b;
});
// Mobil: ney küçük kalıyor; aynı delikler için büyük parmak düğmeleri (sağda en alttaki, solda arka delik)
const parmaklar = DELIK_X.map((_, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = i === 6 ? 'arka' : String(i + 1);
  b.addEventListener('click', () => delikCevir(i));
  $('.parmaklar').appendChild(b);
  if (i === 2 || i === 5) { const a = document.createElement('span'); a.className = 'bosluk'; $('.parmaklar').appendChild(a); }
  return b;
});
function delikCevir(i) { durum.acik[i] = !durum.acik[i]; ciz(); }

let soyleZaman = 0;
function soyle(metin) { $('#status').textContent = metin; }
function ciz() {
  const p = perde(), f = frekans(p, durum.boy);
  delikler.forEach((g, i) => {
    const acik = durum.acik[i];
    g.classList.toggle('kapali', !acik);
    g.setAttribute('aria-pressed', String(!acik));
    g.setAttribute('aria-label', `${i === 6 ? 'Arka (başparmak) deliği' : `Delik ${i + 1}`}, ${acik ? 'açık' : 'kapalı'}`);
  });
  parmaklar.forEach((b, i) => { b.setAttribute('aria-pressed', String(!durum.acik[i])); b.setAttribute('aria-label', delikler[i].getAttribute('aria-label')); });
  perdeDugmeleri.forEach((b, i) => b.setAttribute('aria-pressed', String(i === p)));
  document.querySelectorAll('[data-boy]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.boy === durum.boy)));
  $('#perde-ad').textContent = PERDELER[p].ad;
  $('#perde-hz').textContent = `${f.toFixed(1).replace('.', ',')} Hz`;
  if (p !== sonPerde || durum.boy !== sonBoy) {
    clearTimeout(soyleZaman);
    soyleZaman = setTimeout(() => soyle(`${PERDELER[p].ad}, ${Math.round(f)} hertz`), 250);
    gonder({ f });
    sonPerde = p; sonBoy = durum.boy;
  }
  const hash = `#boy=${durum.boy}&d=${durum.acik.map((a) => (a ? 1 : 0)).join('')}`;
  if (location.hash !== hash) history.replaceState(null, '', hash);
  if (azalt.matches) dalgaCiz(0);
}
function hashOku() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (BOYLAR[q.get('boy')]) durum.boy = q.get('boy');
  const d = q.get('d');
  if (d && /^[01]{7}$/.test(d)) durum.acik = [...d].map((c) => c === '1');
}

// Titreşen hava sütunu: ağızdan etkin boyun sonuna kadar duran dalga (iki ucu açık boru: uçlarda basınç düğümü)
let faz = 0;
function dalgaCiz(t) {
  const p = perde();
  const sonX = p === 0 ? SON : DELIK_X[p - 1];
  const L = sonX - BAS;
  const g = azalt.matches ? Math.min(1, seviye * 2.2) * 0.85 + 0.15 : Math.min(1, seviye * 2.2);
  const salinim = azalt.matches ? 1 : Math.cos(t);
  const A = (R - 3) * g * salinim;
  let ust = '', alt = '';
  for (let k = 0; k <= 48; k++) {
    const x = BAS + (L * k) / 48;
    const zarf = Math.sin((Math.PI * k) / 48);
    ust += `${k ? 'L' : 'M'}${x.toFixed(1)} ${(Y - A * zarf).toFixed(1)}`;
    alt += `${k ? 'L' : 'M'}${x.toFixed(1)} ${(Y + A * zarf).toFixed(1)}`;
  }
  dalgaUst.setAttribute('d', ust);
  dalgaAlt.setAttribute('d', alt);
  dalgaUst.style.opacity = dalgaAlt.style.opacity = g > 0.02 ? '' : '0';
}

// Kare döngüsü: mikrofonu oku, nefesi gönder, ölçeri ve dalgayı çiz
const olcer = $('#olcer');
function kare() {
  mikOku();
  gonderGuncel();
  const n = nefes();
  olcer.style.transform = `scaleX(${n.toFixed(3)})`;
  document.body.dataset.seviye = seviye.toFixed(3);
  if (!azalt.matches) { faz += 0.55; dalgaCiz(faz); } else dalgaCiz(0);
  requestAnimationFrame(kare);
}

// ── Olaylar ──
const ufle = $('#ufle');
const guc = $('#guc'), duy = $('#duy');
async function ufleBasla() { durum.dugme = true; ufle.classList.add('aktif'); await motor(); }
function ufleBitir() { durum.dugme = false; ufle.classList.remove('aktif'); }
// Basılıyken yukarı sürüklemek nefesi güçlendirir, aşağı sürüklemek yumuşatır (crescendo, decrescendo)
let surukle = null;
ufle.addEventListener('pointerdown', (e) => { e.preventDefault(); ufle.setPointerCapture(e.pointerId); surukle = { y: e.clientY, g: durum.guc }; ufleBasla(); });
ufle.addEventListener('pointermove', (e) => {
  if (!surukle || !durum.dugme) return;
  const g = Math.max(0.05, Math.min(1, surukle.g + (surukle.y - e.clientY) / 160));
  durum.guc = g; guc.value = Math.round(g * 100); $('#guc-o').textContent = guc.value;
});
ufle.addEventListener('lostpointercapture', () => { surukle = null; });
ufle.addEventListener('pointerup', ufleBitir);
ufle.addEventListener('pointercancel', ufleBitir);
ufle.addEventListener('contextmenu', (e) => e.preventDefault());
$('#mik').addEventListener('click', () => (mik ? mikKapat() : mikAc()));
document.querySelectorAll('[data-boy]').forEach((b) => b.addEventListener('click', () => { durum.boy = b.dataset.boy; ciz(); }));
guc.addEventListener('input', () => { durum.guc = guc.value / 100; $('#guc-o').textContent = guc.value; });
duy.addEventListener('input', () => { durum.duy = duy.value / 100; $('#duy-o').textContent = duy.value; });

const yazi = (e) => e.target instanceof HTMLInputElement && e.target.type !== 'range';
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || yazi(e)) return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) ufleBasla(); return; }
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (/^[1-7]$/.test(k)) { delikCevir(Number(k) - 1); return; }
  const pi = TUSLAR.indexOf(k);
  if (pi >= 0 && k.length === 1) { durum.acik = desen(pi); ciz(); return; }
  if (k === 'm') { mik ? mikKapat() : mikAc(); }
});
addEventListener('keyup', (e) => { if (e.code === 'Space') { e.preventDefault(); ufleBitir(); } });
addEventListener('blur', ufleBitir);
addEventListener('hashchange', () => { hashOku(); ciz(); });

hashOku();
ciz();
requestAnimationFrame(kare);
