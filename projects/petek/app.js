// Petek: çizim, denetimler, etkileşim. Fizik petek.js'te, arılar ari.js'te.
import { petekKur, adim, ozet, enBuyuk, K, DUVAR, R0, AMBIYANS, AKMA, ERIME, ALTIGEN_ESIK } from './petek.js';
import { arilarKur, arilarAdim } from './ari.js';

const $ = (s) => document.querySelector(s);
const tuval = $('#sahne');
const ctx = tuval.getContext('2d');
const durumEl = $('#durum');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');

const COS = Array.from({ length: K }, (_, k) => Math.cos((2 * Math.PI * k) / K));
const SIN = Array.from({ length: K }, (_, k) => Math.sin((2 * Math.PI * k) / K));
const ARI_SAYISI = 28;
const DT = 1 / 60;

let p;
let arilar;
let kip = 'dogal';
let imlec = null;          // model koordinatında
let durgun = 0;            // imleç ne kadar süredir yerinde
let duraklat = false;
let isiKatmani = false;
let hiz = 1;
let olcek = 1;
let ox = 0;
let oy = 0;
let sonOzet = null;
let sonErimis = 0;
let tamamDuyuruldu = false;
let uyariZaman = 0;

const KIP_ACIKLAMA = {
  dogal: 'Arılar yuvarlak kalmış hücrelere konup kaslarını titreterek ısıtır, 46 °C\'yi geçince kanat çırpıp serinletir, boşta kalınca aşağıya yeni hücre örer. İzle.',
  elle: 'Arılar imlecin (dokunmatikte parmağının) çevresinde toplanır ve frensiz ısıtır. Isıyı peteğin üstünde gezdir; boş hücrelerin üstünde durunca yeni hücre örerler. Aynı yerde uzun kalırsan küme sıkışır, mum 62 °C\'yi geçer ve erir. Klavyede oklarla da yönetilir.',
};

function yeni() {
  const dikey = tuval.clientHeight > tuval.clientWidth * 0.95;
  p = petekKur(dikey ? { sutun: 7, satir: 10, tohum: (Math.random() * 1e9) | 0 } : { sutun: 11, satir: 8, tohum: (Math.random() * 1e9) | 0 });
  arilar = arilarKur(p, ARI_SAYISI);
  sonErimis = 0;
  tamamDuyuruldu = false;
  boyutla();
  soyle('Petek çıtadan aşağı örülüyor. Üst sıralardaki hücreler yuvarlak; kavşaklarda kalın mum var.');
}

function boyutla() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = tuval.clientWidth;
  const h = tuval.clientHeight;
  tuval.width = Math.round(w * dpr);
  tuval.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!p) return;
  const gx = [-0.75, p.sutun + 0.25];
  const gy = [-1.0, (p.satir - 1) * (Math.sqrt(3) / 2) + 0.75];
  olcek = Math.min((w - 16) / (gx[1] - gx[0]), (h - 12) / (gy[1] - gy[0]));
  ox = (w - (gx[1] - gx[0]) * olcek) / 2 - gx[0] * olcek;
  oy = (h - (gy[1] - gy[0]) * olcek) / 2 - gy[0] * olcek;
}

const ekran = (x, y) => [ox + x * olcek, oy + y * olcek];
const model = (sx, sy) => ({ x: (sx - ox) / olcek, y: (sy - oy) / olcek });

// ---------- Renkler ----------
const karis = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const MUM_SOGUK = [205, 146, 52];
const MUM_ILIK = [238, 190, 88];
const MUM_SICAK = [255, 226, 150];
function mumRengi(T) {
  if (T <= AKMA) return karis(MUM_SOGUK, MUM_ILIK, Math.max(0, (T - AMBIYANS) / (AKMA - AMBIYANS)));
  return karis(MUM_ILIK, MUM_SICAK, Math.min(1, (T - AKMA) / (ERIME - AKMA)));
}
function isiRengi(T) {
  const t = Math.max(0, Math.min(1, (T - AMBIYANS) / (ERIME - AMBIYANS)));
  const duraklar = [[40, 70, 150], [60, 170, 160], [250, 200, 60], [240, 110, 30], [210, 30, 30]];
  const x = t * (duraklar.length - 1);
  const i = Math.min(duraklar.length - 2, Math.floor(x));
  return karis(duraklar[i], duraklar[i + 1], x - i);
}

// ---------- Çizim ----------
const _dis = new Float64Array(K);

function halka(h, r, ek = 0) {
  const [cx, cy] = ekran(h.x, h.y);
  ctx.beginPath();
  for (let k = 0; k < K; k++) {
    const R = (r[k] + ek) * olcek;
    const x = cx + COS[k] * R;
    const y = cy + SIN[k] * R;
    k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}

function ciz() {
  const w = tuval.clientWidth;
  const hgt = tuval.clientHeight;
  const g = ctx.createLinearGradient(0, 0, 0, hgt);
  g.addColorStop(0, '#24150a');
  g.addColorStop(1, '#0e0804');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, hgt);

  // Çıta: petek ahşap çıtadan sarkar.
  const [bx0, by0] = ekran(-0.75, -0.95);
  const [bx1, by1] = ekran(p.sutun + 0.25, -0.55);
  const ag = ctx.createLinearGradient(0, by0, 0, by1);
  ag.addColorStop(0, '#7a5230');
  ag.addColorStop(1, '#4a2f18');
  ctx.fillStyle = ag;
  ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 9; i++) ctx.fillRect(bx0, by0 + (i / 9) * (by1 - by0), bx1 - bx0, 0.6);

  const H = p.hucreler;
  // Mum: duvarlar ve kavşaklar. Örülmüş her hücrenin duvar dışı çokgeni (komşuya uzaklığın yarısı).
  for (const h of H) {
    if (h.durum === 'hucre' || h.durum === 'yapim') {
      if (h.durum === 'yapim') {
        for (let k = 0; k < K; k++) _dis[k] = h.r[k] + DUVAR * 0.9;
      } else {
        enBuyuk(p, h, _dis);
        for (let k = 0; k < K; k++) _dis[k] = Math.min(_dis[k] + DUVAR / 2 + 0.002, h.r[k] + 0.2);
      }
      halka(h, _dis);
      ctx.fillStyle = rgb(mumRengi(h.T));
      ctx.fill();
      // En üst sıra çıtaya mumla tutunur.
      if (h.s === 0) {
        const [cx, cy] = ekran(h.x, h.y);
        ctx.fillRect(cx - 0.34 * olcek, by1 - 1, 0.68 * olcek, cy - by1 - 0.3 * olcek);
      }
    }
  }
  // Hücre boşlukları.
  for (const h of H) {
    if (h.durum !== 'hucre' && h.durum !== 'yapim') continue;
    const [cx, cy] = ekran(h.x, h.y);
    halka(h, h.r);
    const ig = ctx.createRadialGradient(cx - 0.08 * olcek, cy - 0.1 * olcek, 0, cx, cy, R0 * 1.1 * olcek);
    ig.addColorStop(0, '#1a0d04');
    ig.addColorStop(0.75, '#2c1707');
    ig.addColorStop(1, '#4b2a0c');
    ctx.fillStyle = ig;
    ctx.fill();
    if (h.bal > 0) {
      ctx.save();
      ctx.clip();
      const [, yTop] = ekran(0, h.y + R0 - 2 * R0 * h.bal);
      const bg = ctx.createLinearGradient(0, yTop, 0, cy + R0 * olcek);
      bg.addColorStop(0, 'rgba(255,196,64,0.95)');
      bg.addColorStop(1, 'rgba(200,110,10,0.9)');
      ctx.fillStyle = bg;
      ctx.fillRect(cx - olcek, yTop, 2 * olcek, cy + olcek - yTop);
      ctx.fillStyle = 'rgba(255,240,190,0.35)';
      ctx.fillRect(cx - olcek, yTop, 2 * olcek, Math.max(1, 0.03 * olcek));
      ctx.restore();
    }
    if (isiKatmani) {
      ctx.fillStyle = rgb(isiRengi(h.T), 0.62);
      ctx.fill();
    }
    // Duvarın iç kenarındaki parıltı: mumun kalınlığı görünsün.
    ctx.lineWidth = Math.max(1, olcek * 0.018);
    ctx.strokeStyle = 'rgba(255,232,170,0.45)';
    ctx.stroke();
  }

  // Eriyen hücreler: sarkan mum.
  for (const h of H) {
    if (h.durum !== 'erimis') continue;
    const t = Math.min(1, h.erime / 3);
    const [cx, cy] = ekran(h.x, h.y + t * 0.25);
    ctx.fillStyle = rgb(MUM_SICAK, 0.85 * (1 - t));
    ctx.beginPath();
    ctx.ellipse(cx, cy, 0.42 * olcek * (1 - t * 0.6), 0.5 * olcek * (1 + t * 0.4), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = rgb(MUM_ILIK, 0.95);
  for (const d of p.damlalar) {
    const [x, y] = ekran(d.x, d.y);
    ctx.beginPath();
    ctx.ellipse(x, y, d.boy * olcek * 0.55, d.boy * olcek * (1 + Math.min(1, d.vy)), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Elle kipte kümenin yeri.
  if (kip === 'elle' && imlec) {
    const [x, y] = ekran(imlec.x, imlec.y);
    const kume = 0.7 + 1.7 * Math.exp(-durgun / 2.5);
    ctx.strokeStyle = durgun > 3 ? 'rgba(255,120,80,0.7)' : 'rgba(255,230,160,0.45)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, kume * olcek, kume * 0.85 * olcek, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Arılar.
  const kanat = azHareket.matches ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() / 18);
  for (const a of arilar) ariCiz(a, kanat);
}

function ariCiz(a, kanat) {
  const [x, y] = ekran(a.x, a.y);
  const v = Math.hypot(a.vx, a.vy);
  const aci = v > 0.05 ? Math.atan2(a.vy, a.vx) : (a.sonAci ?? 0);
  a.sonAci = aci;
  const L = 0.17 * olcek;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aci);
  if (a.is === 'isit' && v < 0.4) {
    // Titreyen kaslar: altında hafif sıcaklık parıltısı.
    const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 2);
    gl.addColorStop(0, 'rgba(255,150,60,0.35)');
    gl.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(-L * 2, -L * 2, L * 4, L * 4);
  }
  const kanatBoy = a.is === 'serinlet' ? 1.2 : 0.9;
  ctx.fillStyle = `rgba(235,240,255,${0.35 + 0.25 * kanat})`;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(-L * 0.1, s * L * 0.55, L * 0.65 * kanatBoy, L * 0.28 * (0.6 + 0.4 * kanat), s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e2a72c';
  ctx.beginPath();
  ctx.ellipse(0, 0, L, L * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#2a1a0a';
  for (const sx of [-0.55, -0.1, 0.35]) ctx.fillRect(sx * L - L * 0.12, -L, L * 0.24, 2 * L);
  ctx.restore();
  ctx.fillStyle = '#2a1a0a';
  ctx.beginPath();
  ctx.arc(L * 0.95, 0, L * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------- Ölçüler ve duyurular ----------
function soyle(metin) {
  durumEl.textContent = metin;
}

function olcuGuncelle() {
  const o = ozet(p);
  sonOzet = o;
  $('#o-altigen').textContent = `${o.altigen} / ${o.kapali}`;
  $('#o-mum').textContent = o.kapali ? `%${Math.round(o.mum * 100)} daha az` : '—';
  $('#o-sicak').textContent = `${o.ortT.toFixed(1).replace('.', ',')} °C`;
  const enEl = $('#o-ensicak');
  enEl.textContent = `${o.enSicak.toFixed(1).replace('.', ',')} °C`;
  enEl.classList.toggle('tehlike', o.enSicak > 55);
  $('#o-erimis').textContent = String(o.erimis);
  $('#o-bal').textContent = `${Math.floor(o.bal)} hücre`;

  const simdi = performance.now();
  const eriyen = p.hucreler.filter((h) => h.durum === 'erimis' && h.erime < 0.3).length;
  if (eriyen > 0 && simdi - sonErimis > 2000) {
    sonErimis = simdi;
    soyle('Bir hücre 62 °C\'yi geçti: mum eridi ve damladı. Soğuyunca arılar yeniden örer.');
  } else if (o.enSicak > 55 && simdi - uyariZaman > 4000) {
    uyariZaman = simdi;
    soyle(`Dikkat: bir hücre ${Math.floor(o.enSicak)} °C. Balmumu 62 °C'de erir; arıları başka yere götür.`);
  } else if (!tamamDuyuruldu && o.hucre === o.toplam && o.kapali > 0 && o.altigen === o.kapali && o.enSicak < 38) {
    tamamDuyuruldu = true;
    soyle(`Petek tamam: ${o.altigen} hücrenin hepsi altıgen. Duvar ve kavşaklarda yuvarlak hücrelere göre %${Math.round(o.mum * 100)} daha az mum kaldı; hücreler balla doluyor.`);
  }
}

// ---------- Döngü ----------
let son = performance.now();
let birikim = 0;
let olcuZaman = 0;
function dongu(simdi) {
  const gecen = Math.min(0.1, (simdi - son) / 1000);
  son = simdi;
  if (!duraklat && !document.hidden) {
    birikim += gecen * hiz;
    let n = 0;
    while (birikim >= DT && n < 8) {
      if (imlec && kip === 'elle') durgun += DT;
      const isi = arilarAdim(p, arilar, DT, { kip, imlec: kip === 'elle' ? imlec : null, durgun });
      adim(p, DT, isi);
      birikim -= DT;
      n++;
    }
    if (n === 8) birikim = 0;
  }
  ciz();
  if (simdi - olcuZaman > 250) {
    olcuZaman = simdi;
    olcuGuncelle();
  }
  requestAnimationFrame(dongu);
}

// ---------- Etkileşim ----------
let sonImlecEkran = null;
tuval.addEventListener('pointermove', (e) => {
  const r = tuval.getBoundingClientRect();
  const m = model(e.clientX - r.left, e.clientY - r.top);
  if (sonImlecEkran && Math.hypot(e.clientX - sonImlecEkran[0], e.clientY - sonImlecEkran[1]) > 3) durgun = 0;
  sonImlecEkran = [e.clientX, e.clientY];
  imlec = m;
});
tuval.addEventListener('pointerdown', (e) => {
  const r = tuval.getBoundingClientRect();
  imlec = model(e.clientX - r.left, e.clientY - r.top);
  durgun = 0;
  if (kip === 'dogal' && e.pointerType !== 'mouse') kipSec('elle');
});
tuval.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'mouse') imlec = null;
});
tuval.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') imlec = null;
});

function kipSec(yeniKip) {
  kip = yeniKip;
  for (const r of document.querySelectorAll('input[name=kip]')) r.checked = r.value === kip;
  $('#kip-aciklama').textContent = KIP_ACIKLAMA[kip];
  tuval.tabIndex = kip === 'elle' ? 0 : -1;
  durgun = 0;
  if (kip === 'elle' && !imlec) imlec = { x: p.sutun / 2 - 0.25, y: 1 };
}
for (const r of document.querySelectorAll('input[name=kip]')) r.addEventListener('change', () => kipSec(r.value));
$('#isi-katmani').addEventListener('change', (e) => (isiKatmani = e.target.checked));
$('#hizli').addEventListener('change', (e) => (hiz = e.target.checked ? 3 : 1));
$('#dur').addEventListener('click', () => duraklatDegis());
$('#yeni').addEventListener('click', () => yeni());

function duraklatDegis() {
  duraklat = !duraklat;
  const b = $('#dur');
  b.setAttribute('aria-pressed', String(duraklat));
  b.firstChild.textContent = duraklat ? 'Sürdür ' : 'Duraklat ';
}

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input[type=text], textarea, summary')) return;
  const k = e.key.toLowerCase();
  if (k === ' ' && !e.target.closest('button, input')) {
    e.preventDefault();
    duraklatDegis();
  } else if (k === 'h') {
    const c = $('#isi-katmani');
    c.checked = !c.checked;
    isiKatmani = c.checked;
  } else if (k === 'r') {
    yeni();
  } else if (kip === 'elle' && e.key.startsWith('Arrow') && (e.target === tuval || e.target === document.body)) {
    e.preventDefault();
    imlec ??= { x: p.sutun / 2, y: 1 };
    const adimBoy = 0.35;
    if (e.key === 'ArrowLeft') imlec.x = Math.max(-0.3, imlec.x - adimBoy);
    if (e.key === 'ArrowRight') imlec.x = Math.min(p.sutun, imlec.x + adimBoy);
    if (e.key === 'ArrowUp') imlec.y = Math.max(-0.3, imlec.y - adimBoy);
    if (e.key === 'ArrowDown') imlec.y = Math.min(p.satir, imlec.y + adimBoy);
    durgun = 0;
  }
});

new ResizeObserver(() => boyutla()).observe(tuval);
$('#ipucu').innerHTML = '<kbd>Boşluk</kbd> duraklat · <kbd>H</kbd> ısı haritası · <kbd>R</kbd> yeni petek · elle kipte <kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> arıları taşı';

yeni();
kipSec('dogal');
requestAnimationFrame(dongu);

// Kapak ve testler için: durumu dışarıdan okumak.
window.petek = { get p() { return p; }, get ozet() { return sonOzet; }, ileri(sn) { for (let i = 0; i < sn * 60; i++) { const isi = arilarAdim(p, arilar, DT, { kip, imlec: kip === 'elle' ? imlec : null, durgun }); adim(p, DT, isi); } }, ALTIGEN_ESIK };
