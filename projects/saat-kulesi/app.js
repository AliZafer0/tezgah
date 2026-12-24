import { DISLER, SABIT, yeniSaat, adim, olcum, kollar, kalanSure, boy } from './mekanizma.js';

const $ = (id) => document.getElementById(id);
const sahne = $('sahne');
const ctx = sahne.getContext('2d');
const panel = document.querySelector('.panel');
const DT = 1 / 1000;

// --- durum ---

const p = new URLSearchParams(location.hash.slice(1));
const sayi = (k, a, b, v) => { const n = Number(p.get(k)); return p.has(k) && Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : v; };
const saat = yeniSaat({ kutle: sayi('k', 0, 20, 9), ayarMm: sayi('a', -3, 3, 0) });
$('kutle').value = saat.kutle;
$('ayar').value = saat.ayarMm;

const simdi = new Date();
const baslangic = simdi.getHours() * 3600 + simdi.getMinutes() * 60 + simdi.getSeconds() + simdi.getMilliseconds() / 1000;
let hiz = 1, kuruluyor = false, tutuluyor = false, ses = false;

// --- yerleşim (metre → piksel) ---

const m = 0.0032; // dişli modülü
const r = (n) => (m * n) / 2;
const E = { x: 0, y: 0 };
const yer = (a, d, derece) => ({ x: a.x + d * Math.cos((derece * Math.PI) / 180), y: a.y + d * Math.sin((derece * Math.PI) / 180) });
const T = yer(E, r(DISLER.ucuncuCark) + r(DISLER.kacisPinyon), 20);
const C = yer(T, r(DISLER.merkezCark) + r(DISLER.ucuncuPinyon), 70);
const B = yer(C, r(DISLER.buyukCark) + r(DISLER.merkezPinyon), -15);
const RK = 0.09; // kaçış çarkı yarıçapı
const A = { x: 0, y: -0.125 }; // çapa ve sarkaç askısı

let G = 0, Y = 0, dpr = 1, k = 1, ox = 0, oy = 0;
const bolge = { x: 0, y: 0, w: 0, h: 0 };
const kadran = { x: 0, y: 0, r: 0 };
let zemin = 0, sarkacBoy = 0;
const yollar = {};

function yerlestir() {
  dpr = Math.min(2, devicePixelRatio || 1);
  G = innerWidth; Y = innerHeight;
  sahne.width = Math.round(G * dpr); sahne.height = Math.round(Y * dpr);
  const pr = panel.getBoundingClientRect();
  if (G > 760) Object.assign(bolge, { x: pr.right + 20, y: 70, w: G - pr.right - 40, h: Y - 90 });
  else Object.assign(bolge, { x: 10, y: 48, w: G - 20, h: pr.top - 58 });
  // mekanizma üst yarıda, kadran sağ üstte, sarkaç ve ağırlık aşağı sarkar
  kadran.r = Math.max(40, Math.min(bolge.w * 0.17, bolge.h * 0.2));
  kadran.x = bolge.x + bolge.w - kadran.r - 12;
  kadran.y = bolge.y + kadran.r + 8;
  const mekW = 0.66, mekH = 0.5;
  k = Math.min((bolge.w - kadran.r * 2 - 30) / mekW, (bolge.h * 0.42) / mekH);
  ox = bolge.x + 0.14 * k + Math.max(0, (bolge.w - kadran.r * 2 - 30 - mekW * k) / 2);
  oy = bolge.y + 0.2 * k;
  zemin = bolge.y + bolge.h - 6;
  sarkacBoy = zemin - (oy + A.y * k) - 0.11 * k - 14;
  for (const [ad, n, rr, dis, kol] of [
    ['kacis', DISLER.kacis, RK, 'graham', 6],
    ['ucuncu', DISLER.ucuncuCark, r(DISLER.ucuncuCark), 'duz', 5],
    ['merkez', DISLER.merkezCark, r(DISLER.merkezCark), 'duz', 6],
    ['buyuk', DISLER.buyukCark, r(DISLER.buyukCark), 'duz', 6],
    ['p12', DISLER.kacisPinyon, r(DISLER.kacisPinyon), 'pinyon', 0],
    ['p8', DISLER.ucuncuPinyon, r(DISLER.ucuncuPinyon), 'pinyon', 0],
  ]) yollar[ad] = disliYolu(n, rr * k, dis, kol);
}

/** Dişli ana hatları bir kez Path2D olarak kurulur; her karede yalnız döndürülüp boyanır. */
function disliYolu(n, R, tur, kol) {
  const yol = new Path2D();
  const h = tur === 'pinyon' ? R * 0.32 : tur === 'graham' ? R * 0.16 : R * 0.07;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, ad = (Math.PI * 2) / n;
    const nokta = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr];
    const parca = tur === 'graham'
      // Graham dişi: öne yatık, sivri uç, sırtı eğri
      ? [[a0, R - h], [a0 + ad * 0.12, R], [a0 + ad * 0.2, R], [a0 + ad * 0.55, R - h * 0.85], [a0 + ad, R - h]]
      : [[a0, R - h], [a0 + ad * 0.16, R + h * 0.2], [a0 + ad * 0.42, R + h * 0.2], [a0 + ad * 0.58, R - h], [a0 + ad, R - h]];
    parca.forEach(([a, rr], j) => {
      const [x, y] = nokta(a, rr);
      i === 0 && j === 0 ? yol.moveTo(x, y) : yol.lineTo(x, y);
    });
  }
  yol.closePath();
  if (kol) {
    // kollar: göbekle çember arasındaki boşluklar (evenodd ile oyulur)
    const ic = R - h - Math.max(2, R * 0.09), gobek = Math.max(3, R * 0.16);
    for (let i = 0; i < kol; i++) {
      const a0 = (i / kol) * Math.PI * 2, a1 = ((i + 1) / kol) * Math.PI * 2;
      const kb = Math.min(0.35, (R * 0.07) / ic);
      yol.moveTo(Math.cos(a0 + kb) * ic, Math.sin(a0 + kb) * ic);
      yol.arc(0, 0, ic, a0 + kb, a1 - kb);
      yol.arc(0, 0, gobek + R * 0.06, a1 - kb * 2.2, a0 + kb * 2.2, true);
      yol.closePath();
    }
  }
  return yol;
}

const P = (pt) => [ox + pt.x * k, oy + pt.y * k];

function disliCiz(ad, merkez, aci, renk, koyu) {
  const [x, y] = P(merkez);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aci);
  const g = ctx.createLinearGradient(-60, -60, 60, 60);
  g.addColorStop(0, renk); g.addColorStop(1, koyu);
  ctx.fillStyle = g;
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.fill(yollar[ad], 'evenodd');
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(60,40,10,0.55)'; ctx.lineWidth = 0.8;
  ctx.stroke(yollar[ad]);
  ctx.restore();
}

function mil(merkez, rr = 4) {
  const [x, y] = P(merkez);
  ctx.fillStyle = '#2b2620';
  ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9a8d78';
  ctx.beginPath(); ctx.arc(x, y, rr * 0.45, 0, Math.PI * 2); ctx.fill();
}

function ciz() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // kule içi: taş duvar
  const g = ctx.createLinearGradient(0, 0, 0, Y);
  g.addColorStop(0, '#2a241e'); g.addColorStop(1, '#14110e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, G, Y);
  ctx.strokeStyle = 'rgba(255,240,220,0.035)';
  ctx.lineWidth = 1;
  for (let y = 0, sira = 0; y < Y; y += 34, sira++) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(G, y); ctx.stroke();
    for (let x = (sira % 2) * 45; x < G; x += 90) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 34); ctx.stroke(); }
  }
  // zemin
  ctx.fillStyle = '#0e0c0a';
  ctx.fillRect(bolge.x - 10, zemin, bolge.w + 20, Y - zemin);

  const [ax, ay] = P(A);
  const [bx, by] = P(B);
  // sarkaç: çubuk, mercek ve somun
  const phi = saat.phi;
  const sb = sarkacBoy * (boy(saat) / SABIT.L0);
  const px = ax + Math.sin(phi) * sb, py = ay + Math.cos(phi) * sb;
  ctx.strokeStyle = '#8b8176'; ctx.lineWidth = Math.max(3, 0.008 * k);
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(px, py); ctx.stroke();
  const mr = Math.max(14, Math.min(0.11 * k, 60));
  const mg = ctx.createRadialGradient(px - mr * 0.35, py - mr * 0.35, mr * 0.1, px, py, mr);
  mg.addColorStop(0, '#f4d78f'); mg.addColorStop(0.55, '#b58a36'); mg.addColorStop(1, '#5e431a');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.ellipse(px, py, mr, mr * 1.05, phi, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3c362e';
  ctx.fillRect(px - mr * 0.22 + Math.sin(phi) * mr * 1.15, py + mr * 1.12, mr * 0.44, mr * 0.18);

  // demir çatı (mekanizmanın çerçevesi)
  ctx.strokeStyle = '#3a3631'; ctx.lineWidth = Math.max(6, 0.02 * k); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax - 0.12 * k, ay - 0.06 * k); ctx.lineTo(bx + 0.2 * k, ay - 0.06 * k);
  ctx.moveTo(ax - 0.12 * k, by + 0.2 * k); ctx.lineTo(bx + 0.2 * k, by + 0.2 * k);
  ctx.moveTo(ax - 0.12 * k, ay - 0.06 * k); ctx.lineTo(ax - 0.12 * k, by + 0.2 * k);
  ctx.moveTo(bx + 0.2 * k, ay - 0.06 * k); ctx.lineTo(bx + 0.2 * k, by + 0.2 * k);
  ctx.stroke();

  const e = saat.kacis;
  // arkadan öne: büyük çark, merkez, üçüncü, kaçış
  const pinyonFaz = (n) => Math.PI / n;
  disliCiz('buyuk', B, -e / 720, '#b8893b', '#6e4f1d');
  // tambur ve ip
  const [tx, ty] = P(B);
  const tr = SABIT.tamburR * k * 1.3;
  ctx.fillStyle = '#5b5349';
  ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(210,190,150,0.5)'; ctx.lineWidth = 1;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(tx - tr, ty + i * tr * 0.25); ctx.lineTo(tx + tr, ty + i * tr * 0.25); ctx.stroke(); }
  mil(B, 6);
  disliCiz('merkez', C, e / 60, '#c99a45', '#7a5a22');
  disliCiz('p8', C, e / 60 + pinyonFaz(8), '#cfc6b6', '#7d756a');
  mil(C, 5);
  disliCiz('ucuncu', T, -e / 6, '#d1a552', '#82622a');
  disliCiz('p8', T, -e / 6 + pinyonFaz(8), '#cfc6b6', '#7d756a');
  mil(T, 4);
  disliCiz('kacis', E, e, '#e0b860', '#8c6a2c');
  disliCiz('p12', E, e + pinyonFaz(12), '#cfc6b6', '#7d756a');
  mil(E, 4);

  // ağırlık: ip tamburun solundan iner
  const yukari = ty + tr + 8;
  const agirlikH = Math.max(26, 0.16 * k);
  const enAlt = zemin - agirlikH;
  const wy = enAlt - (saat.h / SABIT.dusme) * (enAlt - yukari - 10);
  const wx = tx - tr;
  ctx.strokeStyle = '#a89c86'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(wx, ty); ctx.lineTo(wx, wy); ctx.stroke();
  const ww = Math.max(18, 0.07 * k) * Math.cbrt(Math.max(0.3, saat.kutle) / 9);
  const wg = ctx.createLinearGradient(wx - ww / 2, 0, wx + ww / 2, 0);
  wg.addColorStop(0, '#3e3a35'); wg.addColorStop(0.45, '#77706a'); wg.addColorStop(1, '#2a2723');
  ctx.fillStyle = wg;
  ctx.fillRect(wx - ww / 2, wy, ww, agirlikH);
  ctx.fillStyle = '#1b1916';
  ctx.fillRect(wx - 2, wy - 6, 4, 6);
  ctx.fillStyle = '#d8cdb8';
  ctx.font = `600 ${Math.max(10, Math.min(13, ww * 0.35))}px ui-monospace, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(`${saat.kutle.toLocaleString('tr-TR')} kg`, wx, wy + agirlikH + 14 > zemin ? wy - 10 : wy + agirlikH + 14);

  // çapa: askı noktasından iki kol, uçlarda paletler; sarkaçla birlikte döner
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(-phi);
  const kollarAci = (45 * Math.PI) / 180;
  const ed = (E.y - A.y) * k;
  ctx.strokeStyle = '#6f6a63'; ctx.lineWidth = Math.max(4, 0.012 * k);
  ctx.beginPath();
  for (const s of [-1, 1]) {
    const tx2 = Math.sin(s * kollarAci) * RK * k * 1.02, ty2 = ed - Math.cos(kollarAci) * RK * k * 1.02;
    ctx.moveTo(0, 0); ctx.lineTo(tx2 * 0.85, ty2 * 0.55); ctx.lineTo(tx2, ty2);
  }
  ctx.stroke();
  ctx.fillStyle = '#c9ccd2';
  for (const s of [-1, 1]) {
    const tx2 = Math.sin(s * kollarAci) * RK * k * 1.02, ty2 = ed - Math.cos(kollarAci) * RK * k * 1.02;
    ctx.save(); ctx.translate(tx2, ty2); ctx.rotate(s * kollarAci);
    ctx.fillRect(-3, -2, 6, Math.max(8, 0.025 * k));
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = '#2b2620';
  ctx.beginPath(); ctx.arc(ax, ay, 5, 0, Math.PI * 2); ctx.fill();

  kadranCiz();
}

function kadranCiz() {
  const { x, y, r: R } = kadran;
  const kl = kollar(saat, baslangic);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#0c0b0a';
  ctx.beginPath(); ctx.arc(0, 0, R * 1.08, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.1, 0, 0, R);
  g.addColorStop(0, '#f6efdf'); g.addColorStop(1, '#d9ccb0');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2a2219';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, uzun = i % 5 === 0;
    ctx.lineWidth = uzun ? 2.2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * R * (uzun ? 0.84 : 0.9), -Math.cos(a) * R * (uzun ? 0.84 : 0.9));
    ctx.lineTo(Math.sin(a) * R * 0.95, -Math.cos(a) * R * 0.95);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a2219';
  ctx.font = `${Math.round(R * 0.15)}px 'Iowan Old Style', Palatino, Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillText(t, Math.sin(a) * R * 0.7, -Math.cos(a) * R * 0.7);
  });
  // küçük saniye kadranı (kaçış çarkının milinde)
  const sr = R * 0.2, sy = R * 0.38;
  ctx.strokeStyle = 'rgba(42,34,25,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, sy, sr, 0, Math.PI * 2); ctx.stroke();
  const kol = (aci, uz, en, renk, cx = 0, cy = 0) => {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(aci);
    ctx.strokeStyle = renk; ctx.lineWidth = en; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, uz * 0.18); ctx.lineTo(0, -uz); ctx.stroke();
    ctx.restore();
  };
  kol(kl.saniye, sr * 0.9, 1.2, '#8a2b1d', 0, sy);
  kol(kl.saat, R * 0.5, Math.max(3, R * 0.055), '#1d1813');
  kol(kl.dakika, R * 0.8, Math.max(2, R * 0.035), '#1d1813');
  ctx.fillStyle = '#1d1813';
  ctx.beginPath(); ctx.arc(0, 0, Math.max(3, R * 0.04), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// --- ses ---

let ac = null;
function tik(yuksek) {
  if (!ses || hiz !== 1) return;
  ac ??= new AudioContext();
  const n = Math.floor(ac.sampleRate * 0.03);
  const b = ac.createBuffer(1, n, ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12));
  const kaynak = ac.createBufferSource();
  kaynak.buffer = b;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = yuksek ? 2600 : 1900; f.Q.value = 4;
  const kazanc = ac.createGain();
  kazanc.gain.value = 0.5;
  kaynak.connect(f).connect(kazanc).connect(ac.destination);
  kaynak.start();
}

// --- döngü ---

let onceki = 0, okumaZaman = 0, sonDurum = '';
const saatYaz = (sn) => {
  const t = ((sn % 86400) + 86400) % 86400;
  return [t / 3600, (t / 60) % 60, t % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':');
};
const sayiYaz = (n, d = 1) => n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });

function ilerle(saniye) {
  const n = Math.round(saniye / DT);
  for (let i = 0; i < n; i++) {
    if (tutuluyor) { saat.phi = 0; saat.omega = 0; saat.sure += DT; continue; }
    if (adim(saat, DT, kuruluyor)) tik(saat.kilit === 1);
  }
}

function okumalar() {
  const kl = kollar(saat, baslangic);
  const gercek = baslangic + saat.sure;
  const fark = kl.sn - gercek;
  $('o-kadran').textContent = saatYaz(kl.sn);
  $('o-gercek').textContent = saatYaz(gercek);
  $('o-fark').textContent = Math.abs(fark) < 0.05 ? '0,0 sn' : `${fark > 0 ? '+' : '−'}${sayiYaz(Math.abs(fark))} sn`;
  const o = olcum(saat);
  const sapma = $('o-sapma');
  sapma.textContent = saat.durum !== 'calisiyor' ? 'durdu' : o ? `${o.gunluk >= 0 ? '+' : '−'}${sayiYaz(Math.abs(o.gunluk))} sn/gün` : 'ölçülüyor';
  sapma.classList.toggle('uyari', Boolean(o && Math.abs(o.gunluk) > 30));
  $('o-genlik').textContent = saat.durum === 'calisiyor' ? `±${sayiYaz((saat.genlik * 180) / Math.PI, 2)}°` : '–';
  const kalan = kalanSure(saat) / 3600;
  const kurgu = $('o-kurgu');
  kurgu.textContent = `%${Math.round((saat.h / SABIT.dusme) * 100)} · ${sayiYaz(kalan, kalan < 10 ? 1 : 0)} sa`;
  kurgu.classList.toggle('uyari', kalan < 2);
  if (saat.durum !== sonDurum) {
    sonDurum = saat.durum;
    $('durum').textContent = {
      calisiyor: 'Saat çalışıyor.',
      yerde: 'Ağırlık yere indi, saat durdu. Kur düğmesiyle ağırlığı yukarı çek.',
      hafif: 'Ağırlık dişlilerin sürtünmesini yenemiyor; saat durdu. Ağırlığı artır.',
      durdu: 'Sarkaç durdu. "Sarkacı it" ile yol ver.',
    }[saat.durum];
  }
}

function kare(t) {
  const dt = onceki ? Math.min(0.05, (t - onceki) / 1000) : 0;
  onceki = t;
  ilerle(dt * hiz);
  ciz();
  if (t - okumaZaman > 250) { okumaZaman = t; okumalar(); }
  requestAnimationFrame(kare);
}

// --- denetimler ---

function adresYaz() {
  history.replaceState(null, '', `#k=${saat.kutle}&a=${saat.ayarMm}`);
}
function ciktilar() {
  $('kutle-cikti').textContent = `${sayiYaz(saat.kutle)} kg`;
  const mm = saat.ayarMm;
  $('ayar-cikti').textContent = `${mm > 0 ? '+' : mm < 0 ? '−' : ''}${sayiYaz(Math.abs(mm), 2)} mm ${mm > 0 ? '(uzun)' : mm < 0 ? '(kısa)' : ''}`;
}
$('kutle').addEventListener('input', (e) => { saat.kutle = Number(e.target.value); ciktilar(); adresYaz(); });
$('ayar').addEventListener('input', (e) => { saat.ayarMm = Number(e.target.value); saat.tikler.length = 0; ciktilar(); adresYaz(); });
panel.addEventListener('change', (e) => {
  if (e.target.name === 'hiz') hiz = Number(e.target.value);
});

const kurDugme = $('kur');
const kurBasla = (e) => { e?.preventDefault?.(); kuruluyor = true; kurDugme.classList.add('basili'); };
const kurBitir = () => { kuruluyor = false; kurDugme.classList.remove('basili'); };
kurDugme.addEventListener('pointerdown', (e) => { kurDugme.setPointerCapture(e.pointerId); kurBasla(e); });
kurDugme.addEventListener('pointerup', kurBitir);
kurDugme.addEventListener('pointercancel', kurBitir);
kurDugme.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') kurBasla(e); });
kurDugme.addEventListener('keyup', kurBitir);
kurDugme.addEventListener('blur', kurBitir);

function it() {
  tutuluyor = false;
  $('durdur').setAttribute('aria-pressed', 'false');
  // sarkacı yana çekip bırakmak: ±3,2°
  saat.phi = ((saat.kilit === 1 ? 3.2 : -3.2) * Math.PI) / 180;
  saat.omega = 0;
  saat.genlik = Math.abs(saat.phi);
  saat.tikler.length = 0;
}
$('it').addEventListener('click', it);
$('durdur').addEventListener('click', () => {
  tutuluyor = !tutuluyor;
  $('durdur').setAttribute('aria-pressed', String(tutuluyor));
  if (!tutuluyor) $('durum').textContent = 'Sarkaç bırakıldı; durgun sarkaç kendiliğinden başlamaz, it.';
});
$('ses').addEventListener('click', () => {
  ses = !ses;
  $('ses').setAttribute('aria-pressed', String(ses));
  if (ses) { ac ??= new AudioContext(); ac.resume(); }
});

addEventListener('keydown', (e) => {
  if (e.target.closest('input, button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tus = e.key.toLocaleLowerCase('tr');
  if (tus === 'k' && !e.repeat) kurBasla();
  else if (tus === 'i' || tus === 'ı' || tus === 'i̇') it();
  else if (tus === 's') $('ses').click();
  else if (e.key === ' ') { e.preventDefault(); $('durdur').click(); }
});
addEventListener('keyup', (e) => { if (e.key.toLocaleLowerCase('tr') === 'k') kurBitir(); });
addEventListener('resize', yerlestir);

ciktilar();
yerlestir();
okumalar();
requestAnimationFrame(kare);

// sınama kancası
window.saatKulesi = {
  durum: () => ({ ...saat, tikler: saat.tikler.length, olcum: olcum(saat), kalanSa: kalanSure(saat) / 3600 }),
  ilerle,
};
