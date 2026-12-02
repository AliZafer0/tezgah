// Minyatür sahnesi: kompozisyon kuralları (DOM'suz, saf işlevler).
// Minyatürde derinlik yukarı doğru okunur: sayfada yukarıdaki şey uzaktadır, öndekinin arkasında kalır, ama küçülmez.
// Batı perspektifinde ise uzaklaşan her şey ufuk çizgisine ve kaçış noktasına doğru küçülür. İkisi de burada aynı veriden çizilir.

/** Sayfa (viewBox) ve zemin ölçüleri. Zemin derinliği y: 0 = en uzak (üst), 100 = en yakın (alt). */
export const PAGE = { w: 600, h: 840, frame: 40 };
export const GROUND = { top: 300, bottom: 760, left: 70, right: 530 };
export const HORIZON = 300; // perspektif kipinde ufuk çizgisi (zeminin üst kenarı)

/** Öğe türleri: kod (adreste tek harf), ad, taban ölçüsü (S = 1'de, sayfa birimi). Hepsi alt ortadan (ayak) tutturulur. */
export const TYPES = {
  k: { ad: 'Köşk', w: 150, h: 170 },
  c: { ad: 'Çadır', w: 110, h: 96 },
  s: { ad: 'Servi', w: 30, h: 132 },
  a: { ad: 'Çiçekli ağaç', w: 84, h: 112 },
  h: { ad: 'Havuz', w: 124, h: 48 },
  f: { ad: 'Figür', w: 26, h: 64 },
};
export const MAX_ITEMS = 40;

/** Tohumlu rastgele sayı (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Tohumdan bir sahne: köşk uzakta ortada, iki yanında serviler, arada çiçekli ağaçlar, ortada havuz,
 * önde figürler ve bir yanda çadır. Konumlar 0–100 ızgarasında; v = figür renk çeşidi.
 */
export function randomScene(seed) {
  const r = rng(seed);
  const items = [];
  const add = (t, x, y, v = 0) => items.push({ t, x: clamp(Math.round(x), 0, 100), y: clamp(Math.round(y), 0, 100), v });
  const kx = 35 + r() * 30;
  add('k', kx, 8 + r() * 10);
  add('s', kx - 22 - r() * 6, 14 + r() * 6);
  add('s', kx + 22 + r() * 6, 14 + r() * 6);
  const agac = 2 + Math.floor(r() * 3);
  for (let i = 0; i < agac; i++) add('a', 8 + r() * 84, 25 + r() * 30);
  add('h', 30 + r() * 40, 50 + r() * 14);
  if (r() < 0.75) add('c', r() < 0.5 ? 12 + r() * 14 : 74 + r() * 14, 40 + r() * 16);
  const fig = 3 + Math.floor(r() * 4);
  for (let i = 0; i < fig; i++) add('f', 10 + r() * 80, 62 + r() * 34, Math.floor(r() * 5));
  return items;
}

/** Çizim sırası: uzaktaki (küçük y) önce, yakındaki sonra; eşitlikte soldaki önce. Diziyi bozmaz. */
export function byDepth(items) {
  return items.map((it, i) => [it, i]).sort((a, b) => a[0].y - b[0].y || a[0].x - b[0].x || a[1] - b[1]).map((p) => p[0]);
}

/**
 * Öğenin sayfadaki yeri ve ölçeği.
 * 'minyatur': y doğrudan sayfada yukarı-aşağı; ölçek sabit (uzaktaki küçülmez).
 * 'perspektif': y kaçış noktasına doğru sıkışır, ölçek uzaklıkla küçülür, x merkeze yaklaşır.
 */
export function place(it, mode) {
  const t = it.y / 100;
  if (mode === 'perspektif') {
    const s = 0.22 + 0.78 * t * t;
    const Y = HORIZON + (GROUND.bottom - HORIZON) * (0.06 + 0.94 * t * t);
    const cx = (GROUND.left + GROUND.right) / 2;
    const X = cx + ((it.x - 50) / 50) * ((GROUND.right - GROUND.left) / 2) * (0.25 + 0.75 * t);
    return { X, Y, S: s };
  }
  return {
    X: GROUND.left + (it.x / 100) * (GROUND.right - GROUND.left),
    Y: GROUND.top + t * (GROUND.bottom - GROUND.top),
    S: 1,
  };
}

/** Sayfa koordinatından minyatür ızgarasına (yerleştirme ve sürükleme için; yalnız minyatür kipinde). */
export function unplace(X, Y) {
  return {
    x: clamp(Math.round(((X - GROUND.left) / (GROUND.right - GROUND.left)) * 100), 0, 100),
    y: clamp(Math.round(((Y - GROUND.top) / (GROUND.bottom - GROUND.top)) * 100), 0, 100),
  };
}

/** Uzaklık sözcüğü (ekran okuyucu duyurusu için). */
export function depthWord(y) {
  return y < 34 ? 'uzakta' : y < 67 ? 'ortada' : 'önde';
}

/** Adres: "#tohum~kXXYY.fXXYYv…" — tür harfi, iki basamak x, iki basamak y, figürde renk çeşidi. */
export function encode(seed, items) {
  const p = (n) => String(Math.min(99, n)).padStart(2, '0');
  return `${seed}~` + items.map((it) => it.t + p(it.x) + p(it.y) + (it.t === 'f' ? String(it.v % 5) : '')).join('.');
}

export function decode(hash) {
  const m = /^(\d{1,9})(?:~(.*))?$/.exec(hash || '');
  if (!m) return null;
  const seed = +m[1];
  if (m[2] === undefined) return { seed, items: randomScene(seed) };
  const items = [];
  for (const part of m[2].split('.')) {
    const q = /^([kcsahf])(\d{2})(\d{2})(\d)?$/.exec(part);
    if (!q || items.length >= MAX_ITEMS) continue;
    items.push({ t: q[1], x: +q[2], y: +q[3], v: q[4] ? +q[4] % 5 : 0 });
  }
  return { seed, items };
}
