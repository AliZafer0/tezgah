// Hurufat: kâğıt ve baskı. DOM'a yalnız tuval üretmek için dokunur.
// Bir harfin kâğıda geçişi; harfteki mürekkep, baskı basıncı ve tohumlu gürültüden doğar.
// Kâğıt önce harfin altında çöker (kabartma gölgesi), sonra mürekkep "multiply" ile geçer.

import { harfCiz } from './kasa.js';

export const MUREKKEPLER = {
  siyah: { ad: 'Is siyahı', hex: '#211d1a' },
  al: { ad: 'Al', hex: '#b8322a' },
  lacivert: { ad: 'Lacivert', hex: '#233a6b' },
  yesil: { ad: 'Zümrüt', hex: '#1f5a46' },
};

export const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));
const yumusak = (a, b, x) => { const t = sinirla((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Tamsayı karması → [0,1). */
export function karma(x, y, s) {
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

/** Tohumlu üreteç (mulberry32). */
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

function tuval(w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w));
  cv.height = Math.max(1, Math.ceil(h));
  return cv;
}

/** Pamuklu baskı kâğıdı: krem zemin, bulut gibi dalgalanma, kısa lifler ve hafif kararan kenarlar. */
export function kagitCiz(w, h, tohum = 7) {
  const cv = tuval(w, h);
  const g = cv.getContext('2d');
  const img = g.createImageData(cv.width, cv.height), d = img.data;
  const olc = 900 / Math.max(w, h);
  for (let y = 0; y < cv.height; y++) {
    for (let x = 0; x < cv.width; x++) {
      const u = x * olc, v = y * olc;
      const bulut = fbm(u * 0.012, v * 0.012, tohum, 4);
      const ince = karma(x, y, tohum + 3);
      const kx = Math.min(x, cv.width - 1 - x) / cv.width, ky = Math.min(y, cv.height - 1 - y) / cv.height;
      const kenar = 1 - yumusak(0, 0.06, Math.min(kx, ky)) * 1;
      const t = (bulut - 0.5) * 10 + (ince - 0.5) * 5 - kenar * 9;
      const o = (y * cv.width + x) * 4;
      d[o] = 243 + t; d[o + 1] = 235 + t; d[o + 2] = 218 + t * 1.1; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // Lifler
  const r = rastgele(tohum + 11);
  g.lineCap = 'round';
  for (let i = 0; i < (w * h) / 900; i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI, l = 3 + r() * 9;
    g.strokeStyle = r() < 0.5 ? 'rgba(120,96,60,0.10)' : 'rgba(255,255,255,0.25)';
    g.lineWidth = 0.6 + r() * 0.5;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 3, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 3, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return cv;
}

/**
 * Bir harfin kâğıttaki izi için maske. Döner: {cv, ox, oy} — cv'nin (ox, oy) noktası harfin sol taban noktası.
 */
function harfMaskesi(ch, aile, em) {
  const pay = Math.ceil(em * 0.35) + 4;
  const cv = tuval(em * 1.6 + pay * 2, em * 1.45 + pay * 2);
  const g = cv.getContext('2d');
  const ox = pay, oy = pay + em * 1.05;
  g.fillStyle = '#000';
  harfCiz(g, ch, aile, em, ox, oy);
  return { cv, ox, oy };
}

/**
 * Bir harfi kâğıda basar.
 * g: kâğıt bağlamı; (x, taban): harfin kâğıttaki sol taban noktası (piksel); em: piksel cinsinden punto.
 * murekkep: harfteki mürekkep (0 kuru, 1 dolu, 1'in üstü fazla); basinc: 0–1; tohum: tamsayı.
 */
export function harfBas(g, { ch, aile, em, x, taban, murekkep, basinc, renk, tohum }) {
  const { cv: m, ox, oy } = harfMaskesi(ch, aile, em);
  const w = m.width, h = m.height, sol = x - ox, ust = taban - oy;
  const birim = em / 60;   // gürültü ve gölgeler punto ile ölçeklensin

  // 1) Kabartma: kâğıt harfin altında çöker. Işık sol üstten gelir: çukurun çevresinde,
  //    sol üstte ince bir gölge, sağ altta kabaran kâğıdın parlaklığı görünür.
  const derin = basinc * basinc;
  if (derin > 0.02) {
    const d = Math.max(0.7, 1.1 * birim * (0.35 + basinc));
    g.save();
    g.filter = `blur(${(0.7 * birim).toFixed(2)}px)`;
    g.globalAlpha = 0.5 * derin;
    g.drawImage(tintli(m, '#fffaf0'), sol + d, ust + d);
    g.globalAlpha = 0.42 * derin;
    g.drawImage(tintli(m, '#5a4428'), sol - d * 0.7, ust - d * 0.7);
    g.filter = 'none';
    // Çukurun içi (mürekkep tutmayan yerlerde görünür)
    const k = tuval(w, h), kg = k.getContext('2d');
    kg.drawImage(m, 0, 0);
    kg.globalCompositeOperation = 'source-in';
    kg.fillStyle = `rgba(150,120,80,${0.12 * derin})`;
    kg.fillRect(0, 0, w, h);
    kg.globalCompositeOperation = 'destination-out';
    kg.filter = `blur(${(0.6 * birim).toFixed(2)}px)`;
    kg.drawImage(m, d * 0.9, d * 0.9);
    g.globalAlpha = 1;
    g.drawImage(k, sol, ust);
    g.restore();
  }
  if (murekkep <= 0.02) return;

  // 2) Mürekkep. Kenarda biriken mürekkep için bulanık maske: kenara yakın piksellerde fark büyük.
  const bul = tuval(w, h), bg = bul.getContext('2d');
  bg.filter = `blur(${(1.8 * birim).toFixed(2)}px)`;
  bg.drawImage(m, 0, 0);
  const alfa = m.getContext('2d').getImageData(0, 0, w, h).data;
  const yumAlfa = bg.getImageData(0, 0, w, h).data;

  const cikti = tuval(w, h), cg = cikti.getContext('2d');
  const img = cg.createImageData(w, h), d = img.data;
  const [r, gr, b] = hexRgb(renk);
  const ink = sinirla(murekkep, 0, 1.6);
  const esik = 0.02 + Math.min(ink, 1.15) * 0.66 + basinc * 0.16;     // bunun altında kalan gürültü boyanır
  const ezilme = (0.3 + basinc * 0.6) * (0.6 + Math.min(ink, 1.3) * 0.4);
  const yogun = 0.62 + Math.min(ink, 1) * 0.22;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, a = alfa[i * 4 + 3];
      if (a < 4) continue;
      const kenar = sinirla(a / 255 - yumAlfa[i * 4 + 3] / 255, 0, 1);
      const u = (sol + x) / birim, v = (ust + y) / birim;
      // İki ölçekte gürültü: kâğıdın lifli dokusu (ince) ve mürekkep filminin dalgası (iri)
      const n = fbm(u * 0.16, v * 0.16, tohum) * 0.55 + fbm(u * 0.6, v * 0.6, tohum + 7, 2) * 0.25 + karma(x, y, tohum + 3) * 0.2;
      const k = yumusak(n - 0.07, n + 0.07, esik + kenar * ezilme);
      const ton = 0.86 + fbm(u * 0.05, v * 0.05, tohum + 13, 2) * 0.28;   // mürekkep her yerde aynı koyulukta değil
      const o = i * 4;
      d[o] = r; d[o + 1] = gr; d[o + 2] = b;
      d[o + 3] = Math.min(255, a * k * (yogun * ton + kenar * 0.35));
    }
  }
  cg.putImageData(img, 0, 0);

  g.save();
  g.globalCompositeOperation = 'multiply';
  if (ink > 1.05) {
    // Fazla mürekkep: harf kalınlaşır, iç boşluklar dolmaya başlar.
    g.globalAlpha = sinirla((ink - 1.05) * 1.1, 0, 0.55);
    g.filter = `blur(${(0.9 * birim).toFixed(2)}px)`;
    const tas = tintli(m, renk);
    const s = (ink - 1) * 1.4 * birim;
    for (const [dx, dy] of [[s, 0], [-s, 0], [0, s], [0, -s]]) g.drawImage(tas, sol + dx, ust + dy);
    g.filter = 'none';
    g.globalAlpha = 1;
  }
  g.drawImage(cikti, sol, ust);
  g.restore();
}

/** Kabartma iz, mürekkepsiz (kör baskı). */
export function korBaski(g, opt) {
  harfBas(g, { ...opt, murekkep: 0 });
}

function tintli(m, renk) {
  const t = tuval(m.width, m.height), g = t.getContext('2d');
  g.drawImage(m, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = renk;
  g.fillRect(0, 0, m.width, m.height);
  return t;
}
