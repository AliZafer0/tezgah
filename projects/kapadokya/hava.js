// Kapadokya Balonları: sabah havası. Sıcaklık terslenmesi, katmanlı rüzgâr, vadi akıntısı (DOM'suz).
import { TABAN, sstep, egim, karma } from './dunya.js';

export const G = 9.81, RS = 287.05, CP = 1005;
const P_TABAN = 89500;  // Pa, ~1050 m

/** Tohumlu rastgele (mulberry32). */
export function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Bir sabahın havası. Gün doğumunda vadi tabanında soğuk hava birikir (terslenme): ilk ~250 m'de sıcaklık
 * yükselir, üstünde standart atmosferin 6,5 K/km düşüşü başlar. Güneş yükseldikçe terslenme çözülür.
 */
export function yeniGun(tohum) {
  const r = rastgele(tohum);
  const yon0 = r() * Math.PI * 2;
  const yukseklikler = [0, 110, 280, 520, 850, 1300, 2000];
  const katman = [];
  let yon = yon0;
  for (let i = 0; i < yukseklikler.length; i++) {
    if (i) yon += (r() < 0.5 ? -1 : 1) * (0.5 + r() * 1.6);   // katmanlar arası dönüş: 30°–120°
    katman.push({ z: yukseklikler[i], yon, hiz: [1.4, 2.4, 3.4, 4.4, 5.8, 7.6, 10.5][i] * (0.7 + 0.6 * r()), faz: r() * 6.28 });
  }
  return { tohum, katman, yerSicaklik: 271 + r() * 6, terslenme: 3.5 + r() * 4, ruzgarliOgle: 0.6 + r() * 0.8 };
}

/** Vadi tabanından yükseklik (zr, m) ve saatte ortam sıcaklığı, K. */
export function sicaklik(gun, zr, saat) {
  const isinma = 7 * sstep(6.6, 9.8, saat);
  const ters = gun.terslenme * (1 - sstep(7.2, 9.6, saat));
  const z = Math.max(0, zr);
  return gun.yerSicaklik + isinma + ters * sstep(0, 250, z) - 0.0065 * Math.max(0, z - 250) - 0.002 * Math.min(z, 250);
}

/** Ortam: sıcaklık (K), basınç (Pa), yoğunluk (kg/m³) deniz seviyesinden z'de. */
export function atmosfer(gun, z, saat) {
  const zr = z - TABAN;
  const T = sicaklik(gun, zr, saat);
  const T0 = sicaklik(gun, 0, saat);
  const P = P_TABAN * Math.exp(-G * zr / (RS * 0.5 * (T + T0)));
  return { T, P, rho: P / (RS * T) };
}

/** Katmanlı rüzgâr (rüzgârın estiği yön, m/s). Yönler katmanlar arasında vektörel karışır. */
export function katmanRuzgari(gun, zr, saat) {
  const K = gun.katman;
  const z = Math.max(0, zr);
  let i = 0;
  while (i < K.length - 2 && z > K[i + 1].z) i++;
  const a = K[i], b = K[i + 1];
  const t = sstep(a.z, b.z, z);
  const kayma = (k) => k.yon + 0.25 * Math.sin(saat * 1.7 + k.faz);      // sabah boyunca yavaş dönüş
  const ua = Math.sin(kayma(a)) * a.hiz, va = Math.cos(kayma(a)) * a.hiz;
  const ub = Math.sin(kayma(b)) * b.hiz, vb = Math.cos(kayma(b)) * b.hiz;
  const ogle = 1 + gun.ruzgarliOgle * sstep(8.3, 10, saat);
  return [(ua + (ub - ua) * t) * ogle, (va + (vb - va) * t) * ogle];
}

/**
 * Bir noktada rüzgâr: katman rüzgârı + yerin dibinde logaritmik zayıflama + vadide yokuş aşağı soğuk akıntı
 * + küçük esinti. agl: yerden yükseklik.
 */
export function ruzgar(gun, x, y, z, agl, saat, zaman) {
  let [u, v] = katmanRuzgari(gun, z - TABAN, saat);
  const yer = Math.log(1 + Math.max(agl, 0) / 0.4) / Math.log(1 + 60 / 0.4);
  const k = Math.max(0.12, Math.min(1, yer));
  u *= k; v *= k;
  if (agl < 160) {
    const e = egim(x, y, 45);
    const akinti = 1.7 * Math.exp(-Math.max(agl, 0) / 45) * sstep(0.02, 0.12, e.m) * (1 - sstep(7.4, 9, saat));
    u += e.dx * akinti; v += e.dy * akinti;
  }
  const es = 0.25 + 0.9 * sstep(8.4, 10, saat);
  u += es * (Math.sin(zaman * 0.11 + x * 0.003) + 0.6 * Math.sin(zaman * 0.37 + y * 0.004));
  v += es * (Math.cos(zaman * 0.13 + y * 0.003) + 0.6 * Math.sin(zaman * 0.29 - x * 0.004));
  return [u, v];
}

/** Öğleye doğru termikler: güneşle ısınan yamaçlardan yükselen hava (m/s). */
export function termik(x, y, agl, saat, zaman) {
  const g = sstep(8.6, 10.2, saat);
  if (g <= 0 || agl < 5) return 0;
  const cx = Math.floor(x / 900), cy = Math.floor(y / 900);
  let w = 0;
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    const tx = (i + karma(i, j, 501)) * 900, ty = (j + karma(i, j, 502)) * 900;
    const d2 = ((x - tx) ** 2 + (y - ty) ** 2) / (140 * 140);
    const nefes = 0.5 + 0.5 * Math.sin(zaman / 90 + karma(i, j, 503) * 6.28);
    w += 2.6 * Math.exp(-d2) * nefes - 0.35 * Math.exp(-d2 / 6);
  }
  return w * g * Math.min(1, agl / 120);
}

/** Saatten güneş yönü (dünya: x doğu, y kuzey, z yukarı) ve yükselişi. Gün doğumu ~06:05, doğu-kuzeydoğu. */
export function gunes(saat) {
  const el = (saat - 6.08) * 11.5 * Math.PI / 180;
  const az = (68 + (saat - 6) * 13) * Math.PI / 180;
  const c = Math.cos(el);
  return { x: Math.sin(az) * c, y: Math.cos(az) * c, z: Math.sin(el), el };
}

/** Yön (radyan, estiği yön) → pusula adı. */
export function pusula(yon) {
  const adlar = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
  const d = ((yon * 180 / Math.PI) % 360 + 360) % 360;
  return adlar[Math.round(d / 45) % 8];
}
