// Kapadokya Balonları: döngü, kamera, arazi akışı, diğer balonlar, rüzgâr profili, harita ve panel.
import { TABAN, arazi, yukseklik, yuzeyRengi, bacalar, bacaCarpma, kalkisYeri, sstep } from './dunya.js';
import { yeniGun, atmosfer, ruzgar, katmanRuzgari, termik, gunes, pusula, sicaklik, rastgele } from './hava.js';
import { ZARF, KUTLE, yeniBalon, adim, dengeSicakligi } from './balon.js';
import { kur, perspektif, bakis, carp } from './ciz.js';

const $ = (s) => document.querySelector(s);
const cv = $('#gok');
const say = (m) => { $('#status').textContent = m; };
const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sayi = (v, b = 0) => v.toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });

const gl = cv.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
if (!gl) {
  $('#yok').hidden = false;
  // WebGL yoksa sahne kurulamaz: yedek mesaj görünür kalır, çalışmayan denetimler kapatılır ve modül burada
  // bekler. (Önceden hata fırlatılıyordu; konsolda yakalanmamış hata kalıyor, denetimler etkin görünüyordu.)
  for (const e of document.querySelectorAll('button, input, select, textarea')) e.disabled = true;
  await new Promise(() => {});
}
const R = kur(gl);

// ── Durum ──
const RENKLER = [
  [[0.86, 0.16, 0.14], [0.98, 0.80, 0.22], [0.14, 0.30, 0.70]], [[0.10, 0.45, 0.72], [0.95, 0.95, 0.92], [0.92, 0.40, 0.12]],
  [[0.95, 0.55, 0.10], [0.85, 0.15, 0.30], [0.98, 0.85, 0.30]], [[0.20, 0.55, 0.30], [0.96, 0.90, 0.70], [0.75, 0.15, 0.15]],
  [[0.55, 0.20, 0.60], [0.98, 0.70, 0.20], [0.15, 0.60, 0.75]], [[0.96, 0.96, 0.93], [0.85, 0.12, 0.12], [0.12, 0.12, 0.14]],
  [[0.12, 0.62, 0.70], [0.98, 0.50, 0.30], [0.98, 0.92, 0.55]], [[0.92, 0.30, 0.50], [0.30, 0.25, 0.65], [0.98, 0.80, 0.80]],
  [[0.95, 0.75, 0.15], [0.20, 0.20, 0.22], [0.92, 0.35, 0.12]], [[0.30, 0.65, 0.95], [0.98, 0.98, 0.98], [0.20, 0.35, 0.80]],
];
let gun, saat, zaman, oyuncu, yzler, hedef, iz, sonIz, enIyi, kalkti, carpmaSay, sonCarpma, sonuc;
const SAAT0 = 6.35;
const K = { yaw: 2.6, pitch: 0.12, uzak: 120, mod: 'takip' };
let hizli = false, yolcu = 12;
const enIyiler = new Map();   // yalnız bu oturumda; tarayıcı deposu kullanılmaz

function tohumOku() {
  const m = /gun=(\d+)/.exec(location.hash);
  return m ? Number(m[1]) >>> 0 : (Math.random() * 1e6) | 0;
}

/** Hedef: hayalet bir balonu katmanlar arasında gezdirip vardığı yere düz bir tarla seç; hedef hep ulaşılabilir. */
function hedefBul(g, x0, y0, tohum) {
  const r = rastgele(tohum ^ 0x5bd1e995);
  for (let deneme = 0; deneme < 12; deneme++) {
    let x = x0, y = y0, s = SAAT0;
    const sure = 30 + r() * 20;
    for (let dk = 0; dk < sure; dk += 6) {
      const zr = 80 + r() * 1100;
      for (let k = 0; k < 6; k++) { const [u, v] = katmanRuzgari(g, zr, s); x += u * 60; y += v * 60; s += 1 / 60; }
    }
    if (Math.hypot(x - x0, y - y0) > 2600) { const t = kalkisYeri(x, y); return { x: t.x, y: t.y }; }
  }
  return { x: x0 + 3000, y: y0 };
}

function yeniUcus(tohum, ayniGun = false) {
  if (!ayniGun) { gun = yeniGun(tohum); history.replaceState(null, '', `#gun=${tohum}`); }
  saat = SAAT0; zaman = 0;
  const k = kalkisYeri(0, 0);
  const h = yukseklik(k.x, k.y);
  oyuncu = yeniBalon({ x: k.x, y: k.y, z: h, yolcu, renk: RENKLER[0], desen: 3 });
  oyuncu.Ti = dengeSicakligi(oyuncu, atmosfer(gun, h + ZARF.merkez, saat)) - 1.2;
  oyuncu.hedefZ = TABAN + 400;
  hedef = hedefBul(gun, k.x, k.y, gun.tohum);
  iz = [[k.x, k.y]]; sonIz = 0; kalkti = false; carpmaSay = 0; sonCarpma = -99; sonuc = null;
  enIyi = enIyiler.get(gun.tohum) ?? null;
  // Diğer balonlar: kimi havada, kimi yerde şişmiş bekliyor
  const r = rastgele(gun.tohum ^ 0x9e3779b9);
  yzler = [];
  for (let i = 0; i < 30; i++) {
    const a = r() * Math.PI * 2, d = 250 + r() * 2600;
    let x = k.x + Math.cos(a) * d, y = k.y + Math.sin(a) * d;
    const havada = r() < 0.6;
    if (!havada) { const t = kalkisYeri(x, y); x = t.x; y = t.y; }
    const yer = yukseklik(x, y);
    const z = havada ? yer + 40 + r() * 650 : yer;
    const b = yeniBalon({ x, y, z, yolcu: 8 + ((r() * 12) | 0), yz: true, renk: RENKLER[1 + ((r() * 9) | 0)], desen: (r() * 4) | 0 });
    b.Ti = dengeSicakligi(b, atmosfer(gun, z + ZARF.merkez, saat)) - (havada ? 0 : 3);
    b.yerde = !havada;
    b.hedefZ = havada ? z : yer - 20;
    b.plan = havada ? 60 + r() * 300 : 20 + r() * 420;
    b.inis = 2400 + r() * 1800;
    b.don = r() * 6.28;
    b.r = rastgele(gun.tohum + i * 7919);
    yzler.push(b);
  }
  $('#yolcu-sec').querySelectorAll('input').forEach((el) => { el.disabled = false; });
  sonIpucu = '';
  ipucu('Yakıcıya bas (Boşluk) ve kalk. Rüzgâr profilinde hedefe doğru esen katmana dokun.');
  say(`Yeni sabah: ${gun.tohum}. Hedef ${sayi(Math.hypot(hedef.x - k.x, hedef.y - k.y) / 1000, 1)} km ${pusula(Math.atan2(hedef.x - k.x, hedef.y - k.y))}.`);
  profilCizildi = 0;
}

// ── Arazi akışı (zamana bölünmüş üretim) ──
function* araziUret(cx, cy, yari, N) {
  const n = N + 1, a = 2 * yari / N, w = n + 2;
  const hs = new Float32Array(w * w), vs = new Float32Array(w * w);
  for (let j = -1; j <= n; j++) {
    for (let i = -1; i <= n; i++) { const r = arazi(cx - yari + i * a, cy - yari + j * a); hs[(j + 1) * w + i + 1] = r.h; vs[(j + 1) * w + i + 1] = r.v; }
    yield;
  }
  const veri = new Float32Array(n * n * 9);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = (j + 1) * w + i + 1;
      const hx = (hs[k + 1] - hs[k - 1]) / (2 * a), hy = (hs[k + w] - hs[k - w]) / (2 * a);
      const l = Math.hypot(hx, 1, hy);
      const x = cx - yari + i * a, y = cy - yari + j * a, h = hs[k];
      const c = yuzeyRengi(x, y, h, vs[k], 1 / l);
      veri.set([x, h, -y, -hx / l, 1 / l, hy / l, c[0], c[1], c[2]], (j * n + i) * 9);
    }
    if (j % 4 === 3) yield;
  }
  const indis = new Uint32Array(N * N * 6);
  let p = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = j * n + i;
    indis[p++] = q; indis[p++] = q + 1; indis[p++] = q + n;
    indis[p++] = q + 1; indis[p++] = q + n + 1; indis[p++] = q + n;
  }
  return { veri, indis };
}
const halkalar = {
  ic: { yari: 3072, N: 256, esik: 900, merkez: null, is: null, hedefM: null },
  dis: { yari: 16000, N: 160, esik: 5000, merkez: null, is: null, hedefM: null },
};
function araziAkisi(butce, zorla = false) {
  const t0 = performance.now();
  for (const [ad, h] of Object.entries(halkalar)) {
    if (!h.is && (!h.merkez || Math.hypot(oyuncu.x - h.merkez[0], oyuncu.y - h.merkez[1]) > h.esik)) {
      const kare = h.yari * 2 / h.N;
      h.hedefM = [Math.round(oyuncu.x / kare) * kare, Math.round(oyuncu.y / kare) * kare];
      h.is = araziUret(h.hedefM[0], h.hedefM[1], h.yari, h.N);
    }
    while (h.is) {
      const r = h.is.next();
      if (r.done) { R.arazi(ad, r.value.veri, r.value.indis, h.hedefM, h.yari); h.merkez = h.hedefM; h.is = null; }
      if (!zorla && performance.now() - t0 > butce) return;
    }
  }
}
let bacaMerkez = null;
function bacaAkisi() {
  if (bacaMerkez && Math.hypot(oyuncu.x - bacaMerkez[0], oyuncu.y - bacaMerkez[1]) < 250) return;
  bacaMerkez = [oyuncu.x, oyuncu.y];
  const liste = bacalar(oyuncu.x, oyuncu.y, 2000, 2800);
  const d = new Float32Array(liste.length * 7);
  liste.forEach((p, i) => d.set([p.x, p.taban, -p.y, p.boy, p.r, p.sapka, p.ton], i * 7));
  R.bacalar(d, liste.length);
}

// ── Fizik ──
const ortamYap = (b) => ({
  atm: (z) => atmosfer(gun, z, saat),
  ruzgar: (x, y, z, agl) => ruzgar(gun, x, y, z, agl, saat, zaman),
  dikey: (x, y, agl) => termik(x, y, agl, saat, zaman),
  yer: yukseklik,
  gunes: Math.max(0, gunes(saat).z),
});

function yzPlan(b, dt) {
  b.plan -= dt;
  if (b.sure > b.inis) { b.hedefZ = yukseklik(b.x, b.y) - 30; return; }
  if (b.plan <= 0) {
    const yer = yukseklik(b.x, b.y);
    b.hedefZ = Math.max(yer + 25, TABAN + 30 + b.r() * 950);
    b.plan = 150 + b.r() * 330;
  }
}

function fizik(dt) {
  const o = ortamYap();
  const s0 = oyuncu.yerde;
  adim(oyuncu, dt, o);
  const c = bacaCarpma(oyuncu.x, oyuncu.y, oyuncu.z);
  if (c) {
    oyuncu.x += c.px; oyuncu.y += c.py; oyuncu.vx *= 0.3; oyuncu.vy *= 0.3;
    if (zaman - sonCarpma > 4) { carpmaSay++; say('Sepet bir peri bacasına sürtündü.'); ipucu('Sepet peri bacasına sürtündü: biraz yüksel.'); }
    sonCarpma = zaman;
  }
  for (const ev of oyuncu.olaylar.splice(0)) olay(ev);
  for (const b of yzler) {
    yzPlan(b, dt);
    adim(b, dt, o);
    b.olaylar.length = 0;
  }
  zaman += dt; saat = SAAT0 + zaman / 3600;
  if (zaman - sonIz > 4 && !oyuncu.yerde) { iz.push([oyuncu.x, oyuncu.y]); sonIz = zaman; if (iz.length > 2000) iz.shift(); }
  return s0;
}

function olay(ev) {
  if (ev.tur === 'kalkis') {
    kalkti = true;
    $('#yolcu-sec').querySelectorAll('input').forEach((el) => { el.disabled = true; });
    say('Kalkış.');
    return;
  }
  if (ev.tur !== 'inis' || !kalkti) return;
  const d = Math.hypot(ev.x - hedef.x, ev.y - hedef.y);
  const yum = ev.vz < 1 ? 'yumuşak' : ev.vz < 2 ? 'sert' : 'çok sert';
  const surukle = ev.vh > 3 ? ', sepet yatıp sürüklendi' : '';
  sonuc = { d, vz: ev.vz, yum };
  let m = `İniş: hedefe ${sayi(d)} m, dikey ${sayi(ev.vz, 1)} m/s, ${yum}${surukle}.`;
  if (d < 60) m = `Tam haçın üstüne! ${m}`;
  if (ev.vz < 2 && (enIyi == null || d < enIyi)) { enIyi = Math.round(d); enIyiler.set(gun.tohum, enIyi); m += ' Bu sabahın en iyisi.'; }
  if (carpmaSay) m += ` Peri bacasına ${carpmaSay} kez sürtündün.`;
  $('#sonuc').textContent = m;
  say(m);
  oyuncu.otopilot = false; oyuncu.yakici = false; dugmeler();
}

// ── Kamera ──
function kamera() {
  const b = oyuncu;
  let goz, bak;
  if (K.mod === 'sepet') {
    goz = [b.x, b.z + 1.75, -b.y];
    const cp = Math.cos(K.pitch * 1.6);
    bak = [goz[0] + Math.sin(K.yaw) * cp, goz[1] + Math.sin(K.pitch * 1.6), goz[2] - Math.cos(K.yaw) * cp];
    goz[0] += Math.sin(K.yaw) * 1.6; goz[2] -= Math.cos(K.yaw) * 1.6;
  } else {
    const m = [b.x, b.z + 20, -b.y];
    const cp = Math.cos(K.pitch);
    goz = [m[0] - Math.sin(K.yaw) * cp * K.uzak, m[1] + Math.sin(K.pitch) * K.uzak, m[2] + Math.cos(K.yaw) * cp * K.uzak];
    const yer = yukseklik(goz[0], -goz[2]) + 4;
    if (goz[1] < yer) goz[1] = yer;
    bak = m;
  }
  return { goz, bak };
}

// ── Çizim ──
const ornek = new Float32Array(31 * 16);
const kure = new Float32Array(24 * 4);
let olc = 1;
function yerlesim() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  olc = Math.min(dpr, 1.5) * (innerWidth * innerHeight > 1.6e6 ? 0.8 : 1);
  cv.width = Math.round(innerWidth * olc); cv.height = Math.round(innerHeight * olc);
  for (const c of [profil, harita]) { const r = c.getBoundingClientRect(); c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  profilCizildi = 0;
}

function sahne() {
  const { goz, bak } = kamera();
  const fy = (K.mod === 'sepet' ? 68 : 52) * Math.PI / 180;
  const asp = cv.width / cv.height;
  const v = bakis(goz, bak);
  const vp = carp(perspektif(fy, asp, K.mod === 'sepet' ? 0.4 : 1.5, 45000), v.m);
  const gw = gunes(saat);
  const gd = [gw.x, gw.z, -gw.y];
  const el = gw.el;
  const isik = sstep(-0.03, 0.12, Math.sin(el));
  const sicak = 1 - sstep(0.02, 0.5, Math.sin(el));
  const gunesRenk = [1.0 * isik, (0.93 - 0.33 * sicak) * isik, (0.86 - 0.48 * sicak) * isik];

  // Balon örnekleri (oyuncu ilk) ve gölge küreleri (kameraya en yakın 24)
  const hepsi = [oyuncu, ...yzler];
  hepsi.forEach((b, i) => {
    const don = b === oyuncu || azalt ? (b.don ?? 0.4) : b.don + b.sure * 0.015;
    ornek.set([b.x, b.z, -b.y, ...b.renk[0], ...b.renk[1], ...b.renk[2], b.desen, b.isik, 1, don], i * 16);
  });
  R.balonlar(ornek, hepsi.length);
  const yakin = hepsi.map((b) => [b, (b.x - goz[0]) ** 2 + (b.y + goz[2]) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 24);
  yakin.forEach(([b], i) => kure.set([b.x, b.z + 9 + 29 * 0.58, -b.y, 13.5], i * 4));

  R.ciz({
    w: cv.width, h: cv.height, vp, kam: goz, I: v.I, S: v.S, Y: v.Y, tanY: Math.tan(fy / 2), tanX: Math.tan(fy / 2) * asp,
    gunes: gd, gunesRenk, gun: sstep(-0.02, 0.38, Math.sin(el)), sabah: 1 - sstep(6.7, 8.6, saat),
    kure, kureN: yakin.length, hedef: [hedef.x, -hedef.y, 0, 1],
  });
}

// ── Rüzgâr profili ──
const profil = $('#profil'), harita = $('#harita');
const UST = 1900;
let profilCizildi = 0;
function profilGeo() {
  const W = profil.width, H = profil.height, k = W / profil.clientWidth;
  return { W, H, k, sol: 30 * k, sag: W - 44 * k, tepe: 10 * k, alt: H - 8 * k };
}
const zrY = (g, zr) => g.alt - (zr / UST) * (g.alt - g.tepe);
function profilCiz() {
  const x = profil.getContext('2d'), g = profilGeo(), k = g.k;
  x.clearRect(0, 0, g.W, g.H);
  const b = oyuncu;
  const yerZr = yukseklik(b.x, b.y) - TABAN;
  const hedefYon = Math.atan2(hedef.x - b.x, hedef.y - b.y);
  // Yer
  x.fillStyle = 'rgba(160, 120, 80, 0.35)';
  x.fillRect(g.sol, zrY(g, yerZr), g.sag - g.sol, g.alt - zrY(g, yerZr));
  // Izgara
  x.font = `${10 * k}px ui-monospace, Menlo, monospace`;
  x.textBaseline = 'middle';
  for (let z = 0; z <= UST; z += 500) {
    const y = zrY(g, z);
    x.strokeStyle = 'rgba(243,233,218,0.12)'; x.lineWidth = k;
    x.beginPath(); x.moveTo(g.sol, y); x.lineTo(g.sag, y); x.stroke();
    x.fillStyle = 'rgba(243,233,218,0.55)'; x.textAlign = 'right';
    x.fillText(z ? `${z}` : '0', g.sol - 4 * k, y);
  }
  // Sıcaklık eğrisi (terslenme görünür)
  x.strokeStyle = 'rgba(255, 150, 110, 0.6)'; x.lineWidth = 1.4 * k; x.beginPath();
  for (let z = 0; z <= UST; z += 25) {
    const T = sicaklik(gun, z, saat) - 273.15;
    const px = g.sol + (T + 10) / 26 * (g.sag - g.sol), py = zrY(g, z);
    z ? x.lineTo(px, py) : x.moveTo(px, py);
  }
  x.stroke();
  // Rüzgâr okları
  const cx = g.sol + (g.sag - g.sol) * 0.5;
  x.textAlign = 'left';
  for (let z = 50; z < UST; z += 100) {
    const [u, v] = katmanRuzgari(gun, z, saat);
    const sp = Math.hypot(u, v), yon = Math.atan2(u, v);
    const uyum = Math.cos(yon - hedefYon);
    const y = zrY(g, z);
    const L = Math.min(15, 4 + sp * 1.6) * k;
    const dx = Math.sin(yon) * L, dy = -Math.cos(yon) * L;
    const ok = uyum > 0.9 ? '#f0c27a' : uyum > 0.6 ? 'rgba(240,194,122,0.6)' : 'rgba(243,233,218,0.45)';
    x.strokeStyle = ok; x.fillStyle = ok; x.lineWidth = (uyum > 0.9 ? 2 : 1.3) * k;
    x.beginPath(); x.moveTo(cx - dx / 2, y - dy / 2); x.lineTo(cx + dx / 2, y + dy / 2); x.stroke();
    const ux = dx / L, uy = dy / L, ux2 = cx + dx / 2, uy2 = y + dy / 2, s = 4 * k;
    x.beginPath(); x.moveTo(ux2, uy2); x.lineTo(ux2 - ux * s - uy * s * 0.6, uy2 - uy * s + ux * s * 0.6); x.lineTo(ux2 - ux * s + uy * s * 0.6, uy2 - uy * s - ux * s * 0.6); x.fill();
    x.fillText(sayi(sp, 1), g.sag + 4 * k, y);
  }
  // Hedef irtifa ve balon
  if (b.otopilot) {
    const y = zrY(g, b.hedefZ - TABAN);
    x.setLineDash([4 * k, 3 * k]); x.strokeStyle = '#7fd0ff'; x.lineWidth = 1.2 * k;
    x.beginPath(); x.moveTo(g.sol, y); x.lineTo(g.sag, y); x.stroke(); x.setLineDash([]);
  }
  const by = zrY(g, b.z - TABAN);
  x.strokeStyle = '#fff'; x.lineWidth = 1.6 * k;
  x.beginPath(); x.moveTo(g.sol, by); x.lineTo(g.sag, by); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(g.sol + 6 * k, by, 3.5 * k, 0, 7); x.fill();
  // Hedef yönü
  const hx = g.sol + 14 * k, hy = g.tepe + 12 * k;
  x.strokeStyle = '#f0c27a'; x.lineWidth = 2 * k;
  x.beginPath(); x.arc(hx, hy, 9 * k, 0, 7); x.stroke();
  x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx + Math.sin(hedefYon) * 9 * k, hy - Math.cos(hedefYon) * 9 * k); x.stroke();
  x.fillStyle = 'rgba(243,233,218,0.7)'; x.fillText('hedef', hx + 13 * k, hy);
}
function profilSec(e) {
  const r = profil.getBoundingClientRect(), g = profilGeo();
  const y = (e.clientY - r.top) * g.k;
  const zr = Math.max(0, Math.min(UST, (g.alt - y) / (g.alt - g.tepe) * UST));
  hedefIrtifa(TABAN + zr);
}

// ── Harita ──
let haritaArka = null, haritaM = null;
const HM = 9000, HP = 90;
function haritaUret() {
  haritaM = [oyuncu.x, oyuncu.y];
  const c = document.createElement('canvas'); c.width = HP; c.height = HP;
  const x = c.getContext('2d'), im = x.createImageData(HP, HP);
  const a = HM / HP;
  for (let j = 0; j < HP; j++) for (let i = 0; i < HP; i++) {
    const wx = haritaM[0] - HM / 2 + (i + 0.5) * a, wy = haritaM[1] + HM / 2 - (j + 0.5) * a;
    const { h, v } = arazi(wx, wy);
    const g = (h - TABAN) / 160;
    const r = 120 + 70 * g - 40 * v, gg = 100 + 60 * g - 25 * v + (v > 0.85 ? 18 : 0), bb = 75 + 45 * g - 20 * v;
    const p = (j * HP + i) * 4;
    im.data[p] = r; im.data[p + 1] = gg; im.data[p + 2] = bb; im.data[p + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  haritaArka = c;
}
function haritaCiz() {
  if (!haritaM || Math.hypot(oyuncu.x - haritaM[0], oyuncu.y - haritaM[1]) > 1200) haritaUret();
  const x = harita.getContext('2d'), W = harita.width, H = harita.height;
  const GOR = 6500, s = W / GOR;
  const px = (wx) => W / 2 + (wx - oyuncu.x) * s, py = (wy) => H / 2 - (wy - oyuncu.y) * s;
  x.imageSmoothingEnabled = true;
  x.drawImage(haritaArka, px(haritaM[0] - HM / 2), py(haritaM[1] + HM / 2), HM * s, HM * s);
  x.fillStyle = 'rgba(18,13,11,0.18)'; x.fillRect(0, 0, W, H);
  // İz
  x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = W / 110; x.beginPath();
  iz.forEach(([a, b], i) => (i ? x.lineTo(px(a), py(b)) : x.moveTo(px(a), py(b))));
  x.lineTo(px(oyuncu.x), py(oyuncu.y)); x.stroke();
  // Hedef
  const tx = Math.max(6, Math.min(W - 6, px(hedef.x))), ty = Math.max(6, Math.min(H - 6, py(hedef.y)));
  x.strokeStyle = '#ff4a3a'; x.lineWidth = W / 60;
  x.beginPath(); x.moveTo(tx - W / 28, ty - W / 28); x.lineTo(tx + W / 28, ty + W / 28); x.moveTo(tx + W / 28, ty - W / 28); x.lineTo(tx - W / 28, ty + W / 28); x.stroke();
  // Diğer balonlar
  for (const b of yzler) {
    const c = b.renk[0];
    x.fillStyle = `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
    x.beginPath(); x.arc(px(b.x), py(b.y), W / 70, 0, 7); x.fill();
  }
  // Oyuncu: gidiş yönünde üçgen
  const yon = Math.atan2(oyuncu.vx, oyuncu.vy);
  x.save(); x.translate(W / 2, H / 2); x.rotate(yon);
  x.fillStyle = '#fff'; x.strokeStyle = '#120d0b'; x.lineWidth = W / 100;
  x.beginPath(); x.moveTo(0, -W / 20); x.lineTo(W / 30, W / 28); x.lineTo(-W / 30, W / 28); x.closePath(); x.fill(); x.stroke();
  x.restore();
  x.fillStyle = 'rgba(243,233,218,0.85)'; x.font = `600 ${W / 13}px ui-monospace, Menlo, monospace`; x.textAlign = 'center';
  x.fillText('K', W / 2, W / 11);
}

// ── Panel ──
let sonIpucu = '';
const ipucu = (m) => { if (m !== sonIpucu) { $('#ipucu').textContent = m; sonIpucu = m; } };
function hedefIrtifa(z) {
  const yer = yukseklik(oyuncu.x, oyuncu.y);
  oyuncu.hedefZ = z < yer + 15 ? yer - 30 : Math.min(TABAN + UST, z);   // yerin altı: iniş
  oyuncu.otopilot = true;
  $('#hedef-irtifa').value = Math.round(oyuncu.hedefZ - TABAN);
  dugmeler();
}
function dugmeler() {
  $('#otopilot').setAttribute('aria-pressed', String(oyuncu.otopilot));
  $('#hizli').setAttribute('aria-pressed', String(hizli));
  $('#kamera').textContent = K.mod === 'sepet' ? 'Sepet' : 'Takip';
  $('#hedef-irtifa-o').textContent = `${sayi(Number($('#hedef-irtifa').value))} m`;
}
let sonGosterge = 0;
function gosterge(simdi) {
  if (simdi - sonGosterge < 150) return;
  sonGosterge = simdi;
  const b = oyuncu;
  const yer = yukseklik(b.x, b.y), agl = b.z - yer;
  const a = atmosfer(gun, b.z + ZARF.merkez, saat);
  $('#irtifa').textContent = `${sayi(Math.max(0, agl))} m`;
  $('#irtifa-alt').textContent = `yerden · taban üstü ${sayi(b.z - TABAN)} · deniz ${sayi(b.z)}`;
  const vz = Math.abs(b.vz) < 0.05 ? 0 : b.vz;
  $('#vario').textContent = `${vz > 0 ? '+' : vz < 0 ? '−' : ''}${sayi(Math.abs(vz), 1)} m/s`;
  $('#vario').dataset.yon = vz > 0.3 ? 'yukari' : vz < -0.3 ? 'asagi' : '';
  const Tc = b.Ti - 273.15;
  $('#zarf').textContent = `${sayi(Tc)} °C`;
  $('#zarf-m').value = Tc;
  $('#denge').textContent = `denge ${sayi(dengeSicakligi(b, a) - 273.15)} °C`;
  $('#yakit').textContent = `${sayi(b.yakit)} kg`;
  $('#yakit-m').value = b.yakit / (KUTLE.tup * KUTLE.tupSayisi);
  const hz = Math.hypot(b.vx, b.vy);
  $('#hiz').textContent = `${hz > 0.3 ? pusula(Math.atan2(b.vx, b.vy)) + ' ' : ''}${sayi(hz * 3.6, 1)}`;
  const d = Math.hypot(hedef.x - b.x, hedef.y - b.y);
  $('#hedef').textContent = d > 1000 ? `${sayi(d / 1000, 1)} km ${pusula(Math.atan2(hedef.x - b.x, hedef.y - b.y))}` : `${sayi(d)} m ${pusula(Math.atan2(hedef.x - b.x, hedef.y - b.y))}`;
  const s = Math.floor(saat), dk = Math.floor((saat - s) * 60);
  $('#saat').textContent = `${String(s).padStart(2, '0')}:${String(dk).padStart(2, '0')}`;
  $('#en-iyi').textContent = enIyi != null ? `Bu sabahın en iyisi: hedefe ${sayi(enIyi)} m` : '';
  const yakici = $('#yakici');
  yakici.setAttribute('aria-pressed', String(b.yakici && b.yakit > 0));
  $('#parasut').setAttribute('aria-pressed', String(b.parasut));
  if (b.otopilot) $('#hedef-irtifa-o').textContent = `${sayi(b.hedefZ - TABAN)} m`;

  let ip = '';
  if (b.yakit <= 0) ip = 'Yakıt bitti: zarf soğuyor, iniş yerini seç.';
  else if (Tc > 120) ip = 'Zarf kırmızı çizgide (120 °C)! Yakmayı bırak.';
  else if (b.asiri > 20) ip = 'Zarf kumaşı fazla ısındı; bu sıcaklıkta kumaş yıpranır.';
  else if (b.yakit < 25) ip = 'Yakıt azaldı: inişe hazırlan.';
  else if (saat > 9.4 && !b.yerde) ip = 'Termikler başladı; hava bozuluyor, inmeye bak.';
  else if (!b.yerde && agl < 25 && b.vz < -1.6) ip = 'Yere hızlı iniyorsun: yak!';
  else if (!kalkti) ip = 'Yakıcıya bas (Boşluk) ve kalk. Rüzgâr profilinde hedefe doğru esen katmana dokun.';
  else if (!b.yerde && d < 400) ip = 'Hedef yakın: alçal ve haça in.';
  if (ip) ipucu(ip); else if (sonIpucu && !sonuc) ipucu('');
}

// ── Döngü ──
let son = performance.now(), birikim = 0;
const ADIM = 0.1;
function dongu(simdi) {
  const dt = Math.min(0.1, (simdi - son) / 1000);
  son = simdi;
  birikim += dt * (hizli ? 8 : 1);
  let n = 0;
  while (birikim >= ADIM && n < 12) { fizik(ADIM); birikim -= ADIM; n++; }
  if (n === 12) birikim = 0;
  araziAkisi(6);
  bacaAkisi();
  sahne();
  gosterge(simdi);
  if (simdi - profilCizildi > 300) { profilCiz(); haritaCiz(); profilCizildi = simdi; }
  requestAnimationFrame(dongu);
}

// ── Girdi ──
const basili = (el, ac, kapa) => {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); ac(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, kapa);
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); ac(); } });
  el.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); kapa(); } });
};
const yakAc = () => { oyuncu.otopilot = false; oyuncu.yakici = true; dugmeler(); };
const yakKapa = () => { if (!oyuncu.otopilot) oyuncu.yakici = false; };
const valfAc = () => { oyuncu.otopilot = false; oyuncu.yakici = false; oyuncu.parasut = true; dugmeler(); };
const valfKapa = () => { if (!oyuncu.otopilot) oyuncu.parasut = false; };
basili($('#yakici'), yakAc, yakKapa);
basili($('#parasut'), valfAc, valfKapa);
$('#otopilot').addEventListener('click', () => {
  oyuncu.otopilot = !oyuncu.otopilot;
  if (oyuncu.otopilot) hedefIrtifa(TABAN + Number($('#hedef-irtifa').value));
  else { oyuncu.yakici = false; oyuncu.parasut = false; }
  dugmeler();
});
$('#hedef-irtifa').addEventListener('input', (e) => hedefIrtifa(TABAN + Number(e.target.value)));
$('#kamera').addEventListener('click', () => { K.mod = K.mod === 'takip' ? 'sepet' : 'takip'; dugmeler(); });
$('#hizli').addEventListener('click', () => { hizli = !hizli; dugmeler(); });
$('#yeni').addEventListener('click', () => yeniUcus((Math.random() * 1e6) | 0));
$('#bastan').addEventListener('click', () => yeniUcus(gun.tohum, true));
$('#indir').addEventListener('click', png);
$('#yolcu-sec').addEventListener('change', (e) => {
  yolcu = Number(e.target.value);
  if (oyuncu.yerde && !kalkti) { oyuncu.yolcu = yolcu; say(`${yolcu} yolcu: denge sıcaklığı değişti.`); }
});
profil.addEventListener('pointerdown', profilSec);

function png() {
  cv.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = `kapadokya-${gun.tohum}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

const isaret = new Map();
let surukle = null, kistirma = 0;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  isaret.set(e.pointerId, [e.clientX, e.clientY]);
  surukle = [e.clientX, e.clientY];
  if (isaret.size === 2) { const [a, b] = [...isaret.values()]; kistirma = Math.hypot(a[0] - b[0], a[1] - b[1]); }
});
cv.addEventListener('pointermove', (e) => {
  if (!isaret.has(e.pointerId)) return;
  isaret.set(e.pointerId, [e.clientX, e.clientY]);
  if (isaret.size === 2) {
    const [a, b] = [...isaret.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (kistirma) K.uzak = Math.max(40, Math.min(900, K.uzak * kistirma / d));
    kistirma = d; return;
  }
  K.yaw += (e.clientX - surukle[0]) * 0.006;
  K.pitch = Math.max(-0.35, Math.min(1.35, K.pitch + (e.clientY - surukle[1]) * 0.004));
  surukle = [e.clientX, e.clientY];
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, (e) => { isaret.delete(e.pointerId); kistirma = 0; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); K.uzak = Math.max(40, Math.min(900, K.uzak * Math.exp(e.deltaY * 0.0012))); }, { passive: false });

addEventListener('keydown', (e) => {
  if (e.target.closest('input[type=range]') && e.key.startsWith('Arrow')) return;
  if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); if (!e.repeat) yakAc(); return; }
  if (k === 'v') { if (!e.repeat) valfAc(); return; }
  if (e.repeat && !k.startsWith('arrow')) return;
  if (k === 'arrowup') { e.preventDefault(); hedefIrtifa((oyuncu.otopilot ? oyuncu.hedefZ : oyuncu.z) + 50); }
  else if (k === 'arrowdown') { e.preventDefault(); hedefIrtifa((oyuncu.otopilot ? oyuncu.hedefZ : oyuncu.z) - 50); }
  else if (k === 'arrowleft') K.yaw -= 0.08;
  else if (k === 'arrowright') K.yaw += 0.08;
  else if (k === 'o') $('#otopilot').click();
  else if (k === 'c') $('#kamera').click();
  else if (k === 'h') $('#hizli').click();
  else if (k === 'n') $('#yeni').click();
  else if (k === 'r') $('#bastan').click();
  else if (k === 's') png();
  else if (k === '+' || k === '=') K.uzak = Math.max(40, K.uzak / 1.2);
  else if (k === '-') K.uzak = Math.min(900, K.uzak * 1.2);
});
addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') yakKapa();
  if (k === 'v') valfKapa();
});
addEventListener('blur', () => { yakKapa(); valfKapa(); });
addEventListener('resize', yerlesim);
addEventListener('hashchange', () => { const t = tohumOku(); if (t !== gun.tohum) yeniUcus(t); });

// ── Başlat ──
yeniUcus(tohumOku());
if (azalt) K.pitch = 0.1;
yerlesim();
araziAkisi(0, true);
bacaAkisi();
dugmeler();
requestAnimationFrame(dongu);
// Sınama kancası: durumu oku, zamanı ileri sar.
window.kapadokya = { durum: () => ({ oyuncu, hedef, saat, gun }), kamera: K, hedefIrtifa, ileri: (sn) => { for (let t = 0; t < sn; t += ADIM) fizik(ADIM); araziAkisi(0, true); bacaAkisi(); } };
