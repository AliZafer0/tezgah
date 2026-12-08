// Hurufat: kurşun harflerle dizgi ve tipo baskı (Canvas 2D).
// Kasadan harf seç → dizgi çubuğunda satırı diz → satırı kalıba al → merdaneyle mürekkeple → prese ver.
// Kalıpta her şey aynadaki gibi terstir; kâğıtta düzelir. Ölçüler "kalıp birimi"nde (KB): satır boyu 600 KB.
import { AILELER, KASALAR, SUSLER, kasaBul, kasaDuzeni, harfCiz, harfEni, klavyeKarakteri } from './kasa.js';
import { MUREKKEPLER, kagitCiz, harfBas, korBaski, rastgele, sinirla } from './baski.js';

const $ = (s) => document.querySelector(s);
const cv = $('#tezgah');
const cx = cv.getContext('2d');
const say = (m) => { $('#status').textContent = m; durumGoster(m); };
const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sure = (ms) => (azalt ? Math.min(ms, 60) : ms);

const OLCU = 600;                 // satır boyu (KB)
const KALIP_Y = 380;              // kalıbın iç yüksekliği (KB)
const GOVDE = 1.2;                // harf gövdesi = punto × 1,2
const TABAN = 0.93;               // gövdenin üstünden taban çizgisine
const KAGIT_W = 1500, KAGIT_H = 1050;
const P = (KAGIT_W * 0.72) / OLCU;  // kâğıtta 1 KB kaç piksel
const KURSUN = { yok: 0, ince: 4, kalin: 12 };

const S = { kasa: 'alt', aile: 'antika', punto: 48, hiza: 'orta', kursun: 'ince', renk: 'siyah', basinc: 0.65, ayni: false, ses: true };
let cubuk = [];                   // dizgi çubuğundaki harfler (okuma sırasıyla)
let satirlar = [];                // kalıptaki satırlar: {harfler, hiza, giris}
let ucanlar = [];                 // havadaki harfler
let sayac = 1;
let kagit = null;                 // şu an gösterilen kâğıt (tuval)
let yigin = [];                   // önceki kâğıtlar (arkada görünür)
let pres = null, rulo = null, sarsinti = 0, kasaGecis = null;
let ornekte = false;
let dpr = 1, W = 0, H = 0, L = null;
let kasaOnbellek = null, fareGoz = null, durumZaman = 0, durumMetin = '';
let kagitTaban = null;

// ── Ses: kısa gürültü patlamaları (harf düşerken tık, preste tok) ──
let ac = null;
function sesHazir() {
  if (!S.ses) return null;
  try { ac ??= new AudioContext(); } catch { return null; }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tik(yuk = 1) {
  const a = sesHazir(); if (!a) return;
  const n = a.sampleRate * 0.03, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12));
  const s = a.createBufferSource(); s.buffer = buf; s.playbackRate.value = 0.8 + Math.random() * 0.5;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600 + Math.random() * 1600; f.Q.value = 3;
  const g = a.createGain(); g.gain.value = 0.25 * yuk;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
function tok() {
  const a = sesHazir(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.25);
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.4);
  tik(1.6);
}

// ── Yerleşim ──
function yerlesim() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const dar = W < 760 || W / H < 0.8;
  const panel = $('.panel').getBoundingClientRect();
  let sx = 16, sy = 16, sw = W - 32, sh = H - 32;
  if (dar) { sh = panel.top - 24; sy = 12; sw = W - 24; sx = 12; }
  else { sx = panel.right + 18; sw = W - sx - 18; sy = 70; sh = H - sy - 16; }
  const ara = dar ? 8 : 16;
  const kasaH = sh * (dar ? 0.33 : 0.36);
  const altY = sy + kasaH + ara;
  const altH = sh - kasaH - ara;
  const rama = 14;
  // Kalıp ve çubuk aynı ölçekte (satır çubuktan kalıba kayarak iner); kâğıt sağda.
  const cubukKB = 100;
  let f, kalipW, cubukR, kalipR, kagitR;
  if (dar) {
    // Telefonda çubuk ve kalıp tam en; kâğıt, kalıbın boş kalan alt köşesinde durur.
    f = Math.min(sw / (OLCU + rama * 2), (altH - ara) / (cubukKB + KALIP_Y + rama * 2 + 10));
    kalipW = (OLCU + rama * 2) * f;
    const x0 = sx + (sw - kalipW) / 2;
    cubukR = { x: x0, y: altY, w: kalipW, h: cubukKB * f };
    kalipR = { x: x0, y: altY + cubukR.h + ara * 0.6, w: kalipW, h: (KALIP_Y + rama * 2) * f };
    const kw = kalipW * 0.46;
    kagitR = { w: kw, h: (kw * KAGIT_H) / KAGIT_W };
    kagitR.x = kalipR.x + kalipR.w - kagitR.w - 6;
    kagitR.y = kalipR.y + kalipR.h - kagitR.h - 6;
  } else {
    f = Math.min((sw * 0.56 - ara) / (OLCU + rama * 2), (altH - ara) / (cubukKB + KALIP_Y + rama * 2 + 10));
    kalipW = (OLCU + rama * 2) * f;
    cubukR = { x: sx, y: altY, w: kalipW, h: cubukKB * f };
    kalipR = { x: sx, y: altY + cubukR.h + ara * 0.6, w: kalipW, h: (KALIP_Y + rama * 2) * f };
    const kagitAlan = { x: sx + kalipW + ara * 1.5, y: altY, w: sw - kalipW - ara * 1.5, h: altH };
    const ko = Math.min(kagitAlan.w / KAGIT_W, kagitAlan.h / KAGIT_H) * 0.94;
    kagitR = { w: KAGIT_W * ko, h: KAGIT_H * ko };
    kagitR.x = kagitAlan.x + (kagitAlan.w - kagitR.w) / 2;
    kagitR.y = kagitAlan.y + (kagitAlan.h - kagitR.h) / 2;
  }
  L = { dar, f, rama, kasa: { x: sx, y: sy, w: sw, h: kasaH }, cubuk: cubukR, kalip: kalipR, kagit: kagitR };
  kasaOnbellek = null;
  ciz();
}

/** Kalıp birimini ekrana çevirir. Kalıbın iç alanı (rama içi) ve çubuğun iç alanı için. */
const kalipIc = () => ({ x: L.kalip.x + L.rama * L.f, y: L.kalip.y + L.rama * L.f });
const cubukIc = () => ({ x: L.cubuk.x + L.rama * L.f, y: L.cubuk.y + 8 * L.f });

// ── Harfler ──
function harfYap(ch) {
  const em = S.punto;
  return { id: sayac++, ch, aile: S.aile, em, w: harfEni(ch, S.aile, em), boslukMu: ch === ' ', murekkep: 0, tohum: (Math.random() * 1e9) | 0 };
}
const satirEni = (hs) => hs.reduce((t, h) => t + h.w, 0);
const satirEm = (hs) => hs.reduce((m, h) => Math.max(m, h.em), 0) || S.punto;

/** Satırdaki harflerin, satırın sol kenarına göre okuma yönündeki yerleri. */
function dizilim(hs, hiza) {
  const en = satirEni(hs);
  const bas = hiza === 'sol' ? 0 : hiza === 'sag' ? OLCU - en : (OLCU - en) / 2;
  let x = bas;
  return { bas, en, yerler: hs.map((h) => { const y = x; x += h.w; return y; }) };
}

/** Kalıptaki satırların dikey yerleri (KB). */
function kalipDuzeni() {
  const ara = KURSUN[S.kursun];
  let y = 0;
  return satirlar.map((s) => {
    const em = satirEm(s.harfler), boy = em * GOVDE;
    const r = { ust: y, boy, taban: y + em * TABAN };
    y += boy + ara;
    return r;
  });
}
const kalipYuksekligi = (ekEm = 0) => {
  const ara = KURSUN[S.kursun];
  return satirlar.reduce((t, s) => t + satirEm(s.harfler) * GOVDE + ara, 0) + ekEm * GOVDE;
};

/** Çubuktaki i. harfin ekrandaki yeri (ayna: satır sağdan sola büyür). */
function cubukYeri(i) {
  const { yerler } = dizilim(cubuk, 'sol');
  const em = satirEm(cubuk), ic = cubukIc(), f = L.f;
  const h = cubuk[i];
  const x = ic.x + (OLCU - yerler[i] - h.w) * f;
  const ust = ic.y + (em * TABAN - h.em * TABAN) * f;
  return { x, y: ust, w: h.w * f, h: h.em * GOVDE * f };
}

// ── Etkileşim: dizme ──
function diz(ch, kaynak) {
  if (ornekte && !kaynak?.ornek) return;
  if (ch !== ' ' && !kasaBul(ch)) {
    say(/[qwx]/i.test(ch) ? `Bu kasada "${ch}" yok: Türk alfabesinin harfleri var.` : `Kasada "${ch}" yok.`);
    return;
  }
  const h = harfYap(ch);
  if (satirEni(cubuk) + h.w > OLCU) {
    sarsinti = performance.now();
    say('Satır doldu. Enter ile kalıba al.');
    return;
  }
  // Harf kendi gözünden kalkar; büyük harf yazılınca kasa da kendiliğinden değişir.
  const hangi = ch === ' ' ? S.kasa : kasaBul(ch);
  if (hangi !== S.kasa) kasaDegistir(hangi);
  const goz = gozler().find((g) => g.ch === ch);
  cubuk.push(h);
  const i = cubuk.length - 1;
  if (ch === ' ' || !goz) { h.yerde = true; tik(0.5); ciz(); return; }
  ucanlar.push({ h, t0: performance.now(), dur: sure(420 + Math.random() * 120), kaynak: { x: goz.x + goz.w / 2, y: goz.y + goz.h / 2, s: Math.min(goz.h * 0.5, goz.w * 0.6) / h.em }, hedef: () => cubukYeri(cubuk.indexOf(h)), donus: false });
  dongu();
}

function geriAl() {
  if (ornekte) return;
  if (cubuk.length) {
    const i = cubuk.length - 1, h = cubuk[i];
    const yer = cubukYeri(i);
    cubuk.pop();
    ucanlar = ucanlar.filter((u) => u.h !== h);   // henüz yere inmemişse havadan döner
    kasayaDon(h, yer);
    return;
  }
  if (satirlar.length) {
    // Son satır kalıptan çözülüp çubuğa geri gelir.
    const s = satirlar.pop();
    cubuk = s.harfler;
    for (const h of cubuk) h.yerde = true;
    say('Son satır kalıptan çözüldü, çubukta.');
    adresYaz();
    ciz();
  }
}

function kasayaDon(h, yer) {
  if (h.boslukMu) { ciz(); return; }
  const hangi = kasaBul(h.ch);
  const goz = hangi === S.kasa ? gozler().find((g) => g.ch === h.ch) : null;
  const hedef = goz ? { x: goz.x + goz.w * 0.5, y: goz.y + goz.h * 0.5 } : { x: L.kasa.x + L.kasa.w / 2, y: L.kasa.y - 40 };
  ucanlar.push({ h, t0: performance.now(), dur: sure(380), kaynak: { x: yer.x + yer.w / 2, y: yer.y + yer.h / 2, s: L.f }, hedef: () => ({ x: hedef.x, y: hedef.y, w: 0, h: 0 }), donus: true });
  dongu();
}

function satiriAl() {
  if (ornekte && !ornekAkisi) return false;
  if (!cubuk.length) { say('Çubuk boş: önce kasadan harf diz.'); return false; }
  if (cubuk.every((h) => h.boslukMu)) { say('Satırda yalnız boşluk var.'); return false; }
  if (kalipYuksekligi(satirEm(cubuk)) > KALIP_Y) { sarsinti = performance.now(); say('Kalıp doldu. Bas ya da Dağıt.'); return false; }
  for (const u of ucanlar) if (!u.donus) { u.h.yerde = true; }
  ucanlar = ucanlar.filter((u) => u.donus);
  satirlar.push({ harfler: cubuk, hiza: S.hiza, giris: performance.now() });
  cubuk = [];
  tik(0.8);
  say(`${satirlar.length}. satır kalıba alındı.`);
  adresYaz();
  dongu();
  return true;
}

function dagit() {
  if (ornekte) return;
  const duzen = kalipDuzeni(), ic = kalipIc(), f = L.f;
  satirlar.forEach((s, si) => {
    const { yerler } = dizilim(s.harfler, s.hiza);
    s.harfler.forEach((h, i) => {
      const x = ic.x + (OLCU - yerler[i] - h.w) * f;
      const y = ic.y + (duzen[si].taban - h.em * TABAN) * f;
      setTimeout(() => kasayaDon(h, { x, y, w: h.w * f, h: h.em * GOVDE * f }), azalt ? 0 : (si * 6 + i) * 18);
    });
  });
  cubuk.forEach((h, i) => kasayaDon(h, cubukYeri(i)));
  satirlar = []; cubuk = [];
  say('Harfler kasaya dağıtıldı.');
  adresYaz();
  dongu();
}

// ── Merdane ──
function murekkeple() {
  if (ornekte && !ornekAkisi) return;
  if (!satirlar.length) { say('Kalıp boş: önce satır al.'); return; }
  if (rulo?.oto) return;
  rulo = { oto: true, t0: performance.now(), dur: sure(1500), x: -30, gecti: new Set() };
  dongu();
}

/** Merdane x'ten geçerken altında kalan harflere mürekkep sürer. */
function ruloSur(x0, x1) {
  const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
  for (const s of satirlar) {
    const { yerler } = dizilim(s.harfler, s.hiza);
    s.harfler.forEach((h, i) => {
      if (h.boslukMu) return;
      const orta = OLCU - yerler[i] - h.w / 2;   // aynalı (kalıptaki) yer
      if (orta >= lo && orta < hi) {
        const r = rastgele(h.tohum + Math.round(h.murekkep * 1000));
        h.murekkep = Math.min(1.6, h.murekkep + 0.44 * (1 - h.murekkep * 0.3) * (0.8 + r() * 0.4));
      }
    });
  }
}

// ── Baskı ──
function bas() {
  if (pres || (ornekte && !ornekAkisi)) return;
  if (cubuk.length) { say('Çubukta dizilmiş satır var: önce Enter ile kalıba al.'); sarsinti = performance.now(); return; }
  if (!satirlar.length) { say('Kalıp boş.'); return; }
  kagitTaban ??= kagitCiz(KAGIT_W, KAGIT_H);
  const yeni = !S.ayni || !kagit;
  const sayfa = document.createElement('canvas');
  sayfa.width = KAGIT_W; sayfa.height = KAGIT_H;
  const g = sayfa.getContext('2d');
  g.drawImage(yeni ? kagitTaban : kagit, 0, 0);
  const duzen = kalipDuzeni();
  const kx = (KAGIT_W - OLCU * P) / 2, ky = (KAGIT_H - kalipYuksekligi() * P) / 2;
  const renk = MUREKKEPLER[S.renk].hex;
  const kayma = { x: (Math.random() - 0.5) * 3, y: (Math.random() - 0.5) * 3 };   // elle beslenen kâğıt hiç tam oturmaz
  let toplam = 0, n = 0;
  satirlar.forEach((s, si) => {
    const { yerler } = dizilim(s.harfler, s.hiza);
    s.harfler.forEach((h, i) => {
      if (h.boslukMu) return;
      // Her harf gövdesinde biraz farklı oturur: taban çizgisi kıl payı oynar.
      const r = rastgele(h.tohum);
      harfBas(g, { ch: h.ch, aile: h.aile, em: h.em * P, x: kx + kayma.x + yerler[i] * P + (r() - 0.5) * 0.8, taban: ky + kayma.y + duzen[si].taban * P + (r() - 0.5) * 1.4, murekkep: h.murekkep, basinc: S.basinc, renk, tohum: h.tohum + sayac * 7 });
      toplam += h.murekkep; n++;
      h.murekkep *= 0.48;   // mürekkebin yarısı kâğıtta kaldı
    });
  });
  const metin = satirlar.map((s) => s.harfler.map((h) => h.ch).join('')).join(' ').toLocaleLowerCase('tr');
  const saye = metin.replace(/\s+/g, '').includes('saye');
  if (saye) korBaski(g, { ch: '❀', aile: 'antika', em: 90, x: KAGIT_W - 150, taban: KAGIT_H - 60, basinc: 1, renk, tohum: 9 });
  sayac++;
  const ort = n ? toplam / n : 0;
  const mesaj = saye ? 'Basıldı. Kâğıdın köşesinde mürekkepsiz bir lale kabartması belirdi.'
    : ort < 0.05 ? 'Mürekkepsiz bastın: kör baskı. Kâğıtta yalnız kabartma kaldı.'
      : ort < 0.35 ? 'Basıldı, ama harfler soluk ve benekli: mürekkep azalmış. Merdaneyi yeniden geçir.'
        : ort > 1.15 ? 'Basıldı; fazla mürekkep harfleri kalınlaştırdı, iç boşluklar dolmaya başladı.'
          : 'Basıldı.';
  pres = { t0: performance.now(), dur: sure(1700), sayfa, eski: kagit, yeni, mesaj, tok: false };
  dongu();
}

function kagitDegis() {
  if (!pres) return;
  if (pres.yeni && pres.eski) { yigin.unshift(pres.eski); yigin = yigin.slice(0, 3); }
  kagit = pres.sayfa;
}

// ── Kasa ──
function gozler() {
  const k = L.kasa;
  return kasaDuzeni(S.kasa, k.x + 6, k.y + 6, k.w - 12, k.h - 12, L.dar ? 2 : 3);
}

function kasaDegistir(ad) {
  if (ad === S.kasa) return;
  kasaGecis = { t0: performance.now(), dur: sure(260), eski: kasaOnbellek };
  S.kasa = ad;
  kasaOnbellek = null;
  for (const el of document.querySelectorAll('input[name="kasa"]')) el.checked = el.value === ad;
  dongu();
}

function kasaCiz() {
  const c = document.createElement('canvas');
  c.width = cv.width; c.height = cv.height;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const k = L.kasa;
  // Ceviz kasa
  const ag = g.createLinearGradient(k.x, k.y, k.x, k.y + k.h);
  ag.addColorStop(0, '#5a3d27'); ag.addColorStop(1, '#3f2a1b');
  g.fillStyle = ag;
  yuvarlak(g, k.x, k.y, k.w, k.h, 8); g.fill();
  const r = rastgele(31);
  for (const goz of gozler()) {
    const ig = g.createLinearGradient(0, goz.y, 0, goz.y + goz.h);
    ig.addColorStop(0, '#1f150e'); ig.addColorStop(0.25, '#2d1f14'); ig.addColorStop(1, '#3a2819');
    g.fillStyle = ig;
    g.fillRect(goz.x, goz.y, goz.w, goz.h);
    // Gözdeki harf yığını: üstten bakınca aynalı harf yüzleri
    const em = Math.min(goz.h * 0.42, goz.w * 0.5);
    const aile = S.aile;
    const n = goz.w > goz.h * 1.2 ? 3 : 2;
    for (let j = 0; j < n; j++) {
      const w = harfEni(goz.ch, aile, em);
      const x = goz.x + goz.w * (0.5 + (j - (n - 1) / 2) * 0.3) - w / 2 + (r() - 0.5) * 3;
      const y = goz.y + goz.h * 0.45 - em * GOVDE / 2 + (r() - 0.5) * 4 + j * 2;
      g.save();
      g.translate(x + w / 2, y + em * 0.6);
      g.rotate((r() - 0.5) * 0.25);
      harfGovdesi(g, { ch: goz.ch, aile, em, w, murekkep: 0 }, -w / 2, -em * 0.6, 1);
      g.restore();
    }
    // Göz etiketi (dizgicinin ezberi; burada yardım için)
    g.font = `600 ${Math.max(9, Math.min(13, goz.h * 0.22))}px ui-sans-serif, system-ui, sans-serif`;
    g.fillStyle = 'rgba(233, 205, 150, 0.85)';
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const etiket = SUSLER[goz.ch] ? (SUSLER[goz.ch] === 'lale' ? 'lale' : 'yıldız') : goz.ch;
    g.fillText(etiket, goz.x + 4, goz.y + goz.h - 4);
  }
  // Kasa adı
  g.font = `600 11px ui-monospace, Menlo, monospace`;
  g.fillStyle = 'rgba(233, 205, 150, 0.6)';
  g.textAlign = 'left';
  if (!L.dar) g.fillText(S.kasa === 'alt' ? 'ALT KASA · küçük harfler' : 'ÜST KASA · büyük harfler', k.x, k.y - 6);
  return c;
}

function yuvarlak(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
}

const metalRenk = (m) => {
  // Çelik gri yüzden mürekkep rengine
  const ink = MUREKKEPLER[S.renk].hex;
  const t = sinirla(m, 0, 1);
  const a = [198, 202, 206], b = [parseInt(ink.slice(1, 3), 16) * 0.6, parseInt(ink.slice(3, 5), 16) * 0.6, parseInt(ink.slice(5, 7), 16) * 0.6];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
};

/** Bir harfin üstten görünüşü: kurşun gövde ve aynalı harf yüzü. (x, y): gövdenin sol üstü; f: KB → px. */
function harfGovdesi(g, h, x, y, f) {
  const w = h.w * f, boy = h.em * GOVDE * f;
  if (h.boslukMu) {
    // Espas: harften alçak, yüzü olmayan kurşun
    g.fillStyle = '#55595e';
    g.fillRect(x, y, w, boy);
    g.fillStyle = '#45494e';
    g.fillRect(x + 1, y + boy * 0.12, Math.max(0, w - 2), boy * 0.76);
    return;
  }
  const gg = g.createLinearGradient(x, y, x + w, y + boy);
  gg.addColorStop(0, '#8b9095'); gg.addColorStop(1, '#666b70');
  g.fillStyle = gg;
  g.fillRect(x, y, w, boy);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(x + w - Math.max(0.6, f * 0.6), y, Math.max(0.6, f * 0.6), boy);
  // Harf yüzü (ayna)
  g.save();
  g.translate(x + w, 0);
  g.scale(-1, 1);
  const taban = y + h.em * TABAN * f;
  g.fillStyle = 'rgba(20,22,26,0.55)';
  harfCiz(g, h.ch, h.aile, h.em * f, Math.max(0.5, f * 0.8), taban + Math.max(0.5, f * 0.8));
  g.fillStyle = metalRenk(h.murekkep);
  harfCiz(g, h.ch, h.aile, h.em * f, 0, taban);
  if (h.murekkep > 0.2) {
    g.globalAlpha = Math.min(0.35, h.murekkep * 0.25);
    g.fillStyle = '#fff';
    harfCiz(g, h.ch, h.aile, h.em * f, -Math.max(0.4, f * 0.5), taban - Math.max(0.4, f * 0.5));
    g.globalAlpha = 1;
    g.fillStyle = metalRenk(h.murekkep);
    harfCiz(g, h.ch, h.aile, h.em * f, 0, taban);
  }
  g.restore();
}

// ── Çizim ──
const yavas = (t) => 1 - Math.pow(1 - t, 3);
const yayYavas = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function ciz(now = performance.now()) {
  if (!L) return;
  const g = cx;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);

  // Kasa (önbellekten), değişirken kayarak geçiş
  kasaOnbellek ??= kasaCiz();
  if (kasaGecis) {
    const t = sinirla((now - kasaGecis.t0) / kasaGecis.dur, 0, 1);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (kasaGecis.eski) { g.globalAlpha = 1 - t; g.drawImage(kasaGecis.eski, 0, -t * 20 * dpr); }
    g.globalAlpha = t; g.drawImage(kasaOnbellek, 0, (1 - t) * 20 * dpr);
    g.restore();
    if (t >= 1) kasaGecis = null;
  } else {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(kasaOnbellek, 0, 0); g.restore();
  }
  if (fareGoz) {
    g.fillStyle = 'rgba(255, 230, 180, 0.10)';
    g.fillRect(fareGoz.x, fareGoz.y, fareGoz.w, fareGoz.h);
    g.strokeStyle = 'rgba(233, 205, 150, 0.55)';
    g.lineWidth = 1;
    g.strokeRect(fareGoz.x + 0.5, fareGoz.y + 0.5, fareGoz.w - 1, fareGoz.h - 1);
  }

  cubukCiz(g, now);
  kalipCiz(g, now);
  kagitAlaniCiz(g, now);

  // Uçan harfler (en üstte)
  for (const u of ucanlar) {
    const t = sinirla((now - u.t0) / u.dur, 0, 1), e = yayYavas(t);
    if (!u.donus && !cubuk.includes(u.h)) { u.bitti = true; continue; }
    const hd = u.hedef();
    const hx = hd.x + hd.w / 2, hy = hd.y + hd.h / 2;
    const x = u.kaynak.x + (hx - u.kaynak.x) * e;
    const y = u.kaynak.y + (hy - u.kaynak.y) * e - Math.sin(Math.PI * e) * Math.min(120, Math.abs(hy - u.kaynak.y) * 0.5 + 30);
    const s = u.donus ? u.kaynak.s * (1 - e * 0.6) : u.kaynak.s + (L.f - u.kaynak.s) * e;
    g.save();
    g.globalAlpha = u.donus ? 1 - Math.max(0, e - 0.8) * 5 : 1;
    g.translate(x, y);
    g.rotate(Math.sin(Math.PI * e) * (u.h.id % 2 ? 0.35 : -0.35));
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 14 * Math.sin(Math.PI * e); g.shadowOffsetY = 8 * Math.sin(Math.PI * e);
    harfGovdesi(g, u.h, (-u.h.w * s) / 2, (-u.h.em * GOVDE * s) / 2, s);
    g.restore();
    if (t >= 1 && !u.donus) { u.h.yerde = true; tik(); }
    u.bitti = t >= 1;
  }
  ucanlar = ucanlar.filter((u) => !u.bitti);

  // Durum yazısı (tuvalde, kısa süre)
  if (durumMetin && now - durumZaman < 2600) {
    const a = Math.min(1, (2600 - (now - durumZaman)) / 400);
    g.font = '500 14px ui-sans-serif, system-ui, sans-serif';
    const tw = g.measureText(durumMetin).width + 28;
    const x = L.dar ? (W - tw) / 2 : L.kasa.x + (L.kasa.w - tw) / 2, y = L.dar ? L.kasa.y + 4 : 22;
    g.globalAlpha = a;
    g.fillStyle = 'rgba(28, 20, 14, 0.9)';
    yuvarlak(g, x, y, tw, 30, 15); g.fill();
    g.fillStyle = '#f3e9da'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(durumMetin, x + tw / 2, y + 15);
    g.globalAlpha = 1;
  }
}

function sars(now) {
  const t = (now - sarsinti) / 380;
  return t > 0 && t < 1 ? Math.sin(t * Math.PI * 7) * (1 - t) * 6 : 0;
}

function cubukCiz(g, now) {
  const r = L.cubuk, f = L.f, dx = sars(now);
  g.save();
  g.translate(dx, 0);
  // Çelik dizgi çubuğu: dip, sabit çene (sağda, aynada satır başı) ve sürgülü çene
  const cg = g.createLinearGradient(0, r.y, 0, r.y + r.h);
  cg.addColorStop(0, '#9ea3a8'); cg.addColorStop(0.5, '#c9cdd1'); cg.addColorStop(1, '#7d8287');
  g.fillStyle = cg;
  yuvarlak(g, r.x, r.y, r.w, r.h, 4); g.fill();
  g.fillStyle = '#5e6267';
  g.fillRect(r.x + r.w - L.rama * f, r.y, L.rama * f, r.h);
  // Ölçü çizgileri
  g.strokeStyle = 'rgba(40,44,48,0.35)'; g.lineWidth = 1;
  for (let i = 0; i <= 12; i++) {
    const x = r.x + L.rama * f + (OLCU * f * i) / 12;
    g.beginPath(); g.moveTo(x, r.y + r.h - 6 * f); g.lineTo(x, r.y + r.h - (i % 3 ? 2 : 0) * f - 1); g.stroke();
  }
  // Sürgülü çene satırın sonunda durur
  const en = satirEni(cubuk);
  const ic = cubukIc();
  const ceneX = ic.x + (OLCU - en) * f;
  g.fillStyle = '#4e5257';
  g.fillRect(ceneX - 5 * f, r.y + 2, 5 * f, r.h - 4);
  cubuk.forEach((h, i) => {
    if (!h.yerde) return;
    const y = cubukYeri(i);
    harfGovdesi(g, h, y.x, y.y, f);
  });
  g.restore();
  // Etiket
  g.font = '600 11px ui-monospace, Menlo, monospace';
  g.fillStyle = 'rgba(233, 205, 150, 0.6)'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  if (!L.dar) g.fillText('DİZGİ ÇUBUĞU', r.x, r.y - 5);
}

function kalipCiz(g, now) {
  const r = L.kalip, f = L.f, ic = kalipIc();
  // Demir rama
  g.fillStyle = '#2c2f33';
  yuvarlak(g, r.x, r.y, r.w, r.h, 3); g.fill();
  // Takoz (ahşap dolgu): boş kalan yer
  const tg = g.createLinearGradient(ic.x, ic.y, ic.x, ic.y + KALIP_Y * f);
  tg.addColorStop(0, '#b48a5a'); tg.addColorStop(1, '#9a7148');
  g.fillStyle = tg;
  g.fillRect(ic.x, ic.y, OLCU * f, KALIP_Y * f);
  g.strokeStyle = 'rgba(70,45,20,0.35)';
  for (let i = 1; i < 9; i++) { const y = ic.y + (KALIP_Y * f * i) / 9; g.beginPath(); g.moveTo(ic.x, y); g.lineTo(ic.x + OLCU * f, y); g.stroke(); }
  // Kama (rama kilidi)
  g.fillStyle = '#8a8f94';
  g.fillRect(r.x + r.w - L.rama * f * 0.8, r.y + r.h * 0.3, L.rama * f * 0.6, r.h * 0.12);
  g.fillRect(r.x + r.w - L.rama * f * 0.8, r.y + r.h * 0.58, L.rama * f * 0.6, r.h * 0.12);

  const duzen = kalipDuzeni();
  const ara = KURSUN[S.kursun];
  satirlar.forEach((s, si) => {
    const d = duzen[si];
    // Yeni gelen satır çubuktan iner
    let oy = 0;
    if (s.giris) {
      const t = sinirla((now - s.giris) / sure(450), 0, 1);
      const cubukUst = cubukIc().y;
      oy = (cubukUst - (ic.y + d.ust * f)) * (1 - yavas(t));
      if (t >= 1) s.giris = 0;
    }
    const { yerler, bas, en } = dizilim(s.harfler, s.hiza);
    // Satır başı/sonundaki boşluk: kadrat (alçak kurşun dolgu)
    g.fillStyle = '#55595e';
    const satY = ic.y + d.ust * f + oy;
    if (bas > 0.5) g.fillRect(ic.x + (OLCU - bas) * f, satY, bas * f, d.boy * f);
    if (OLCU - bas - en > 0.5) g.fillRect(ic.x, satY, (OLCU - bas - en) * f, d.boy * f);
    s.harfler.forEach((h, i) => {
      const x = ic.x + (OLCU - yerler[i] - h.w) * f;
      const y = ic.y + (d.taban - h.em * TABAN) * f + oy;
      // Küçük punto harflerin üstü ve altı kurşunla dolar
      if (h.em < satirEm(s.harfler)) { g.fillStyle = '#55595e'; g.fillRect(x, satY, h.w * f, d.boy * f); }
      harfGovdesi(g, h, x, y, f);
    });
    // Satır arası kurşun
    if (ara && si < satirlar.length - 1) {
      g.fillStyle = '#7a7f85';
      g.fillRect(ic.x, ic.y + (d.ust + d.boy) * f + oy, OLCU * f, ara * f);
    }
  });

  // Merdane
  if (rulo) {
    let x = rulo.x;
    if (rulo.oto) {
      const t = sinirla((now - rulo.t0) / rulo.dur, 0, 1);
      const yol = t < 0.5 ? yayYavas(t * 2) : 1 - yayYavas((t - 0.5) * 2);
      x = -40 + (OLCU + 80) * yol;
      ruloSur(rulo.x, x);
      rulo.x = x;
      if (t >= 1) { rulo = null; say(murekkepDurumu()); }
    }
    if (rulo || x !== undefined) ruloCiz(g, ic, f, x);
  }
}

function ruloCiz(g, ic, f, x) {
  const sx = ic.x + x * f, gen = 36 * f, ust = ic.y - 22 * f, boy = (KALIP_Y + 44) * f;
  const rg = g.createLinearGradient(sx - gen / 2, 0, sx + gen / 2, 0);
  const ink = MUREKKEPLER[S.renk].hex;
  rg.addColorStop(0, '#0d0d0f'); rg.addColorStop(0.35, ink); rg.addColorStop(0.5, '#6d7075'); rg.addColorStop(0.62, ink); rg.addColorStop(1, '#0b0b0c');
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 16; g.shadowOffsetX = 6;
  g.fillStyle = rg;
  yuvarlak(g, sx - gen / 2, ust, gen, boy, gen / 2); g.fill();
  g.restore();
  // Saplar
  g.fillStyle = '#7b5a3a';
  yuvarlak(g, sx - 5 * f, ust - 26 * f, 10 * f, 26 * f, 4 * f); g.fill();
  yuvarlak(g, sx - 5 * f, ust + boy, 10 * f, 26 * f, 4 * f); g.fill();
}

function murekkepDurumu() {
  const hs = satirlar.flatMap((s) => s.harfler).filter((h) => !h.boslukMu);
  const ort = hs.reduce((t, h) => t + h.murekkep, 0) / Math.max(1, hs.length);
  return ort > 1.15 ? 'Kalıpta fazla mürekkep var; baskı kalın çıkar.' : ort > 0.6 ? 'Kalıp mürekkeplendi. Bas!' : 'Mürekkep az; bir kez daha geçirebilirsin.';
}

function kagitAlaniCiz(g, now) {
  const r = L.kagit;
  // Arkadaki eski kâğıtlar
  yigin.slice().reverse().forEach((k, i, a) => {
    const d = (a.length - i) * 6;
    g.save();
    g.translate(r.x + r.w / 2 + d, r.y + r.h / 2 + d * 0.6);
    g.rotate(0.02 * (a.length - i));
    g.globalAlpha = 0.85;
    g.drawImage(k, -r.w / 2, -r.h / 2, r.w, r.h);
    g.restore();
  });
  let rect = { x: r.x, y: r.y, w: r.w, h: r.h, a: -0.012 }, goster = kagit, arka = false, golge = 1;
  if (pres) {
    const t = sinirla((now - pres.t0) / pres.dur, 0, 1);
    const kr = L.kalip;
    const ust = { x: kr.x + (kr.w - r.w * 0.98) / 2, y: kr.y + (kr.h - r.h) / 2, w: r.w, h: r.h, a: 0 };
    if (t < 0.3) {
      const e = yayYavas(t / 0.3);
      rect = ara(rect, ust, e); arka = true; goster = pres.yeni ? kagitTaban : pres.eski;
    } else if (t < 0.62) {
      rect = ust; arka = true; goster = pres.yeni ? kagitTaban : pres.eski;
      const b = Math.sin(((t - 0.3) / 0.32) * Math.PI);
      golge = 1 - b * 0.8;
      if (!pres.tok && t > 0.42) { pres.tok = true; tok(); }
    } else {
      if (!pres.degisti) { pres.degisti = true; kagitDegis(); }
      const e = yayYavas((t - 0.62) / 0.38);
      rect = ara(ust, { x: r.x, y: r.y, w: r.w, h: r.h, a: -0.012 }, e);
      rect.y -= Math.sin(Math.PI * e) * 30;
      goster = kagit;
    }
    if (t >= 1) { say(pres.mesaj); pres = null; adresYaz(); }
  }
  if (!goster) {
    // Boş yer: kâğıt destesinin izi
    g.strokeStyle = 'rgba(233,205,150,0.25)'; g.setLineDash([6, 6]);
    g.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); g.setLineDash([]);
    g.fillStyle = 'rgba(233,205,150,0.45)'; g.font = '500 13px ui-sans-serif, system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('Baskı burada çıkacak', r.x + r.w / 2, r.y + r.h / 2);
    return;
  }
  g.save();
  g.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  g.rotate(rect.a);
  g.shadowColor = `rgba(0,0,0,${0.5 * golge})`; g.shadowBlur = 24 * golge; g.shadowOffsetY = 10 * golge;
  if (arka) {
    // Kâğıt yüzüstü: arkası görünür
    g.fillStyle = '#efe5d0';
    g.fillRect(-rect.w / 2, -rect.h / 2, rect.w, rect.h);
    g.shadowColor = 'transparent';
    g.globalAlpha = 0.5;
    g.save(); g.scale(-1, 1); g.drawImage(goster, -rect.w / 2, -rect.h / 2, rect.w, rect.h); g.restore();
    g.globalAlpha = 1;
  } else {
    g.drawImage(goster, -rect.w / 2, -rect.h / 2, rect.w, rect.h);
  }
  g.restore();
  if (pres && arka) {
    // Pres tablası iner
    const t = sinirla((performance.now() - pres.t0) / pres.dur, 0, 1);
    const b = t > 0.3 && t < 0.62 ? Math.sin(((t - 0.3) / 0.32) * Math.PI) : 0;
    g.fillStyle = `rgba(10,8,6,${0.55 * b})`;
    g.fillRect(L.kalip.x - 10, L.kalip.y - 10, L.kalip.w + 20, L.kalip.h + 20);
  }
}

const ara = (a, b, e) => ({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, w: a.w + (b.w - a.w) * e, h: a.h + (b.h - a.h) * e, a: a.a + (b.a - a.a) * e });

// ── Döngü ──
let calisiyor = false;
function dongu() {
  if (calisiyor) return;
  calisiyor = true;
  const adim = (now) => {
    ciz(now);
    const durum = durumMetin && now - durumZaman < 2700;
    const sarsiyor = now - sarsinti < 400;
    if (ucanlar.length || pres || rulo?.oto || kasaGecis || durum || sarsiyor || satirlar.some((s) => s.giris)) requestAnimationFrame(adim);
    else { calisiyor = false; ciz(now); }
  };
  requestAnimationFrame(adim);
}

function durumGoster(m) { durumMetin = m; durumZaman = performance.now(); dongu(); }

// ── İşaretçi ──
function gozBul(x, y) {
  const k = L.kasa;
  if (x < k.x || x > k.x + k.w || y < k.y || y > k.y + k.h) return null;
  return gozler().find((g) => x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h) || null;
}
function kalipta(x, y) {
  const r = L.kalip;
  return x >= r.x && x <= r.x + r.w && y >= r.y - 20 && y <= r.y + r.h + 20;
}
let surukle = null;
cv.addEventListener('pointerdown', (e) => {
  sesHazir();
  const goz = gozBul(e.clientX, e.clientY);
  if (goz) { diz(goz.ch); return; }
  if (kalipta(e.clientX, e.clientY) && satirlar.length && !rulo?.oto && !pres && !ornekte) {
    const ic = kalipIc();
    const x = (e.clientX - ic.x) / L.f;
    rulo = { oto: false, x };
    surukle = e.pointerId;
    cv.setPointerCapture(e.pointerId);
    ciz();
  }
});
cv.addEventListener('pointermove', (e) => {
  if (surukle === e.pointerId && rulo && !rulo.oto) {
    const ic = kalipIc();
    const x = sinirla((e.clientX - ic.x) / L.f, -40, OLCU + 40);
    ruloSur(rulo.x, x);
    rulo.x = x;
    ciz();
    return;
  }
  const goz = e.pointerType === 'mouse' ? gozBul(e.clientX, e.clientY) : null;
  if (goz !== fareGoz && (goz?.ch !== fareGoz?.ch)) { fareGoz = goz; ciz(); }
  cv.style.cursor = goz ? 'pointer' : kalipta(e.clientX, e.clientY) && satirlar.length ? 'grab' : 'default';
});
const birak = (e) => {
  if (surukle !== e.pointerId) return;
  surukle = null;
  if (rulo && !rulo.oto) { rulo = null; say(murekkepDurumu()); ciz(); }
};
cv.addEventListener('pointerup', birak);
cv.addEventListener('pointercancel', birak);
cv.addEventListener('pointerleave', () => { if (fareGoz) { fareGoz = null; ciz(); } });

// ── Klavye ──
addEventListener('keydown', (e) => {
  const hedef = e.target;
  if (hedef instanceof HTMLInputElement && hedef.type === 'range' && e.key.startsWith('Arrow')) return;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); bas(); return; }
  if (e.altKey && e.code === 'KeyM') { e.preventDefault(); murekkeple(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter') {
    if (hedef instanceof HTMLButtonElement || (hedef instanceof HTMLInputElement && hedef.type !== 'range')) return;
    e.preventDefault(); satiriAl(); return;
  }
  if (e.key === 'Backspace') { e.preventDefault(); geriAl(); return; }
  if (e.key === ' ') {
    if (hedef instanceof HTMLButtonElement || hedef instanceof HTMLInputElement) return;
    e.preventDefault(); diz(' '); return;
  }
  if (e.key.length === 1) {
    const ch = klavyeKarakteri(e.key);
    e.preventDefault();
    diz(ch);
  }
});

// ── Panel ──
for (const el of document.querySelectorAll('input[type="radio"]')) {
  el.addEventListener('change', () => {
    if (!el.checked) return;
    if (el.name === 'kasa') { kasaDegistir(el.value); return; }
    S[el.name] = el.name === 'punto' ? Number(el.value) : el.value;
    if (el.name === 'aile') kasaOnbellek = null;
    if (el.name === 'kursun' && kalipYuksekligi() > KALIP_Y) { S.kursun = 'yok'; $('input[name="kursun"][value="yok"]').checked = true; say('Kalıp doldu: kurşun ara sığmıyor.'); }
    adresYaz();
    ciz();
    cv.focus({ preventScroll: true });
  });
}
$('#renkler').innerHTML = Object.entries(MUREKKEPLER).map(([ad, r]) =>
  `<label><input type="radio" name="renk" value="${ad}"${ad === S.renk ? ' checked' : ''} aria-label="${r.ad}"><i style="background:${r.hex}"></i><b>${r.ad.split(' ')[0]}</b></label>`).join('');
for (const el of document.querySelectorAll('input[name="renk"]')) el.addEventListener('change', () => { S.renk = el.value; ciz(); });
$('#basinc').addEventListener('input', (e) => { S.basinc = Number(e.target.value); $('#basinc-o').textContent = `${Math.round(S.basinc * 100)}`; });
$('#ayni').addEventListener('change', (e) => { S.ayni = e.target.checked; });
$('#ses').addEventListener('change', (e) => { S.ses = e.target.checked; });
$('#al').addEventListener('click', () => satiriAl());
$('#murekkeple').addEventListener('click', () => murekkeple());
$('#bas').addEventListener('click', () => bas());
$('#dagit').addEventListener('click', () => dagit());
$('#yeni').addEventListener('click', () => { if (kagit) { yigin.unshift(kagit); yigin = yigin.slice(0, 3); } kagit = null; say('Yeni kâğıt hazır.'); ciz(); });
$('#indir').addEventListener('click', () => indir());
$('#ornek').addEventListener('click', () => ornek());
// Düğmeden sonra klavye yeniden tezgâha dönsün (Enter düğmeye değil satıra gitsin).
for (const b of document.querySelectorAll('.panel button')) b.addEventListener('click', () => cv.focus({ preventScroll: true }));

function indir() {
  if (!kagit) { say('Henüz baskı yok.'); return; }
  kagit.toBlob((b) => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'hurufat.png' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
  say('Baskı PNG olarak indirildi.');
}

// ── Örnek: kendi kendine dizen, mürekkepleyen ve basan bir tur ──
let ornekAkisi = false;
const bekle = (ms) => new Promise((r) => setTimeout(r, azalt ? 0 : ms));
async function ornek() {
  if (ornekte) return;
  ornekte = true; ornekAkisi = true;
  satirlar = []; cubuk = [];
  for (const h of ucanlar) h.bitti = true;
  ucanlar = [];
  const eski = { punto: S.punto, aile: S.aile, hiza: S.hiza };
  const plan = [
    { metin: '❀ SÖZ UÇAR ❀', punto: 48, aile: 'antika' },
    { metin: 'yazı kalır.', punto: 36, aile: 'antika' },
  ];
  S.hiza = 'orta';
  for (const s of plan) {
    S.punto = s.punto; S.aile = s.aile;
    for (const ch of s.metin) { diz(ch, { ornek: true }); await bekle(ch === ' ' ? 60 : 110); }
    await bekle(450);
    satiriAl();
    await bekle(500);
  }
  Object.assign(S, eski);
  murekkeple();
  await bekle(1700);
  ornekte = false;
  bas();
  ornekAkisi = false;
}

// ── Paylaşım: kalıp adreste taşınır ──
function adresYaz() {
  const veri = {
    l: satirlar.map((s) => [s.harfler.map((h) => h.ch).join(''), s.harfler[0]?.aile ?? S.aile, s.harfler[0]?.em ?? S.punto, s.hiza]),
    k: S.kursun,
  };
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(veri)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  try {
    history.replaceState(null, '', satirlar.length ? `#k=${b64}` : location.pathname + location.search);
  } catch { /* kilitli çerçevede adres yazılamayabilir */ }
}

function adresOku() {
  const m = location.hash.match(/^#k=([A-Za-z0-9_-]+)$/);
  if (!m) return false;
  try {
    const json = new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
    const veri = JSON.parse(json);
    if (KURSUN[veri.k] !== undefined) { S.kursun = veri.k; const el = $(`input[name="kursun"][value="${veri.k}"]`); if (el) el.checked = true; }
    for (const [metin, aile, em, hiza] of (veri.l || []).slice(0, 20)) {
      if (typeof metin !== 'string' || !AILELER[aile] || ![24, 36, 48, 72].includes(em) || !['sol', 'orta', 'sag'].includes(hiza)) continue;
      const harfler = [];
      for (const ch of [...metin].slice(0, 80)) {
        if (ch !== ' ' && !kasaBul(ch)) continue;
        const h = { id: sayac++, ch, aile, em, w: harfEni(ch, aile, em), boslukMu: ch === ' ', murekkep: 0, tohum: (Math.random() * 1e9) | 0, yerde: true };
        if (satirEni(harfler) + h.w <= OLCU) harfler.push(h);
      }
      if (!harfler.length || kalipYuksekligi(satirEm(harfler)) > KALIP_Y) continue;
      satirlar.push({ harfler, hiza, giris: 0 });
    }
    return satirlar.length > 0;
  } catch {
    return false;
  }
}

// ── Başlangıç ──
addEventListener('resize', yerlesim);
const yuklendi = adresOku();
yerlesim();
// Fontlar sonradan yüklenirse ölçüler ve kasa yenilensin
document.fonts?.ready.then(() => { kasaOnbellek = null; ciz(); });
cv.focus({ preventScroll: true });
say(yuklendi ? 'Paylaşılan kalıp yüklendi: mürekkeple ve bas.' : 'Kasadan bir harf seç ya da klavyeyle yaz.');
