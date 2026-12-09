// Çay Ocağı: ince belli bardakta çay (Canvas 2D).
// Demlik dökülür, sıcak su üstüne gelir, renk ışığın sıvıda aldığı yola göre koyulaşır,
// kesme şeker dibe iner ve erir, kaşık girdap açar, buhar sıcaklıkla azalır.
// Sahne santimetre cinsinden kurulur (y yukarı); ekrana tek bir ölçekle çizilir.
import { BARDAK, yaricap, sonum, renkAdi, Sutun, Demlik, Caydanlik, sekerErit, sivininSesHizi, sinirla, yumusak } from './fizik.js';
import { Ses } from './ses.js';

const $ = (s) => document.querySelector(s);
const cv = $('#sahne');
const cx = cv.getContext('2d');
const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;

const kolon = new Sutun();
const demlik = new Demlik();
const cay = new Caydanlik();
const ses = new Ses();

const S = { suzgec: true };
let dpr = 1, W = 0, H = 0, s = 20, ox = 0, oy = 0, dar = false;
let G = { kx: 9.5, gx: 23.5, bx: 32.5 };
const TABAK_Y = 0.95, BARDAK_ALT = 1.15;
const TABAN = BARDAK_ALT + BARDAK.taban;            // iç taban
const AGIZ = TABAN + BARDAK.yukseklik;              // ağız
const ALT_EV = 3.1, BOYUN = 9.6;                    // çaydanlık tabanı, demliğin oturduğu boyun

let zaman = 0, kacinci = 0, tasan = 0, sicakUyari = false;
let tutulan = null, tutan = null;                   // hangi kap, kim tutuyor (el, tus, dugme, oto)
const kaplar = { demlik: { e: 0, debi: 0 }, su: { e: 0, debi: 0 } };
let akis = null;                                    // {x0,y0, noktalar, debi, kap}
let kupler = [];                                    // şeker küpleri
let kabarciklar = [], buharlar = [], yapraklar = [];
let kasik = { yer: 'tabak', phi: 0, durgun: 0, sin: 0 };
let karistirma = null, karistirOto = 0;
let limonDilim = null;
let mesaj = { metin: '', t: -10 };
let otoIptal = 0;

// ── Yerleşim ──
function yerlesim() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  dar = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches;
  const p = $('.panel').getBoundingClientRect();
  const A = dar ? { x: 0, y: 0, w: W, h: Math.max(220, p.top) } : { x: p.right + 8, y: 0, w: W - p.right - 16, h: H };
  const SW = dar ? 28.6 : 37, UST = 25.4, ALT = -3.6;
  s = Math.min(A.w / SW, A.h / (UST - ALT));
  ox = A.x + (A.w - SW * s) / 2;
  oy = A.y + (A.h - (UST - ALT) * s) / 2 + UST * s;
  G = dar ? { kx: 7.7, gx: 19.3, bx: 25.6 } : { kx: 9.6, gx: 23.6, bx: 32.4 };
}
const X = (x) => ox + x * s;
const Y = (y) => oy - y * s;
const dunya = () => cx.setTransform(dpr * s, 0, 0, -dpr * s, dpr * ox, dpr * oy);
const ekran = () => cx.setTransform(dpr, 0, 0, dpr, 0, 0);

function say(m) { $('#status').textContent = m; mesaj = { metin: m, t: zaman }; }

// ── Kaplar: pozlar ──
// Kap kendi tabanının ortasına göre çizilir. Saat yönünde θ kadar eğilince ağız ucu hedefe gelecek konum hesaplanır.
const UC = { su: [8.28, 8.12], demlik: [6.2, 5.88] };
const AGIZ_YON = [0.48, 0.88];
const dondur = (x, y, t) => [x * Math.cos(t) + y * Math.sin(t), -x * Math.sin(t) + y * Math.cos(t)];

function egim(ad) {
  return ad === 'demlik'
    ? (38 + (1 - demlik.hacim / 550) * 42) * Math.PI / 180
    : (33 + (1 - cay.hacim / 1600) * 26) * Math.PI / 180;
}

function poz(ad) {
  const k = kaplar[ad];
  const ev = ad === 'su' ? [G.kx, ALT_EV] : [G.kx, ALT_EV + BOYUN];
  if (k.e <= 0.0001) {
    if (ad === 'demlik' && kaplar.su.e > 0) {           // demlik çaydanlığın üstünde onunla birlikte eğilir
      const a = poz('su');
      const [dx, dy] = dondur(0, BOYUN, a.t);
      return { x: a.x + dx, y: a.y + dy, t: a.t };
    }
    return { x: ev[0], y: ev[1], t: 0 };
  }
  const tp = egim(ad);
  const [ux, uy] = dondur(UC[ad][0], UC[ad][1], tp);
  const hedef = [G.gx - 1.0 - ux, AGIZ + 2.3 - uy];
  const ee = yumusak(sinirla(k.e / 0.8, 0, 1));
  const et = yumusak(sinirla((k.e - 0.3) / 0.7, 0, 1));
  return {
    x: ev[0] + (hedef[0] - ev[0]) * ee,
    y: ev[1] + (hedef[1] - ev[1]) * ee + Math.sin(Math.PI * ee) * 2.2,
    t: tp * et,
  };
}

function ucNoktasi(ad) {
  const p = poz(ad);
  const [ux, uy] = dondur(UC[ad][0], UC[ad][1], p.t);
  const [yx, yy] = dondur(AGIZ_YON[0], AGIZ_YON[1], p.t);
  return { x: p.x + ux, y: p.y + uy, yx, yy };
}

// ── Tutma / dökme ──
function tut(ad, kim) {
  if (kim !== 'oto') otoIptal++;
  tutulan = ad; tutan = kim;
  ses.hazir();
}
function birak(kim) { if (!kim || tutan === kim) { tutulan = null; tutan = null; } }

function dokmeAdimi(dt) {
  for (const ad of ['demlik', 'su']) {
    const k = kaplar[ad], diger = kaplar[ad === 'demlik' ? 'su' : 'demlik'];
    const dolu = ad === 'demlik' ? demlik.hacim > 0 : cay.hacim > 0;
    const ister = tutulan === ad && diger.e < 0.03 && dolu;
    const hiz = ister ? 1 / 0.55 : 1 / 0.45;
    k.e = sinirla(k.e + (ister ? 1 : -1) * dt * hiz * (azalt ? 3 : 1), 0, 1);
    const azami = ad === 'demlik' ? 22 : 28;
    k.debi = dolu ? azami * sinirla((k.e - 0.9) / 0.1, 0, 1) : 0;
    if (tutulan === ad && !dolu && ad === 'demlik' && !k.bosUyari) { say('Demlik boşaldı. "Taze demle" ile yeniden demle.'); k.bosUyari = true; }
    if (dolu) k.bosUyari = false;
  }
  const ad = kaplar.demlik.debi > 0 ? 'demlik' : kaplar.su.debi > 0 ? 'su' : null;
  if (!ad) { akis = null; ses.dokmeDur(); return null; }
  const debi = kaplar[ad].debi;
  const dV = debi * dt;
  const u = ucNoktasi(ad);
  const yuzey = TABAN + kolon.seviye();
  // Akış: ağızdan çıkan su, yerçekimiyle eğrilir; düştükçe hızlanıp incelir (süreklilik)
  const v0 = 5 + debi * 0.12;
  let x = u.x, y = u.y, vx = u.yx * v0, vy = u.yy * v0;
  const noktalar = [[x, y]];
  for (let i = 0; i < 40 && y > yuzey; i++) {
    const h = 0.004; vy -= 980 * h; x += vx * h; y += vy * h; noktalar.push([x, Math.max(y, yuzey)]);
  }
  const cIc = ad === 'demlik' ? demlik.c : 0;
  akis = { kap: ad, debi, noktalar, c: cIc, x: noktalar[noktalar.length - 1][0] };
  if (ad === 'demlik') demlik.hacim = Math.max(0, demlik.hacim - dV);
  else cay.hacim = Math.max(0, cay.hacim - dV);

  if (kolon.V <= 0 && dV > 0) { kacinci++; sicakUyari = false; }
  if (ad === 'demlik' && demlik.bayat > 0) kolon.bayat = Math.max(kolon.bayat, demlik.bayat * (kolon.V > 0 ? 0.8 : 1));
  const t = kolon.ekle(dV, cIc, ad === 'demlik' ? demlik.T : cay.T);
  if (t > 0) { if (tasan === 0) say('Taştı! Tabağa döküldü.'); tasan = Math.min(30, tasan + t); }

  // Kabarcık ve yaprak
  const dx = akis.x - G.gx;
  const ad2 = Math.random() < debi * dt * 1.4 ? 1 : 0;
  for (let i = 0; i < ad2 + (Math.random() < 0.4 ? 1 : 0); i++) {
    kabarciklar.push({ x: dx + (Math.random() - 0.5) * 0.5, y: yuzey - 0.3 - Math.random() * Math.min(3, kolon.seviye()), r: 0.04 + Math.random() * 0.07, vy: 2 + Math.random() * 3, f: Math.random() * 6 });
  }
  if (ad === 'demlik' && !S.suzgec && Math.random() < dV * 0.09) {
    const cop = Math.random() < 0.3;
    yapraklar.push({ x: dx, y: yuzey - 0.2, vy: -1.5, a: Math.random() * 6, uz: cop ? 0.9 + Math.random() * 0.5 : 0.25 + Math.random() * 0.2, cop, yuzuyor: cop, f: Math.random() * 6 });
  }
  return { debi, dusus: u.y - yuzey };
}

// Belirli miktar dök ve kap yerine dönünce çöz (sipariş ve klavye için)
function dok(ad, hedefFn) {
  const bilet = ++otoIptal;
  return new Promise((coz) => {
    tut(ad, 'oto'); otoIptal = bilet;
    const bak = () => {
      if (otoIptal !== bilet) return coz(false);
      if (tutulan === ad && tutan === 'oto' && (hedefFn() || (ad === 'demlik' ? demlik.hacim <= 0 : cay.hacim <= 0))) birak('oto');
      if (tutulan !== ad && kaplar[ad].e <= 0.001) return coz(true);
      requestAnimationFrame(bak);
    };
    bak();
  });
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Siparişler ──
const ORANLAR = { acik: 0.2, tavsan: 0.34, koyu: 0.52 };
async function siparis(ad) {
  if (kolon.V > 1) { yeniBardak(); await bekle(350); }
  const dudak = kolon.dudakHacmi();
  const hedefDemlik = dudak * ORANLAR[ad] / Math.max(0.35, demlik.c);
  const once = kolon.V;
  say({ acik: 'Bir açık çay.', tavsan: 'Bir tavşan kanı.', koyu: 'Bir koyu çay.' }[ad]);
  if (!(await dok('demlik', () => kolon.V - once >= Math.min(hedefDemlik, dudak * 0.92)))) return false;
  await bekle(120);
  return dok('su', () => kolon.V >= dudak);
}

async function ornek() {
  if (!(await siparis('tavsan'))) return;
  await bekle(500); seker(); await bekle(900); seker();
  await bekle(1700); karistir();
}

// ── Şeker ──
function seker() {
  ses.hazir();
  if (kupler.length > 8) return;
  const hedefX = G.gx + (Math.random() - 0.5) * 1.2;
  kupler.push({ durum: 'ucuyor', t: 0, x0: G.bx - 0.6, y0: 4.6, x1: hedefX, y1: AGIZ + 0.8, x: G.bx, y: 4.6, vx: 0, vy: 0, m: 1, a: Math.random() * 0.6 - 0.3, va: (Math.random() - 0.5) * 9, kabarcik: 14 + Math.random() * 8 });
  ses.tik(3200, 0.08);
}

function kupAdimi(dt) {
  const yuzey = TABAN + kolon.seviye();
  for (const k of kupler) {
    const yan = 1.1 * Math.cbrt(k.m);
    if (k.durum === 'ucuyor') {
      k.t += dt / 0.55;
      const t = Math.min(1, k.t), mx = (k.x0 + k.x1) / 2, my = Math.max(k.y0, k.y1) + 5;
      const bx = (1 - t) ** 2 * k.x0 + 2 * (1 - t) * t * mx + t * t * k.x1;
      const by = (1 - t) ** 2 * k.y0 + 2 * (1 - t) * t * my + t * t * k.y1;
      k.vx = (bx - k.x) / dt; k.vy = (by - k.y) / dt;
      k.x = bx; k.y = by; k.a += k.va * dt;
      if (t >= 1) { k.durum = 'dusuyor'; k.vx *= 0.15; }
    } else if (k.durum === 'dusuyor') {
      const icinde = k.y - yan / 2 < yuzey && kolon.V > 0.5;
      if (icinde && !k.daldi) {
        k.daldi = true; kolon.seker++; ses.blup(); k.vy *= 0.25;
        for (let i = 0; i < 6; i++) kabarciklar.push({ x: k.x - G.gx + (Math.random() - 0.5) * 0.6, y: yuzey - 0.3, r: 0.05 + Math.random() * 0.06, vy: 3 + Math.random() * 3, f: Math.random() * 6 });
      }
      if (icinde) { k.vy += (-6 - k.vy) * (1 - Math.exp(-dt * 8)); k.va *= Math.exp(-dt * 4); }
      else k.vy -= 980 * 0.35 * dt;
      k.vx *= Math.exp(-dt * 3);
      k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.va * dt;
      // bardağın içinde kal
      const r = yaricap((k.y - TABAN) / BARDAK.yukseklik) - yan * 0.55;
      if (k.y < AGIZ) k.x = G.gx + sinirla(k.x - G.gx, -r, r);
      if (k.y - yan / 2 <= TABAN) {
        k.y = TABAN + yan / 2; k.durum = 'dipte';
        k.a = Math.round(k.a / (Math.PI / 2)) * (Math.PI / 2) + (Math.random() - 0.5) * 0.3;
        if (!k.daldi) { ses.tik(2600, 0.14); kolon.seker++; k.daldi = true; }
      }
    } else if (k.durum === 'dipte') {
      k.y = TABAN + yan / 2 * 0.98;
      // girdap küpü dipte sürükler
      if (kolon.omega > 1.5) k.x = G.gx + sinirla((k.x - G.gx) + Math.sin(zaman * kolon.omega * 0.5) * dt * 0.6, -0.9, 0.9);
      if (kolon.V > 0.5 && k.y - yan / 2 < yuzey) {
        const dm = sekerErit(k.m, dt, kolon.T, kolon.omega);
        k.m -= dm;
        // erimiş şeker küpün çevresindeki dilimlere
        const ust = Math.min(kolon.ustDilim(), Math.ceil((yan * 1.2) / kolon.dh));
        let w = 0; for (let i = 0; i <= ust; i++) w += kolon.dolu(i);
        if (w > 0) for (let i = 0; i <= ust; i++) kolon.s[i] += (dm * 4.5) / w;
        kolon.kabarcik = Math.min(0.012, kolon.kabarcik + dm * 0.03);
        // gözeneklerden kaçan hava
        if (k.kabarcik > 0 && Math.random() < dm * 900 + dt * 2) {
          k.kabarcik--;
          kabarciklar.push({ x: k.x - G.gx + (Math.random() - 0.5) * yan, y: k.y + yan / 2, r: 0.03 + Math.random() * 0.05, vy: 2 + Math.random() * 2.5, f: Math.random() * 6 });
        }
        if (k.m < 0.012) { k.sil = true; if (!kupler.some((q) => q !== k && !q.sil && q.durum === 'dipte')) say('Şeker eridi.'); }
      }
    }
  }
  kupler = kupler.filter((k) => !k.sil && k.y > -5);
}

// ── Karıştırma ──
function karistir() {
  if (kolon.V < 1) { say('Bardak boş, karıştıracak bir şey yok.'); return; }
  ses.hazir();
  kasik.yer = 'bardak'; kasik.durgun = 0;
  karistirOto = 1.3;
}

function kasikAdimi(dt) {
  if (karistirOto > 0) { karistirOto -= dt; kolon.omega = Math.max(kolon.omega, 9.5); }
  if (kasik.yer !== 'bardak') return;
  if (kolon.V < 1) { kasik.yer = 'tabak'; return; }
  kasik.phi += kolon.omega * dt;
  const sn = Math.sin(kasik.phi);
  const vurdu = Math.abs(sn) > 0.97 && Math.abs(kasik.sin) <= 0.97;
  kasik.sin = sn;
  if (vurdu && kolon.omega > 2.2) tingirdat(Math.min(1, kolon.omega / 11) * (0.7 + Math.random() * 0.3));
  if (kolon.omega < 0.5 && !karistirma) kasik.durgun += dt; else kasik.durgun = 0;
  if (kasik.durgun > 1.4) { kasik.yer = 'tabak'; ses.tik(3600, 0.1); }
}

// Kaşık cama vurunca: camın titreşimi (içindeki sıvı arttıkça kalınlaşır) ve sıvı sütununun kipi
function tingirdat(guc = 0.7) {
  const h = kolon.seviye();
  const fCam = 2850 / Math.sqrt(1 + 1.15 * (h / BARDAK.yukseklik) ** 4);
  const c = sivininSesHizi(kolon.kabarcik);
  const fSivi = h > 1 ? sinirla(c / (4 * h * 0.01), 160, 6500) : 0;
  ses.cin(fCam, fSivi, guc);
}

// ── Diğer eylemler ──
function limon() {
  if (kolon.V < 1) { say('Önce çay koy.'); return; }
  if (kolon.limon > 0) { say('Limon zaten var.'); return; }
  kolon.limon = 1; limonDilim = { x: 0.4, a: 0 }; ses.blup(0.6);
  say('Limon sıkıldı: asit çayı açar, rengi sarıya kaçar.');
}

function yudumla() {
  if (kolon.V < 0.5) { say('Bardak boş.'); return; }
  ses.yudum();
  const T = kolon.T;
  kolon.al(13);
  if (T > 72) say(`Dil yandı! ${Math.round(T)} °C. Biraz bekle.`);
  else if (kolon.V < 0.5) { say(`${kacinci}. çay bitti. Bir tane daha?`); limonDilim = null; yapraklar = []; }
  else say('Oh!');
}

function yeniBardak() {
  kolon.bos(); kupler = []; kabarciklar = []; yapraklar = []; limonDilim = null; tasan = 0;
  kasik.yer = 'tabak'; ses.tik(1800, 0.14);
}

function tazeDemle() {
  demlik.taze(0); cay.hacim = 1600; cay.ocak = true; $('#ocak-ac').checked = true;
  say('Taze çay demlendi. 12–15 dakikada kıvamına gelir.');
}

// ── Parçacıklar ──
function parcacikAdimi(dt) {
  const h = kolon.seviye(), yuzey = TABAN + h;
  for (const b of kabarciklar) {
    b.y += b.vy * dt; b.f += dt * 9;
    b.x += Math.sin(b.f) * dt * 0.25 + (kasik.yer === 'bardak' ? Math.cos(kasik.phi) * kolon.omega * dt * 0.08 : 0);
    const r = yaricap((b.y - TABAN) / BARDAK.yukseklik) - 0.1;
    b.x = sinirla(b.x, -r, r);
    if (b.y >= yuzey - b.r) b.sil = true;
  }
  kabarciklar = kabarciklar.filter((b) => !b.sil && kolon.V > 0.5).slice(-160);

  for (const y of yapraklar) {
    y.f += dt;
    if (y.yuzuyor) { y.y = yuzey - 0.1; y.x += Math.sin(y.f * 0.7) * dt * 0.15; }
    else { y.vy += (-0.9 - y.vy) * (1 - Math.exp(-dt * 3)); y.y = Math.max(TABAN + 0.06, y.y + y.vy * dt); y.a += dt * 0.6 * Math.sin(y.f); }
    if (kolon.omega > 1) { y.x += Math.cos(kasik.phi + y.f) * kolon.omega * dt * 0.12; if (y.y < TABAN + 0.1) y.y += kolon.omega * dt * 0.05; }
    const r = yaricap((y.y - TABAN) / BARDAK.yukseklik) - 0.25;
    y.x = sinirla(y.x, -r, r);
    if (y.cop && y.yuzuyor && !y.soylendi && kolon.omega < 0.5) { y.soylendi = true; say('Çay çöpü dik yüzüyor: misafir gelecek!'); }
  }
  if (kolon.V < 0.5) yapraklar = [];

  // Buhar: bardaktan sıcaklığa göre, çaydanlığın ağzından kaynarken
  const oran = sinirla((kolon.T - 42) / 45, 0, 1) * (kolon.V > 2 ? 1 : 0);
  if (Math.random() < oran * dt * 26) {
    const r = yaricap(h / BARDAK.yukseklik) * 0.8;
    buharlar.push({ x: G.gx + (Math.random() * 2 - 1) * r, y: yuzey + 0.2, vx: 0, vy: 1.6 + Math.random(), r: 0.5, a: 0.11 + oran * 0.16, t: 0, omur: 2.6 + Math.random() * 1.6, f: Math.random() * 9 });
  }
  if (cay.T > 90 && cay.ocak && Math.random() < dt * 9) {
    const u = ucNoktasi('su');
    buharlar.push({ x: u.x + 0.2, y: u.y + 0.1, vx: 1.4, vy: 2.4, r: 0.35, a: 0.16, t: 0, omur: 1.8 + Math.random(), f: Math.random() * 9 });
  }
  for (const b of buharlar) {
    b.t += dt; b.f += dt;
    b.vx += (Math.sin(b.y * 0.9 + b.f * 1.7) * 1.2 - b.vx * 0.5) * dt;
    b.vy += 0.5 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 0.55;
  }
  buharlar = buharlar.filter((b) => b.t < b.omur).slice(-220);
}

// ── Çizim yardımcıları ──
function metal(x0, x1, sicak = 0) {
  const g = cx.createLinearGradient(x0, 0, x1, 0);
  const d = [['#3e4348', 0], ['#a9afb5', 0.14], ['#f2f4f5', 0.24], ['#8d939a', 0.42], ['#575c62', 0.62], ['#9aa0a6', 0.82], ['#d9b99a', 0.93], ['#5d5a57', 1]];
  for (const [c, o] of d) g.addColorStop(o, c);
  if (sicak) g.addColorStop(0.93, '#e0a978');
  return g;
}

function bakalit(path, w) {
  cx.lineCap = 'round'; cx.lineJoin = 'round';
  cx.strokeStyle = '#17110e'; cx.lineWidth = w; cx.stroke(path);
  cx.strokeStyle = 'rgba(255,220,190,0.16)'; cx.lineWidth = w * 0.28; cx.stroke(path);
}

function kucukYazi(t, x, y, boy, renk = '#f1e3cf', hiza = 'center', aile = 'serif') {
  cx.font = aile === 'mono' ? `500 ${boy}px ui-monospace, Menlo, monospace` : `400 ${boy}px 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif`;
  cx.textAlign = hiza; cx.fillStyle = renk; cx.fillText(t, x, y);
}

// ── Sahne ──
function arkaPlan() {
  ekran();
  const g = cx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d120b'); g.addColorStop(0.7, '#2a1a10'); g.addColorStop(1, '#120a06');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  // duvar çinisi: soluk altıgen ağ
  cx.save(); cx.globalAlpha = 0.05; cx.strokeStyle = '#f0c890'; cx.lineWidth = 1;
  const a = Math.max(18, s * 1.6), yTab = Y(1.7);
  for (let y = 0, sat = 0; y < yTab; y += a * 0.87, sat++) {
    for (let x = (sat % 2) * a * 0.5 - a; x < W + a; x += a) {
      cx.beginPath(); cx.arc(x, y, a * 0.32, 0, Math.PI * 2); cx.stroke();
    }
  }
  cx.restore();
  // bardağın arkasında sıcak lamba ışığı: çay arkadan ışık alınca parlar
  const lx = X(G.gx), ly = Y(TABAN + 5);
  const r = cx.createRadialGradient(lx, ly, 0, lx, ly, s * 15);
  r.addColorStop(0, 'rgba(255,236,200,0.95)'); r.addColorStop(0.16, 'rgba(255,214,150,0.72)');
  r.addColorStop(0.45, 'rgba(230,150,80,0.22)'); r.addColorStop(1, 'rgba(120,60,20,0)');
  cx.fillStyle = r; cx.fillRect(0, 0, W, Y(1.7));
  const r2 = cx.createRadialGradient(X(G.kx), Y(14), 0, X(G.kx), Y(14), s * 12);
  r2.addColorStop(0, 'rgba(255,190,120,0.12)'); r2.addColorStop(1, 'rgba(255,190,120,0)');
  cx.fillStyle = r2; cx.fillRect(0, 0, W, H);
}

function tezgah() {
  dunya();
  const xl = (0 - ox) / s, xr = (W - ox) / s;
  let g = cx.createLinearGradient(0, -0.3, 0, 1.8);
  g.addColorStop(0, '#6f4a2c'); g.addColorStop(1, '#4b301c');
  cx.fillStyle = g; cx.fillRect(xl, -0.3, xr - xl, 2.1);
  g = cx.createLinearGradient(0, -30, 0, -0.3);
  g.addColorStop(0, '#120a05'); g.addColorStop(0.85, '#3a2414'); g.addColorStop(1, '#4e321d');
  cx.fillStyle = g; cx.fillRect(xl, -30, xr - xl, 29.7);
  cx.strokeStyle = 'rgba(255,214,160,0.28)'; cx.lineWidth = 0.05;
  cx.beginPath(); cx.moveTo(xl, -0.3); cx.lineTo(xr, -0.3); cx.stroke();
  // damar
  cx.strokeStyle = 'rgba(20,10,4,0.28)'; cx.lineWidth = 0.035;
  for (let i = 0; i < 9; i++) {
    const y = 1.6 - i * 0.22;
    cx.beginPath(); cx.moveTo(xl, y);
    for (let x = xl; x < xr; x += 1.5) cx.lineTo(x, y + Math.sin(x * 0.23 + i * 1.7) * 0.05 + Math.sin(x * 0.07 + i) * 0.06);
    cx.stroke();
  }
  // tezgâhtaki ışık lekesi
  const r = cx.createRadialGradient(G.gx, 0.9, 0, G.gx, 0.9, 9);
  r.addColorStop(0, 'rgba(255,210,150,0.35)'); r.addColorStop(1, 'rgba(255,210,150,0)');
  cx.fillStyle = r; cx.fillRect(G.gx - 10, -0.3, 20, 2.1);
}

function ocak() {
  dunya();
  const k = G.kx;
  cx.fillStyle = 'rgba(0,0,0,0.4)';
  cx.beginPath(); cx.ellipse(k, 0.75, 6.2, 0.5, 0, 0, Math.PI * 2); cx.fill();
  const g = cx.createLinearGradient(0, 0.7, 0, 2.6);
  g.addColorStop(0, '#191514'); g.addColorStop(0.8, '#3b3533'); g.addColorStop(1, '#575150');
  cx.fillStyle = g;
  cx.beginPath(); cx.roundRect(k - 5.4, 0.8, 10.8, 1.8, 0.35); cx.fill();
  cx.fillStyle = metal(k - 5.4, k + 5.4); cx.fillRect(k - 5.4, 2.45, 10.8, 0.16);
  // düğme
  cx.fillStyle = '#c9c1b8'; cx.beginPath(); cx.arc(k + 3.9, 1.6, 0.42, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#2b2422'; cx.fillRect(k + 3.85, 1.25, 0.1, 0.7);
  // ızgara
  cx.strokeStyle = '#1c1816'; cx.lineWidth = 0.22; cx.lineCap = 'round';
  for (const d of [-3.4, -1.2, 1.2, 3.4]) { cx.beginPath(); cx.moveTo(k + d, 2.6); cx.lineTo(k + d * 0.92, 3.08); cx.stroke(); }
  // alev
  if (cay.ocak && kaplar.su.e < 0.15) {
    cx.save(); cx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const x = k - 2.4 + i * 0.6, f = azalt ? 0.8 : 0.75 + 0.25 * Math.sin(zaman * 23 + i * 2.1) * Math.sin(zaman * 7 + i);
      const r = cx.createRadialGradient(x, 2.75, 0, x, 2.75, 0.5 * f + 0.15);
      r.addColorStop(0, 'rgba(160,200,255,0.75)'); r.addColorStop(0.5, 'rgba(60,110,255,0.45)'); r.addColorStop(1, 'rgba(40,60,255,0)');
      cx.fillStyle = r; cx.beginPath(); cx.ellipse(x, 2.85, 0.22, 0.38 * f + 0.1, 0, 0, Math.PI * 2); cx.fill();
    }
    cx.restore();
  }
}

const P_ALT = (() => {
  const p = new Path2D();
  p.moveTo(-4.4, 0); p.quadraticCurveTo(-5.3, 0, -5.25, 1); p.lineTo(-5.1, 7); p.quadraticCurveTo(-5, 8.6, -3.6, 9.1);
  p.lineTo(-3.5, 9.6); p.lineTo(3.5, 9.6); p.lineTo(3.6, 9.1); p.quadraticCurveTo(5, 8.6, 5.1, 7); p.lineTo(5.25, 1); p.quadraticCurveTo(5.3, 0, 4.4, 0);
  p.closePath(); return p;
})();
const P_ALT_AGIZ = (() => {
  const p = new Path2D();
  p.moveTo(4.95, 1.7); p.quadraticCurveTo(7.4, 3.6, 8.55, 8.0); p.quadraticCurveTo(8.3, 8.3, 8.0, 8.2); p.quadraticCurveTo(6.4, 5.2, 4.95, 4.4); p.closePath(); return p;
})();
const P_ALT_KULP = (() => { const p = new Path2D(); p.moveTo(-5.05, 8.1); p.bezierCurveTo(-7.9, 7.6, -7.9, 2.9, -5.2, 2.3); return p; })();
const P_DEM = (() => {
  const p = new Path2D();
  p.moveTo(-3.2, 0); p.quadraticCurveTo(-4.1, 0.4, -4, 2.6); p.quadraticCurveTo(-3.9, 5, -2.6, 5.9); p.lineTo(-2.4, 6.2);
  p.lineTo(2.4, 6.2); p.lineTo(2.6, 5.9); p.quadraticCurveTo(3.9, 5, 4, 2.6); p.quadraticCurveTo(4.1, 0.4, 3.2, 0); p.closePath(); return p;
})();
const P_DEM_AGIZ = (() => {
  const p = new Path2D();
  p.moveTo(3.75, 1.2); p.quadraticCurveTo(5.6, 2.6, 6.45, 5.8); p.quadraticCurveTo(6.2, 6.05, 5.95, 5.92); p.quadraticCurveTo(4.9, 4.2, 3.85, 3.4); p.closePath(); return p;
})();
const P_DEM_KULP = (() => { const p = new Path2D(); p.moveTo(-3.85, 4.8); p.bezierCurveTo(-6.3, 4.6, -6.3, 1.2, -3.95, 1.0); return p; })();

function caydanlikCiz() {
  const p = poz('su');
  dunya(); cx.translate(p.x, p.y); cx.rotate(-p.t);
  if (p.t === 0) { cx.fillStyle = 'rgba(0,0,0,0.25)'; cx.beginPath(); cx.ellipse(0, 0.1, 5.4, 0.35, 0, 0, Math.PI * 2); cx.fill(); }
  cx.fillStyle = metal(-5.3, 8.6); cx.fill(P_ALT_AGIZ);
  cx.fillStyle = metal(-5.3, 5.3, 1); cx.fill(P_ALT);
  cx.strokeStyle = 'rgba(0,0,0,0.35)'; cx.lineWidth = 0.06; cx.stroke(P_ALT);
  // taban ve omuz çizgileri
  cx.fillStyle = 'rgba(20,20,22,0.45)'; cx.fillRect(-5.2, 0.5, 10.4, 0.12); cx.fillRect(-4.8, 8.2, 9.6, 0.1);
  cx.fillStyle = metal(-3.6, 3.6); cx.fillRect(-3.6, 9.45, 7.2, 0.25);
  // ısınan dipte sıcak renk
  const g = cx.createLinearGradient(0, 0, 0, 2.5);
  g.addColorStop(0, cay.ocak ? 'rgba(255,120,40,0.18)' : 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,120,40,0)');
  cx.fillStyle = g; cx.fill(P_ALT);
  bakalit(P_ALT_KULP, 0.62);
}

function demlikCiz() {
  const p = poz('demlik');
  dunya(); cx.translate(p.x, p.y); cx.rotate(-p.t);
  cx.fillStyle = metal(-4, 6.4); cx.fill(P_DEM_AGIZ);
  cx.fillStyle = metal(-4.1, 4.1, 1); cx.fill(P_DEM);
  cx.strokeStyle = 'rgba(0,0,0,0.35)'; cx.lineWidth = 0.06; cx.stroke(P_DEM);
  cx.fillStyle = 'rgba(20,20,22,0.4)'; cx.fillRect(-3.4, 0.35, 6.8, 0.1);
  // kapak
  cx.fillStyle = metal(-2.6, 2.6);
  cx.beginPath(); cx.moveTo(-2.55, 6.15); cx.quadraticCurveTo(0, 8.1, 2.55, 6.15); cx.closePath(); cx.fill();
  cx.fillStyle = '#17110e'; cx.beginPath(); cx.ellipse(0, 7.45, 0.55, 0.42, 0, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = 'rgba(255,220,190,0.25)'; cx.beginPath(); cx.ellipse(-0.15, 7.6, 0.22, 0.12, 0, 0, Math.PI * 2); cx.fill();
  bakalit(P_DEM_KULP, 0.5);
}

function tabak() {
  dunya();
  const x = G.gx;
  cx.fillStyle = 'rgba(0,0,0,0.38)'; cx.beginPath(); cx.ellipse(x + 0.3, 0.62, 4.6, 0.55, 0, 0, Math.PI * 2); cx.fill();
  let g = cx.createLinearGradient(0, 0.5, 0, 1.4);
  g.addColorStop(0, '#b3a594'); g.addColorStop(1, '#f2ebe0');
  cx.fillStyle = g; cx.beginPath(); cx.ellipse(x, TABAK_Y, 4.3, 0.78, 0, 0, Math.PI * 2); cx.fill();
  g = cx.createLinearGradient(0, 0.6, 0, 1.3);
  g.addColorStop(0, '#fbf7f0'); g.addColorStop(1, '#d8cdbd');
  cx.fillStyle = g; cx.beginPath(); cx.ellipse(x, TABAK_Y + 0.07, 4.0, 0.64, 0, 0, Math.PI * 2); cx.fill();
  cx.strokeStyle = '#b8892f'; cx.lineWidth = 0.045; cx.beginPath(); cx.ellipse(x, TABAK_Y + 0.07, 3.75, 0.58, 0, 0, Math.PI * 2); cx.stroke();
  cx.strokeStyle = 'rgba(150,40,30,0.5)'; cx.lineWidth = 0.03; cx.beginPath(); cx.ellipse(x, TABAK_Y + 0.07, 3.55, 0.54, 0, 0, Math.PI * 2); cx.stroke();
  cx.fillStyle = 'rgba(120,100,80,0.12)'; cx.beginPath(); cx.ellipse(x, TABAK_Y + 0.05, 2.3, 0.38, 0, 0, Math.PI * 2); cx.fill();
  // çayın tabağa düşen ışığı (arkadan gelen ışık çaydan süzülüp öne vurur)
  if (kolon.V > 2) {
    const [r, gg, b] = renk(kolon.ortalama(), 3);
    const rg = cx.createRadialGradient(x + 0.6, TABAK_Y - 0.05, 0, x + 0.6, TABAK_Y - 0.05, 3.4);
    rg.addColorStop(0, `rgba(${r},${gg},${b},0.55)`); rg.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    cx.fillStyle = rg; cx.beginPath(); cx.ellipse(x + 0.6, TABAK_Y + 0.02, 3.5, 0.55, 0, 0, Math.PI * 2); cx.fill();
  }
  if (tasan > 0) {
    const [r, gg, b] = renk(kolon.ortalama() || 0.3, 0.8);
    cx.fillStyle = `rgba(${r * 0.8 | 0},${gg * 0.8 | 0},${b * 0.8 | 0},0.75)`;
    const a = Math.sqrt(tasan) * 0.65;
    cx.beginPath(); cx.ellipse(x, TABAK_Y + 0.05, Math.min(3.6, 1.9 + a), Math.min(0.55, 0.3 + a * 0.08), 0, 0, Math.PI * 2); cx.fill();
  }
}

// Işığın c derişimli çayda d cm yol aldıktan sonraki rengi (arka ışık sıcak beyaz)
function renk(c, d) {
  const k = sonum(kolon.limon);
  const L = [255, 236, 205];
  return L.map((l, i) => Math.round(l * Math.exp(-k[i] * c * d)));
}

function profilYolu(disari, u0 = 0, u1 = 1) {
  const p = new Path2D(), adim = 40;
  for (let i = 0; i <= adim; i++) {
    const u = u0 + (u1 - u0) * (i / adim), r = yaricap(u) + disari;
    const y = TABAN + u * BARDAK.yukseklik;
    i ? p.lineTo(G.gx - r, y) : p.moveTo(G.gx - r, y);
  }
  for (let i = adim; i >= 0; i--) {
    const u = u0 + (u1 - u0) * (i / adim), r = yaricap(u) + disari;
    p.lineTo(G.gx + r, TABAN + u * BARDAK.yukseklik);
  }
  p.closePath(); return p;
}

function bardakArka() {
  dunya();
  const x = G.gx, ra = yaricap(1);
  // gölge
  cx.fillStyle = 'rgba(40,20,5,0.3)'; cx.beginPath(); cx.ellipse(x + 0.3, BARDAK_ALT + 0.02, 2.2, 0.3, 0, 0, Math.PI * 2); cx.fill();
  // arka ağız
  cx.strokeStyle = 'rgba(255,250,240,0.32)'; cx.lineWidth = 0.05;
  cx.beginPath(); cx.ellipse(x, AGIZ, ra + BARDAK.cidar / 2, (ra + BARDAK.cidar / 2) * 0.2, 0, 0, Math.PI); cx.stroke();
  // kalın cam taban
  const r0 = yaricap(0) + BARDAK.cidar + 0.15;
  const g = cx.createLinearGradient(x - r0, 0, x + r0, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.3, 'rgba(255,255,255,0.32)'); g.addColorStop(0.55, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0.22)');
  cx.fillStyle = g;
  cx.beginPath(); cx.ellipse(x, BARDAK_ALT + 0.2, r0 + 0.25, 0.32, 0, Math.PI, Math.PI * 2);
  cx.lineTo(x + yaricap(0) + BARDAK.cidar, TABAN); cx.lineTo(x - yaricap(0) - BARDAK.cidar, TABAN); cx.closePath(); cx.fill();
  cx.strokeStyle = 'rgba(255,255,255,0.35)'; cx.lineWidth = 0.035;
  cx.beginPath(); cx.ellipse(x, BARDAK_ALT + 0.2, r0 + 0.25, 0.32, 0, Math.PI, Math.PI * 2); cx.stroke();
  cx.beginPath(); cx.ellipse(x, TABAN, yaricap(0), yaricap(0) * 0.2, 0, 0, Math.PI * 2); cx.stroke();
}

function bardakOn() {
  dunya();
  const x = G.gx;
  // cidar: iç ve dış profil arasında çok hafif bir cam tonu
  const dis = profilYolu(BARDAK.cidar), ic = profilYolu(0);
  cx.fillStyle = 'rgba(225,240,240,0.07)';
  cx.save(); cx.clip(dis); cx.fill(dis); cx.restore();
  cx.strokeStyle = 'rgba(255,248,235,0.4)'; cx.lineWidth = 0.045; cx.stroke(dis);
  cx.strokeStyle = 'rgba(255,248,235,0.14)'; cx.lineWidth = 0.03; cx.stroke(ic);
  // uzun dikey parlama
  for (const [kat, u0, u1, a, w] of [[-0.62, 0.12, 0.95, 0.42, 0.2], [-0.46, 0.2, 0.82, 0.16, 0.08], [0.78, 0.55, 0.93, 0.3, 0.12], [0.72, 0.08, 0.3, 0.18, 0.09]]) {
    const yol = new Path2D();
    for (let i = 0; i <= 24; i++) {
      const u = u0 + (u1 - u0) * i / 24, r = yaricap(u) + BARDAK.cidar * 0.5;
      const yy = TABAN + u * BARDAK.yukseklik;
      i ? yol.lineTo(x + r * kat, yy) : yol.moveTo(x + r * kat, yy);
    }
    const g = cx.createLinearGradient(0, TABAN + u0 * BARDAK.yukseklik, 0, TABAN + u1 * BARDAK.yukseklik);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, `rgba(255,255,255,${a})`); g.addColorStop(0.75, `rgba(255,255,255,${a * 0.8})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    cx.strokeStyle = g; cx.lineWidth = w; cx.lineCap = 'round'; cx.stroke(yol);
  }
  // ön ağız
  const ra = yaricap(1) + BARDAK.cidar / 2;
  cx.strokeStyle = 'rgba(255,252,245,0.7)'; cx.lineWidth = 0.07;
  cx.beginPath(); cx.ellipse(x, AGIZ, ra, ra * 0.2, 0, Math.PI, Math.PI * 2); cx.stroke();
  cx.strokeStyle = 'rgba(255,255,255,0.9)'; cx.lineWidth = 0.05;
  cx.beginPath(); cx.ellipse(x, AGIZ, ra, ra * 0.2, 0, Math.PI * 1.15, Math.PI * 1.4); cx.stroke();
}

// Sıvı: her piksel için ışığın sıvıda aldığı yol (dairesel kesitte kiriş boyu) hesaplanır,
// o yükseklikteki dilimin derişimiyle Beer–Lambert geçirgenliği bulunur, arkadaki her şeyin üstüne "multiply" ile basılır.
const tuval = document.createElement('canvas');
const tcx = tuval.getContext('2d');
let veri = null;

function siviCiz() {
  const h = kolon.seviye();
  if (h <= 0.02) return;
  const q = Math.min(dpr, 1.5) * s;           // tuvalde 1 cm kaç piksel
  const RX = 2.62;
  const w = Math.max(1, Math.ceil(2 * RX * q)), hh = Math.max(1, Math.ceil(h * q));
  if (tuval.width !== w || tuval.height !== hh) { tuval.width = w; tuval.height = hh; veri = null; }
  veri ??= tcx.createImageData(w, hh);
  const d = veri.data;
  const k = sonum(kolon.limon);
  const kat = 1 + kolon.bayat * 0.15;
  const c = kolon.c, sk = kolon.s, dh = kolon.dh;
  const t = zaman;
  const girdap = kolon.omega;
  for (let py = 0; py < hh; py++) {
    const yr = h - (py + 0.5) / q;
    const u = yr / BARDAK.yukseklik;
    const r = yaricap(u);
    const fi = sinirla(yr / dh - 0.5, 0, kolon.ustDilim());
    const i0 = Math.floor(fi), i1 = Math.min(i0 + 1, kolon.ustDilim()), f = fi - i0;
    const cc = (c[i0] * (1 - f) + c[i1] * f) * kat;
    const sg = Math.min(0.55, Math.abs((sk[i1] - sk[Math.max(0, i0 - 1)])) * 2.2 + (sk[i0] > 0.02 ? Math.min(0.15, sk[i0] * 0.25) : 0));
    const k0 = k[0] * cc, k1 = k[1] * cc, k2 = k[2] * cc;
    const sat = py * w * 4;
    for (let px = 0; px < w; px++) {
      const o = sat + px * 4;
      const xw = -RX + (px + 0.5) / q;
      if (xw <= -r || xw >= r) { d[o + 3] = 0; continue; }
      const qx = xw / r;
      const yol = 2 * Math.sqrt(r * r - xw * xw);
      // kenarda ışık kırılıp yansır: koyulaşır
      const e = qx * qx; const kenar = 1 - 0.55 * e * e * e;
      let m = kenar;
      if (sg > 0.01) m *= 1 - sg * (0.5 + 0.5 * Math.sin(xw * 11 + yr * 17 + t * 2.4 + Math.sin(yr * 6 - t * 1.3 + xw * 3) * 2.5)) * 0.45;
      if (girdap > 1.5) m *= 1 - Math.min(0.12, girdap * 0.01) * (0.5 + 0.5 * Math.sin(qx * 6 - t * girdap * 0.8 + yr));
      d[o] = 255 * Math.exp(-k0 * yol) * m;
      d[o + 1] = 255 * Math.exp(-k1 * yol) * m;
      d[o + 2] = 255 * Math.exp(-k2 * yol) * m;
      d[o + 3] = 255;
    }
  }
  tcx.putImageData(veri, 0, 0);
  ekran();
  cx.save();
  cx.globalCompositeOperation = 'multiply';
  cx.drawImage(tuval, X(G.gx - RX), Y(TABAN + h), 2 * RX * s, h * s);
  cx.restore();

  // bulanıklık: saçılan ışık
  dunya();
  const sivi = profilYolu(0, 0, h / BARDAK.yukseklik);
  if (kolon.bulanik > 0.02) {
    cx.fillStyle = `rgba(150,82,40,${kolon.bulanik * 0.55})`; cx.fill(sivi);
  }

  // yüzey: elips, girdapta ortası çöker
  const ry = yaricap(h / BARDAK.yukseklik);
  const yz = TABAN + h;
  const [r1, g1, b1] = renk(c[kolon.ustDilim()] * kat, 1.1);
  cx.fillStyle = `rgba(${r1},${g1},${b1},0.92)`;
  cx.beginPath(); cx.ellipse(G.gx, yz, ry, ry * 0.2, 0, 0, Math.PI * 2); cx.fill();
  if (girdap > 0.8) {
    const dip = Math.min(0.5, girdap * girdap * 0.006);
    const [r2, g2, b2] = renk(c[Math.max(0, kolon.ustDilim() - 3)] * kat, 2.6);
    cx.fillStyle = `rgba(${r2},${g2},${b2},0.85)`;
    cx.beginPath(); cx.ellipse(G.gx, yz - dip * 0.4, ry * 0.55, ry * 0.11 + dip * 0.4, 0, 0, Math.PI * 2); cx.fill();
  }
  cx.strokeStyle = 'rgba(255,240,215,0.55)'; cx.lineWidth = 0.04;
  cx.beginPath(); cx.ellipse(G.gx, yz, ry, ry * 0.2, 0, Math.PI * 1.05, Math.PI * 1.95); cx.stroke();
  cx.strokeStyle = 'rgba(255,240,215,0.25)';
  cx.beginPath(); cx.ellipse(G.gx, yz, ry, ry * 0.2, 0, 0.1, Math.PI - 0.1); cx.stroke();

  // limon dilimi yüzeyde
  if (limonDilim) {
    limonDilim.a += (girdap * 0.016);
    const lx = G.gx + Math.sin(limonDilim.a) * ry * 0.35 + limonDilim.x * 0.3;
    cx.save(); cx.translate(lx, yz); cx.scale(1, 0.26);
    cx.fillStyle = '#f2d24a'; cx.beginPath(); cx.arc(0, 0, 1.05, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#fbeea0'; cx.beginPath(); cx.arc(0, 0, 0.88, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = 'rgba(230,190,40,0.9)'; cx.lineWidth = 0.06;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + limonDilim.a; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(Math.cos(a) * 0.85, Math.sin(a) * 0.85); cx.stroke(); }
    cx.restore();
  }
  // yüzen çay çöpü
  for (const y of yapraklar) if (y.yuzuyor) {
    cx.strokeStyle = '#2b1207'; cx.lineWidth = 0.07; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(G.gx + y.x, yz - y.uz * 0.55); cx.lineTo(G.gx + y.x + 0.04, yz + y.uz * 0.45); cx.stroke();
  }
}

function icerdekiler() {
  dunya();
  // dibe çökmüş yapraklar
  for (const y of yapraklar) if (!y.yuzuyor) {
    cx.save(); cx.translate(G.gx + y.x, y.y); cx.rotate(y.a);
    cx.fillStyle = '#2a1408'; cx.beginPath(); cx.ellipse(0, 0, y.uz, y.uz * 0.32, 0, 0, Math.PI * 2); cx.fill();
    cx.restore();
  }
  // dipteki ve sıvıdaki şeker
  for (const k of kupler) if (k.durum === 'dipte' || (k.daldi && k.durum === 'dusuyor')) kupCiz(k);
  // kabarcıklar
  for (const b of kabarciklar) {
    cx.strokeStyle = 'rgba(255,250,240,0.85)'; cx.lineWidth = 0.022;
    cx.beginPath(); cx.arc(G.gx + b.x, b.y, b.r, 0, Math.PI * 2); cx.stroke();
    cx.fillStyle = 'rgba(255,255,255,0.7)'; cx.beginPath(); cx.arc(G.gx + b.x - b.r * 0.3, b.y + b.r * 0.3, b.r * 0.3, 0, Math.PI * 2); cx.fill();
  }
  if (kasik.yer === 'bardak') kasikCiz();
}

function kupCiz(k) {
  const a = 1.1 * Math.cbrt(Math.max(k.m, 0.001));
  const yuv = 0.05 + (1 - k.m) * a * 0.32;
  cx.save(); cx.translate(k.x, k.y); cx.rotate(k.a);
  const g = cx.createLinearGradient(-a / 2, a / 2, a / 2, -a / 2);
  g.addColorStop(0, '#fffdf8'); g.addColorStop(1, '#d9d2c4');
  cx.fillStyle = g; cx.beginPath(); cx.roundRect(-a / 2, -a / 2, a, a, yuv); cx.fill();
  cx.fillStyle = 'rgba(160,150,135,0.35)';
  for (let i = 0; i < 7; i++) { const sx = Math.sin(i * 12.9898 + k.x0) * 0.4 * a, sy = Math.cos(i * 78.233) * 0.4 * a; cx.fillRect(sx, sy, a * 0.06, a * 0.06); }
  cx.strokeStyle = 'rgba(80,60,40,0.18)'; cx.lineWidth = 0.025; cx.beginPath(); cx.roundRect(-a / 2, -a / 2, a, a, yuv); cx.stroke();
  cx.restore();
}

function kasikCiz() {
  const r = yaricap(0.12) - 0.45;
  const xs = Math.sin(kasik.phi) * r;
  const z = Math.cos(kasik.phi);                       // önde mi arkada mı
  const by = TABAN + 0.75;
  const tx = G.gx + xs * 0.3 + 1.0, ty = AGIZ + 3.4;
  cx.strokeStyle = metal(G.gx - 1, G.gx + 2); cx.lineWidth = 0.17; cx.lineCap = 'round';
  cx.beginPath(); cx.moveTo(G.gx + xs, by + 0.5); cx.lineTo(tx, ty); cx.stroke();
  cx.fillStyle = z > 0 ? '#d7dbde' : '#9fa5aa';
  cx.save(); cx.translate(G.gx + xs, by); cx.rotate(Math.atan2(tx - G.gx - xs, ty - by) * -1);
  cx.beginPath(); cx.ellipse(0, 0, 0.42 + 0.12 * Math.abs(z), 0.7, 0, 0, Math.PI * 2); cx.fill();
  cx.restore();
}

function tabaktakiKasik() {
  if (kasik.yer !== 'tabak') return;
  dunya();
  const x = G.gx + 2.65, y = TABAK_Y + 0.18;
  cx.fillStyle = 'rgba(0,0,0,0.2)'; cx.beginPath(); cx.ellipse(x + 0.1, y - 0.12, 0.6, 0.2, -0.1, 0, Math.PI * 2); cx.fill();
  cx.strokeStyle = metal(x, x + 3.6); cx.lineWidth = 0.15; cx.lineCap = 'round';
  cx.beginPath(); cx.moveTo(x + 0.4, y + 0.02); cx.lineTo(x + 3.6, y - 0.5); cx.stroke();
  cx.fillStyle = metal(x - 0.6, x + 0.6); cx.beginPath(); cx.ellipse(x, y, 0.62, 0.24, -0.12, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = 'rgba(255,255,255,0.5)'; cx.beginPath(); cx.ellipse(x - 0.15, y + 0.06, 0.25, 0.07, -0.12, 0, Math.PI * 2); cx.fill();
}

function sekerlik() {
  dunya();
  const x = G.bx;
  cx.fillStyle = 'rgba(0,0,0,0.35)'; cx.beginPath(); cx.ellipse(x + 0.2, 0.68, 2.6, 0.38, 0, 0, Math.PI * 2); cx.fill();
  // arka ağız
  cx.fillStyle = '#9c8e7e'; cx.beginPath(); cx.ellipse(x, 3.4, 2.5, 0.5, 0, 0, Math.PI * 2); cx.fill();
  // küpler
  const kp = [[-1.1, 3.55, 0.2], [0.1, 3.7, -0.15], [1.05, 3.5, 0.35], [-0.5, 4.3, -0.4], [0.65, 4.4, 0.1]];
  for (const [dx, dy, a] of kp) kupCiz({ x: x + dx, y: dy, a, m: 1, x0: dx });
  // gövde
  const g = cx.createLinearGradient(x - 2.5, 0, x + 2.5, 0);
  g.addColorStop(0, '#8d1f1a'); g.addColorStop(0.3, '#c83a2c'); g.addColorStop(0.45, '#e9806b'); g.addColorStop(0.7, '#a72a21'); g.addColorStop(1, '#5e130f');
  cx.fillStyle = g;
  cx.beginPath(); cx.moveTo(x - 2.5, 3.4); cx.bezierCurveTo(x - 2.6, 1.6, x - 1.6, 0.8, x - 1.1, 0.75); cx.lineTo(x + 1.1, 0.75); cx.bezierCurveTo(x + 1.6, 0.8, x + 2.6, 1.6, x + 2.5, 3.4);
  cx.ellipse(x, 3.4, 2.5, 0.5, 0, 0, Math.PI, true); cx.closePath(); cx.fill();
  // altın şerit ve lale
  cx.strokeStyle = '#d9a64a'; cx.lineWidth = 0.08;
  cx.beginPath(); cx.ellipse(x, 3.4, 2.5, 0.5, 0, Math.PI, Math.PI * 2, true); cx.stroke();
  cx.lineWidth = 0.05; cx.beginPath(); cx.ellipse(x, 2.95, 2.42, 0.45, 0, Math.PI * 1.02, Math.PI * 1.98, true); cx.stroke();
  cx.fillStyle = '#f4d58a';
  cx.beginPath(); cx.moveTo(x, 1.4); cx.bezierCurveTo(x - 0.55, 1.75, x - 0.5, 2.3, x - 0.32, 2.55); cx.lineTo(x - 0.12, 2.25); cx.lineTo(x, 2.6); cx.lineTo(x + 0.12, 2.25); cx.lineTo(x + 0.32, 2.55); cx.bezierCurveTo(x + 0.5, 2.3, x + 0.55, 1.75, x, 1.4); cx.fill();
  cx.strokeStyle = '#f4d58a'; cx.lineWidth = 0.05; cx.beginPath(); cx.moveTo(x, 1.4); cx.quadraticCurveTo(x + 0.1, 1.1, x - 0.05, 0.9); cx.stroke();
}

function akisCiz() {
  if (!akis) return;
  dunya();
  const n = akis.noktalar;
  const kalin = 0.13 + Math.sqrt(akis.debi / 28) * 0.2;
  const yol = new Path2D();
  n.forEach(([x, y], i) => (i ? yol.lineTo(x, y) : yol.moveTo(x, y)));
  cx.lineCap = 'round'; cx.lineJoin = 'round';
  if (akis.kap === 'demlik') {
    const [r, g, b] = renk(akis.c, kalin * 2.2);
    cx.strokeStyle = `rgba(${r},${g},${b},0.95)`; cx.lineWidth = kalin; cx.stroke(yol);
  } else {
    cx.strokeStyle = 'rgba(235,240,240,0.28)'; cx.lineWidth = kalin; cx.stroke(yol);
  }
  cx.strokeStyle = 'rgba(255,255,250,0.55)'; cx.lineWidth = kalin * 0.22;
  cx.save(); cx.translate(-kalin * 0.2, 0); cx.stroke(yol); cx.restore();
  // çarpma noktasında halka
  const [lx, ly] = n[n.length - 1];
  cx.strokeStyle = 'rgba(255,245,230,0.5)'; cx.lineWidth = 0.04;
  const rr = 0.25 + (Math.sin(zaman * 40) * 0.5 + 0.5) * 0.15;
  cx.beginPath(); cx.ellipse(lx, ly, rr + kalin, (rr + kalin) * 0.25, 0, 0, Math.PI * 2); cx.stroke();
}

const buharResmi = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,250,240,1)'); r.addColorStop(0.5, 'rgba(255,250,240,0.35)'); r.addColorStop(1, 'rgba(255,250,240,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
})();

function buharCiz() {
  ekran();
  for (const b of buharlar) {
    const k = b.t / b.omur;
    cx.globalAlpha = b.a * Math.sin(Math.PI * Math.min(1, k * 1.4)) * (1 - k);
    const r = b.r * s;
    cx.drawImage(buharResmi, X(b.x) - r, Y(b.y) - r, r * 2, r * 2);
  }
  cx.globalAlpha = 1;
}

function ucanKupler() {
  dunya();
  for (const k of kupler) if (k.durum === 'ucuyor' || (k.durum === 'dusuyor' && !k.daldi)) kupCiz(k);
}

function gostergeler() {
  ekran();
  const boy = Math.max(13, Math.min(30, s * 1.25));
  const kb = Math.max(10.5, Math.min(14, s * 0.62));
  const yy = Y(-1.5);
  // bardak
  let ad = 'Boş bardak';
  if (kolon.V > 1) {
    ad = renkAdi(kolon.ortalama() * (1 + kolon.bayat * 0.15) * (1 - kolon.limon * 0.3));
    if (kolon.bayat > 0.3) ad += ', demi kaçmış';
  }
  kucukYazi(ad, X(G.gx), yy, boy, '#f6e9d3');
  const sat = kolon.V > 1
    ? (dar ? `${Math.round(kolon.V)} ml · ${Math.round(kolon.T)} °C · ${kolon.seker} ş.`
      : `${kacinci}. çay · ${Math.round(kolon.V)} ml · ${Math.round(kolon.T)} °C · ${kolon.seker ? kolon.seker + ' şeker' : 'şekersiz'}${kolon.limon ? ' · limon' : ''}`)
    : (kacinci ? `${kacinci} bardak içildi` : dar ? 'Demliği tut' : 'Demliği tut, bardağa dök');
  kucukYazi(sat, X(G.gx), yy + boy * 0.95, kb, '#bfa98d', 'center', 'mono');
  // demlik
  const dk = demlik.dakika;
  const dd = dk < 10 ? 'demleniyor' : dk < 35 ? 'demlendi' : 'demi kaçtı';
  kucukYazi('Demlik', X(G.kx), yy, boy, '#f6e9d3');
  const kalan = Math.round(demlik.hacim / 550 * 100);
  kucukYazi(dar ? `${Math.floor(dk)} dk · %${kalan}` : `${Math.floor(dk)} dk · ${dd} · %${kalan}`, X(G.kx), yy + boy * 0.95, kb, '#bfa98d', 'center', 'mono');
  // demlenme çubuğu
  const bw = 5.5 * s, bx = X(G.kx) - bw / 2, by = yy + boy * 0.95 + kb * 0.75;
  cx.fillStyle = 'rgba(241,227,207,0.14)'; cx.fillRect(bx, by, bw, 3);
  const o = Math.min(1, dk / 15);
  cx.fillStyle = dk >= 35 ? '#7d6a4f' : dk >= 10 ? '#c9562f' : '#d9a25a'; cx.fillRect(bx, by, bw * o, 3);
  // ara mesaj
  const gec = zaman - mesaj.t;
  if (mesaj.metin && gec < 3.2) {
    cx.globalAlpha = sinirla(Math.min(gec * 6, (3.2 - gec) * 2), 0, 1);
    const mb = Math.max(13, Math.min(19, s * 0.8));
    cx.font = `italic ${mb}px Georgia, serif`;
    const w = cx.measureText(mesaj.metin).width + 28;
    const mx = X((G.kx + G.gx) / 2 + (dar ? 1 : 2)), my = Y(22.2);
    cx.fillStyle = 'rgba(25,15,9,0.82)';
    cx.beginPath(); cx.roundRect(mx - w / 2, my - mb * 1.1, w, mb * 1.9, mb); cx.fill();
    kucukYazi(mesaj.metin, mx, my + mb * 0.3, mb, '#f6e9d3');
    cx.font = `italic ${mb}px Georgia, serif`;
    cx.globalAlpha = 1;
  }
}

// ── Döngü ──
let onceki = performance.now();
function kare(simdi) {
  const dt = Math.min(0.05, (simdi - onceki) / 1000); onceki = simdi;
  zaman += dt;
  // saat: 1 sn = 0,6 dk (demlenme)
  cay.adim(dt * 0.6);
  demlik.adim(dt * 0.6, cay.T);
  dokmeAdimiVe(dt);
  kupAdimi(dt);
  kasikAdimi(dt);
  parcacikAdimi(dt);
  if (kolon.V > 1 && kolon.T < 70 && !sicakUyari) { sicakUyari = true; say('İçimlik oldu: 70 °C.'); }

  arkaPlan(); tezgah(); ocak(); tabak(); bardakArka(); icerdekiler(); siviCiz(); bardakOn();
  tabaktakiKasik(); sekerlik(); caydanlikCiz(); demlikCiz(); akisCiz(); ucanKupler(); buharCiz(); gostergeler();
  requestAnimationFrame(kare);
}

function dokmeAdimiVe(dt) {
  const a = dokmeAdimi(dt);
  kolon.adim(dt, a);
  if (akis) ses.dok(akis.debi, AGIZ - (TABAN + kolon.seviye()), akis.kap === 'su');
}

// ── Girdi ──
function dunyaNoktasi(e) { return { x: (e.clientX - ox) / s, y: (oy - e.clientY) / s }; }
function neyeDegdi(p) {
  const kd = poz('demlik'), ks = poz('su');
  if (kaplar.demlik.e < 0.05 && Math.abs(p.x - kd.x) < 4.6 && p.y > kd.y - 0.2 && p.y < kd.y + 8.2) return 'demlik';
  if (kaplar.su.e < 0.05 && Math.abs(p.x - ks.x) < 6.2 && p.y > ks.y - 0.3 && p.y < ks.y + 9.8) return 'su';
  if (Math.abs(p.x - G.gx) < 2.9 && p.y > BARDAK_ALT && p.y < AGIZ + 1.5) return 'bardak';
  if (Math.abs(p.x - (G.gx + 4.4)) < 2.2 && p.y > 0 && p.y < 1.6 && kasik.yer === 'tabak') return 'bardak';
  if (Math.abs(p.x - G.bx) < 2.8 && p.y > 0.5 && p.y < 5.2) return 'sekerlik';
  return null;
}

let surukle = null;
cv.addEventListener('pointerdown', (e) => {
  cv.focus({ preventScroll: true });
  const p = dunyaNoktasi(e), ne = neyeDegdi(p);
  ses.hazir();
  if (ne === 'demlik' || ne === 'su') { tut(ne, 'el'); cv.setPointerCapture(e.pointerId); }
  else if (ne === 'sekerlik') seker();
  else if (ne === 'bardak') { surukle = { x: p.x, yol: 0 }; cv.setPointerCapture(e.pointerId); }
});
cv.addEventListener('pointermove', (e) => {
  const p = dunyaNoktasi(e);
  if (surukle) {
    const dx = p.x - surukle.x; surukle.x = p.x; surukle.yol += Math.abs(dx);
    if (surukle.yol > 0.4 && kolon.V > 1) {
      if (kasik.yer !== 'bardak') { kasik.yer = 'bardak'; kasik.durgun = 0; }
      kolon.omega = Math.min(14, kolon.omega + Math.abs(dx) * 1.6);
      karistirma = true;
    }
    return;
  }
  const ne = neyeDegdi(p);
  cv.style.cursor = ne ? (ne === 'bardak' ? 'grab' : 'pointer') : 'default';
});
const birakEl = () => {
  birak('el');
  if (surukle) { if (surukle.yol < 0.4) tingirdat(0.55); surukle = null; karistirma = null; }
};
cv.addEventListener('pointerup', birakEl);
cv.addEventListener('pointercancel', birakEl);

// Basılı tutulan düğmeler; klavyeyle (detail 0) etkinleşince kısa bir döküm yapar
for (const [id, ad] of [['#dok-demlik', 'demlik'], ['#dok-su', 'su']]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); tut(ad, 'dugme'); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => birak('dugme'));
  b.addEventListener('click', (e) => { if (e.detail === 0) { const once = kolon.V; dok(ad, () => kolon.V - once >= 15); } });
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
$('#seker').addEventListener('click', seker);
$('#karistir').addEventListener('click', karistir);
$('#limon').addEventListener('click', limon);
$('#yudum').addEventListener('click', yudumla);
$('#yeni').addEventListener('click', () => { otoIptal++; tutulan = null; yeniBardak(); say('Yeni bardak.'); });
$('#taze').addEventListener('click', tazeDemle);
$('#ornek').addEventListener('click', () => { otoIptal++; ornek(); });
for (const b of document.querySelectorAll('[data-siparis]')) b.addEventListener('click', () => { otoIptal++; siparis(b.dataset.siparis); });
$('#ocak-ac').addEventListener('change', (e) => { cay.ocak = e.target.checked; say(cay.ocak ? 'Ocak yandı.' : 'Ocak söndü; demlik soğursa demlenme durur.'); });
$('#suzgec').addEventListener('change', (e) => { S.suzgec = e.target.checked; say(S.suzgec ? 'Süzgeç takıldı.' : 'Süzgeç yok: yapraklar bardağa kaçar.'); });
$('#ses').addEventListener('change', (e) => { ses.acik = e.target.checked; if (!ses.acik) ses.dokmeDur(); });

const basili = new Set();
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLocaleLowerCase('tr');
  if (basili.has(k)) { if ('ds'.includes(k)) e.preventDefault(); return; }
  basili.add(k);
  const ey = {
    d: () => tut('demlik', 'tus'), s: () => tut('su', 'tus'), ş: seker, e: seker, k: karistir, l: limon, y: yudumla,
    n: () => { otoIptal++; yeniBardak(); say('Yeni bardak.'); }, t: () => tingirdat(0.7),
    1: () => { otoIptal++; siparis('acik'); }, 2: () => { otoIptal++; siparis('tavsan'); }, 3: () => { otoIptal++; siparis('koyu'); },
  }[k];
  if (ey) { e.preventDefault(); ey(); }
});
addEventListener('keyup', (e) => {
  const k = e.key.toLocaleLowerCase('tr');
  basili.delete(k);
  if (k === 'd' || k === 's') birak('tus');
});
addEventListener('blur', () => { basili.clear(); birak(); });

addEventListener('resize', yerlesim);
yerlesim();
say('Demlik demlendi. Demliği tut, bardağa dök; sonra sıcak su.');
requestAnimationFrame(kare);
