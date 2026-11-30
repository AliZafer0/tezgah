// Zeugma Mozaiği · algoritma (DOM'suz). Girdi: {w, h, data} (RGBA). Çıktı: taşlar [{x, y, a, s, r, g, b}].
// 1) Parlaklıktan Sobel türevleri; yapı tensörü bulanıklaştırılıp kenar teğeti (θ) bulunur.
// 2) Tohumlar ızgaraya yakın, titreşimli dağıtılır; Lloyd adımlarıyla (merkezi Voronoi) eşit aralığa gevşer.
//    Uzaklık kenar yönünde sıkıştırılır: taşlar konturlar boyunca sıra olur (opus vermiculatum).
// 3) Her taşın rengi kendi hücresinin ortalamasıdır; isteğe bağlı doğal taş paletine yuvarlanır.

export const STONES = [
  [236, 226, 204], [214, 190, 150], [196, 152, 96], [168, 104, 62], [140, 64, 44], [96, 44, 34],
  [60, 52, 50], [28, 26, 28], [120, 128, 122], [86, 104, 112], [64, 86, 100], [112, 124, 84],
  [176, 170, 150], [226, 200, 112], [190, 120, 110], [150, 150, 160],
];
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

function blur(src, w, h, rad) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -rad; x <= rad; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / (2 * rad + 1);
      acc += src[y * w + Math.min(w - 1, x + rad + 1)] - src[y * w + Math.max(0, x - rad)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -rad; y <= rad; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / (2 * rad + 1);
      acc += tmp[Math.min(h - 1, y + rad + 1) * w + x] - tmp[Math.max(0, y - rad) * w + x];
    }
  }
  return out;
}

// Kenar teğeti alanı: her piksel için açı ve kenar gücü.
export function orientation(img, rad = 4) {
  const { w, h, data } = img;
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = lum(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const xx = new Float32Array(w * h), yy = new Float32Array(w * h), xy = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = L[i - w + 1] + 2 * L[i + 1] + L[i + w + 1] - L[i - w - 1] - 2 * L[i - 1] - L[i + w - 1];
      const gy = L[i + w - 1] + 2 * L[i + w] + L[i + w + 1] - L[i - w - 1] - 2 * L[i - w] - L[i - w + 1];
      xx[i] = gx * gx;
      yy[i] = gy * gy;
      xy[i] = gx * gy;
    }
  const a = blur(xx, w, h, rad), b = blur(yy, w, h, rad), c = blur(xy, w, h, rad);
  const ang = new Float32Array(w * h), str = new Float32Array(w * h);
  let max = 1e-6;
  for (let i = 0; i < w * h; i++) {
    // tensörün baskın özvektörü gradyan yönü; teğet ona dik
    ang[i] = 0.5 * Math.atan2(2 * c[i], a[i] - b[i]) + Math.PI / 2;
    str[i] = Math.sqrt((a[i] - b[i]) ** 2 + 4 * c[i] * c[i]);
    if (str[i] > max) max = str[i];
  }
  for (let i = 0; i < w * h; i++) str[i] /= max;
  return { ang, str };
}

export function seeds(w, h, size, rnd) {
  const pts = [];
  for (let y = size / 2; y < h; y += size * 0.92)
    for (let x = size / 2 + ((y / size) % 2 ? size * 0.45 : 0); x < w; x += size * 0.92) pts.push([x + (rnd() - 0.5) * size * 0.5, y + (rnd() - 0.5) * size * 0.5]);
  return pts;
}

// Lloyd adımları: komşu ızgara kovalarıyla en yakın tohum; kenar yönünde uzaklık sıkıştırılır.
export function relax(img, field, pts, size, iters, aniso = 0.55) {
  const { w, h } = img;
  const cell = size;
  const gw = Math.ceil(w / cell) + 1, gh = Math.ceil(h / cell) + 1;
  let owner = new Int32Array(w * h);
  for (let it = 0; it <= iters; it++) {
    const buckets = Array.from({ length: gw * gh }, () => []);
    pts.forEach(([x, y], i) => {
      const bx = Math.min(gw - 1, Math.max(0, Math.floor(x / cell))), by = Math.min(gh - 1, Math.max(0, Math.floor(y / cell)));
      buckets[by * gw + bx].push(i);
    });
    const sx = new Float64Array(pts.length), sy = new Float64Array(pts.length), n = new Float64Array(pts.length);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const bx = Math.floor(x / cell), by = Math.floor(y / cell);
        let best = -1, bd = Infinity;
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++) {
            const b = (by + j) * gw + bx + k;
            if (by + j < 0 || bx + k < 0 || by + j >= gh || bx + k >= gw) continue;
            for (const i of buckets[b]) {
              const [px, py] = pts[i];
              const dx = x - px, dy = y - py;
              // tohumun bulunduğu yerin teğetine göre: teğet boyunca uzaklık kısalır
              const pi = Math.min(w - 1, Math.max(0, px | 0)) + Math.min(h - 1, Math.max(0, py | 0)) * w;
              const t = field.ang[pi], s = field.str[pi];
              const ct = Math.cos(t), st = Math.sin(t);
              const along = dx * ct + dy * st, across = -dx * st + dy * ct;
              const k2 = 1 - aniso * Math.min(1, s * 3);
              const d = along * along * k2 + across * across;
              if (d < bd) ((bd = d), (best = i));
            }
          }
        owner[y * w + x] = best;
        if (best >= 0 && it < iters) {
          sx[best] += x;
          sy[best] += y;
          n[best]++;
        }
      }
    if (it < iters) for (let i = 0; i < pts.length; i++) if (n[i]) pts[i] = [sx[i] / n[i], sy[i] / n[i]];
  }
  return owner;
}

export function nearestStone(r, g, b) {
  let best = STONES[0], bd = Infinity;
  for (const s of STONES) {
    const d = 2 * (r - s[0]) ** 2 + 4 * (g - s[1]) ** 2 + 3 * (b - s[2]) ** 2;
    if (d < bd) ((bd = d), (best = s));
  }
  return best;
}

export function tesserae(img, { size = 12, iters = 4, palette = true, seed = 1 } = {}) {
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const field = orientation(img, Math.max(2, Math.round(size / 3)));
  const pts = seeds(img.w, img.h, size, rnd);
  const owner = relax(img, field, pts, size, iters);
  const { w, data } = img;
  const acc = new Float64Array(pts.length * 4);
  for (let i = 0; i < owner.length; i++) {
    const o = owner[i];
    if (o < 0) continue;
    acc[o * 4] += data[i * 4];
    acc[o * 4 + 1] += data[i * 4 + 1];
    acc[o * 4 + 2] += data[i * 4 + 2];
    acc[o * 4 + 3]++;
  }
  return pts.map(([x, y], i) => {
    const n = acc[i * 4 + 3] || 1;
    let r = acc[i * 4] / n, g = acc[i * 4 + 1] / n, b = acc[i * 4 + 2] / n;
    if (palette) [r, g, b] = nearestStone(r, g, b);
    // taşlar birebir aynı olmaz: hafif renk ve boyut oynaması
    const v = (rnd() - 0.5) * 18;
    const pi = Math.min(w - 1, Math.max(0, x | 0)) + Math.min(img.h - 1, Math.max(0, y | 0)) * w;
    return { x, y, a: field.ang[pi] + (rnd() - 0.5) * 0.18, e: field.str[pi], s: size * (0.8 + rnd() * 0.12), r: r + v, g: g + v, b: b + v };
  });
}
