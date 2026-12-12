// Kar Tanesi: Reiter modeliyle altıgen buz kristali büyütme, çizim ve kontroller.
import { createCrystal, reset, step, done, fullness } from './kar-model.js';
import { SICAKLIK, parametre, bicimAdi, dallanma, yolculuk, yoldaki } from './iklim.js';

const $ = (s) => document.querySelector(s);
const sahne = $('#sahne');
const ctx = sahne.getContext('2d');
const nakaya = $('#nakaya');
const nctx = nakaya.getContext('2d');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
const dar = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');

// ---------- Durum ----------
const R = innerWidth < 700 ? 132 : 168;
const k = createCrystal(R);
const HIZLAR = [
  { ad: '1×', butce: 5, enCok: 8 },
  { ad: '3×', butce: 9, enCok: 30 },
  { ad: '10×', butce: 14, enCok: 140 },
];
const durum = {
  hava: 'yolculuk',   // yolculuk | dendrit | sektor | levha | el
  t: -15,
  nem: 0.85,
  tohum: 0,
  duraklar: null,
  gecmis: [],         // elle yapılan değişiklikler: { adim, t, nem } (yeniden büyütmek için)
  p: null,
  dur: false,
  bitti: false,
  hiz: 0,
  buhar: false,
  yagsin: true,
  sonraki: 0,         // kar yağarken yeni tanenin başlayacağı an
  degisti: true,      // kristal yeniden boyanmalı
};
const HAZIR = {
  dendrit: { t: -15, nem: 0.92 },
  sektor: { t: -12.5, nem: 0.5 },
  levha: { t: -2.5, nem: 0.3 },
};
const koleksiyon = [];
const YOL_GAMMA_TAVANI = 0.012;

const yeniTohum = () => (crypto.getRandomValues(new Uint32Array(1))[0] % 900000) + 100000;
const fmtT = (t) => `${t < 0 ? '−' : ''}${Math.abs(t).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} °C`;
const fmtNem = (n) => `%${Math.round(n * 100)}`;

/** Şu anki koşul: yolculukta büyüklüğe göre duraklar arası, öteki kiplerde seçili değer. */
function kosul() {
  if (durum.hava === 'yolculuk' && durum.duraklar) return yoldaki(durum.duraklar, k.radius / (k.R - 6));
  return { t: durum.t, nem: durum.nem };
}

function parametreleriGuncelle() {
  const c = kosul();
  durum.p = parametre(c.t, c.nem);
  // Yolculukta γ tavanlı: modelde her alıcı hücre γ alır, gerçekte ise dalların arası buhardan yoksun kalır.
  // Tavan olmasa sonraki levha evresi baştaki dalların arasını tümüyle doldurup taneyi düz altıgene çevirir.
  if (durum.hava === 'yolculuk') durum.p = { ...durum.p, gamma: Math.min(durum.p.gamma, YOL_GAMMA_TAVANI) };
  durum.anlik = c;
}

// ---------- Yeni tane ----------
/**
 * @param {object} [o]
 * @param {number} [o.tohum] yolculuk tohumu
 * @param {{adim:number,t:number,nem:number}[]} [o.gecmis] elle yapılmış değişiklikler (yeniden büyütme)
 */
function yeniTane(o = {}) {
  durum.bitti = false;
  durum.sonraki = 0;
  durum.gecmis = o.gecmis ? [...o.gecmis] : [];
  durum.oynat = o.gecmis ? [...o.gecmis] : null;
  if (durum.hava === 'yolculuk') {
    durum.tohum = o.tohum ?? yeniTohum();
    durum.duraklar = yolculuk(durum.tohum);
  } else {
    durum.duraklar = null;
    if (durum.oynat?.length) {
      const ilk = durum.oynat.shift();
      durum.t = ilk.t;
      durum.nem = ilk.nem;
    }
    durum.gecmis = [{ adim: 0, t: durum.t, nem: durum.nem }];
  }
  parametreleriGuncelle();
  reset(k, durum.p.beta);
  durum.degisti = true;
  adresYaz();
  arayuzYaz();
  $('#status').textContent = '';
}

// ---------- Büyüme döngüsü ----------
function buyut(simdi) {
  if (durum.dur || durum.bitti) return;
  const hiz = HIZLAR[durum.hiz];
  const t0 = performance.now();
  let n = 0;
  while (n < hiz.enCok && performance.now() - t0 < hiz.butce) {
    if (durum.oynat?.length && durum.oynat[0].adim <= k.steps) {
      const d = durum.oynat.shift();
      durum.t = d.t;
      durum.nem = d.nem;
      durum.gecmis.push(d);
    }
    if (k.steps % 8 === 0) parametreleriGuncelle();
    step(k, durum.p);
    n++;
    if (done(k)) {
      bitir(simdi);
      break;
    }
  }
  if (n) durum.degisti = true;
}

function bitir(simdi) {
  durum.bitti = true;
  const ad = biçimSonucu();
  const cap = capMm();
  $('#status').textContent = `Tane tamam: ${ad}, çapı ${cap} milimetre.`;
  sahne.setAttribute('aria-label', `Koyu mavi gökte altı kollu bir kar tanesi: ${ad}, çapı ${cap} milimetre.`);
  koleksiyonaEkle(ad);
  if (durum.yagsin) durum.sonraki = simdi + (azHareket.matches ? 9000 : 5500);
}

/** Bitmiş tanenin biçimi: doluluktan. */
function biçimSonucu() {
  const f = fullness(k);
  if (f > 0.82) return 'altıgen levha';
  if (f > 0.6) return 'yıldız levha';
  if (f > 0.42) return 'sektörlü yıldız';
  if (f > 0.3) return 'yıldız dendrit';
  return 'eğrelti dendrit';
}

// Ölçek: kristal bölgesinin yarıçapı 2,5 mm (gerçek kar taneleri 1–5 mm); bir adım ≈ 1,2 saniye.
const capMm = () => ((2 * Math.max(1, k.radius)) / k.R * 2.5).toLocaleString('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const sureDk = () => Math.round((k.steps * 1.2) / 60);

// ---------- Kristal çizimi ----------
const kristal = document.createElement('canvas');
const kctx = kristal.getContext('2d');
let D = 0;
let harita = null;      // piksel → hücre dizini (−1: bölge dışı)
let resim = null;
let piksel = null;
const yukseklik = new Float32Array(k.size);
const renk = new Uint32Array(k.size);
const kucukEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const rgba = kucukEndian ? (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0 : (r, g, b, a = 255) => ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;

/** Ekrandaki her pikselin hangi hücreye düştüğünü bir kez hesaplar. Kollar dikey dursun diye 90° döner. */
function haritaKur(boyut) {
  D = boyut;
  kristal.width = kristal.height = D;
  resim = kctx.createImageData(D, D);
  piksel = new Uint32Array(resim.data.buffer);
  harita = new Int32Array(D * D);
  const birim = (0.47 * D) / (k.R * Math.sqrt(3));
  const s3 = Math.sqrt(3) / 3;
  for (let py = 0; py < D; py++) {
    for (let px = 0; px < D; px++) {
      const x = (py - D / 2) / birim;
      const y = (px - D / 2) / birim;
      const fq = s3 * x - y / 3;
      const fr = (2 / 3) * y;
      const fs = -fq - fr;
      let q = Math.round(fq);
      let r = Math.round(fr);
      const s = Math.round(fs);
      const dq = Math.abs(q - fq);
      const dr = Math.abs(r - fr);
      const ds = Math.abs(s - fs);
      if (dq > dr && dq > ds) q = -r - s;
      else if (dr > ds) r = -q - s;
      const qq = q + k.c;
      const rr = r + k.c;
      const i = rr * k.N + qq;
      harita[py * D + px] = qq >= 0 && rr >= 0 && qq < k.N && rr < k.N && k.inside[i] ? i : -1;
    }
  }
  durum.degisti = true;
}

/** Hücre renkleri: buz kalınlığı, ışığa göre kabartma, kenar parıltısı; istenirse buhar alanı. */
function boya() {
  const { s, cells, frozenAt, offs } = k;
  let enKalin = 0.001;
  for (let n = 0; n < cells.length; n++) {
    const i = cells[n];
    if (frozenAt[i] && s[i] - 1 > enKalin) enKalin = s[i] - 1;
  }
  for (let n = 0; n < cells.length; n++) {
    const i = cells[n];
    yukseklik[i] = frozenAt[i] ? 0.28 + 0.72 * Math.sqrt(Math.min(1, (s[i] - 1) / enKalin)) : 0;
  }
  const ust = offs[1];   // (−1, 0): ekranda yukarı
  const sol = offs[3];   // (0, −1): ekranda sol üst
  const beta = durum.p.beta;
  const adim = Math.max(1, k.steps);
  for (let n = 0; n < cells.length; n++) {
    const i = cells[n];
    const h = yukseklik[i];
    if (h > 0) {
      const e = h - 0.5 * (yukseklik[i + ust] + yukseklik[i + sol]);
      let kenar = 0;
      for (const o of offs) if (!frozenAt[i + o]) kenar = 1;
      // büyüme halkaları: donma anına göre çok hafif bant (dalın boyunca "kaburga")
      const bant = 0.035 * Math.cos((frozenAt[i] / adim) * 70);
      const L = Math.max(0, Math.min(1, 0.3 + 0.48 * h + 1.9 * e + 0.2 * kenar + bant));
      const r = 70 + 175 * L;
      const g = 105 + 145 * L;
      const b = 160 + 95 * L;
      renk[i] = rgba(r, g, b, kenar ? 245 : 235);
    } else if (durum.buhar) {
      const v = Math.min(1.2, s[i] / beta);
      renk[i] = rgba(12 + 38 * v, 20 + 58 * v, 42 + 100 * v, 255);
    } else {
      // buz yakınındaki buharın boşalması çok hafif seçilsin
      const v = Math.max(0, 1 - s[i] / beta);
      renk[i] = rgba(90, 130, 200, Math.round(v * 34));
    }
  }
  const bos = 0;
  for (let p = 0; p < piksel.length; p++) {
    const i = harita[p];
    piksel[p] = i < 0 ? bos : renk[i];
  }
  kctx.putImageData(resim, 0, 0);
}

// ---------- Sahne ----------
let W = 0;
let H = 0;
let dpr = 1;
const tozlar = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 1.6, v: 0.01 + Math.random() * 0.03, f: Math.random() * 6.28 }));

function boyutla() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth;
  H = innerHeight;
  sahne.width = Math.round(W * dpr);
  sahne.height = Math.round(H * dpr);
  const alan = yerlesim();
  haritaKur(Math.min(1000, Math.round(alan.boyut * dpr)));
  nakayaBoyutla();
}

/** Kristalin ekrandaki yeri: masaüstünde panelin sağı, telefonda alt panelin üstü. */
function yerlesim() {
  if (dar.matches) {
    const panelH = Math.min(H * 0.42, $('.panel').getBoundingClientRect().height || H * 0.42);
    const ust = H - panelH;
    const boyut = Math.min(W, ust) * 0.98;
    return { x: W / 2, y: ust / 2 + 8, boyut };
  }
  const sol = 16 + 292 + 16;
  const boyut = Math.min(W - sol - 24, H - 24) * 0.98;
  return { x: sol + (W - sol) / 2, y: H / 2, boyut };
}

function ciz(simdi) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const a = yerlesim();
  const g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, Math.max(W, H) * 0.75);
  g.addColorStop(0, '#13213f');
  g.addColorStop(0.55, '#0a1224');
  g.addColorStop(1, '#05080f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // uzakta yağan kar
  if (!azHareket.matches) {
    ctx.fillStyle = 'rgba(210, 228, 255, 0.35)';
    for (const t of tozlar) {
      t.y += t.v * 0.016;
      if (t.y > 1.02) t.y = -0.02;
      const x = (t.x + Math.sin(simdi / 2400 + t.f) * 0.006) * W;
      ctx.beginPath();
      ctx.arc(x, t.y * H, t.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (durum.degisti) {
    boya();
    durum.degisti = false;
  }
  const x = a.x - a.boyut / 2;
  const y = a.y - a.boyut / 2;
  // ışıma: kristalin bulanık kopyası
  ctx.save();
  ctx.globalAlpha = 0.33;
  ctx.filter = 'blur(10px)';
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(kristal, x, y, a.boyut, a.boyut);
  ctx.restore();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(kristal, x, y, a.boyut, a.boyut);
}

function kare(simdi) {
  if (durum.bitti && durum.sonraki && simdi >= durum.sonraki && durum.yagsin && !durum.dur) {
    yeniTane();
  }
  buyut(simdi);
  ciz(simdi);
  if (durum.degistiArayuz !== k.steps) arayuzYaz();
  requestAnimationFrame(kare);
}

// ---------- Nakaya diyagramı ----------
let nW = 0;
let nH = 0;
let nZemin = null;
const tX = (t) => ((-t - 0) / 25) * nW;                   // 0 °C solda, −25 °C sağda
const nemY = (n) => (1 - n) * nH;
const xT = (x) => -Math.max(1, Math.min(25, (x / nW) * 25));
const yNem = (y) => Math.max(0, Math.min(1, 1 - y / nH));

function nakayaBoyutla() {
  const r = nakaya.getBoundingClientRect();
  const d = Math.min(2, devicePixelRatio || 1);
  nW = r.width;
  nH = r.height;
  nakaya.width = Math.round(nW * d);
  nakaya.height = Math.round(nH * d);
  nctx.setTransform(d, 0, 0, d, 0, 0);
  // zemin: dallanma haritası, düşük çözünürlükte bir kez
  const zw = 96;
  const zh = 40;
  const z = document.createElement('canvas');
  z.width = zw;
  z.height = zh;
  const zc = z.getContext('2d');
  const im = zc.createImageData(zw, zh);
  for (let y = 0; y < zh; y++) {
    for (let x = 0; x < zw; x++) {
      const t = -((x + 0.5) / zw) * 25;
      const n = 1 - (y + 0.5) / zh;
      const dd = dallanma(Math.min(-0.5, t), n);
      const sutun = t < -4 && t > -10 ? 1 : 0;
      const o = (y * zw + x) * 4;
      im.data[o] = 18 + 70 * dd + 18 * sutun;
      im.data[o + 1] = 34 + 92 * dd + 6 * sutun;
      im.data[o + 2] = 66 + 130 * dd - 10 * sutun;
      im.data[o + 3] = 255;
    }
  }
  zc.putImageData(im, 0, 0);
  nZemin = z;
  nakayaCiz();
}

function nakayaCiz() {
  if (!nZemin) return;
  nctx.imageSmoothingEnabled = true;
  nctx.drawImage(nZemin, 0, 0, nW, nH);
  nctx.font = '10px ui-monospace, Menlo, monospace';
  nctx.fillStyle = 'rgba(214, 228, 250, 0.72)';
  nctx.textAlign = 'center';
  nctx.fillText('levha', tX(-2), nH - 8);
  nctx.fillText('sütun', tX(-7), nH - 8);
  nctx.fillText('dendrit', tX(-15), 14);
  nctx.fillText('levha', tX(-15), nH - 8);
  nctx.fillText('levha', tX(-23), nH - 8);
  nctx.strokeStyle = 'rgba(214, 228, 250, 0.16)';
  nctx.setLineDash([2, 3]);
  for (const t of [-4, -10, -22]) {
    nctx.beginPath();
    nctx.moveTo(tX(t), 0);
    nctx.lineTo(tX(t), nH);
    nctx.stroke();
  }
  nctx.setLineDash([]);
  if (durum.hava === 'yolculuk' && durum.duraklar) {
    // yolculuk: geçilen kısım parlak
    const oran = Math.min(1, k.radius / (k.R - 6));
    nctx.lineWidth = 1.5;
    nctx.strokeStyle = 'rgba(232, 241, 255, 0.35)';
    nctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const c = yoldaki(durum.duraklar, i / 60);
      i ? nctx.lineTo(tX(c.t), nemY(c.nem)) : nctx.moveTo(tX(c.t), nemY(c.nem));
    }
    nctx.stroke();
    nctx.strokeStyle = 'rgba(244, 249, 255, 0.95)';
    nctx.beginPath();
    for (let i = 0; i <= 60 * oran; i++) {
      const c = yoldaki(durum.duraklar, i / 60);
      i ? nctx.lineTo(tX(c.t), nemY(c.nem)) : nctx.moveTo(tX(c.t), nemY(c.nem));
    }
    nctx.stroke();
  }
  const c = durum.anlik ?? { t: durum.t, nem: durum.nem };
  nctx.fillStyle = '#ffffff';
  nctx.strokeStyle = '#3d6fb8';
  nctx.lineWidth = 2;
  nctx.beginPath();
  nctx.arc(tX(c.t), nemY(c.nem), 5, 0, Math.PI * 2);
  nctx.fill();
  nctx.stroke();
}

function koşulSec(t, nem, kaynak) {
  durum.t = Math.max(SICAKLIK.min, Math.min(SICAKLIK.max, Math.round(t * 2) / 2));
  durum.nem = Math.max(0, Math.min(1, Math.round(nem * 100) / 100));
  if (durum.hava !== 'el' && kaynak !== 'hazir') {
    durum.hava = 'el';
    durum.duraklar = null;
  }
  if (!durum.bitti && k.steps > 0) durum.gecmis.push({ adim: k.steps, t: durum.t, nem: durum.nem });
  parametreleriGuncelle();
  adresYaz();
  arayuzYaz();
}

let surukle = false;
nakaya.addEventListener('pointerdown', (e) => {
  surukle = true;
  nakaya.setPointerCapture(e.pointerId);
  koşulSec(xT(e.offsetX), yNem(e.offsetY));
});
nakaya.addEventListener('pointermove', (e) => surukle && koşulSec(xT(e.offsetX), yNem(e.offsetY)));
nakaya.addEventListener('pointerup', () => (surukle = false));
nakaya.addEventListener('keydown', (e) => {
  const c = { ArrowLeft: [0.5, 0], ArrowRight: [-0.5, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key];
  if (!c) return;
  e.preventDefault();
  e.stopPropagation();
  const m = e.shiftKey ? 4 : 1;
  koşulSec(durum.t + c[0] * m, durum.nem + c[1] * m);
});

// ---------- Arayüz ----------
function arayuzYaz() {
  durum.degistiArayuz = k.steps;
  const c = durum.anlik ?? { t: durum.t, nem: durum.nem };
  for (const b of document.querySelectorAll('[data-hava]')) b.setAttribute('aria-pressed', String(b.dataset.hava === durum.hava));
  const sic = $('#sicaklik');
  const nem = $('#nem');
  if (document.activeElement !== sic) sic.value = String(c.t);
  if (document.activeElement !== nem) nem.value = String(c.nem);
  $('#o-sicaklik').textContent = fmtT(c.t);
  $('#o-nem').textContent = fmtNem(c.nem);
  $('#bicim').textContent = durum.bitti ? `${biçimSonucu()} · tamam` : bicimAdi(c.t, c.nem);
  nakaya.setAttribute('aria-valuetext', `${fmtT(c.t)}, nem ${fmtNem(c.nem)}: ${bicimAdi(c.t, c.nem)}`);
  $('#s-adim').textContent = k.steps.toLocaleString('tr-TR');
  $('#s-cap').textContent = k.radius ? `${capMm()} mm` : '–';
  $('#s-dolu').textContent = k.radius > 3 ? `%${Math.round(fullness(k) * 100)}` : '–';
  $('#s-sure').textContent = k.steps ? `${sureDk()} dk` : '–';
  $('#dur').setAttribute('aria-pressed', String(durum.dur));
  $('#dur').firstChild.textContent = durum.dur ? 'Sürdür ' : 'Duraklat ';
  $('#hiz').firstChild.textContent = `Hız ${HIZLAR[durum.hiz].ad} `;
  $('#buhar').setAttribute('aria-pressed', String(durum.buhar));
  $('#yagsin').checked = durum.yagsin;
  nakayaCiz();
}

function havaSec(ad) {
  durum.hava = ad;
  if (Object.hasOwn(HAZIR, ad)) {
    durum.t = HAZIR[ad].t;
    durum.nem = HAZIR[ad].nem;
  }
  yeniTane();
}
for (const b of document.querySelectorAll('[data-hava]')) b.addEventListener('click', () => havaSec(b.dataset.hava));
$('#sicaklik').addEventListener('input', (e) => koşulSec(Number(e.target.value), durum.anlik?.nem ?? durum.nem));
$('#nem').addEventListener('input', (e) => koşulSec(durum.anlik?.t ?? durum.t, Number(e.target.value)));
$('#yeni').addEventListener('click', () => yeniTane());
const duraklat = () => {
  durum.dur = !durum.dur;
  arayuzYaz();
};
$('#dur').addEventListener('click', duraklat);
const hizDegis = () => {
  durum.hiz = (durum.hiz + 1) % HIZLAR.length;
  arayuzYaz();
};
$('#hiz').addEventListener('click', hizDegis);
const buharDegis = () => {
  durum.buhar = !durum.buhar;
  durum.degisti = true;
  arayuzYaz();
};
$('#buhar').addEventListener('click', buharDegis);
$('#yagsin').addEventListener('change', (e) => {
  durum.yagsin = e.target.checked;
  if (durum.yagsin && durum.bitti) durum.sonraki = performance.now() + 2500;
});
$('#kaydet').addEventListener('click', kaydet);

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input[type=range]')) return;
  const tus = e.key.toLocaleLowerCase('tr');
  if (tus === 'n') yeniTane();
  else if (tus === ' ' && !e.target.closest('button')) {
    e.preventDefault();
    duraklat();
  } else if (tus === 'h') hizDegis();
  else if (tus === 'b') buharDegis();
  else if (tus === 's') kaydet();
  else if (tus === 'y') {
    durum.yagsin = !durum.yagsin;
    if (durum.yagsin && durum.bitti) durum.sonraki = performance.now() + 1500;
    arayuzYaz();
  }
});

// ---------- Koleksiyon ve kayıt ----------
function kucukResim(boyut) {
  const c = document.createElement('canvas');
  c.width = c.height = boyut;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(boyut / 2, boyut / 2, 0, boyut / 2, boyut / 2, boyut * 0.7);
  g.addColorStop(0, '#13213f');
  g.addColorStop(1, '#05080f');
  x.fillStyle = g;
  x.fillRect(0, 0, boyut, boyut);
  x.imageSmoothingQuality = 'high';
  x.drawImage(kristal, 0, 0, boyut, boyut);
  return c;
}

function koleksiyonaEkle(ad) {
  const kayit = {
    ad,
    hava: durum.hava,
    tohum: durum.tohum,
    gecmis: durum.hava === 'yolculuk' ? null : [...durum.gecmis],
    resim: kucukResim(160).toDataURL('image/webp', 0.85),
    cap: capMm(),
  };
  koleksiyon.unshift(kayit);
  koleksiyon.length = Math.min(koleksiyon.length, 8);
  const ol = $('#koleksiyon');
  ol.replaceChildren(...koleksiyon.map((x, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.title = `${x.ad}, ${x.cap} mm · yeniden büyüt`;
    b.setAttribute('aria-label', `${i + 1}. tane: ${x.ad}, ${x.cap} milimetre. Aynı yoldan yeniden büyüt.`);
    const img = document.createElement('img');
    img.src = x.resim;
    img.alt = '';
    b.append(img);
    b.addEventListener('click', () => {
      durum.hava = x.hava;
      yeniTane(x.hava === 'yolculuk' ? { tohum: x.tohum } : { gecmis: x.gecmis });
    });
    li.append(b);
    return li;
  }));
  $('#k-sayi').textContent = `· ${koleksiyon.length}`;
}

function kaydet() {
  const c = kucukResim(Math.min(1600, Math.max(800, D)));
  const a = document.createElement('a');
  a.download = `kar-tanesi-${durum.hava === 'yolculuk' ? durum.tohum : `${Math.round(-durum.t)}C-${Math.round(durum.nem * 100)}`}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
  $('#status').textContent = 'Kar tanesi PNG olarak kaydedildi.';
}

// ---------- Adres ----------
function adresYaz() {
  const h = durum.hava === 'yolculuk' ? `#y=${durum.tohum}` : durum.hava === 'el' ? `#t=${durum.t}&n=${durum.nem}` : `#h=${durum.hava}`;
  if (location.hash !== h) history.replaceState(null, '', h);
}

function adresOku() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (q.has('y') && /^\d{1,9}$/.test(q.get('y'))) return { hava: 'yolculuk', tohum: Number(q.get('y')) };
  if (q.has('h') && Object.hasOwn(HAZIR, q.get('h'))) return { hava: q.get('h') };
  const t = Number(q.get('t'));
  const n = Number(q.get('n'));
  if (q.has('t') && q.has('n') && Number.isFinite(t) && Number.isFinite(n)) return { hava: 'el', t, nem: n };
  return { hava: 'yolculuk' };
}

// ---------- Başlangıç ----------
const ilk = adresOku();
durum.hava = ilk.hava;
if (Object.hasOwn(HAZIR, ilk.hava)) Object.assign(durum, HAZIR[ilk.hava]);
if (ilk.hava === 'el') {
  durum.t = Math.max(SICAKLIK.min, Math.min(SICAKLIK.max, ilk.t));
  durum.nem = Math.max(0, Math.min(1, ilk.nem));
}
yeniTane(ilk.tohum ? { tohum: ilk.tohum } : {});
boyutla();
addEventListener('resize', () => {
  clearTimeout(boyutla.z);
  boyutla.z = setTimeout(boyutla, 150);
});
requestAnimationFrame(kare);
