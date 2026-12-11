// Kervan: İpek Yolu'nda prosedürel harita (Canvas 2D).
// Harita tohumdan üretilir; kervan araziye göre en kısa süreli yolu yürür. Kervansaraylar bir
// günlük menzille dizilirse her gece bir hanın avlusunda geçer; dizilmezse kervan açıkta kalır, su azalır.
import { IZ, HUCRE_KM, GUN_SAAT, SU_GUN, TUR, alanlar, turBul, haritaUret, yolBul, menzil, yolculuk, noktaSaatte, hanlariDiz, karaMi, DENIZ_SEVIYE } from './harita.js';

const $ = (s) => document.querySelector(s);
const cv = $('#sahne');
const cx = cv.getContext('2d');
const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;

let dpr = 1, W = 0, H = 0, dar = false;
let M = { x: 0, y: 0, w: 1, h: 1, s: 1 };          // harita dikdörtgeni (css px), s = hücre başına px
let h = null, tohum = 2026;
let cikis = 1, varis = 5;
let hanlar = [];
let yol = null, plan = null, hansiz = null;
let doku = null, menzilKatman = null, esSureKatman = null;
const menzilOnbellek = new Map();
const S = { menzil: true, esSure: false, hiz: 1 };
let sim = null;                                     // { saat, gece, gun, bitti }
let zaman = 0, mesajT = -10, mesaj = '';

// ── Yerleşim ──
function yerlesim() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  dar = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches;
  const p = $('.panel').getBoundingClientRect();
  const A = dar ? { x: 8, y: 8, w: W - 16, h: Math.max(200, p.top - 16) } : { x: p.right + 20, y: 64, w: W - p.right - 40, h: H - 88 };
  const s = Math.min(A.w / IZ.G, A.h / IZ.Y);
  M = { s, w: IZ.G * s, h: IZ.Y * s, x: A.x + (A.w - IZ.G * s) / 2, y: A.y + (dar ? Math.min(48, (A.h - IZ.Y * s) / 2) : (A.h - IZ.Y * s) / 2) };
}
const PX = (x) => M.x + (x + 0.5) * M.s;
const PY = (y) => M.y + (y + 0.5) * M.s;

function say(m) { $('#status').textContent = m; mesaj = m; mesajT = zaman; }

// ── Harita dokusu: sürekli alanlar ince çözünürlükte örneklenir, tepe gölgesiyle boyanır ──
const RENK = {
  ova: [128, 128, 78], bozkir: [168, 146, 96], col: [206, 176, 122], dag: [124, 100, 76], kar: [226, 218, 202],
};
function dokuUret() {
  const TW = 640, TH = 400, A = alanlar(tohum);
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const g = c.getContext('2d'), img = g.createImageData(TW, TH), d = img.data;
  const E = new Float32Array((TW + 2) * (TH + 2));
  for (let y = -1; y <= TH; y++) for (let x = -1; x <= TW; x++) E[(y + 1) * (TW + 2) + x + 1] = A.yukseklik((x + 0.5) / TW, (y + 0.5) / TH);
  const e = (x, y) => E[(y + 1) * (TW + 2) + x + 1];
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const nx = (x + 0.5) / TW, ny = (y + 0.5) / TH, v = e(x, y), m = A.nem(nx, ny);
    const t = turBul(v, m);
    let r, gg, b;
    if (t === 'deniz') {
      // derinlik: kıyıya yakın açık, açıkta koyu; kıyıda ince açık bant
      const derin = Math.min(1, (DENIZ_SEVIYE - v) * 4);
      r = 52 - derin * 24; gg = 80 - derin * 30; b = 86 - derin * 26;
      if (DENIZ_SEVIYE - v < 0.012) { r += 30; gg += 30; b += 24; }
    } else {
      const k = RENK[t];
      // türler arası yumuşak geçiş: nemle ova ve bozkır, bozkır ve çöl karışır
      let mix = k;
      if (t === 'ova' || t === 'bozkir' || t === 'col') {
        const a = Math.max(0, Math.min(1, (m - 0.2) / 0.3));
        const q = a > 0.5 ? [RENK.bozkir, RENK.ova, (a - 0.5) * 2] : [RENK.col, RENK.bozkir, a * 2];
        mix = [0, 1, 2].map((j) => q[0][j] + (q[1][j] - q[0][j]) * q[2]);
      }
      // tepe gölgesi (ışık kuzeybatıdan)
      const dx = e(x + 1, y) - e(x - 1, y), dy = e(x, y + 1) - e(x, y - 1);
      const gol = Math.max(-0.6, Math.min(0.6, (-dx - dy) * 28));
      const yuk = (v - DENIZ_SEVIYE) * 0.25;
      r = mix[0] * (1 + gol * 0.55 + yuk); gg = mix[1] * (1 + gol * 0.55 + yuk); b = mix[2] * (1 + gol * 0.5 + yuk);
    }
    // kâğıt dokusu
    const n = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    const z = 1 + (n - 0.5) * 0.06;
    const i = (y * TW + x) * 4;
    d[i] = r * z; d[i + 1] = gg * z; d[i + 2] = b * z; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Mürekkep: ırmaklar, dağ işaretleri, çöl noktaları (harita ölçeğinde, yerleşim değişince yeniden)
let murekkep = null;
function murekkepCiz() {
  const c = document.createElement('canvas'); c.width = Math.round(M.w * dpr); c.height = Math.round(M.h * dpr);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const s = M.s, px = (x) => (x + 0.5) * s, py = (y) => (y + 0.5) * s;
  // ırmaklar: kaynakta ince, ağızda kalın
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of h.irmaklar) {
    // hücre merkezlerini iki kez yumuşat (köşeler kesilir), sonra orta noktalardan eğri
    let n = r.map(([x, y]) => [px(x), py(y)]);
    for (let t = 0; t < 2; t++) n = n.map((p, k) => (k === 0 || k === n.length - 1) ? p : [(n[k - 1][0] + 2 * p[0] + n[k + 1][0]) / 4, (n[k - 1][1] + 2 * p[1] + n[k + 1][1]) / 4]);
    g.strokeStyle = 'rgba(52, 92, 112, 0.85)';
    for (let k = 1; k < n.length - 1; k++) {
      g.lineWidth = Math.max(0.8, s * (0.16 + 0.34 * k / n.length));
      const a = [(n[k - 1][0] + n[k][0]) / 2, (n[k - 1][1] + n[k][1]) / 2], b = [(n[k][0] + n[k + 1][0]) / 2, (n[k][1] + n[k + 1][1]) / 2];
      g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(n[k][0], n[k][1], b[0], b[1]); g.stroke();
    }
  }
  // dağ işaretleri: seyrek, gölgeli taraf koyu
  for (let y = 1; y < h.Y - 1; y += 2) for (let x = 1; x < h.G - 1; x += 2) {
    const i = y * h.G + x, t = h.tur[i];
    const j = ((x * 73 + y * 151) % 7) / 7;
    if ((t === 'dag' || t === 'kar') && j < 0.75) {
      const ox = px(x) + (j - 0.5) * s, oy = py(y) + (((x * 31) % 5) / 5 - 0.5) * s, w = s * (t === 'kar' ? 1.6 : 1.3);
      g.fillStyle = 'rgba(40, 28, 18, 0.32)';
      g.beginPath(); g.moveTo(ox - w, oy + w * 0.5); g.lineTo(ox, oy - w * 0.7); g.lineTo(ox + w * 0.15, oy + w * 0.5); g.fill();
      g.strokeStyle = 'rgba(40, 28, 18, 0.65)'; g.lineWidth = Math.max(0.7, s * 0.12);
      g.beginPath(); g.moveTo(ox - w, oy + w * 0.5); g.lineTo(ox, oy - w * 0.7); g.lineTo(ox + w, oy + w * 0.5); g.stroke();
      if (t === 'kar') { g.fillStyle = 'rgba(250, 246, 236, 0.9)'; g.beginPath(); g.moveTo(ox - w * 0.3, oy - w * 0.28); g.lineTo(ox, oy - w * 0.7); g.lineTo(ox + w * 0.3, oy - w * 0.28); g.fill(); }
    } else if (t === 'col' && j < 0.5) {
      g.fillStyle = 'rgba(120, 86, 46, 0.35)';
      for (let k = 0; k < 3; k++) g.fillRect(px(x) + ((k * 37 + x) % 9 / 9 - 0.5) * 2 * s, py(y) + ((k * 53 + y) % 7 / 7 - 0.5) * 2 * s, Math.max(1, s * 0.12), Math.max(1, s * 0.12));
    }
  }
  return c;
}

// Menzil katmanı: her hanın bir günde ulaşılan alanı (ızgara çözünürlüğünde, büyütülünce yumuşar)
function menzilAl(han) {
  const k = han.x + ',' + han.y;
  if (!menzilOnbellek.has(k)) menzilOnbellek.set(k, menzil(h, han.x, han.y));
  return menzilOnbellek.get(k);
}
function menzilKatmanUret() {
  const c = document.createElement('canvas'); c.width = h.G; c.height = h.Y;
  if (!hanlar.length) return c;
  const g = c.getContext('2d'), img = g.createImageData(h.G, h.Y), d = img.data;
  const enaz = new Float32Array(h.G * h.Y).fill(Infinity);
  for (const han of hanlar) { const m = menzilAl(han); for (let i = 0; i < m.length; i++) if (m[i] < enaz[i]) enaz[i] = m[i]; }
  for (let i = 0; i < enaz.length; i++) {
    if (enaz[i] === Infinity) continue;
    const t = enaz[i] / GUN_SAAT;                     // 0 = han, 1 = bir günlük sınır
    d[i * 4] = 232; d[i * 4 + 1] = 170; d[i * 4 + 2] = 84;
    d[i * 4 + 3] = 30 + 70 * (t > 0.82 ? 1.6 : t * 0.5);
  }
  g.putImageData(img, 0, 0);
  return c;
}
// Eş süre: çıkıştan her gün sonunda varılan sınır (açık ve koyu şeritler)
function esSureUret() {
  // süre alanı 4 kat ince ızgarada çift doğrusal ara değerlenir; gün sınırları çizgi, günler sırayla şerit
  const K = 4, TW = h.G * K, TH = h.Y * K;
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const s = h.sehirler[cikis], ham = menzil(h, s.x, s.y, 2000);
  // 3×3 ortalama (yalnız varılabilen komşular): ızgaranın sekiz yönlü basamaklarını yumuşatır
  const m = new Float32Array(ham.length).fill(Infinity);
  for (let y = 0; y < h.Y; y++) for (let x = 0; x < h.G; x++) {
    const i = y * h.G + x; if (ham[i] === Infinity) continue;
    let t = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X2 = x + dx, Y2 = y + dy; if (X2 < 0 || Y2 < 0 || X2 >= h.G || Y2 >= h.Y) continue;
      const q = ham[Y2 * h.G + X2]; if (q < Infinity) { t += q; n++; }
    }
    m[i] = t / n;
  }
  const g = c.getContext('2d'), img = g.createImageData(TW, TH), d = img.data;
  const v = (x, y) => m[Math.max(0, Math.min(h.Y - 1, y)) * h.G + Math.max(0, Math.min(h.G - 1, x))];
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const fx = (x + 0.5) / K - 0.5, fy = (y + 0.5) / K - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const a = v(x0, y0), b = v(x0 + 1, y0), cc = v(x0, y0 + 1), dd = v(x0 + 1, y0 + 1);
    if (!(a < Infinity && b < Infinity && cc < Infinity && dd < Infinity)) continue;
    const t = (a * (1 - tx) + b * tx) * (1 - ty) + (cc * (1 - tx) + dd * tx) * ty;
    const gun = t / GUN_SAAT, f = gun % 1;
    // çizgi kalınlığı süre eğimine göre sabit kalsın diye kenara uzaklık eğimle bölünür
    const egim = Math.max(1e-3, Math.hypot(b - a, cc - a) / GUN_SAAT / K);
    const uzak = Math.min(f, 1 - f) / egim;
    const i = (y * TW + x) * 4;
    d[i] = 252; d[i + 1] = 244; d[i + 2] = 226;
    d[i + 3] = (Math.floor(gun) % 2 ? 34 : 0) + (uzak < 0.9 ? 150 * (1 - uzak / 0.9) : 0);
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ── Durum ──
function haritaKur(t) {
  tohum = t >>> 0;
  h = haritaUret(tohum);
  menzilOnbellek.clear();
  doku = dokuUret();
  murekkep = murekkepCiz();
  doldurSecim();
}
function doldurSecim() {
  for (const id of ['#cikis', '#varis']) {
    const sel = $(id); sel.innerHTML = '';
    h.sehirler.forEach((s, i) => sel.append(new Option(s.ad, i)));
  }
  $('#cikis').value = cikis; $('#varis').value = varis;
}
function rotaKur() {
  yol = cikis === varis ? null : yolBul(h, h.sehirler[cikis], h.sehirler[varis]);
  esSureKatman = S.esSure ? esSureUret() : null;
  planKur();
}
function planKur() {
  sim = null;
  menzilKatman = menzilKatmanUret();
  if (!yol) { plan = hansiz = null; panelGuncelle(); $('#plan').textContent = cikis === varis ? 'Çıkış ve varış aynı.' : 'Bu iki şehir arasında kara yolu yok.'; return; }
  plan = yolculuk(h, yol, hanlar);
  hansiz = yolculuk(h, yol, []);
  panelGuncelle();
  const a = h.sehirler[cikis].ad, b = h.sehirler[varis].ad;
  const acik = plan.geceler.filter((g) => !g.yer && !g.varis).length;
  $('#plan').textContent = `${a} → ${b}: ${Math.round(yol.km)} km, ${Math.round(yol.saat)} saat yürüyüş. ` +
    (hanlar.length ? `Bu hanlarla ${plan.gun} gün, ${acik} gece açıkta.` : `Hansız ${hansiz.gun} gün; gecelerin ${acik}'i açıkta.`);
  adresYaz();
}
function panelGuncelle() {
  const g = sim ? sim.gecen : null;
  const geceler = g ?? [];
  $('#s-gun').textContent = sim ? sim.gun : 0;
  $('#s-km').textContent = `${Math.round(sim ? sim.km : 0)} km`;
  $('#s-han').textContent = geceler.filter((x) => x.yer).length;
  $('#s-acik').textContent = geceler.filter((x) => !x.yer && !x.varis).length;
  const su = sim ? sim.su : SU_GUN;
  $('#s-su i').style.width = `${(su / SU_GUN) * 100}%`;
  const susuz = geceler.filter((x) => x.susadi).length;
  $('#s-susuz').textContent = susuz ? `${susuz} susuz gece` : '';
  $('#yola').innerHTML = sim && sim.calisiyor ? 'Dur <kbd>␣</kbd>' : (sim && sim.bitti ? 'Yeniden <kbd>␣</kbd>' : 'Yola çık <kbd>␣</kbd>');
}

// ── Adres: tohum, rota ve hanlar ──
function adresYaz() {
  const hs = hanlar.map((q) => q.x.toString(36) + '.' + q.y.toString(36)).join('-');
  history.replaceState(null, '', `#t=${tohum}&c=${cikis}&v=${varis}${hs ? '&h=' + hs : ''}`);
}
function adresOku() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('t')) return false;
  haritaKur(Number(p.get('t')) || 1);
  cikis = Math.min(h.sehirler.length - 1, Number(p.get('c')) || 0);
  varis = Math.min(h.sehirler.length - 1, Number(p.get('v') ?? 4));
  hanlar = (p.get('h') || '').split('-').filter(Boolean).map((s) => { const [x, y] = s.split('.').map((v) => parseInt(v, 36)); return { x, y, tur: 'han' }; }).filter((q) => karaMi(h, q.x, q.y));
  doldurSecim();
  return true;
}

// ── Yolculuk ──
function yolaCik() {
  if (!plan) return;
  if (sim && sim.calisiyor) { sim.calisiyor = false; panelGuncelle(); say(`Kervan ${sim.gun}. günde mola verdi.`); return; }
  if (sim && !sim.bitti) { sim.calisiyor = true; panelGuncelle(); return; }
  sim = { saat: 0, gun: 0, gece: 0, faz: 'yol', gecen: [], km: 0, su: SU_GUN, calisiyor: true, bitti: false, gunIdx: 0, fazT: 0 };
  if (azalt) { sim.gecen = plan.geceler.slice(); sim.gun = plan.gun; sim.saat = yol.saat; sim.km = yol.km; sim.su = plan.geceler.at(-1)?.su ?? SU_GUN; bitir(); return; }
  say(`Kervan ${h.sehirler[cikis].ad}'tan yola çıktı.`);
  panelGuncelle();
}
function bitir() {
  sim.bitti = true; sim.calisiyor = false;
  const han = sim.gecen.filter((x) => x.yer).length, acik = sim.gecen.filter((x) => !x.yer && !x.varis).length, susuz = sim.gecen.filter((x) => x.susadi).length;
  say(`Kervan ${h.sehirler[varis].ad}'a ${plan.gun} günde vardı: ${han} gece konakta, ${acik} gece açıkta${susuz ? `, ${susuz} gece susuz` : ''}.`);
  panelGuncelle();
}
const YURU_SN = 2.4, GECE_SN = 0.9;
function simAdim(dt) {
  if (!sim || !sim.calisiyor) return;
  let kalan = dt * S.hiz;
  while (kalan > 0 && !sim.bitti) {
    const g = plan.geceler[sim.gunIdx];
    if (sim.faz === 'yol') {
      const sure = YURU_SN * (g.son - g.bas) / GUN_SAAT;
      const adim = Math.min(kalan, sure - sim.fazT);
      sim.fazT += adim; kalan -= adim;
      sim.saat = g.bas + (g.son - g.bas) * Math.min(1, sim.fazT / Math.max(1e-6, sure));
      sim.km = kmSaatte(sim.saat);
      if (sim.fazT >= sure - 1e-9) {
        sim.gun = g.gun; sim.gecen.push(g); sim.su = g.su; sim.fazT = 0;
        if (g.varis) { bitir(); break; }
        sim.faz = 'gece';
        if (g.susadi) say(`${g.gun}. gece: su bitti.`);
        panelGuncelle();
      }
    } else {
      const adim = Math.min(kalan, GECE_SN - sim.fazT); sim.fazT += adim; kalan -= adim;
      if (sim.fazT >= GECE_SN) { sim.faz = 'yol'; sim.fazT = 0; sim.gunIdx++; }
    }
  }
}
function kmSaatte(saat) {
  const N = yol.nokta;
  for (let k = 1; k < N.length; k++) if (N[k].saat >= saat) { const t = (saat - N[k - 1].saat) / Math.max(1e-9, N[k].saat - N[k - 1].saat); return N[k - 1].km + (N[k].km - N[k - 1].km) * t; }
  return yol.km;
}

// ── Çizim ──
function ciz() {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.fillStyle = '#1a140e'; cx.fillRect(0, 0, W, H);
  // harita gölgesi ve kenarı
  cx.save();
  cx.shadowColor = 'rgba(0,0,0,0.55)'; cx.shadowBlur = 30; cx.shadowOffsetY = 8;
  cx.fillStyle = '#2b3d42'; cx.fillRect(M.x, M.y, M.w, M.h);
  cx.restore();
  cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
  cx.drawImage(doku, M.x, M.y, M.w, M.h);
  cx.drawImage(murekkep, M.x, M.y, M.w, M.h);
  if (esSureKatman) cx.drawImage(esSureKatman, M.x, M.y, M.w, M.h);
  if (S.menzil && menzilKatman) { cx.globalAlpha = 0.9; cx.drawImage(menzilKatman, M.x, M.y, M.w, M.h); cx.globalAlpha = 1; }
  // kenar çerçevesi
  cx.strokeStyle = 'rgba(30, 20, 12, 0.9)'; cx.lineWidth = 2; cx.strokeRect(M.x + 1, M.y + 1, M.w - 2, M.h - 2);
  cx.strokeStyle = 'rgba(241, 228, 201, 0.25)'; cx.lineWidth = 1; cx.strokeRect(M.x - 4.5, M.y - 4.5, M.w + 9, M.h + 9);

  const s = M.s;
  // rota
  if (yol) {
    cx.save();
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.strokeStyle = 'rgba(120, 28, 18, 0.85)'; cx.lineWidth = Math.max(1.6, s * 0.32); cx.setLineDash([s * 0.9, s * 0.6]);
    cx.beginPath(); yol.nokta.forEach((p, k) => (k ? cx.lineTo(PX(p.x), PY(p.y)) : cx.moveTo(PX(p.x), PY(p.y)))); cx.stroke();
    cx.restore();
    // gece durakları: konak dolu, açık halka
    const geceler = sim ? sim.gecen : plan ? plan.geceler : [];
    for (const g of geceler) {
      if (g.varis) continue;
      const x = M.x + (g.x + 0.5) * s, y = M.y + (g.y + 0.5) * s, r = Math.max(2.2, s * 0.42);
      cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2);
      if (g.yer) { cx.fillStyle = '#7a1c12'; cx.fill(); }
      else { cx.fillStyle = 'rgba(250, 240, 220, 0.85)'; cx.fill(); cx.strokeStyle = g.susadi ? '#c03b1d' : '#5a2a18'; cx.lineWidth = 1.3; cx.stroke(); }
    }
  }
  // vahalar
  for (const v of h.vahalar) {
    const x = PX(v.x), y = PY(v.y), r = Math.max(3, s * 0.7);
    cx.fillStyle = 'rgba(60, 120, 120, 0.9)'; cx.beginPath(); cx.ellipse(x, y + r * 0.3, r, r * 0.5, 0, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = 'rgba(40, 70, 30, 0.95)'; cx.lineWidth = Math.max(1, s * 0.15);
    for (const a of [-0.9, -0.3, 0.3, 0.9]) { cx.beginPath(); cx.moveTo(x, y - r * 0.2); cx.quadraticCurveTo(x + Math.sin(a) * r, y - r * 1.4, x + Math.sin(a) * r * 1.6, y - r * 0.7); cx.stroke(); }
  }
  // kervansaraylar: avlulu dörtgen, kapı güneyde
  for (const q of hanlar) {
    const x = PX(q.x), y = PY(q.y), r = Math.max(3, s * 0.55);
    cx.fillStyle = '#efe2c4'; cx.fillRect(x - r, y - r, r * 2, r * 2);
    cx.strokeStyle = '#3a2414'; cx.lineWidth = Math.max(1.2, s * 0.16); cx.strokeRect(x - r, y - r, r * 2, r * 2);
    cx.fillStyle = '#3a2414'; cx.fillRect(x - r * 0.42, y - r * 0.42, r * 0.84, r * 0.84);
    cx.fillStyle = '#efe2c4'; cx.fillRect(x - r * 0.24, y - r * 0.24, r * 0.48, r * 0.48);
    cx.fillStyle = '#3a2414'; cx.fillRect(x - r * 0.18, y + r * 0.55, r * 0.36, r * 0.5);
  }
  // şehirler: önce işaretler, sonra adlar (seçili şehirler önce; çakışan ad yazılmaz)
  cx.textBaseline = 'middle';
  const kutular = [];
  const sira = h.sehirler.map((c, i) => i).sort((a, b) => (b === cikis || b === varis) - (a === cikis || a === varis));
  sira.forEach((i) => { const c = h.sehirler[i];
    const x = PX(c.x), y = PY(c.y), r = Math.max(4, s * 0.85), sec = i === cikis || i === varis;
    cx.fillStyle = sec ? '#7a1c12' : '#2c1d12';
    cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#f3e6c8'; cx.beginPath(); cx.arc(x, y + r * 0.2, r * 0.48, Math.PI, 0); cx.fill();
    cx.fillRect(x - r * 0.48, y + r * 0.2, r * 0.96, r * 0.28);
    cx.font = `${sec ? 'italic 600 ' : 'italic '}${Math.max(11, Math.min(15, s * 2.1))}px Georgia, 'Iowan Old Style', serif`;
    const yazi = i === cikis ? `${c.ad} ◂` : i === varis ? `▸ ${c.ad}` : c.ad;
    const tx = x + r + 4, w = cx.measureText(yazi).width;
    const sol = tx + w > M.x + M.w - 4;
    cx.lineWidth = 3; cx.strokeStyle = 'rgba(245, 234, 210, 0.75)'; cx.fillStyle = '#20150c';
    cx.textAlign = sol ? 'right' : 'left';
    const lx = sol ? x - r - 4 : tx;
    const kutu = { x: sol ? lx - w : lx, y: y - 8, w, h: 16 };
    if (kutular.some((k) => kutu.x < k.x + k.w && kutu.x + kutu.w > k.x && kutu.y < k.y + k.h && kutu.y + kutu.h > k.y)) return;
    kutular.push(kutu);
    cx.strokeText(yazi, lx, y); cx.fillText(yazi, lx, y);
  });
  cx.textAlign = 'left';

  // kervan ve gece
  if (sim && yol) {
    const develer = 6, ara = 0.75;
    const gece = sim.faz === 'gece' ? Math.sin(Math.min(1, sim.fazT / GECE_SN) * Math.PI) : 0;
    if (gece > 0) {
      cx.fillStyle = `rgba(8, 10, 30, ${0.45 * gece})`; cx.fillRect(M.x, M.y, M.w, M.h);
      const g = sim.gecen.at(-1), x = M.x + (g.x + 0.5) * s, y = M.y + (g.y + 0.5) * s;
      const rg = cx.createRadialGradient(x, y, 0, x, y, s * 4);
      rg.addColorStop(0, `rgba(255, 190, 90, ${0.75 * gece})`); rg.addColorStop(1, 'rgba(255, 150, 60, 0)');
      cx.fillStyle = rg; cx.beginPath(); cx.arc(x, y, s * 4, 0, Math.PI * 2); cx.fill();
    }
    for (let k = develer - 1; k >= 0; k--) {
      const p = noktaSaatte(yol, Math.max(0, sim.saat - k * ara)), q = noktaSaatte(yol, Math.max(0, sim.saat - k * ara - 0.3));
      deveCiz(M.x + (p.x + 0.5) * s, M.y + (p.y + 0.5) * s, Math.atan2(p.y - q.y, p.x - q.x), Math.max(8, s * 1.7), k === 0, sim.saat * 6 + k);
    }
  }
  // ölçek çubuğu
  const km100 = (100 / HUCRE_KM) * s, bx = M.x + 14, by = M.y + M.h - 16;
  cx.fillStyle = 'rgba(30, 20, 12, 0.85)'; cx.fillRect(bx, by, km100, 3); cx.fillRect(bx, by - 4, 1.5, 10); cx.fillRect(bx + km100 - 1.5, by - 4, 1.5, 10);
  cx.font = '600 10px ui-monospace, Menlo, monospace'; cx.fillText('100 km', bx + km100 + 6, by + 2);
  const not = `bir gün ≈ ${GUN_SAAT} saat yürüyüş · tohum ${tohum}`;
  cx.lineWidth = 3; cx.strokeStyle = 'rgba(20, 14, 8, 0.8)'; cx.strokeText(not, M.x + 14, M.y + 16);
  cx.fillStyle = 'rgba(245, 234, 210, 0.9)'; cx.fillText(not, M.x + 14, M.y + 16);
  // kısa mesaj
  if (zaman - mesajT < 3.2 && mesaj) {
    cx.globalAlpha = Math.min(1, (3.2 - (zaman - mesajT)) * 2);
    cx.font = 'italic 15px Georgia, serif';
    const w = cx.measureText(mesaj).width + 28, x = M.x + (M.w - w) / 2, y = M.y + M.h - 46;
    cx.fillStyle = 'rgba(30, 20, 12, 0.85)'; cx.beginPath(); cx.roundRect(x, y, w, 30, 15); cx.fill();
    cx.fillStyle = '#f3e6c8'; cx.fillText(mesaj, x + 14, y + 15);
    cx.globalAlpha = 1;
  }
}
// Deve: gövde, hörgüç, boyun; yürürken bacaklar sallanır
function deveCiz(x, y, aci, b, onde, faz) {
  cx.save(); cx.translate(x, y);
  const sag = Math.cos(aci) >= 0; cx.scale(sag ? 1 : -1, 1);
  cx.fillStyle = onde ? '#3a1a0e' : '#5a3a22'; cx.strokeStyle = cx.fillStyle; cx.lineWidth = Math.max(1, b * 0.14); cx.lineCap = 'round';
  const bac = Math.sin(faz) * b * 0.18;
  cx.beginPath(); cx.moveTo(-b * 0.35, 0); cx.lineTo(-b * 0.35 + bac, b * 0.6); cx.moveTo(b * 0.3, 0); cx.lineTo(b * 0.3 - bac, b * 0.6); cx.stroke();
  cx.beginPath(); cx.ellipse(0, -b * 0.1, b * 0.55, b * 0.26, 0, 0, Math.PI * 2); cx.fill();
  cx.beginPath(); cx.ellipse(-b * 0.05, -b * 0.36, b * 0.24, b * 0.2, 0, 0, Math.PI * 2); cx.fill();
  cx.beginPath(); cx.moveTo(b * 0.45, -b * 0.15); cx.quadraticCurveTo(b * 0.78, -b * 0.25, b * 0.72, -b * 0.62); cx.stroke();
  cx.beginPath(); cx.ellipse(b * 0.82, -b * 0.64, b * 0.16, b * 0.09, 0.2, 0, Math.PI * 2); cx.fill();
  if (onde) { cx.fillStyle = '#c99a3a'; cx.beginPath(); cx.arc(b * 0.62, -b * 0.36, b * 0.08, 0, Math.PI * 2); cx.fill(); } // çan
  cx.restore();
}

// ── Girdi ──
function haritaHucre(ex, ey) { return { x: Math.floor((ex - M.x) / M.s), y: Math.floor((ey - M.y) / M.s) }; }
cv.addEventListener('pointerdown', (o) => {
  cv.focus({ preventScroll: true });
  const ex = o.clientX, ey = o.clientY;
  if (ex < M.x || ey < M.y || ex > M.x + M.w || ey > M.y + M.h) return;
  const tol = Math.max(10, M.s * 1.4);
  const sehir = h.sehirler.findIndex((c) => Math.hypot(PX(c.x) - ex, PY(c.y) - ey) < tol);
  if (sehir >= 0) {
    if (o.shiftKey) cikis = sehir; else if (sehir !== cikis) varis = sehir;
    $('#cikis').value = cikis; $('#varis').value = varis;
    rotaKur(); say(`${h.sehirler[cikis].ad} → ${h.sehirler[varis].ad}`); return;
  }
  const hk = hanlar.findIndex((q) => Math.hypot(PX(q.x) - ex, PY(q.y) - ey) < tol * 0.8);
  if (hk >= 0) { hanlar.splice(hk, 1); planKur(); say('Han yıkıldı.'); return; }
  const c = haritaHucre(ex, ey);
  if (!karaMi(h, c.x, c.y)) { say('Suya han kurulmaz.'); return; }
  hanlar.push({ x: c.x, y: c.y, tur: 'han' });
  planKur();
  const m = menzilAl({ x: c.x, y: c.y }); let n = 0; for (const v of m) if (v < Infinity) n++;
  say(`Han kuruldu (${TUR[h.tur[c.y * h.G + c.x]].ad}). Bir günlük menzili ${Math.round(n * HUCRE_KM * HUCRE_KM / 100) * 100} km².`);
});

$('#cikis').addEventListener('change', (o) => { cikis = Number(o.target.value); rotaKur(); });
$('#varis').addEventListener('change', (o) => { varis = Number(o.target.value); rotaKur(); });
$('#yola').addEventListener('click', yolaCik);
const HIZLAR = [1, 3, 8];
function hizDegis() { S.hiz = HIZLAR[(HIZLAR.indexOf(S.hiz) + 1) % HIZLAR.length]; $('#hiz').innerHTML = `Hız ${S.hiz}× <kbd>F</kbd>`; }
$('#hiz').addEventListener('click', hizDegis);
function diz() {
  if (!yol) return;
  const once = hanlar.length;
  hanlar = hanlariDiz(h, yol, hanlar);
  planKur();
  say(`${hanlar.length - once} han dizildi: her gece bir konak.`);
}
$('#diz').addEventListener('click', diz);
$('#sil').addEventListener('click', () => { hanlar = []; planKur(); say('Bütün hanlar yıkıldı.'); });
$('#menzil').addEventListener('change', (o) => { S.menzil = o.target.checked; });
$('#izohips').addEventListener('change', (o) => { S.esSure = o.target.checked; esSureKatman = S.esSure ? esSureUret() : null; if (S.esSure) say('Şeritler: çıkıştan birer günlük yürüyüş.'); });
function yeni(t = (Math.random() * 1e9) >>> 0) {
  hanlar = []; cikis = 1; varis = 5;
  haritaKur(t); yerlesim(); murekkep = murekkepCiz(); rotaKur();
  say(`Yeni harita: tohum ${tohum}.`);
}
$('#yeni').addEventListener('click', () => yeni());
$('#ornek').addEventListener('click', () => {
  yeni(2026); cikis = 1; varis = 6; doldurSecim(); rotaKur(); diz();
  if (S.hiz === 1) hizDegis();
  yolaCik();
});
addEventListener('keydown', (o) => {
  if (o.target instanceof HTMLSelectElement || o.metaKey || o.ctrlKey || o.altKey) return;
  const k = o.key.toLocaleLowerCase('tr');
  if (k === ' ') { o.preventDefault(); yolaCik(); }
  else if (k === 'h') diz();
  else if (k === 'f') hizDegis();
  else if (k === 'n') yeni();
});
addEventListener('resize', () => { yerlesim(); murekkep = murekkepCiz(); });

// ── Başlat ──
if (!adresOku()) haritaKur(tohum);
yerlesim(); murekkep = murekkepCiz();
rotaKur();
let once = performance.now();
function kare(t) {
  const dt = Math.min(0.1, (t - once) / 1000); once = t; zaman += dt;
  simAdim(dt);
  if (sim && sim.calisiyor) { $('#s-km').textContent = `${Math.round(sim.km)} km`; }
  ciz();
  requestAnimationFrame(kare);
}
requestAnimationFrame(kare);
