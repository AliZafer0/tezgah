import {
  G, SES_HIZI, KALIBRELER, surukleme, adim, cikisHizi, patlamaHizi,
  uzaklik, sesDuzeyi, sesKesim, kureYonu, halkaYonleri, mulberry32,
} from './fizik.js';

// ---------- Veri ----------
const TURLER = Object.freeze({
  sakayik: { ad: 'Şakayık', aciklama: 'Küre biçiminde, izsiz yıldızlar' },
  krizantem: { ad: 'Krizantem', aciklama: 'Yıldızlar arkalarında kıvılcım bırakır' },
  halka: { ad: 'Halka', aciklama: 'Eğik bir çember: gözüne elips görünür' },
  sogut: { ad: 'Söğüt', aciklama: 'Ağır kömür yıldızları, uzun süre sarkar' },
  palmiye: { ad: 'Palmiye', aciklama: 'Birkaç iri kuyrukluyıldız' },
  citirti: { ad: 'Çıtırtı', aciklama: 'Yıldızlar sönerken çatırdayarak parçalanır' },
});
const RENKLER = Object.freeze({
  sr: { ad: 'Kırmızı', tuz: 'Stronsiyum', rgb: [255, 62, 52], not: 'Stronsiyum karbonat ya da nitrat: SrCl molekülü kırmızı ışır.' },
  ca: { ad: 'Turuncu', tuz: 'Kalsiyum', rgb: [255, 140, 40], not: 'Kalsiyum tuzları: CaCl ve CaOH turuncu ışır.' },
  na: { ad: 'Sarı', tuz: 'Sodyum', rgb: [255, 212, 70], not: 'Sodyumun 589 nm çizgisi o kadar güçlüdür ki öbür renkleri bastırır.' },
  ba: { ad: 'Yeşil', tuz: 'Baryum', rgb: [96, 255, 120], not: 'Baryum nitrat ya da klorat: BaCl molekülü yeşil ışır.' },
  cu: { ad: 'Mavi', tuz: 'Bakır', rgb: [80, 130, 255], not: 'En zor renk: CuCl yaklaşık 1200 °C üstünde bozulur, bu yüzden mavi yıldızlar soluk kalır.' },
  mor: { ad: 'Mor', tuz: 'Stronsiyum + bakır', rgb: [196, 96, 255], not: 'Kırmızı ve mavi vericiler aynı yıldızda.' },
  mg: { ad: 'Beyaz', tuz: 'Magnezyum, alüminyum', rgb: [255, 248, 232], not: 'Metal tozu çok sıcak yanar; ışık akkor ve beyazdır.' },
  karisik: { ad: 'Karışık', tuz: 'Her kabukta başka', rgb: null, not: 'Her kabuk iki ya da üç tuzdan karışık yıldız taşır.' },
});
const KOMUR = [255, 168, 64]; // söğüt ve kıvılcımlar: kömür ve demir tozu
const RENK_ANAHTAR = Object.keys(RENKLER).filter((r) => r !== 'karisik');
const KALIBRE_ANAHTAR = Object.keys(KALIBRELER).map(Number);

const sayi = (n, b = 0) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b }).format(n);
const $ = (s) => document.querySelector(s);
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Durum (adres çubuğunda) ----------
const durum = { tur: 'sakayik', renk: 'karisik', kalibre: 6, uzaklik: 800, gosteri: false, ses: false };
function hashOku() {
  const q = new URLSearchParams(location.hash.slice(1));
  const t = q.get('t');
  if (t && Object.hasOwn(TURLER, t)) durum.tur = t;
  const r = q.get('r');
  if (r && Object.hasOwn(RENKLER, r)) durum.renk = r;
  const k = Number(q.get('k'));
  if (KALIBRE_ANAHTAR.includes(k)) durum.kalibre = k;
  const d = Number(q.get('d'));
  if (Number.isInteger(d) && d >= 200 && d <= 3000 && d % 50 === 0) durum.uzaklik = d;
  durum.gosteri = q.get('g') === '1' && !azHareket;
}
function hashYaz() {
  const q = new URLSearchParams({ t: durum.tur, r: durum.renk, k: String(durum.kalibre), d: String(durum.uzaklik) });
  if (durum.gosteri) q.set('g', '1');
  try {
    history.replaceState(null, '', '#' + q);
  } catch {
    /* korumalı çerçevede adres yazılamıyorsa durum yalnız bellekte kalır */
  }
}

// ---------- Tuval ----------
const sahne = $('.sahne');
const zemin = $('#zemin');
const isik = $('#isik');
const yansima = $('#yansima');
const zc = zemin.getContext('2d');
const ic = isik.getContext('2d');
const yc = yansima.getContext('2d');
const SU_ORAN = 0.13;
let W = 0, H = 0, dpr = 1, zeminY = 0, olcek = 1;
const ekranX = (x) => W / 2 + x * olcek;
const ekranY = (y) => zeminY - y * olcek;

function boyutla() {
  const r = sahne.getBoundingClientRect();
  W = Math.max(280, Math.round(r.width));
  H = Math.max(320, Math.round(r.height));
  dpr = Math.min(devicePixelRatio || 1, 2);
  if (W * H * dpr * dpr > 2.6e6) dpr = Math.max(1, Math.sqrt(2.6e6 / (W * H))); // işlemciyi koru
  zeminY = Math.round(H * (1 - SU_ORAN));
  olcek = Math.min((zeminY * 0.86) / 300, W / 340); // 300 m gök yüksekliği, dar ekranda en az 340 m genişlik
  for (const c of [zemin, isik]) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  yansima.width = Math.round(W * dpr);
  yansima.height = Math.round((H - zeminY) * dpr);
  yansima.style.top = zeminY + 'px';
  yansima.style.height = H - zeminY + 'px';
  zeminCiz();
  ic.setTransform(1, 0, 0, 1, 0, 0);
  ic.clearRect(0, 0, isik.width, isik.height);
  ciz();
}

const parilti = new Map();
function parıltıSprite(rgb) {
  const key = rgb.join(',');
  let c = parilti.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.18, `rgba(${key},0.95)`);
  gr.addColorStop(0.45, `rgba(${key},0.28)`);
  gr.addColorStop(1, `rgba(${key},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  parilti.set(key, c);
  return c;
}

function zeminCiz() {
  const c = zc;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const gok = c.createLinearGradient(0, 0, 0, zeminY);
  gok.addColorStop(0, '#03040b');
  gok.addColorStop(0.7, '#0a1024');
  gok.addColorStop(1, '#1a1c33');
  c.fillStyle = gok;
  c.fillRect(0, 0, W, zeminY);
  const rng = mulberry32(2027);
  // yıldızlar
  for (let i = 0; i < Math.round((W * zeminY) / 5200); i++) {
    c.fillStyle = `rgba(220,226,255,${0.15 + rng() * 0.45})`;
    const s = rng() < 0.08 ? 1.6 : 1;
    c.fillRect(rng() * W, rng() * zeminY * 0.8, s, s);
  }
  // yükseklik cetveli (sol kenar)
  c.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.textBaseline = 'middle';
  for (let m = 50; m <= 300; m += 50) {
    const y = ekranY(m);
    if (y < 14) break;
    c.fillStyle = 'rgba(180,190,230,0.22)';
    c.fillRect(0, y, m % 100 ? 6 : 12, 1);
    if (m % 100 === 0 && y > 110) {
      c.fillStyle = 'rgba(180,190,230,0.42)';
      c.fillText(`${m} m`, 16, y);
    }
  }
  // tepeler
  c.fillStyle = '#0b0e1c';
  c.beginPath();
  c.moveTo(0, zeminY);
  for (let x = 0; x <= W; x += 8) c.lineTo(x, zeminY - 18 - 14 * Math.sin(x / 190) - 9 * Math.sin(x / 63 + 1.3));
  c.lineTo(W, zeminY);
  c.fill();
  // kent silueti
  c.fillStyle = '#05060d';
  const pencereler = [];
  for (let x = -10; x < W; ) {
    const gen = 12 + rng() * 30;
    const yuk = 8 + rng() ** 2 * 46 + (rng() < 0.06 ? 30 : 0);
    c.fillRect(x, zeminY - yuk, gen, yuk);
    for (let p = 0; p < (gen * yuk) / 90; p++) if (rng() < 0.35) pencereler.push([x + 2 + rng() * (gen - 4), zeminY - yuk + 3 + rng() * (yuk - 6)]);
    x += gen + (rng() < 0.2 ? rng() * 18 : 0);
  }
  for (const [x, y] of pencereler) {
    c.fillStyle = `rgba(255,${200 + Math.round(rng() * 40)},140,${0.25 + rng() * 0.4})`;
    c.fillRect(Math.round(x), Math.round(y), 1.5, 1.5);
  }
  // su
  const su = c.createLinearGradient(0, zeminY, 0, H);
  su.addColorStop(0, '#0b1022');
  su.addColorStop(1, '#03040a');
  c.fillStyle = su;
  c.fillRect(0, zeminY, W, H - zeminY);
  c.fillStyle = 'rgba(255,214,150,0.05)';
  for (let i = 0; i < 40; i++) c.fillRect(rng() * W, zeminY + 2 + rng() * (H - zeminY - 4), 6 + rng() * 30, 1);
}

// ---------- Benzetim ----------
let rng = mulberry32((Date.now() ^ 0x5eed) >>> 0);
const SINIR = 2600;
const parcaciklar = [];
const sesler = []; // { zaman, tur, r, guc }
let simT = 0;
let sonOlcum = null;
let calinanSes = 0;
let atisSayisi = 0;

const renkSec = (anahtar) => (anahtar === 'karisik' ? RENKLER[RENK_ANAHTAR[Math.floor(rng() * RENK_ANAHTAR.length)]].rgb : RENKLER[anahtar].rgb);

function ates(xOran, secim = {}) {
  const tur = secim.tur ?? durum.tur;
  const kalibre = secim.kalibre ?? durum.kalibre;
  const renk = secim.renk ?? durum.renk;
  const K = KALIBRELER[kalibre];
  const k = surukleme(K.cap, K.kutle);
  const hedefH = K.yukseklik * (0.96 + rng() * 0.08); // itici barutun dağılımı
  const { v0, t } = cikisHizi(hedefH, k);
  const aci = (rng() - 0.5) * 0.07; // havan borusu dikten birkaç derece sapar
  const x = ((xOran ?? 0.2 + rng() * 0.6) - 0.5) * (W / olcek);
  const renkler = renk === 'karisik' ? [renkSec('karisik'), renkSec('karisik'), rng() < 0.5 ? renkSec('karisik') : null].filter(Boolean) : [RENKLER[renk].rgb];
  parcaciklar.push({ cins: 'kabuk', x, y: 1, vx: v0 * Math.sin(aci), vy: v0 * Math.cos(aci), k, fitil: t, tur, kalibre, renkler, v0, yukselme: t });
  sesler.push({ zaman: simT + uzaklik(x, 0, durum.uzaklik) / SES_HIZI, tur: 'kalkis', r: uzaklik(x, 0, durum.uzaklik), guc: kalibre / 8 });
  atisSayisi++;
  uyan();
  return { x, v0, t };
}

function yildizEkle(p) {
  if (parcaciklar.length >= SINIR) return false;
  parcaciklar.push(p);
  return true;
}

function patla(s, kullanici) {
  const K = KALIBRELER[s.kalibre];
  const R = K.yaricap * (0.92 + rng() * 0.16);
  const inc = s.kalibre;
  let n, k, T, omur, boyut = 1, iz = 0, yonler;
  let renkler = s.renkler;
  switch (s.tur) {
    case 'krizantem': n = 46 + 10 * inc; k = 0.014; T = 1.15; omur = [1.9, 2.5]; iz = 0.035; break;
    case 'halka': n = 34 + 6 * inc; k = 0.016; T = 1.05; omur = [1.7, 2.1]; yonler = halkaYonleri(n, rng); break;
    case 'sogut': n = 38 + 8 * inc; k = 0.032; T = 1.7; omur = [3.6, 4.6]; iz = 0.1; renkler = [KOMUR]; break;
    case 'palmiye': n = 8 + inc; k = 0.006; T = 1.3; omur = [2.4, 3]; boyut = 2.1; iz = 0.012; break;
    case 'citirti': n = 30 + 6 * inc; k = 0.02; T = 1.05; omur = [1.2, 1.7]; break;
    default: n = 64 + 14 * inc; k = 0.016; T = 1.1; omur = [1.6, 2.2];
  }
  const Rk = s.tur === 'sogut' ? R * 0.75 : s.tur === 'palmiye' ? R * 0.9 : R;
  const hiz = patlamaHizi(Rk, k, T);
  for (let i = 0; i < n; i++) {
    const [dx, dy, dz] = yonler ? yonler[i] : kureYonu(rng);
    const h = hiz * (0.94 + rng() * 0.12);
    const parlak = 0.75 + 0.25 * Math.abs(dz); // bakış doğrultusundakiler daha yoğun görünür
    yildizEkle({
      cins: 'yildiz', x: s.x, y: s.y, vx: s.vx * 0.3 + dx * h, vy: s.vy * 0.3 + dy * h + (s.tur === 'palmiye' ? hiz * 0.15 : 0),
      k, yas: 0, omur: omur[0] + rng() * (omur[1] - omur[0]), rgb: renkler[i % renkler.length], boyut, iz, izSayac: rng() * iz, parlak,
      titrek: s.tur === 'sogut' || s.tur === 'krizantem', citir: s.tur === 'citirti',
    });
  }
  if (s.tur === 'halka') {
    for (let i = 0; i < 10 + inc; i++) {
      const [dx, dy] = kureYonu(rng);
      const h = patlamaHizi(R * 0.22, k, T);
      yildizEkle({ cins: 'yildiz', x: s.x, y: s.y, vx: dx * h, vy: dy * h, k, yas: 0, omur: 1.4, rgb: RENKLER.mg.rgb, boyut: 0.8, iz: 0, izSayac: 0, parlak: 0.8 });
    }
  }
  if (!azHareket) parcaciklar.push({ cins: 'parlama', x: s.x, y: s.y, yas: 0, omur: 0.35, R, rgb: renkler[0] });
  const r = uzaklik(s.x, s.y, durum.uzaklik);
  const gecikme = r / SES_HIZI;
  sesler.push({ zaman: simT + gecikme, tur: 'patlama', r, guc: 0.45 + inc / 14 });
  sonOlcum = { patlamaT: simT, gecikme, r, y: s.y, v0: s.v0, t: s.yukselme, hiz, son: Math.sqrt(G / k), tur: s.tur, kalibre: inc, kullanici };
  if (kullanici) olcumYaz(true);
}

function kivilcim(p) {
  if (parcaciklar.length >= SINIR - 200) return;
  parcaciklar.push({
    cins: 'kivilcim', x: p.x, y: p.y, vx: p.vx * 0.2 + (rng() - 0.5) * 6, vy: p.vy * 0.2 + (rng() - 0.5) * 6,
    k: 0.09, yas: 0, omur: p.rgb === KOMUR ? 0.9 + rng() * 0.8 : 0.35 + rng() * 0.3, rgb: p.rgb === KOMUR || p.cins === 'kabuk' ? KOMUR : [255, 236, 200],
  });
}

const DT = 1 / 120;
function ilerle(sn) {
  let kalan = Math.min(sn, 0.25);
  while (kalan > 1e-9) {
    const dt = Math.min(DT, kalan);
    kalan -= dt;
    simT += dt;
    for (let i = parcaciklar.length - 1; i >= 0; i--) {
      const p = parcaciklar[i];
      if (p.cins === 'parlama') {
        p.yas += dt;
        if (p.yas > p.omur) parcaciklar.splice(i, 1);
        continue;
      }
      adim(p, p.k, dt);
      if (p.cins === 'kabuk') {
        p.fitil -= dt;
        if (p.tur === 'palmiye' || rng() < 0.4) kivilcim(p);
        if (p.fitil <= 0) {
          parcaciklar.splice(i, 1);
          patla(p, p.kullanici);
        }
        continue;
      }
      p.yas += dt;
      if (p.iz && p.yas < p.omur * 0.9) {
        p.izSayac -= dt;
        if (p.izSayac <= 0) {
          p.izSayac += p.iz;
          kivilcim(p);
        }
      }
      if (p.yas >= p.omur || p.y < -5) {
        if (p.citir && p.y > 0 && parcaciklar.length < SINIR) {
          for (let j = 0; j < 3; j++) parcaciklar.push({ cins: 'kivilcim', x: p.x + (rng() - 0.5) * 3, y: p.y + (rng() - 0.5) * 3, vx: 0, vy: 0, k: 0.2, yas: 0, omur: 0.06 + rng() * 0.05, rgb: [255, 255, 240], cat: true });
          // bir kabuğun çatırtıları tek ses kümesinde toplanır
          const r = uzaklik(p.x, p.y, durum.uzaklik);
          const son = sesler.findLast((s) => s.tur === 'citirti');
          if (!son || Math.abs(son.zaman - (simT + r / SES_HIZI)) > 0.25) sesler.push({ zaman: simT + r / SES_HIZI, tur: 'citirti', r, guc: 0.6 });
        }
        parcaciklar.splice(i, 1);
      }
    }
    if (durum.gosteri) {
      gosteriSayac -= dt;
      if (gosteriSayac <= 0) {
        gosteriSayac = 0.55 + rng() * 1.3;
        const turler = Object.keys(TURLER);
        ates(0.12 + rng() * 0.76, {
          tur: turler[Math.floor(rng() * turler.length)],
          kalibre: KALIBRE_ANAHTAR[Math.floor(rng() * KALIBRE_ANAHTAR.length)],
          renk: rng() < 0.5 ? 'karisik' : RENK_ANAHTAR[Math.floor(rng() * RENK_ANAHTAR.length)],
        });
      }
    }
    for (let i = sesler.length - 1; i >= 0; i--) {
      if (sesler[i].zaman <= simT) {
        sesCal(sesler[i]);
        sesler.splice(i, 1);
      }
    }
  }
}
let gosteriSayac = 0;

// ---------- Çizim ----------
function ciz() {
  const c = ic;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = `rgba(0,0,0,${azHareket ? 0.45 : 0.2})`;
  c.fillRect(0, 0, isik.width, isik.height);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.globalCompositeOperation = 'lighter';
  for (const p of parcaciklar) {
    const x = ekranX(p.x);
    const y = ekranY(p.y);
    if (p.cins === 'parlama') {
      const a = 0.16 * (1 - p.yas / p.omur);
      const r = p.R * olcek * 2.6;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${p.rgb},${a})`);
      g.addColorStop(1, `rgba(${p.rgb},0)`);
      c.globalAlpha = 1;
      c.fillStyle = g;
      const ust = Math.max(0, y - r);
      if (Math.min(zeminY, y + r) > ust) c.fillRect(x - r, ust, r * 2, Math.min(zeminY, y + r) - ust);
      continue;
    }
    if (y > zeminY || y < -20 || x < -20 || x > W + 20) continue;
    if (p.cins === 'kabuk') {
      c.globalAlpha = 0.7;
      c.fillStyle = '#ffd9a0';
      c.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
      continue;
    }
    const t = p.yas / p.omur;
    let a = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
    if (p.titrek && t > 0.5) a *= 0.55 + rng() * 0.45;
    if (p.cins === 'kivilcim') {
      c.globalAlpha = p.cat ? 1 : a * 0.7;
      c.fillStyle = `rgb(${p.rgb})`;
      const s = p.cat ? 2.4 : 1.1;
      c.fillRect(x - s / 2, y - s / 2, s, s);
      continue;
    }
    c.globalAlpha = a * p.parlak;
    const s = (6 + 3 * p.boyut) * (t < 0.08 ? 1.4 : 1);
    c.drawImage(parıltıSprite(p.rgb), x - s, y - s, s * 2, s * 2);
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  // suya yansıma: ufkun hemen üstündeki gök şeridi ters çevrilip basılır
  const suH = H - zeminY;
  const kaynak = Math.min(zeminY, suH * 2.4);
  yc.setTransform(1, 0, 0, 1, 0, 0);
  yc.clearRect(0, 0, yansima.width, yansima.height);
  yc.setTransform(1, 0, 0, -1, 0, yansima.height);
  yc.globalAlpha = 0.42;
  yc.drawImage(isik, 0, (zeminY - kaynak) * dpr, isik.width, kaynak * dpr, 0, 0, yansima.width, yansima.height);
  yc.globalAlpha = 1;
  // gecikme çubuğu
  if (sonOlcum) {
    const o = Math.min(1, Math.max(0, (simT - sonOlcum.patlamaT) / sonOlcum.gecikme));
    cubuk.style.transform = `scaleX(${o})`;
    cubuk.classList.toggle('geldi', o >= 1);
  }
}

// ---------- Döngü ----------
let calisiyor = false;
let elle = false;
let onceki = 0;
let bosKare = 0;
function uyan() {
  if (calisiyor || elle || document.hidden) return;
  calisiyor = true;
  bosKare = 0;
  onceki = performance.now();
  requestAnimationFrame(kare);
}
function kare(simdi) {
  if (elle || document.hidden) return (calisiyor = false);
  const dt = Math.min(0.1, (simdi - onceki) / 1000);
  onceki = simdi;
  ilerle(dt);
  ciz();
  const bos = !parcaciklar.length && !durum.gosteri && !sesler.length;
  bosKare = bos ? bosKare + 1 : 0;
  if (bosKare > 90) {
    calisiyor = false; // iz soldu, işlemciyi bırak
    return;
  }
  requestAnimationFrame(kare);
}
document.addEventListener('visibilitychange', () => !document.hidden && uyan());

// ---------- Ses ----------
let ac = null, gurultu = null, ana = null;
function sesKur() {
  if (ac) return ac.resume();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  gurultu = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const v = gurultu.getChannelData(0);
  const r = mulberry32(11);
  for (let i = 0; i < v.length; i++) v[i] = r() * 2 - 1;
  const sik = ac.createDynamicsCompressor();
  sik.threshold.value = -14;
  sik.ratio.value = 6;
  ana = ac.createGain();
  ana.gain.value = 0.8;
  ana.connect(sik).connect(ac.destination);
}
function sesCal(s) {
  calinanSes++;
  if (!durum.ses || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + 0.01;
  const duzey = sesDuzeyi(s.r) * s.guc;
  const kesim = sesKesim(s.r);
  const kaynak = ac.createBufferSource();
  kaynak.buffer = gurultu;
  const sz = ac.createBiquadFilter();
  const g = ac.createGain();
  if (s.tur === 'patlama') {
    sz.type = 'lowpass';
    sz.frequency.value = kesim;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(duzey, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    kaynak.start(t, rng() * 0.2, 1.9);
    // gövdedeki alçak gümleme
    const o = ac.createOscillator();
    const og = ac.createGain();
    o.frequency.setValueAtTime(75, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.5);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(duzey * 0.9, t + 0.01);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(og).connect(ana);
    o.start(t);
    o.stop(t + 0.75);
  } else if (s.tur === 'kalkis') {
    sz.type = 'bandpass';
    sz.frequency.value = Math.min(kesim, 420);
    sz.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(duzey * 0.5, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    kaynak.start(t, rng() * 0.5, 0.25);
  } else {
    // çatırtı: kısa, rastgele aralıklı tıkırtılar
    sz.type = 'highpass';
    sz.frequency.value = Math.min(2500, kesim * 0.6);
    g.gain.setValueAtTime(0, t);
    let u = t;
    for (let i = 0; i < 26; i++) {
      u += 0.008 + rng() * 0.035;
      g.gain.setValueAtTime(duzey * (0.3 + rng() * 0.6), u);
      g.gain.setValueAtTime(0, u + 0.004);
    }
    kaynak.start(t, 0, u - t + 0.05);
  }
  kaynak.connect(sz).connect(g).connect(ana);
}

// ---------- Arayüz ----------
const cubuk = $('#gecikme-cubuk');
function olcumYaz(duyur) {
  const o = sonOlcum;
  if (!o) return;
  $('#o-cikis').textContent = `${sayi(o.v0)} m/s (${sayi(o.v0 * 3.6)} km/sa)`;
  $('#o-sure').textContent = `${sayi(o.t, 1)} s`;
  $('#o-yukseklik').textContent = `${sayi(o.y)} m`;
  $('#o-yildiz').textContent = `${sayi(o.hiz)} → ${sayi(o.son)} m/s`;
  $('#o-uzaklik').textContent = `${sayi(o.r)} m`;
  $('#o-gecikme').textContent = `${sayi(o.gecikme, 2)} s`;
  if (duyur) {
    $('#son-atis').textContent = `${o.kalibre} inçlik ${TURLER[o.tur].ad.toLocaleLowerCase('tr')} ${sayi(o.y)} metrede patladı. Işık hemen geldi; ses ${sayi(o.r)} metreyi ${sayi(o.gecikme, 1)} saniyede aşacak.`;
  }
}

// WAI-ARIA radyo grubu: tek sekme durağı, oklarla gezinti, seçim anında uygulanır.
function radyoGrubu(kok, secenekler, secili, sec) {
  const dugmeler = secenekler.map(({ deger, etiket, ipucu, renk }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.deger = String(deger);
    if (renk) {
      const s = document.createElement('span');
      s.className = 'ornek';
      s.style.background = renk;
      s.setAttribute('aria-hidden', 'true');
      b.append(s);
    }
    const e = document.createElement('span');
    e.textContent = etiket;
    b.append(e);
    if (ipucu) b.title = ipucu;
    b.addEventListener('click', () => {
      isaretle(deger);
      sec(deger);
    });
    kok.append(b);
    return b;
  });
  function isaretle(deger) {
    for (const b of dugmeler) {
      const on = b.dataset.deger === String(deger);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
  }
  kok.addEventListener('keydown', (e) => {
    const i = dugmeler.indexOf(document.activeElement);
    if (i < 0) return;
    const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: dugmeler.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    const b = dugmeler[(j + dugmeler.length) % dugmeler.length];
    b.focus();
    b.click();
  });
  isaretle(secili);
  return isaretle;
}

hashOku();
const turIsaret = radyoGrubu($('#turler'), Object.entries(TURLER).map(([deger, t]) => ({ deger, etiket: t.ad, ipucu: t.aciklama })), durum.tur, (d) => {
  durum.tur = d;
  renkNotu();
  hashYaz();
});
const renkIsaret = radyoGrubu($('#renkler'), Object.entries(RENKLER).map(([deger, r]) => ({
  deger, etiket: r.ad, ipucu: r.tuz,
  renk: r.rgb ? `rgb(${r.rgb})` : 'conic-gradient(rgb(255,62,52), rgb(255,212,70), rgb(96,255,120), rgb(80,130,255), rgb(196,96,255), rgb(255,62,52))',
})), durum.renk, (d) => {
  durum.renk = d;
  renkNotu();
  hashYaz();
});
const kalibreIsaret = radyoGrubu($('#kalibreler'), KALIBRE_ANAHTAR.map((k) => ({ deger: k, etiket: `${k}″`, ipucu: `${k} inç: yaklaşık ${KALIBRELER[k].yukseklik} m` })), durum.kalibre, (d) => {
  durum.kalibre = Number(d);
  hashYaz();
});
function renkNotu() {
  const r = RENKLER[durum.renk];
  $('#renk-not').textContent = durum.tur === 'sogut'
    ? 'Söğüt yıldızları kömür ve demir tozudur: renk seçimi uygulanmaz, hep altın sarısı yanar.'
    : `${r.tuz}. ${r.not}`;
}
renkNotu();

const uzaklikGiris = $('#uzaklik');
const uzaklikCikti = $('#uzaklik-cikti');
function uzaklikYaz() {
  uzaklikGiris.value = String(durum.uzaklik);
  uzaklikCikti.textContent = `${sayi(durum.uzaklik)} m · ses ${sayi(durum.uzaklik / SES_HIZI, 1)} s`;
  uzaklikGiris.setAttribute('aria-valuetext', `${sayi(durum.uzaklik)} metre`);
}
uzaklikGiris.addEventListener('input', () => {
  durum.uzaklik = Number(uzaklikGiris.value);
  uzaklikYaz();
  hashYaz();
});
uzaklikYaz();

const otoDugme = $('#oto');
function gosteriAyarla(acik) {
  durum.gosteri = acik;
  otoDugme.setAttribute('aria-pressed', String(acik));
  otoDugme.textContent = acik ? 'Gösteriyi durdur' : 'Gösteri';
  gosteriSayac = 0.2;
  hashYaz();
  if (acik) uyan();
}
otoDugme.addEventListener('click', () => gosteriAyarla(!durum.gosteri));
gosteriAyarla(durum.gosteri);

const sesDugme = $('#ses');
sesDugme.addEventListener('click', async () => {
  durum.ses = !durum.ses;
  if (durum.ses) await sesKur();
  sesDugme.setAttribute('aria-pressed', String(durum.ses));
  sesDugme.textContent = durum.ses ? 'Sesi kapat' : 'Sesi aç';
});

function kullaniciAtisi(xOran, secim) {
  const s = ates(xOran, secim);
  const son = parcaciklar[parcaciklar.length - 1];
  if (son?.cins === 'kabuk') son.kullanici = true;
  $('#ipucu').hidden = true;
  return s;
}
$('#ates').addEventListener('click', () => kullaniciAtisi());
isik.addEventListener('pointerdown', (e) => {
  const r = isik.getBoundingClientRect();
  if (e.clientY - r.top > zeminY) return;
  kullaniciAtisi(Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width)));
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest?.('input, button, summary, select, textarea, a')) return;
  if (e.key === ' ' || (e.key === 'Enter' && e.target === isik)) {
    e.preventDefault();
    kullaniciAtisi();
  } else if (e.key === 'a' || e.key === 'A') gosteriAyarla(!durum.gosteri);
  else if (/^[1-6]$/.test(e.key)) {
    const t = Object.keys(TURLER)[Number(e.key) - 1];
    durum.tur = t;
    turIsaret(t);
    renkNotu();
    hashYaz();
  }
});
addEventListener('hashchange', () => {
  hashOku();
  turIsaret(durum.tur);
  renkIsaret(durum.renk);
  kalibreIsaret(durum.kalibre);
  renkNotu();
  uzaklikYaz();
  gosteriAyarla(durum.gosteri);
});

new ResizeObserver(() => boyutla()).observe(sahne);
boyutla();
hashYaz();

// ---------- Test kancası: zamanı elle ilerlet ----------
window.fisek = Object.freeze({
  ilerle(ms) {
    elle = true;
    calisiyor = false;
    const kareler = Math.ceil(ms / (1000 / 60));
    for (let i = 0; i < kareler; i++) {
      ilerle(Math.min(1 / 60, ms / 1000 - i / 60));
      ciz();
    }
    return this.durum();
  },
  ates: (xOran, secim) => kullaniciAtisi(xOran, secim),
  tohum(n) {
    rng = mulberry32(n >>> 0);
  },
  durum: () => ({
    simT: +simT.toFixed(3), parcacik: parcaciklar.length, kabuk: parcaciklar.filter((p) => p.cins === 'kabuk').length,
    yildiz: parcaciklar.filter((p) => p.cins === 'yildiz').length, bekleyenSes: sesler.map((s) => ({ tur: s.tur, kalan: +(s.zaman - simT).toFixed(3) })),
    calinanSes, atisSayisi, son: sonOlcum && { ...sonOlcum }, durum: { ...durum }, calisiyor,
  }),
});
