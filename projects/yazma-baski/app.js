// Yazma Baskı: tahta kalıpla tülbent basma (Canvas 2D).
// Her vuruş bir kayıt olarak tutulur; baskılar "multiply" ile kumaşa geçer.
// Son 40 vuruş ayrı tutulur (geri alma), daha eskileri taban katmana işlenir.
import { KALIPLAR, KALIP_SIRA, maskeCiz } from './kaliplar.js';
import { RENKLER, murekkep, kumasCiz, rastgele, sinirla } from './baski.js';

const $ = (s) => document.querySelector(s);
const cv = $('#tezgah');
const cx = cv.getContext('2d');
const say = (m) => { $('#status').textContent = m; };
const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;

const KW = 1000, KH = 700;            // tülbentin mantıksal boyu
const GERI_SINIR = 40;
const DOLU = 1.15;                    // bandırınca kalıptaki boya (1'in üstü: ilk vuruş taşar)

const S = { kalip: 'karanfil', yuz: 'tam', renk: 'kirmizi', boy: 120, aci: 0, boya: DOLU, izgara: false };
let ops = [], tabanN = 0, tohumKumas = 20261206, sayac = 1;
let dpr = 1, k = 1, ox = 0, oy = 0;   // k: mantıksal px → tuval px; ox, oy: tülbentin tuvaldeki yeri
let kumas, taban, baski, masa;
let imlec = null;                     // {x, y} mantıksal; tülbent dışındaysa null
let bas = null;                       // basılı işaretçi
const maskeler = new Map();

// ── Renk düğmeleri ──
$('#renkler').innerHTML = Object.entries(RENKLER).map(([ad, r], i) =>
  `<label><input type="radio" name="renk" value="${ad}"${ad === S.renk ? ' checked' : ''} aria-label="${r.ad}"><i style="background:${r.hex}"></i><b>${r.ad.split(' ')[0]}</b></label>`).join('');

// ── Maskeler ve tek vuruşun çizimi ──
function maske(ad, yuz, boy) {
  const anah = `${ad}|${yuz}|${Math.round(boy)}`;
  let m = maskeler.get(anah);
  if (!m) { m = maskeCiz(ad, yuz, boy); maskeler.set(anah, m); if (maskeler.size > 80) maskeler.delete(maskeler.keys().next().value); }
  return m;
}

/** Bir vuruşun katmanlarını (renk + hat) hesaplar. Ölçek değişmedikçe önbellekte kalır. */
function katmanlar(op, olc) {
  if (op._k === olc && op._kat) return op._kat;
  const r = rastgele(op.t), boy = op.s * olc, kat = [];
  const kay = () => ({ dx: (r() - 0.5) * 2.2, dy: (r() - 0.5) * 2.2, da: (r() - 0.5) * 0.035 });
  if (op.y !== 'hat') kat.push({ cv: murekkep(maske(op.m, 'dolgu', boy), RENKLER[op.c].hex, op.b, op.g, op.t, olc), ...kay(), tas: op.b > 1 || op.g > 0.85 });
  if (op.y !== 'dolgu') {
    const renk = op.y === 'tam' ? RENKLER.siyah.hex : RENKLER[op.c].hex;
    kat.push({ cv: murekkep(maske(op.m, 'hat', boy), renk, op.b + 0.05, op.g, op.t + 101, olc), ...kay(), tas: op.b > 1 });
  }
  if (olc === k) { op._k = olc; op._kat = kat; }
  return kat;
}

function vur(g, op, olc) {
  for (const l of katmanlar(op, olc)) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.translate((op.x + l.dx) * olc, (op.yy + l.dy) * olc);
    g.rotate(op.a + l.da);
    if (l.tas) {   // fazla boya: kenarlardan kumaşa hafifçe yayılır
      g.filter = `blur(${(0.8 * olc).toFixed(2)}px)`; g.globalAlpha = 0.28;
      g.drawImage(l.cv, -l.cv.width / 2, -l.cv.height / 2);
      g.filter = 'none'; g.globalAlpha = 1;
    }
    g.drawImage(l.cv, -l.cv.width / 2, -l.cv.height / 2);
    g.restore();
  }
}

const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const kopya = (src) => { const c = tuval(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; };

// ── Katmanlar ──
function tabanKur() {
  taban = kopya(kumas);
  const g = taban.getContext('2d');
  for (let i = 0; i < tabanN; i++) { vur(g, ops[i], k); ops[i]._kat = null; }
}
function baskiKur() {
  baski = kopya(taban);
  const g = baski.getContext('2d');
  for (let i = tabanN; i < ops.length; i++) vur(g, ops[i], k);
}
function masaCiz() {
  masa = tuval(cv.width, cv.height);
  const g = masa.getContext('2d');
  const gr = g.createLinearGradient(0, 0, cv.width, cv.height);
  gr.addColorStop(0, '#4a3122'); gr.addColorStop(1, '#2b1b12');
  g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
  const r = rastgele(7);
  for (let i = 0; i < 160; i++) {   // tahta damarları
    const y = r() * cv.height, a = 0.03 + r() * 0.06;
    g.strokeStyle = r() < 0.5 ? `rgba(20,10,4,${a})` : `rgba(140,96,60,${a})`;
    g.lineWidth = (0.5 + r() * 2.5) * dpr;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= cv.width; x += 40 * dpr) g.lineTo(x, y + Math.sin(x * 0.004 + i) * 6 * dpr + Math.sin(x * 0.013 + i * 3) * 2 * dpr);
    g.stroke();
  }
  // tülbentin gölgesi
  g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 26 * dpr; g.shadowOffsetY = 8 * dpr;
  g.fillStyle = '#000'; g.fillRect(ox, oy, KW * k, KH * k); g.restore();
}

function yerlesim() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  const p = $('.panel').getBoundingClientRect();
  let x1 = 14, y1 = 14, x2 = innerWidth - 14, y2 = innerHeight - 14;
  if (p.width < innerWidth - 40) x1 = p.right + 18, y1 = 64; else y1 = 48, y2 = p.top - 10;
  const kc = Math.min((x2 - x1) / KW, (y2 - y1) / KH);
  k = Math.min(kc * dpr, 2.4);
  ox = Math.round(((x1 + x2) / 2) * dpr - (KW * k) / 2);
  oy = Math.round(((y1 + y2) / 2) * dpr - (KH * k) / 2);
  kumas = kumasCiz(Math.round(KW * k), Math.round(KH * k), k, tohumKumas);
  for (const o of ops) o._kat = null;
  masaCiz(); tabanKur(); baskiKur(); ciz();
}

// ── Ekran ──
function ciz() {
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.drawImage(masa, 0, 0);
  cx.drawImage(baski, ox, oy);
  if (!imlec) return;
  const m = maske(S.kalip, S.yuz === 'dolgu' ? 'dolgu' : 'hat', S.boy * k);
  const tut = bas && !bas.dizi ? sinirla((performance.now() - bas.t) / 600, 0, 1) : 0;
  const renk = S.yuz === 'tam' ? '#2b2521' : RENKLER[S.renk].hex;
  const kp = golge(m, renk);
  cx.save();
  cx.translate(ox + imlec.x * k, oy + imlec.y * k);
  cx.rotate((S.aci * Math.PI) / 180);
  const sk = 1 - tut * 0.04;
  cx.scale(sk, sk);
  cx.globalAlpha = 0.22 + tut * 0.3;
  cx.drawImage(kp, -kp.width / 2, -kp.height / 2);
  cx.restore();
  cx.save();   // kalıbın tahta çerçevesi
  cx.translate(ox + imlec.x * k, oy + imlec.y * k); cx.rotate((S.aci * Math.PI) / 180);
  cx.strokeStyle = 'rgba(70,45,25,0.55)'; cx.lineWidth = 1.5 * dpr; cx.setLineDash([5 * dpr, 4 * dpr]);
  cx.strokeRect(-m.w / 2, -m.h / 2, m.w, m.h);
  cx.restore();
}
function golge(m, renk) {
  if (m._golge && m._renk === renk) return m._golge;
  const c = tuval(m.w, m.h), g = c.getContext('2d');
  g.drawImage(m.cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = renk; g.fillRect(0, 0, m.w, m.h);
  m._golge = c; m._renk = renk;
  return c;
}
let istek = 0;
const yenile = () => { if (!istek) istek = requestAnimationFrame(() => { istek = 0; ciz(); if (bas && !bas.dizi && !azalt) yenile(); }); };

// ── Vuruş ──
function adim() { return { x: S.boy * (KALIPLAR[S.kalip].oran || 1), y: S.boy }; }
function oturt(x, y) {
  if (!S.izgara) return { x, y };
  const a = adim(), d = (S.aci / 90) % 2 ? { x: a.y, y: a.x } : a;
  const sira = Math.round((y - KH / 2) / d.y);
  const kayma = (sira & 1) && S.kalip !== 'kenar' ? d.x / 2 : 0;
  return { x: Math.round((x - KW / 2 - kayma) / d.x) * d.x + KW / 2 + kayma, y: sira * d.y + KH / 2 };
}

function bastir(x, y, guc) {
  const op = { m: S.kalip, y: S.yuz, c: S.renk, x, yy: y, a: (S.aci * Math.PI) / 180, s: S.boy, b: S.boya, g: guc, t: (tohumKumas ^ (sayac++ * 2654435761)) >>> 0, once: S.boya };
  ops.push(op);
  vur(baski.getContext('2d'), op, k);
  S.boya = Math.max(0, S.boya - (0.11 + guc * 0.07) * (op.m === 'kenar' ? 1.3 : 1));
  if (ops.length - tabanN > GERI_SINIR) {
    const eski = ops[tabanN++];
    vur(taban.getContext('2d'), eski, k); eski._kat = null;
  }
  boyaGoster();
  if (S.boya < 0.12) say('Kalıp kurudu. B ile boyaya bandır.');
  yenile();
}

function boyaGoster() {
  $('#boya-m').value = S.boya;
  $('#bandir').classList.toggle('kuru', S.boya < 0.25);
}
function bandir() { S.boya = DOLU; boyaGoster(); say('Kalıp boyaya bandırıldı. İlk vuruş biraz taşar.'); }

function geriAl() {
  if (ops.length <= tabanN) { say(ops.length ? `En fazla ${GERI_SINIR} vuruş geri alınır.` : 'Geri alınacak vuruş yok.'); return; }
  const op = ops.pop();
  S.boya = op.once; boyaGoster();
  baskiKur(); ciz();
  say('Son vuruş geri alındı.');
}

function yeniTulbent() {
  ops = []; tabanN = 0; tohumKumas = (Math.random() * 1e9) >>> 0;
  kumas = kumasCiz(Math.round(KW * k), Math.round(KH * k), k, tohumKumas);
  tabanKur(); baskiKur(); bandir(); ciz();
  say('Yeni tülbent serildi.');
}

/** Örnek: kenarı su yolu, içi şaşırtmalı karanfil ve gül; ara ara boyaya bandırılarak. */
function ornek() {
  ops = []; tabanN = 0;
  const r = rastgele(tohumKumas + 3), yedek = { ...S };
  const kenarBoy = 46, kw = kenarBoy * 2;
  let n = 0;
  const vurus = (x, y, kalip, yuz, renk, boy, aci) => {
    if (n++ % 4 === 0) S.boya = DOLU;
    Object.assign(S, { kalip, yuz, renk, boy, aci });
    bastir(x, y, 0.45 + r() * 0.4);
  };
  for (let x = 40 + kw / 2; x < KW - 40; x += kw) { vurus(x, 48, 'kenar', 'tam', 'civit', kenarBoy, 0); vurus(KW - x, KH - 48, 'kenar', 'tam', 'civit', kenarBoy, 180); }
  for (let y = 48 + kenarBoy / 2 + kw / 2; y < KH - 48 - kenarBoy / 2; y += kw) { vurus(48, y, 'kenar', 'tam', 'civit', kenarBoy, 90); vurus(KW - 48, KH - y, 'kenar', 'tam', 'civit', kenarBoy, 270); }
  const bx = 120, by = 125;
  for (let sira = 0; sira < 4; sira++) {
    for (let i = 0; i < 7; i++) {
      const x = 160 + i * bx + (sira & 1 ? bx / 2 : 0), y = 150 + sira * by;
      if (x > KW - 120) continue;
      if ((i + sira) & 1) vurus(x, y, 'gul', 'tam', 'sari', 70, 0);
      else vurus(x, y, 'karanfil', 'tam', 'kirmizi', 100, 0);
    }
  }
  Object.assign(S, { kalip: yedek.kalip, yuz: yedek.yuz, renk: yedek.renk, boy: yedek.boy, aci: yedek.aci });
  bandir(); ciz();
  say(`Örnek basıldı: ${ops.length} vuruş.`);
}

async function indir() {
  say('Büyük boy baskı hazırlanıyor…');
  await new Promise((r) => setTimeout(r, 30));
  const olc = 2, c = kumasCiz(KW * olc, KH * olc, olc, tohumKumas), g = c.getContext('2d');
  for (const op of ops) vur(g, op, olc);
  c.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'yazma-baski.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say('PNG indirildi (2000 × 1400).');
  }, 'image/png');
}

// ── İşaretçi ──
function konum(e) {
  const r = cv.getBoundingClientRect();
  const x = (((e.clientX - r.left) * dpr) - ox) / k, y = (((e.clientY - r.top) * dpr) - oy) / k;
  return { x, y, icinde: x > -20 && y > -20 && x < KW + 20 && y < KH + 20 };
}
cv.addEventListener('pointermove', (e) => {
  const p = konum(e);
  imlec = p.icinde ? oturt(p.x, p.y) : null;
  if (bas && p.icinde) {
    const a = adim(), uz = Math.max(a.x, a.y) * 0.98;
    let dx = p.x - bas.son.x, dy = p.y - bas.son.y, d = Math.hypot(dx, dy);
    if (!bas.dizi && d > uz * 0.5) { bas.dizi = true; bastir(bas.x, bas.y, 0.6); }
    if (bas.dizi) {
      const yonA = (S.aci * Math.PI) / 180;
      const boy = Math.abs(Math.cos(Math.atan2(dy, dx) - yonA)) > 0.7 ? a.x : a.y;
      while (d >= boy * 0.98) {
        bas.son = { x: bas.son.x + (dx / d) * boy, y: bas.son.y + (dy / d) * boy };
        const o = oturt(bas.son.x, bas.son.y);
        bastir(o.x, o.y, 0.6);
        dx = p.x - bas.son.x; dy = p.y - bas.son.y; d = Math.hypot(dx, dy);
      }
    }
  }
  yenile();
});
cv.addEventListener('pointerleave', () => { if (!bas) { imlec = null; yenile(); } });
cv.addEventListener('pointerdown', (e) => {
  const p = konum(e);
  if (!p.icinde) return;
  cv.setPointerCapture(e.pointerId);
  const o = oturt(p.x, p.y);
  imlec = o;
  bas = { x: o.x, y: o.y, son: { x: o.x, y: o.y }, t: performance.now(), dizi: false };
  yenile();
});
const birak = (e) => {
  if (!bas) return;
  if (!bas.dizi && e.type === 'pointerup') {
    const tut = performance.now() - bas.t;
    const guc = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : sinirla(0.3 + tut / 600, 0.3, 1);
    bastir(bas.x, bas.y, guc);
    say(`${KALIPLAR[S.kalip].ad} basıldı${guc > 0.85 ? ', güçlü vuruş' : ''}.`);
  }
  bas = null;
  if (e.pointerType !== 'mouse') imlec = null;
  yenile();
};
cv.addEventListener('pointerup', birak);
cv.addEventListener('pointercancel', birak);
cv.addEventListener('wheel', (e) => { e.preventDefault(); cevir(e.deltaY > 0 ? 15 : -15); }, { passive: false });

// ── Panel ──
function cevir(d) { S.aci = (((S.aci + d) % 360) + 360) % 360; $('#aci-o').textContent = `${S.aci}°`; yenile(); }
function sec(ad, deger) {
  S[ad] = deger;
  const i = document.querySelector(`input[name="${ad}"][value="${deger}"]`);
  if (i) i.checked = true;
  yenile();
}
for (const ad of ['kalip', 'yuz', 'renk']) document.querySelectorAll(`input[name="${ad}"]`).forEach((i) => i.addEventListener('change', () => sec(ad, i.value)));
$('#boy').addEventListener('input', (e) => { S.boy = +e.target.value; $('#boy-o').textContent = S.boy; yenile(); });
$('#izgara').addEventListener('change', (e) => { S.izgara = e.target.checked; say(S.izgara ? 'Izgara açık: kalıplar şaşırtmalı sıraya oturur.' : 'Izgara kapalı.'); });
$('#sola').addEventListener('click', () => cevir(-45));
$('#saga').addEventListener('click', () => cevir(45));
$('#bandir').addEventListener('click', bandir);
$('#geri').addEventListener('click', geriAl);
$('#ornek').addEventListener('click', ornek);
$('#yeni').addEventListener('click', yeniTulbent);
$('#indir').addEventListener('click', indir);

const dongu = (liste, simdi, yon = 1) => liste[(liste.indexOf(simdi) + yon + liste.length) % liste.length];
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input[type="range"]')) return;
  const t = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && t === 'z') { e.preventDefault(); geriAl(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const kanvas = document.activeElement === cv;
  if (kanvas && e.key.startsWith('Arrow')) {
    e.preventDefault();
    const a = e.shiftKey ? 50 : 10, p = imlec || { x: KW / 2, y: KH / 2 };
    const d = { ArrowLeft: [-a, 0], ArrowRight: [a, 0], ArrowUp: [0, -a], ArrowDown: [0, a] }[e.key];
    imlec = { x: sinirla(p.x + d[0], 0, KW), y: sinirla(p.y + d[1], 0, KH) };
    if (S.izgara) imlec = oturt(imlec.x, imlec.y);
    yenile(); return;
  }
  if (kanvas && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const p = imlec || { x: KW / 2, y: KH / 2 }; imlec = p; bastir(p.x, p.y, 0.65); say(`${KALIPLAR[S.kalip].ad} basıldı.`); return; }
  if (/^[1-6]$/.test(e.key)) { sec('kalip', KALIP_SIRA[+e.key - 1]); say(KALIPLAR[S.kalip].ad); }
  else if (t === 'b') bandir();
  else if (t === 'r') cevir(e.shiftKey ? -45 : 45);
  else if (t === 'y') { sec('yuz', dongu(['tam', 'dolgu', 'hat'], S.yuz)); say({ tam: 'Hat ve renk', dolgu: 'Yalnız renk', hat: 'Yalnız hat' }[S.yuz]); }
  else if (t === 'c') { sec('renk', dongu(Object.keys(RENKLER), S.renk)); say(RENKLER[S.renk].ad); }
  else if (t === 'g') { $('#izgara').click(); }
  else if (t === 'u') geriAl();
  else if (t === 's') indir();
  else if (t === 'n') yeniTulbent();
  else if (e.key === '+' || e.key === '-') { S.boy = sinirla(S.boy + (e.key === '+' ? 10 : -10), 50, 220); $('#boy').value = S.boy; $('#boy-o').textContent = S.boy; yenile(); }
});

let zaman = 0;
addEventListener('resize', () => { clearTimeout(zaman); zaman = setTimeout(yerlesim, 120); });
yerlesim();
boyaGoster();
