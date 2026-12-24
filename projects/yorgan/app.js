import { ORAN, DESENLER, SIMETRILER, yumusat, seyrelt, simetrik, kodla, coz } from './desen.js';
import { mesafe, gurultu, kabart, doku, golgele, bulaniklastir } from './dolgu.js';

const KUMASLAR = {
  al: { ad: 'Al', renk: '#a3182b', iplik: '#e8c977' },
  mor: { ad: 'Mor', renk: '#5a2a6c', iplik: '#e8c977' },
  yesil: { ad: 'Zümrüt', renk: '#1d5e47', iplik: '#eedcaa' },
  lacivert: { ad: 'Lacivert', renk: '#1f2d5c', iplik: '#e8c977' },
  gul: { ad: 'Gül kurusu', renk: '#c27d86', iplik: '#fff1dc' },
  krem: { ad: 'Krem', renk: '#e9dcc0', iplik: '#8b5a2b' },
};

const $ = (id) => document.getElementById(id);
const sahne = $('sahne');
const ctx = sahne.getContext('2d');
const panel = $('panel');
const hareketAz = matchMedia('(prefers-reduced-motion: reduce)');

const durum = {
  kumas: 'al', desen: 'gobek', simetri: 'ayna', dolgu: 14, az: 225, el: 34,
  gruplar: [], // kullanıcının dikişleri: her grup bir çizim ve simetri kopyaları
};

// --- adres satırı ---

function oku() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (KUMASLAR[p.get('k')]) durum.kumas = p.get('k');
  if (DESENLER[p.get('d')]) durum.desen = p.get('d');
  if (SIMETRILER.includes(p.get('s'))) durum.simetri = p.get('s');
  const sayi = (k, a, b) => { const v = Number(p.get(k)); return p.has(k) && Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : null; };
  durum.dolgu = sayi('f', 4, 30) ?? durum.dolgu;
  durum.az = sayi('i', 0, 359) ?? durum.az;
  durum.el = sayi('e', 8, 80) ?? durum.el;
  const c = coz(p.get('c') || '');
  if (c.length) durum.gruplar = c.map((x) => [x]);
}

let yazZaman = 0;
function yaz() {
  clearTimeout(yazZaman);
  yazZaman = setTimeout(() => {
    const p = new URLSearchParams({ k: durum.kumas, d: durum.desen, s: durum.simetri, f: durum.dolgu, i: durum.az, e: durum.el });
    const c = kodla(durum.gruplar.flat());
    if (c && c.length <= 6000) p.set('c', c);
    history.replaceState(null, '', '#' + p.toString());
  }, 250);
}

// --- yerleşim ---

let G = 0, Y = 0, oran = 1;
const alan = { x: 0, y: 0, w: 1, h: 1 }; // kumaşın ekrandaki yeri (CSS px)
let ww = 1, wh = 1; // iş çözünürlüğü
const maskeC = document.createElement('canvas');
const maskeX = maskeC.getContext('2d', { willReadFrequently: true });
const golgeC = document.createElement('canvas');
const golgeX = golgeC.getContext('2d');
let imge = null, dokuC = null, kirisik = null, hHedef = null, hSu = null;

function yerlestir() {
  oran = Math.min(2, devicePixelRatio || 1);
  G = innerWidth; Y = innerHeight;
  sahne.width = Math.round(G * oran); sahne.height = Math.round(Y * oran);
  const p = panel.getBoundingClientRect();
  let x0, y0, x1, y1;
  if (G > 760) { x0 = p.right + 28; y0 = 76; x1 = G - 28; y1 = Y - 28; }
  else { x0 = 12; y0 = 52; x1 = G - 12; y1 = p.top - 12; }
  let w = Math.max(60, x1 - x0), h = Math.max(40, y1 - y0);
  if (w / h > ORAN) w = h * ORAN; else h = w / ORAN;
  Object.assign(alan, { x: x0 + (x1 - x0 - w) / 2, y: y0 + (y1 - y0 - h) / 2, w, h });

  const s = Math.min(1.25, Math.sqrt(220000 / (w * h)));
  ww = Math.max(30, Math.round(w * s)); wh = Math.max(20, Math.round(h * s));
  maskeC.width = golgeC.width = ww; maskeC.height = golgeC.height = wh;
  imge = golgeX.createImageData(ww, wh);
  dokuC = doku(ww, wh);
  kirisik = gurultu(ww, wh, 11, Math.max(8, ww / 60));
  hSu = null;
  dolgula(true);
}

// --- dikiş ve dolgu ---

const desenCizgileri = () => DESENLER[durum.desen].uret();
const tumCizgiler = () => [...desenCizgileri(), ...durum.gruplar.flat()];

function dolgula(hemen = false) {
  maskeX.clearRect(0, 0, ww, wh);
  maskeX.strokeStyle = '#000';
  maskeX.lineWidth = 1.6;
  maskeX.lineJoin = maskeX.lineCap = 'round';
  maskeX.strokeRect(0.5, 0.5, ww - 1, wh - 1); // kenar dikişi
  maskeX.beginPath();
  for (const c of tumCizgiler()) {
    c.forEach(([x, y], i) => (i ? maskeX.lineTo(x * ww, y * wh) : maskeX.moveTo(x * ww, y * wh)));
  }
  maskeX.stroke();
  const a = maskeX.getImageData(0, 0, ww, wh).data;
  const m = new Uint8Array(ww * wh);
  for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3] > 60 ? 1 : 0;
  hHedef = bulaniklastir(kabart(mesafe(m, ww, wh), yaricap(), kirisik), ww, wh, 2);
  if (!hSu || hemen || hareketAz.matches) hSu = hHedef.slice();
  kabariyor = true;
  istek();
}

const yaricap = () => (durum.dolgu * wh) / 200;

let kabariyor = false, golgeKirli = true;
function kabar() {
  if (!kabariyor) return false;
  let fark = 0;
  for (let i = 0; i < hSu.length; i++) {
    const d = hHedef[i] - hSu[i];
    hSu[i] += d * 0.16;
    if (Math.abs(d) > fark) fark = Math.abs(d);
  }
  if (fark < 0.03) { hSu.set(hHedef); kabariyor = false; }
  golgeKirli = true;
  return kabariyor;
}

function hexRenk(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function golgeYenile() {
  const k = KUMASLAR[durum.kumas];
  const parlak = durum.kumas === 'krem' ? 0.22 : 0.34;
  golgele(imge.data, hSu, dokuC, ww, wh, hexRenk(k.renk), {
    az: (durum.az * Math.PI) / 180, el: (durum.el * Math.PI) / 180, R: yaricap(), parlak,
  });
  golgeX.putImageData(imge, 0, 0);
  golgeKirli = false;
}

// --- çizim ---

let cizim = null; // sürmekte olan dikiş (kumaş koordinatı)
const igne = { x: 0.5, y: 0.5, gorunur: false };

function yol(c, x, y, w, h, hedef) {
  hedef.beginPath();
  c.forEach(([u, v], i) => (i ? hedef.lineTo(x + u * w, y + v * h) : hedef.moveTo(x + u * w, y + v * h)));
}

function iplikler(hedef, cizgiler, x, y, w, h, renk, olcek = 1) {
  const dikis = Math.max(2.5, w * 0.0065) * olcek, ara = Math.max(2, w * 0.0042) * olcek;
  hedef.lineJoin = hedef.lineCap = 'round';
  // dikiş oluğu
  hedef.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  hedef.lineWidth = 2.6 * olcek;
  hedef.setLineDash([]);
  for (const c of cizgiler) { yol(c, x, y, w, h, hedef); hedef.stroke(); }
  // iplik: teyel gibi aralıklı ilmekler
  hedef.setLineDash([dikis, ara]);
  hedef.lineWidth = 1.5 * olcek;
  hedef.strokeStyle = renk;
  for (const c of cizgiler) { yol(c, x, y, w, h, hedef); hedef.stroke(); }
  hedef.setLineDash([]);
}

function kumasCiz(hedef, x, y, w, h, olcek = 1) {
  hedef.imageSmoothingEnabled = true;
  hedef.imageSmoothingQuality = 'high';
  hedef.drawImage(golgeC, x, y, w, h);
  iplikler(hedef, tumCizgiler(), x, y, w, h, KUMASLAR[durum.kumas].iplik, olcek);
}

function ciz() {
  if (golgeKirli) golgeYenile();
  ctx.setTransform(oran, 0, 0, oran, 0, 0);
  const g = ctx.createRadialGradient(G * 0.55, Y * 0.45, 0, G * 0.55, Y * 0.45, Math.max(G, Y) * 0.75);
  g.addColorStop(0, '#3b2a20'); g.addColorStop(1, '#1d1410');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, G, Y);
  const { x, y, w, h } = alan;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#000';
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  kumasCiz(ctx, x, y, w, h);
  if (cizim && cizim.length > 1) {
    const renk = KUMASLAR[durum.kumas].iplik;
    const kopyalar = simetrik(cizim, durum.simetri);
    ctx.globalAlpha = 0.85;
    iplikler(ctx, kopyalar, x, y, w, h, renk);
    ctx.globalAlpha = 1;
  }
  if (igne.gorunur) {
    const px = x + igne.x * w, py = y + igne.y * h;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px - 9, py); ctx.lineTo(px + 9, py); ctx.moveTo(px, py - 9); ctx.lineTo(px, py + 9);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, cizim ? 5 : 3, 0, Math.PI * 2); ctx.stroke();
  }
}

// --- döngü ---

let bekleyen = false, gezdir = false, onceki = 0;
function istek() {
  if (!bekleyen) { bekleyen = true; requestAnimationFrame(kare); }
}
function kare(t) {
  bekleyen = false;
  const dt = onceki ? Math.min(0.1, (t - onceki) / 1000) : 0;
  onceki = t;
  let devam = kabar();
  if (gezdir) {
    durum.az = (durum.az + dt * 40) % 360;
    $('isik').value = Math.round(durum.az);
    cikti();
    golgeKirli = true;
    devam = true;
  }
  ciz();
  if (devam) istek(); else onceki = 0;
}

// --- etkileşim ---

function kumasNoktasi(e) {
  return [
    Math.min(1, Math.max(0, (e.clientX - alan.x) / alan.w)),
    Math.min(1, Math.max(0, (e.clientY - alan.y) / alan.h)),
  ];
}

const icinde = (e) => e.clientX >= alan.x && e.clientX <= alan.x + alan.w && e.clientY >= alan.y && e.clientY <= alan.y + alan.h;

sahne.addEventListener('pointerdown', (e) => {
  if (!icinde(e) || e.button > 0) return;
  sahne.setPointerCapture(e.pointerId);
  igne.gorunur = false;
  cizim = [kumasNoktasi(e)];
  istek();
});
sahne.addEventListener('pointermove', (e) => {
  if (!cizim) return;
  const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of events) {
    const p = kumasNoktasi(ev), s = cizim[cizim.length - 1];
    if (Math.hypot((p[0] - s[0]) * ORAN, p[1] - s[1]) >= 0.004) cizim.push(p);
  }
  istek();
});
const bitir = () => {
  if (!cizim) return;
  const c = cizim;
  cizim = null;
  ekle(c);
};
sahne.addEventListener('pointerup', bitir);
sahne.addEventListener('pointercancel', () => { cizim = null; istek(); });

function uzunluk(c) {
  let l = 0;
  for (let i = 1; i < c.length; i++) l += Math.hypot((c[i][0] - c[i - 1][0]) * ORAN, c[i][1] - c[i - 1][1]);
  return l;
}

function ekle(c) {
  if (c.length < 2 || uzunluk(c) < 0.02) { istek(); return false; }
  const duz = seyrelt(yumusat(c, 2));
  durum.gruplar.push(simetrik(duz, durum.simetri));
  degisti(`Dikiş eklendi. Toplam ${durum.gruplar.length} dikiş.`);
  return true;
}

function degisti(mesaj) {
  $('geri').disabled = durum.gruplar.length === 0;
  sahne.setAttribute('aria-label', `${KUMASLAR[durum.kumas].ad} atlas yorgan, ${DESENLER[durum.desen].ad.toLocaleLowerCase('tr')} deseni, ${durum.gruplar.length} el dikişi`);
  dolgula();
  yaz();
  if (mesaj) $('durum').textContent = mesaj;
}

function geriAl() {
  if (!durum.gruplar.length) return;
  durum.gruplar.pop();
  degisti(`Son dikiş söküldü. ${durum.gruplar.length} dikiş kaldı.`);
}

sahne.addEventListener('keydown', (e) => {
  const adim = (e.shiftKey ? 0.04 : 0.01);
  const ok = { ArrowLeft: [-adim / ORAN, 0], ArrowRight: [adim / ORAN, 0], ArrowUp: [0, -adim], ArrowDown: [0, adim] }[e.key];
  if (ok) {
    e.preventDefault();
    igne.gorunur = true;
    igne.x = Math.min(1, Math.max(0, igne.x + ok[0]));
    igne.y = Math.min(1, Math.max(0, igne.y + ok[1]));
    if (cizim) cizim.push([igne.x, igne.y]);
    istek();
  } else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    igne.gorunur = true;
    if (cizim) {
      const c = cizim; cizim = null;
      if (!ekle(c)) $('durum').textContent = 'Dikiş çok kısaydı, eklenmedi.';
    } else {
      cizim = [[igne.x, igne.y]];
      $('durum').textContent = 'Dikiş başladı. Oklarla ilerle, Boşlukla bitir.';
    }
    istek();
  } else if (e.key === 'Escape' && cizim) {
    cizim = null;
    $('durum').textContent = 'Dikişten vazgeçildi.';
    istek();
  } else if (e.key.toLowerCase() === 'z' && !e.altKey) {
    e.preventDefault();
    geriAl();
  }
});
sahne.addEventListener('blur', () => { igne.gorunur = false; istek(); });

// --- panel ---

function secenekler() {
  $('kumaslar').innerHTML = Object.entries(KUMASLAR).map(([k, v]) =>
    `<label><input type="radio" name="kumas" value="${k}"${k === durum.kumas ? ' checked' : ''}><span style="--c:${v.renk}">${v.ad}</span></label>`).join('');
  $('desenler').innerHTML = Object.entries(DESENLER).map(([k, v]) =>
    `<label><input type="radio" name="desen" value="${k}"${k === durum.desen ? ' checked' : ''}><span>${v.ad}</span></label>`).join('');
  document.querySelector(`input[name=simetri][value=${durum.simetri}]`).checked = true;
  $('dolgu').value = durum.dolgu; $('isik').value = durum.az; $('yukseklik').value = durum.el;
  cikti();
}

function cikti() {
  $('dolgu-cikti').textContent = `${(durum.dolgu / 10).toLocaleString('tr-TR')} cm`;
  $('isik-cikti').textContent = `${Math.round(durum.az)}°`;
  $('yukseklik-cikti').textContent = `${durum.el}°`;
}

panel.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'kumas') { durum.kumas = t.value; golgeKirli = true; degisti(`${KUMASLAR[t.value].ad} atlas seçildi.`); }
  else if (t.name === 'desen') { durum.desen = t.value; degisti(`${DESENLER[t.value].ad} deseni.`); }
  else if (t.name === 'simetri') { durum.simetri = t.value; yaz(); }
});
panel.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'dolgu') { durum.dolgu = Number(t.value); cikti(); dolgula(); yaz(); }
  else if (t.id === 'isik' || t.id === 'yukseklik') {
    durum[t.id === 'isik' ? 'az' : 'el'] = Number(t.value);
    cikti(); golgeKirli = true; istek(); yaz();
  }
});
$('gezdir').addEventListener('click', () => {
  gezdir = !gezdir;
  $('gezdir').setAttribute('aria-pressed', String(gezdir));
  if (!gezdir) yaz();
  istek();
});
$('geri').addEventListener('click', geriAl);
$('sil').addEventListener('click', () => {
  if (!durum.gruplar.length) return;
  durum.gruplar = [];
  degisti('El dikişleri söküldü; desen duruyor.');
});
$('png').addEventListener('click', () => {
  const k = 2, w = Math.round(alan.w * k), h = Math.round(alan.h * k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  kumasCiz(c.getContext('2d'), 0, 0, w, h, k);
  c.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = `yorgan-${durum.desen}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
});

addEventListener('resize', () => { yerlestir(); istek(); });

// --- başlangıç ---

oku();
secenekler();
yerlestir();
degisti();

// sınama kancası
window.yorgan = {
  durum: () => ({
    dikis: durum.gruplar.length,
    cizgi: tumCizgiler().length,
    desen: durum.desen,
    hazir: !kabariyor,
    tepe: hHedef ? hHedef.reduce((a, b) => Math.max(a, b), 0) / yaricap() : 0,
    adres: location.hash,
  }),
  dik: (noktalar) => ekle(noktalar),
};
