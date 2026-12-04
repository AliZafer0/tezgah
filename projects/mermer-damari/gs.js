// Mermer Damarı: Gray–Scott tepkime–yayınım modelinin DOM'suz parçaları.
// İki madde: A (besin, ızgarayı doldurur) ve B (A'yı tüketerek çoğalır). Her adımda
//   A' = A + Da·∇²A − A·B² + F·(1 − A)
//   B' = B + Db·∇²B + A·B² − (k + F)·B
// F dışarıdan beslenen A'nın hızı, k B'nin tükenme hızı. (F, k) çiftindeki küçük farklar
// labirent damarlardan benek ve mercan dallarına kadar bambaşka desenler doğurur (Pearson, 1993).

/** Yayınım katsayıları: Pearson'ın Du = 2·10⁻⁵, 2,5 birimlik 256 hücrelik ızgarasının hücre başına karşılığı */
export const DA = 0.2097, DB = 0.105;

/**
 * Hazır desenler. f, k: model; akis: yayınımın akış yönünde gerilme oranı (0–100); yon: akışın ana açısı (derece);
 * renk: [taş açık, taş koyu, damar], kip: 'bant' (B'nin kıyısı ince bir damar) ya da 'dolgu' (B'nin kendisi boyanır).
 */
export const DESENLER = {
  beyaz:  { ad: 'Beyaz mermer', f: 0.0220, k: 0.0510, akis: 100, yon: 28, kip: 'bant', renk: ['#f3f0ea', '#d9d3c8', '#4f5258'] },
  yesil:  { ad: 'Yeşil mermer', f: 0.0240, k: 0.0530, akis: 90, yon: -35, kip: 'bant', renk: ['#24493a', '#0d241b', '#e4efe6'] },
  kaplan: { ad: 'Kaplan postu', f: 0.0300, k: 0.0590, akis: 85, yon: 90, kip: 'dolgu', renk: ['#e59a3c', '#b8611c', '#1b120b'] },
  mercan: { ad: 'Mercan', f: 0.0545, k: 0.0620, akis: 0, yon: 0, kip: 'dolgu', renk: ['#0f4a60', '#062433', '#f37a62'] },
  benek:  { ad: 'Benek', f: 0.0367, k: 0.0649, akis: 0, yon: 0, kip: 'dolgu', renk: ['#e2c487', '#b98d4f', '#2a1b10'] },
};

/** Tohumlu sözde rastgele sayı (mulberry32) */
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

/**
 * Başlangıç durumu: her yerde A = 1, B = 0; tohumla saçılmış küçük B lekeleri ve (damarlı desenlerde) akış yönünde
 * birkaç ince çizgi. RGBA float dizisi döner (R = A, G = B).
 */
export function baslangic(w, h, tohum, desen = 'beyaz') {
  const r = rastgele(tohum);
  const d = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { d[i * 4] = 1; d[i * 4 + 3] = 1; }
  const koy = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4; d[i] = 0.5; d[i + 1] = 0.25 + r() * 0.05;
  };
  const leke = Math.round((w * h) / 2600) + 6;
  for (let n = 0; n < leke; n++) {
    const cx = r() * w, cy = r() * h, rr = 2 + r() * 4;
    for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x * x + y * y <= rr * rr) koy(cx + x, cy + y);
  }
  const D = DESENLER[desen] || DESENLER.beyaz;
  if (D.akis > 0) {
    const a = (D.yon * Math.PI) / 180, ux = Math.cos(a), uy = -Math.sin(a);
    const cizgi = 3 + Math.floor(r() * 3);
    for (let n = 0; n < cizgi; n++) {
      let x = r() * w, y = r() * h; const boy = (0.2 + r() * 0.3) * Math.max(w, h);
      for (let s = 0; s < boy; s++) { x += ux + (r() - 0.5) * 0.9; y += uy + (r() - 0.5) * 0.9; koy(x, y); koy(x + 1, y); koy(x, y + 1); }
    }
  }
  return d;
}

// Adres: #d=beyaz&f=0.0290&k=0.0570&a=70&y=28&t=1234
const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));
export function adresYaz(s) {
  return `#d=${s.desen}&f=${s.f.toFixed(4)}&k=${s.k.toFixed(4)}&a=${Math.round(s.akis)}&y=${Math.round(s.yon)}&t=${s.tohum >>> 0}`;
}
export function adresOku(hash, varsayilan) {
  const q = new URLSearchParams(String(hash).replace(/^#/, ''));
  const desen = DESENLER[q.get('d')] ? q.get('d') : varsayilan.desen;
  const D = DESENLER[desen];
  const sayi = (ad, yedek, a, b) => { const v = parseFloat(q.get(ad)); return Number.isFinite(v) ? sinirla(v, a, b) : yedek; };
  return {
    desen,
    f: sayi('f', D.f, 0.01, 0.08), k: sayi('k', D.k, 0.04, 0.07),
    akis: sayi('a', D.akis, 0, 100), yon: sayi('y', D.yon, -180, 180),
    tohum: (Number.parseInt(q.get('t'), 10) >>> 0) || varsayilan.tohum,
  };
}

/** Kararlılık: açık Euler adımı, en büyük yayınım katsayısıyla 1/4 sınırının altında kalmalı */
export function akisKatsayilari(akis) {
  const a = sinirla(akis, 0, 100) / 100;
  return [1 + 0.8 * a, 1 - 0.6 * a]; // akış yönünde, ona dik
}

/**
 * Akış alanı: her hücrede damarın uzayacağı yön (cos, sin). Ana açı + tohumlu, yavaş değişen gürültü;
 * böylece damarlar tek yöne cetvelle çekilmiş gibi değil, kıvrılarak akar. Bir kez hesaplanıp dokuya yüklenir.
 */
export function akisAlani(w, h, yonDerece, tohum) {
  const r = rastgele(tohum ^ 0x9e3779b9);
  const G = 16, izgara = new Float32Array((G + 1) * (G + 1)).map(() => r());
  const deger = (x, y) => {
    // x, y: 0..G aralığında; çift doğrusal + yumuşatma
    const i = Math.min(G - 1, Math.floor(x)), j = Math.min(G - 1, Math.floor(y));
    const fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const v = (a, b) => izgara[b * (G + 1) + a];
    return (v(i, j) * (1 - ux) + v(i + 1, j) * ux) * (1 - uy) + (v(i, j + 1) * (1 - ux) + v(i + 1, j + 1) * ux) * uy;
  };
  const olcek = Math.max(w, h) / 3; // ekranda ~3 geniş kıvrım
  const ana = (yonDerece * Math.PI) / 180;
  const d = new Float32Array(w * h * 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = (x / olcek) % G, gy = (y / olcek) % G;
    const n = deger(gx, gy) * 0.7 + deger((gx * 2.1 + 3) % G, (gy * 2.1 + 5) % G) * 0.3;
    // ekran y'si aşağı, doku y'si yukarı: açı saat yönünün tersine derece
    const a = ana + (n - 0.5) * 1.3;
    const i = (y * w + x) * 2; d[i] = Math.cos(a); d[i + 1] = Math.sin(a);
  }
  return d;
}

/**
 * Taşın zemini: iki katmanlı, kendini büken değer gürültüsü (bulut) ve damar gölgesi için ikinci bir gürültü.
 * Düşük frekanslı olduğu için ızgara çözünürlüğünde bir kez hesaplanır; R = bulut, G = damar tonu (0–255).
 */
export function tasZemini(w, h, tohum) {
  const r = rastgele(tohum ^ 0x51ed27);
  const G = 32, izgara = new Float32Array(G * G).map(() => r());
  const v = (a, b) => izgara[(((b % G) + G) % G) * G + (((a % G) + G) % G)];
  const g = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return (v(i, j) * (1 - ux) + v(i + 1, j) * ux) * (1 - uy) + (v(i, j + 1) * (1 - ux) + v(i + 1, j + 1) * ux) * uy;
  };
  const fbm = (x, y) => { let s = 0, a = 0.5; for (let o = 0; o < 4; o++) { s += a * g(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= 0.5; } return s; };
  const d = new Uint8Array(w * h * 2), olcek = 80;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const qx = x / olcek, qy = y / olcek;
    const bulut = fbm(qx + fbm(qx * 1.7, qy * 1.7) * 1.3, qy + fbm(qx * 1.7 + 5, qy * 1.7) * 1.3);
    const ton = fbm(qx * 3 + 4, qy * 3 + 4);
    const i = (y * w + x) * 2;
    d[i] = Math.max(0, Math.min(255, bulut * 255)); d[i + 1] = Math.max(0, Math.min(255, ton * 255));
  }
  return d;
}
