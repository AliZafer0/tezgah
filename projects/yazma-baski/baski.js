// Yazma Baskı: boyanın kumaşa geçişi. DOM'a yalnız tuval üretmek için dokunur.
// Bir baskı; kalıp maskesi, kalıptaki boya miktarı, vuruş gücü ve tohumlu gürültüden doğar.
// Aynı tohum aynı baskıyı verir: geri alma ve büyük boy indirme baştan çizerek çalışır.

export const RENKLER = {
  siyah: { ad: 'Mazı siyahı', hex: '#2b2521' },
  kirmizi: { ad: 'Kökboya', hex: '#a6392b' },
  civit: { ad: 'Çivit', hex: '#2e4677' },
  sari: { ad: 'Cehri', hex: '#c8952b' },
  yesil: { ad: 'Yeşil', hex: '#4c693b' },
  kahve: { ad: 'Ceviz', hex: '#6d4a31' },
};

export const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));
const yumusak = (a, b, x) => { const t = sinirla((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Tamsayı karması → [0,1). */
function karma(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function deger(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = karma(ix, iy, s), b = karma(ix + 1, iy, s), c = karma(ix, iy + 1, s), d = karma(ix + 1, iy + 1, s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
export function fbm(x, y, s, kat = 3) {
  let t = 0, g = 0.5, top = 0;
  for (let i = 0; i < kat; i++) { t += deger(x, y, s + i * 31) * g; top += g; x *= 2.03; y *= 2.03; g *= 0.5; }
  return t / top;
}

/** Basit tohumlu üreteç (mulberry32). */
export function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/**
 * Maskeden boyalı baskı tuvali üretir.
 * maske: maskeCiz çıktısı. olcek: mantıksal px başına piksel (gürültü çözünürlükten bağımsız olsun diye).
 * boya: kalıptaki boya (0 kuru … 1 dolu, 1'in üstü fazla boya). guc: vuruş gücü (0–1). tohum: tamsayı.
 */
export function murekkep(maske, renk, boya, guc, tohum, olcek) {
  const { w, h, alfa } = maske;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  const img = c.createImageData(w, h), d = img.data;
  const [r, g, b] = hexRgb(renk);
  // Kapsama eşiği: dolu kalıp ve güçlü vuruş neredeyse her yeri boyar, kuruyan kalıp benek benek basar.
  const kapsa = sinirla(boya, 0, 1.2) * 0.9 + guc * 0.32 - 0.22;
  const damarYon = karma(tohum, 1, 9) * 0.6 - 0.3;     // tahta damarının hafif eğimi
  for (let y = 0; y < h; y++) {
    const v = y / olcek;
    for (let x = 0; x < w; x++) {
      const i = y * w + x, a = alfa[i];
      if (!a) continue;
      const u = x / olcek;
      const n = fbm(u * 0.085, v * 0.085, tohum);                       // lekeli tutuş
      const dg = fbm(u * 0.015, (v + u * damarYon) * 0.35, 77, 2);        // kalıbın kendi damarı (her baskıda aynı)
      const damar = 0.5 + 0.5 * Math.sin((v + u * damarYon) * 1.1 + dg * 10);
      let k = yumusak(n - 0.16, n + 0.16, kapsa - damar * 0.1);
      if (karma(x, y, tohum + 5) > 0.985) k *= 0.35;                    // ufak boşluklar (kumaştaki toz)
      const o = i * 4;
      d[o] = r; d[o + 1] = g; d[o + 2] = b;
      d[o + 3] = a * k * 0.93;
    }
  }
  c.putImageData(img, 0, 0);
  return cv;
}

/** Tülbent: ağartılmamış pamuk, ince bez ayağı örgüsü, hafif dalgalanan ton ve kenarda teyel. */
export function kumasCiz(w, h, olcek, tohum) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  const img = c.createImageData(w, h), d = img.data;
  const ip = 2.6 * olcek;                                   // iplik aralığı (px)
  for (let y = 0; y < h; y++) {
    const v = y / olcek;
    const atkiKal = 0.85 + 0.3 * karma(Math.floor(y / ip), 3, tohum);   // atkı ipliklerinin kalınlık farkı
    for (let x = 0; x < w; x++) {
      const u = x / olcek;
      const cozguKal = 0.85 + 0.3 * karma(Math.floor(x / ip), 7, tohum);
      const fx = Math.abs(Math.sin((x / ip) * Math.PI)), fy = Math.abs(Math.sin((y / ip) * Math.PI));
      const ust = ((Math.floor(x / ip) + Math.floor(y / ip)) & 1) ? fx * cozguKal : fy * atkiKal;
      const ton = fbm(u * 0.006, v * 0.006, tohum + 3);
      const l = 0.9 + 0.1 * ust - (ton - 0.5) * 0.07;
      const o = (y * w + x) * 4;
      d[o] = 241 * l; d[o + 1] = 233 * l; d[o + 2] = 214 * l; d[o + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  // teyel: kenardan içeride kesik dikiş
  c.save();
  c.strokeStyle = 'rgba(120, 100, 80, 0.45)'; c.lineWidth = Math.max(1, 1.2 * olcek);
  c.setLineDash([7 * olcek, 5 * olcek]);
  const p = 11 * olcek;
  c.strokeRect(p, p, w - p * 2, h - p * 2);
  c.restore();
  return cv;
}
