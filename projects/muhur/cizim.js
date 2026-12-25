// Mühür · çizim. Canvas 2D: kâğıt, mum (yükseklik alanından ışıklandırma), pirinç mühür yüzü ve harf deseni.
import { N, H, ALAN, R, DMAX, ORTAM } from './muhur.js';

export const RENKLER = {
  kirmizi: { ad: 'Kırmızı', rgb: [176, 24, 30] },
  bordo: { ad: 'Bordo', rgb: [112, 18, 34] },
  siyah: { ad: 'Siyah (yas mektubu)', rgb: [34, 30, 32] },
};

const ISIK = (() => { const v = [-0.48, -0.58, 0.66]; const l = Math.hypot(...v); return v.map((x) => x / l); })();
const YARI = (() => { const v = [ISIK[0], ISIK[1], ISIK[2] + 1]; const l = Math.hypot(...v); return v.map((x) => x / l); })();

const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ——— Kâğıt ———

/** Zarf arkası: fildişi kâğıt, ince su izi çizgileri, lif, kapak kenarları. Bir kez çizilir, önbellekte durur. */
export function kagitCiz(W) {
  const c = document.createElement('canvas');
  c.width = c.height = W;
  const g = c.getContext('2d');
  const px = W / ALAN;
  g.fillStyle = '#efe5cf';
  g.fillRect(0, 0, W, W);
  // su izi (laid) çizgileri ve zincir çizgileri
  g.globalAlpha = 0.05;
  g.fillStyle = '#7a6a48';
  for (let x = 0; x < W; x += 0.9 * px) g.fillRect(x, 0, Math.max(1, 0.12 * px), W);
  g.globalAlpha = 0.07;
  for (let y = 6 * px; y < W; y += 24 * px) g.fillRect(0, y, W, Math.max(1, 0.2 * px));
  // lif ve tane
  let a = 12345;
  const r = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296);
  g.lineCap = 'round';
  for (let i = 0; i < W * 0.9; i++) {
    const x = r() * W, y = r() * W, l = (0.6 + r() * 2.4) * px, t = r() * Math.PI;
    g.globalAlpha = 0.04 + r() * 0.05;
    g.strokeStyle = r() < 0.5 ? '#8c7a55' : '#fffaf0';
    g.lineWidth = Math.max(0.6, 0.06 * px);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(t) * l * 0.5 + (r() - 0.5) * px, y + Math.sin(t) * l * 0.5, x + Math.cos(t) * l, y + Math.sin(t) * l);
    g.stroke();
  }
  // zarf kapağı: üstten inen V; ucu mühürün altında kalır
  g.globalAlpha = 1;
  const uc = [W * 0.5, W * 0.56];
  g.fillStyle = 'rgba(80, 60, 30, 0.07)';
  g.beginPath();
  g.moveTo(-W * 0.1, -W * 0.25);
  g.lineTo(uc[0], uc[1] + 0.35 * px);
  g.lineTo(W * 1.1, -W * 0.25);
  g.lineTo(W * 1.1, W * 1.1);
  g.lineTo(-W * 0.1, W * 1.1);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(70, 52, 25, 0.35)';
  g.lineWidth = Math.max(1, 0.12 * px);
  g.beginPath();
  g.moveTo(-W * 0.1, -W * 0.25);
  g.lineTo(uc[0], uc[1]);
  g.lineTo(W * 1.1, -W * 0.25);
  g.stroke();
  g.strokeStyle = 'rgba(255, 252, 240, 0.6)';
  g.beginPath();
  g.moveTo(-W * 0.1, -W * 0.25 + 1.2);
  g.lineTo(uc[0], uc[1] + 1.2);
  g.lineTo(W * 1.1, -W * 0.25 + 1.2);
  g.stroke();
  // kenarlara doğru hafif koyulaşma
  const v = g.createRadialGradient(W / 2, W / 2, W * 0.3, W / 2, W / 2, W * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(60,40,10,0.18)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, W);
  return c;
}

// ——— Mum ———

const isiRenk = (T) => {
  // mavi (oda) → sarı (60) → kırmızı (90) → beyaz (110)
  const d = [[22, [40, 70, 170]], [45, [40, 160, 190]], [60, [235, 210, 60]], [80, [235, 110, 30]], [95, [200, 30, 30]], [112, [255, 235, 220]]];
  for (let i = 1; i < d.length; i++) {
    if (T <= d[i][0]) {
      const [t0, c0] = d[i - 1], [t1, c1] = d[i];
      const f = Math.max(0, (T - t0) / (t1 - t0));
      return c0.map((v, k) => v + (c1[k] - v) * f);
    }
  }
  return d[d.length - 1][1];
};

/**
 * Mumu N×N ImageData'ya çiz. Her hücrenin normali kalınlık farkından; ışık sol üstten. Sıcak mum ıslak ve parlak,
 * soğuyan mum saten. Kalın mum koyu ve doygun, ince kenar kâğıdı az da olsa gösterir. Is kararır, çatlak koyu çizgi,
 * mühüre yapışıp kopan yüzey mat ve pürüzlü. Mumun gölgesi kâğıda sağ alta düşer.
 */
export function mumCiz(img, s, renk, isiHaritasi = false) {
  const { h, T, is, catlak, yapis, ag } = s;
  const d = img.data;
  const [br, bg, bb] = renk;
  const ters2H = 1 / (2 * H);
  const golgeKay = 3 + 3 * N; // gölge: ışığın tersine üç hücre
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const o = i * 4;
      const hi = h[i];
      if (hi <= 0.004 || x === 0 || y === 0 || x === N - 1 || y === N - 1) {
        // gölge
        const j = i - golgeKay;
        const sh = j >= 0 ? yumusak(0.08, 1.4, h[j]) * 0.32 : 0;
        d[o] = 30; d[o + 1] = 18; d[o + 2] = 8; d[o + 3] = sh * 255;
        continue;
      }
      const gx = (h[i + 1] - h[i - 1]) * ters2H, gy = (h[i + N] - h[i - N]) * ters2H;
      const nl = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      const nx = -gx * nl, ny = -gy * nl, nz = nl;
      const dif = Math.max(0, nx * ISIK[0] + ny * ISIK[1] + nz * ISIK[2]);
      const nh = Math.max(0, nx * YARI[0] + ny * YARI[1] + nz * YARI[2]);
      const sicak = yumusak(40, 85, T[i]);
      const pur = yapis[i];
      const ks = (0.22 + 0.5 * sicak) * (1 - 0.8 * pur);
      const parla = 14 + 46 * sicak;
      const spek = ks * Math.pow(nh, parla) * 255;
      // çukur: kazınmış harflerin dibi ve kabarmanın eteği az ışık alır
      const lap = (h[i + 1] + h[i - 1] + h[i + N] + h[i - N] - 4 * hi) / (H * H);
      const ao = 1 - Math.min(0.3, Math.max(0, lap) * 0.012);
      const kal = 1 - Math.exp(-hi * 1.4);
      let r = br * (1.25 - 0.4 * kal), g = bg * (1.35 - 0.5 * kal), b = bb * (1.35 - 0.5 * kal);
      if (isiHaritasi) {
        const c = isiRenk(T[i]);
        r = c[0]; g = c[1]; b = c[2];
      }
      const l = (0.38 + 0.82 * dif) * ao;
      r = r * l + spek; g = g * l + spek * 0.92; b = b * l + spek * 0.85;
      // is: alevden kalan kara lekeler
      const isl = is[i];
      if (isl > 0.01) {
        const leke = isl * (0.55 + 0.45 * ag[(i * 7) % (N * N)]);
        const k = Math.min(0.85, leke * 1.6);
        r += (22 - r) * k; g += (16 - g) * k; b += (14 - b) * k;
      }
      // çatlak
      const ct = catlak[i];
      if (ct > 0.02) {
        const k = Math.min(0.85, ct * yumusak(0.25, 0.75, ag[i]) * 1.5);
        r *= 1 - k; g *= 1 - k * 0.9; b *= 1 - k * 0.9;
      }
      // yapışıp kopmuş yüzey: açık renkli, tozlu lifler
      if (pur > 0.05) {
        const tane = ((i * 2654435761) >>> 0) / 4294967296;
        const k = pur * (0.25 + 0.35 * tane);
        r += (br * 1.4 + 30 - r) * k; g += (bg * 1.4 + 20 - g) * k; b += (bb * 1.4 + 20 - b) * k;
      }
      // ince kenar yarı saydam: kâğıt rengine karışır
      const a = yumusak(0.02, 0.13, hi);
      const j = i - golgeKay;
      const sh = j >= 0 ? yumusak(0.08, 1.4, h[j]) * 0.32 : 0;
      const A = a + sh * (1 - a);
      d[o] = (r * a + 30 * sh * (1 - a)) / A;
      d[o + 1] = (g * a + 18 * sh * (1 - a)) / A;
      d[o + 2] = (b * a + 8 * sh * (1 - a)) / A;
      d[o + 3] = A * 255;
    }
  }
}

// ——— Mühür üstten ———

/** Basarken mühürün üstten görünüşü: pirinç bilezik ve ceviz sap. `yukseklik` mm: yükseldikçe gölge uzaklaşır. */
export function muhurUstten(g, x, y, px, yukseklik, saydam = 1) {
  const r = R * px;
  g.save();
  g.globalAlpha = saydam;
  const kay = (1.2 + yukseklik * 1.6) * px;
  const gol = g.createRadialGradient(x + kay, y + kay, r * 0.6, x + kay, y + kay, r * 1.35);
  gol.addColorStop(0, 'rgba(25,15,5,0.42)');
  gol.addColorStop(1, 'rgba(25,15,5,0)');
  g.fillStyle = gol;
  g.beginPath(); g.arc(x + kay, y + kay, r * 1.35, 0, Math.PI * 2); g.fill();
  // pirinç bilezik
  const p = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  p.addColorStop(0, '#f6dc96'); p.addColorStop(0.55, '#c49a45'); p.addColorStop(1, '#6e4f1c');
  g.fillStyle = p;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(60,40,10,0.7)';
  g.lineWidth = Math.max(1, 0.25 * px);
  g.stroke();
  // tırtıl
  g.strokeStyle = 'rgba(70,45,10,0.35)';
  g.lineWidth = Math.max(0.7, 0.15 * px);
  for (let k = 0; k < 60; k++) {
    const t = (k / 60) * Math.PI * 2;
    g.beginPath();
    g.moveTo(x + Math.cos(t) * r * 0.9, y + Math.sin(t) * r * 0.9);
    g.lineTo(x + Math.cos(t) * r * 0.99, y + Math.sin(t) * r * 0.99);
    g.stroke();
  }
  // ceviz sap
  const rs = r * 0.62;
  const w = g.createRadialGradient(x - rs * 0.35, y - rs * 0.4, rs * 0.1, x, y, rs);
  w.addColorStop(0, '#a26a3c'); w.addColorStop(0.6, '#5d3418'); w.addColorStop(1, '#2c160a');
  g.fillStyle = w;
  g.beginPath(); g.arc(x, y, rs, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,220,170,0.08)';
  g.lineWidth = Math.max(0.6, 0.1 * px);
  for (let k = 1; k < 6; k++) { g.beginPath(); g.arc(x + rs * 0.08, y + rs * 0.05, rs * k * 0.16, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = 'rgba(255,240,210,0.22)';
  g.beginPath(); g.ellipse(x - rs * 0.35, y - rs * 0.42, rs * 0.32, rs * 0.16, -0.7, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** Mum çubuğu ve alev. `isi` 0..1: alev çubuğun ucunu ısıtıyor; `alev`: çubuk tutuştu. */
export function cubukCiz(g, x, y, px, isi, alev, zaman, renk) {
  g.save();
  const aci = -0.75;
  const ux = Math.cos(aci), uy = Math.sin(aci);
  const boy = 26 * px, en = 2.6 * px;
  const uc = [x + ux * 7 * px, y + uy * 7 * px];
  g.translate(uc[0], uc[1]);
  g.rotate(aci);
  // gölge
  g.fillStyle = 'rgba(20,10,0,0.18)';
  g.fillRect(3 * px, -en / 2 + 4 * px, boy, en);
  const gr = g.createLinearGradient(0, -en / 2, 0, en / 2);
  const [r, gg, b] = renk;
  gr.addColorStop(0, `rgb(${Math.min(255, r * 1.5)},${gg * 1.5 + 20},${b * 1.5 + 20})`);
  gr.addColorStop(0.5, `rgb(${r},${gg},${b})`);
  gr.addColorStop(1, `rgb(${r * 0.55},${gg * 0.55},${b * 0.55})`);
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, -en / 2 * (0.6 + 0.4 * (1 - isi)));
  g.lineTo(boy, -en / 2);
  g.lineTo(boy, en / 2);
  g.lineTo(0, en / 2 * (0.6 + 0.4 * (1 - isi)));
  g.quadraticCurveTo(-en * 0.45 * (1 + isi), 0, 0, -en / 2 * (0.6 + 0.4 * (1 - isi)));
  g.fill();
  if (isi > 0.05 || alev) {
    const t = zaman * 9;
    const fl = (alev ? 2.2 : 1) * (0.75 + 0.25 * isi) * (1 + 0.08 * Math.sin(t) + 0.05 * Math.sin(t * 2.3));
    g.rotate(-aci);
    const f = g.createRadialGradient(0, -2 * px * fl, 0.2 * px, 0, -2 * px * fl, 4.5 * px * fl);
    f.addColorStop(0, 'rgba(255,250,220,0.95)');
    f.addColorStop(0.3, alev ? 'rgba(255,170,40,0.85)' : 'rgba(120,160,255,0.55)');
    f.addColorStop(0.65, alev ? 'rgba(230,80,10,0.45)' : 'rgba(255,190,80,0.35)');
    f.addColorStop(1, 'rgba(255,120,0,0)');
    g.fillStyle = f;
    g.beginPath();
    g.ellipse(0, -2.4 * px * fl, 2.2 * px * fl, 5 * px * fl, Math.sin(t * 0.7) * 0.08, 0, Math.PI * 2);
    g.fill();
    if (alev) {
      g.fillStyle = 'rgba(30,20,15,0.25)';
      g.beginPath();
      g.ellipse(Math.sin(t) * px, -9 * px * fl, 1.4 * px, 3 * px, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

// ——— Desen ———

export const CERCEVELER = { halka: 'Boncuklu halka', sekizgen: 'Sekizgen', defne: 'Defne dalı', yalin: 'Yalın' };
export const DUZENLER = { klasik: 'Klasik (soyadı ortada)', bagli: 'Bağlı (iç içe)', yan: 'Yan yana' };

const YAZI = 'Georgia, "Times New Roman", "DejaVu Serif", "Liberation Serif", serif';

/**
 * Baş harflerden mühür deseni: S × S piksel (her piksel `mmPx` mm), 1 = kazınacak. Desen izin okunduğu yöndedir;
 * mühür yüzüne aynası kazınır.
 */
export function desenMaske({ harfler, duzen, cerceve, kenar }, S = 260) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  const mmPx = (2 * R) / S;
  const m = S / 2;
  const k = S / 260; // çizimler 260 px'e göre
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  g.lineJoin = 'round';
  let ic = 98 * k; // harflere kalan yarıçap
  const yazi = (kenar || '').trim();

  const halkaCiz = (r, w) => { g.lineWidth = w * k; g.beginPath(); g.arc(m, m, r * k, 0, Math.PI * 2); g.stroke(); };
  const cokgen = (r, w, n = 8, don = Math.PI / 8) => {
    g.lineWidth = w * k;
    g.beginPath();
    for (let i = 0; i <= n; i++) { const t = don + (i / n) * Math.PI * 2; g[i ? 'lineTo' : 'moveTo'](m + Math.cos(t) * r * k, m + Math.sin(t) * r * k); }
    g.closePath(); g.stroke();
  };
  const cemberYazi = (metin, r, boy) => {
    g.save();
    g.font = `bold ${boy * k}px ${YAZI}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const harf = [...metin.toLocaleUpperCase('tr')];
    const genis = harf.map((h) => g.measureText(h).width + 2.2 * k);
    const top = genis.reduce((a, b) => a + b, 0);
    const yay = top / (r * k);
    let t = -Math.PI / 2 - yay / 2;
    for (let i = 0; i < harf.length; i++) {
      const a = t + genis[i] / 2 / (r * k);
      g.save();
      g.translate(m + Math.cos(a) * r * k, m + Math.sin(a) * r * k);
      g.rotate(a + Math.PI / 2);
      g.fillText(harf[i], 0, 0);
      g.restore();
      t += genis[i] / (r * k);
    }
    // yazının bittiği yerden alta kadar boncuk
    const bas = -Math.PI / 2 + yay / 2 + 0.12, son = 1.5 * Math.PI - yay / 2 - 0.12;
    const adet = Math.max(0, Math.floor(((son - bas) * r) / 11));
    for (let i = 0; i <= adet; i++) {
      const a = bas + ((son - bas) * i) / Math.max(1, adet);
      g.beginPath(); g.arc(m + Math.cos(a) * r * k, m + Math.sin(a) * r * k, 2.6 * k, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  };

  if (cerceve === 'halka') {
    halkaCiz(121, 7);
    if (yazi) { cemberYazi(yazi, 105, 21); halkaCiz(90, 3); ic = 82 * k; }
    else {
      for (let i = 0; i < 44; i++) { const t = (i / 44) * Math.PI * 2; g.beginPath(); g.arc(m + Math.cos(t) * 108 * k, m + Math.sin(t) * 108 * k, 3.4 * k, 0, Math.PI * 2); g.fill(); }
      ic = 96 * k;
    }
  } else if (cerceve === 'sekizgen') {
    cokgen(124, 7);
    cokgen(110, 3);
    for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + (i / 8) * Math.PI * 2; g.beginPath(); g.arc(m + Math.cos(t) * 117 * k, m + Math.sin(t) * 117 * k, 3 * k, 0, Math.PI * 2); g.fill(); }
    if (yazi) { cemberYazi(yazi, 89, 18); ic = 72 * k; } else ic = 98 * k;
  } else if (cerceve === 'defne') {
    halkaCiz(122, 5);
    const dal = (yon) => {
      g.lineWidth = 3 * k;
      g.beginPath();
      g.arc(m, m, 104 * k, yon > 0 ? Math.PI * 0.62 : Math.PI * 0.38, yon > 0 ? Math.PI * 1.42 : -Math.PI * 0.42, yon < 0);
      g.stroke();
      for (let i = 0; i < 9; i++) {
        const t = yon > 0 ? Math.PI * (0.66 + i * 0.085) : Math.PI * (0.34 - i * 0.085);
        for (const s of [-1, 1]) {
          g.save();
          g.translate(m + Math.cos(t) * (104 + s * 7) * k, m + Math.sin(t) * (104 + s * 7) * k);
          g.rotate(t + Math.PI / 2 + yon * s * 0.55 + (yon > 0 ? 0 : Math.PI));
          g.beginPath(); g.ellipse(0, 0, 9 * k, 3.6 * k, 0, 0, Math.PI * 2); g.fill();
          g.restore();
        }
      }
    };
    dal(1); dal(-1);
    // alt fiyonk
    g.beginPath(); g.ellipse(m - 7 * k, m + 106 * k, 7 * k, 4 * k, 0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(m + 7 * k, m + 106 * k, 7 * k, 4 * k, -0.4, 0, Math.PI * 2); g.fill();
    if (yazi) { g.save(); g.font = `bold ${21 * k}px ${YAZI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(yazi.toLocaleUpperCase('tr').slice(0, 8), m, m - 103 * k); g.restore(); }
    ic = 86 * k;
  } else {
    halkaCiz(122, 4);
    if (yazi) { cemberYazi(yazi, 107, 21); ic = 90 * k; } else ic = 104 * k;
  }

  // harfler
  const harf = [...(harfler || '').toLocaleUpperCase('tr')].filter((h) => /\p{L}/u.test(h)).slice(0, 3);
  if (harf.length) {
    let sira, boylar;
    if (duzen === 'klasik' && harf.length === 3) { sira = [harf[0], harf[2], harf[1]]; boylar = [0.62, 1, 0.62]; }
    else if (duzen === 'yan') { sira = harf; boylar = harf.map(() => 1); }
    else { sira = harf; boylar = harf.map(() => 1); }
    const italik = duzen === 'bagli';
    const ust = duzen === 'yan' ? 0 : duzen === 'bagli' ? -0.42 : -0.16; // üst üste binme (boyun kesri)
    const ayrac = duzen === 'yan' && harf.length > 1;
    const yaz = (boy) => `${italik ? 'italic ' : ''}bold ${boy}px ${YAZI}`;
    // önce 100 px için ölç, sonra sığdır
    let gen = 0;
    const olc = sira.map((h, i) => { g.font = yaz(100 * boylar[i]); const w = g.measureText(h).width; return w; });
    gen = olc.reduce((a, w, i) => a + w + (i ? (ust * 100 * Math.min(boylar[i], boylar[i - 1])) + (ayrac ? 22 : 0) : 0), 0);
    const yuk = 72 * Math.max(...boylar);
    const olcek = Math.min((ic * 1.62) / gen, (ic * 1.2) / yuk, 1.6 * k);
    let x = m - (gen * olcek) / 2;
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    const taban = m + (yuk * olcek) / 2;
    for (let i = 0; i < sira.length; i++) {
      if (i) x += (ust * 100 * Math.min(boylar[i], boylar[i - 1]) + (ayrac ? 22 : 0)) * olcek;
      if (ayrac && i) { g.beginPath(); g.arc(x - 11 * olcek, taban - 6 * olcek, 4.5 * olcek, 0, Math.PI * 2); g.fill(); }
      const boy = 100 * boylar[i] * olcek;
      g.font = yaz(boy);
      // küçük harfler ortaya hizalanır
      const dy = boylar[i] < 1 ? -(1 - boylar[i]) * 36 * olcek : 0;
      if (ust < 0 && i) {
        // iç içe geçen harflerin arasında ince bir boşluk: biri ötekinin üstünden geçer
        g.save();
        g.strokeStyle = '#000';
        g.lineWidth = 6 * k;
        g.strokeText(sira[i], x, taban + dy);
        g.restore();
      }
      g.fillText(sira[i], x, taban + dy);
      x += olc[i] * olcek;
    }
  }
  const veri = g.getImageData(0, 0, S, S).data;
  const maske = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) maske[i] = veri[i * 4] / 255;
  return { maske, S, mmPx };
}

/** Pirinç mühür yüzü (aynalı) ya da ideal iz (mumda), önizleme için. */
export function yuzCiz(g, derinlik, S, tur, renk) {
  const img = g.createImageData(S, S);
  const d = img.data;
  const mmPx = (2 * R) / S;
  const iz = tur === 'iz';
  for (let y = 1; y < S - 1; y++) {
    for (let x = 1; x < S - 1; x++) {
      const kx = iz ? x : S - 1 - x; // mühür yüzü izin aynası
      const i = y * S + kx;
      const v = derinlik[i];
      const o = (y * S + x) * 4;
      if (v < 0) { d[o + 3] = 0; continue; }
      const s = iz ? 1 : -1; // izde kabartma, mühürde oyuk
      const gx = s * (derinlik[i + (iz ? 1 : -1)] - derinlik[i - (iz ? 1 : -1)]) / (2 * mmPx);
      const gy = s * (derinlik[i + S] - derinlik[i - S]) / (2 * mmPx);
      const ax = Math.max(-3, Math.min(3, gx)), ay = Math.max(-3, Math.min(3, gy));
      const nl = 1 / Math.sqrt(ax * ax + ay * ay + 1);
      const dif = Math.max(0, (-ax * ISIK[0] - ay * ISIK[1] + ISIK[2]) * nl);
      const nh = Math.max(0, (-ax * YARI[0] - ay * YARI[1] + YARI[2]) * nl);
      const r = Math.hypot(x - S / 2, y - S / 2) / (S / 2);
      const kenar = yumusak(0.985, 0.94, r);
      let c;
      if (iz) {
        const l = 0.4 + 0.8 * dif;
        const sp = 0.3 * Math.pow(nh, 24) * 255;
        c = [renk[0] * 1.1 * l + sp, renk[1] * 1.2 * l + sp * 0.9, renk[2] * 1.2 * l + sp * 0.85];
      } else {
        const oy = Math.min(1, v / DMAX);
        const l = (0.45 + 0.75 * dif) * (1 - 0.35 * oy);
        const sp = 0.55 * Math.pow(nh, 30) * 255 * (1 - 0.6 * oy);
        c = [205 * l + sp, 165 * l + sp * 0.9, 85 * l + sp * 0.6];
      }
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255 * kenar;
    }
  }
  g.putImageData(img, 0, 0);
}

export { ORTAM };
