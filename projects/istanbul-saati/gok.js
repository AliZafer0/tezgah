// İstanbul Saati — gök hesabı (DOM'suz): güneş, ay, yıldızlar, gök rengi, pencereler, vapur seferleri, adres.
// Algoritmalar: Astronomical Almanac düşük duyarlıklı güneş formülleri ve Meeus'un kısaltılmış ay terimleri.
// Doğruluk: güneş ~0,01°, ay ~0,3° (ekranda bir pikselin altında); ay paralaksı yükseklikte düzeltilir.

export const ENLEM = 41.0151;   // Sultanahmet
export const BOYLAM = 28.9795;
export const UTC_FARK = 3;      // Türkiye 2016'dan beri yıl boyu UTC+3

const R = Math.PI / 180;
const sin = (d) => Math.sin(d * R), cos = (d) => Math.cos(d * R), tan = (d) => Math.tan(d * R);
const asin = (x) => Math.asin(x) / R, atan2 = (y, x) => Math.atan2(y, x) / R;
const mod = (a, b) => ((a % b) + b) % b;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sinirla = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const yumusak = (a, b, x) => { const t = sinirla((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** J2000.0'dan bu yana gün (UT) */
export const gun = (ms) => ms / 86400000 + 2440587.5 - 2451545.0;

/** Yerel yıldız zamanı (derece) */
export const yildizZamani = (n, boylam = BOYLAM) => mod(280.46061837 + 360.98564736629 * n + boylam, 360);

function ekvatordanUfka(ra, dek, n, enlem = ENLEM) {
  const H = yildizZamani(n) - ra;
  const yuk = asin(sin(enlem) * sin(dek) + cos(enlem) * cos(dek) * cos(H));
  const az = mod(atan2(-cos(dek) * sin(H), sin(dek) * cos(enlem) - cos(dek) * cos(H) * sin(enlem)), 360);
  return { yuk, az };
}
function eklipttikten(lam, bet, n) {
  const e = 23.439 - 0.0000004 * n;
  return {
    ra: mod(atan2(sin(lam) * cos(e) - tan(bet) * sin(e), cos(lam)), 360),
    dek: asin(sin(bet) * cos(e) + cos(bet) * sin(e) * sin(lam)),
  };
}

/** Güneş: ekliptik boylamı, yükseklik ve azimut (kuzeyden doğuya) */
export function gunes(ms) {
  const n = gun(ms);
  const L = mod(280.460 + 0.9856474 * n, 360), g = mod(357.528 + 0.9856003 * n, 360);
  const lam = L + 1.915 * sin(g) + 0.020 * sin(2 * g);
  const { ra, dek } = eklipttikten(lam, 0, n);
  return { lam, ...ekvatordanUfka(ra, dek, n) };
}

/** Ay: konum, aydınlık oran (0–1), büyüyor mu, evre (0 yeni → 0,5 dolunay → 1) */
export function ay(ms) {
  const n = gun(ms);
  const L = 218.316 + 13.176396 * n, M = 134.963 + 13.064993 * n, F = 93.272 + 13.229350 * n;
  const D = 297.850 + 12.190749 * n, Mg = 357.528 + 0.9856003 * n;
  const lam = L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M)
    - 0.186 * sin(Mg) - 0.114 * sin(2 * F);
  const bet = 5.128 * sin(F) + 0.280 * sin(M + F) - 0.278 * sin(F - M) - 0.173 * sin(F - 2 * D);
  const { ra, dek } = eklipttikten(lam, bet, n);
  const u = ekvatordanUfka(ra, dek, n);
  u.yuk -= 0.95 * cos(u.yuk);                       // yatay paralaks (~57′)
  const gl = gunes(ms).lam;
  const uzanim = Math.acos(sinirla(cos(bet) * cos(lam - gl), -1, 1)) / R;
  return { ...u, isik: (1 - cos(uzanim)) / 2, buyuyor: sin(lam - gl) > 0, evre: mod(lam - gl, 360) / 360 };
}

export function evreAdi(a) {
  const e = a.evre;
  if (e < 0.03 || e > 0.97) return 'Yeni ay';
  if (Math.abs(e - 0.5) < 0.03) return 'Dolunay';
  if (Math.abs(e - 0.25) < 0.03) return 'İlk dördün';
  if (Math.abs(e - 0.75) < 0.03) return 'Son dördün';
  if (e < 0.25) return 'Büyüyen hilal';
  if (e < 0.5) return 'Büyüyen şişkin ay';
  if (e < 0.75) return 'Küçülen şişkin ay';
  return 'Küçülen hilal';
}

/** İstanbul saatine göre o günün yerel gece yarısı (ms, UTC zaman damgası) */
export function gunBasi(ms) {
  const y = ms + UTC_FARK * 3600000;
  return y - mod(y, 86400000) - UTC_FARK * 3600000;
}
/** Yerel saat (0–24, ondalıklı) */
export const yerelSaat = (ms) => mod((ms / 3600000) + UTC_FARK, 24);

/**
 * Gün doğumu / batımı: güneşin üst kenarı ufukta (−0,833°, kırılma dahil).
 * İki dakikalık adımla kesişim aranır, sonra ikiye bölmeyle saniyeye inilir.
 */
export function gunesOlaylari(ms, esik = -0.833) {
  const bas = gunBasi(ms), adim = 120000;
  const f = (t) => gunes(t).yuk - esik;
  const bul = (a, b) => { for (let i = 0; i < 20; i++) { const m = (a + b) / 2; (f(a) < 0) === (f(m) < 0) ? (a = m) : (b = m); } return (a + b) / 2; };
  let dogus = null, batis = null, onceki = f(bas);
  for (let t = bas + adim; t <= bas + 86400000; t += adim) {
    const s = f(t);
    if (onceki < 0 && s >= 0 && dogus === null) dogus = bul(t - adim, t);
    if (onceki >= 0 && s < 0 && batis === null) batis = bul(t - adim, t);
    onceki = s;
  }
  return { dogus, batis };
}

// ── Gök rengi ──
// Güneş yüksekliğine göre tepe ve ufuk renkleri (alacakaranlık evreleri: −18 astronomik, −12 denizci, −6 sivil)
const DURAKLAR = [
  [-18, '#04060d', '#0a1224'],
  [-12, '#060b1b', '#16203d'],
  [-8, '#0c1733', '#33325a'],
  [-4, '#18284e', '#a35660'],
  [-1, '#283f72', '#e5794a'],
  [2, '#38609c', '#f3a65e'],
  [6, '#3c71b6', '#efc994'],
  [12, '#3a78c4', '#b7d2e8'],
  [40, '#2c6fc7', '#c2dcef'],
];
export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const DH = DURAKLAR.map(([a, t, u]) => [a, hex(t), hex(u)]);
export const karis = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

export function gokRengi(yuk) {
  if (yuk <= DH[0][0]) return { tepe: DH[0][1], ufuk: DH[0][2] };
  for (let i = 1; i < DH.length; i++) {
    if (yuk <= DH[i][0]) {
      const t = (yuk - DH[i - 1][0]) / (DH[i][0] - DH[i - 1][0]);
      return { tepe: karis(DH[i - 1][1], DH[i][1], t), ufuk: karis(DH[i - 1][2], DH[i][2], t) };
    }
  }
  return { tepe: DH.at(-1)[1], ufuk: DH.at(-1)[2] };
}
/** 0 gündüz → 1 tam karanlık (yapay ışıkların görünürlüğü) */
export const karanlik = (yuk) => 1 - yumusak(-7, 3, yuk);
/** Yıldızların görünürlüğü */
export const yildizGorunur = (yuk) => 1 - yumusak(-14, -4, yuk);

// ── Şehir ışıkları ──
/**
 * Saat başına yanık pencere oranı (İstanbul akşamı: 20–22 arası en kalabalık).
 * Her pencerenin kendi eşiği ve ±40 dakikalık kayması var: ışıklar tek tek yanar, tek tek söner.
 */
const ORAN = [0.30, 0.20, 0.12, 0.07, 0.06, 0.08, 0.16, 0.24, 0.16, 0.10, 0.08, 0.08,
  0.08, 0.08, 0.08, 0.09, 0.12, 0.26, 0.44, 0.58, 0.66, 0.66, 0.58, 0.44];
export function isikOrani(saat) {
  const s = mod(saat, 24), i = Math.floor(s), t = s - i;
  return lerp(ORAN[i], ORAN[(i + 1) % 24], t);
}
export const pencereYanik = (saat, esik, kayma) => esik < isikOrani(saat + kayma);

// ── Vapurlar ──
/** Sefer saatleri 07:00–23:30; iki hat, her biri yarım saatte bir, karşıya 18 dakikada geçer. */
export const HATLAR = [
  { kalkis: 7, son: 23.5, aralik: 0.5, sure: 0.3, kayma: 0, yon: 1, y: 0.42 },
  { kalkis: 7.25, son: 23.25, aralik: 0.5, sure: 0.3, kayma: 0.13, yon: -1, y: 0.72 },
];
export function vapurlar(saat) {
  const sonuc = [];
  for (const h of HATLAR) {
    for (let k = h.kalkis + h.kayma; k <= h.son; k += h.aralik) {
      const ilerleme = (saat - k) / h.sure;
      if (ilerleme >= 0 && ilerleme <= 1) sonuc.push({ x: h.yon > 0 ? ilerleme : 1 - ilerleme, y: h.y, yon: h.yon });
    }
  }
  return sonuc;
}

// ── Ramazan (mahya) ──
// Yaklaşık takvim: Diyanet takvimiyle bir gün oynayabilir.
export const RAMAZAN = [['2026-02-19', '2026-03-19'], ['2027-02-08', '2027-03-09'], ['2028-01-28', '2028-02-26'],
  ['2029-01-16', '2029-02-14'], ['2030-01-06', '2030-02-04'], ['2030-12-26', '2031-01-24']];
export function ramazanMi(ms) {
  const g = new Date(gunBasi(ms) + UTC_FARK * 3600000).toISOString().slice(0, 10);
  return RAMAZAN.some(([a, b]) => g >= a && g <= b);
}

// ── Yardımcılar ──
export function tohumlu(t) {
  return () => { t |= 0; t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}

/** Rastgele ama sabit bir gökyüzü: yıldızların sağ açıklığı, dik açıklığı ve parlaklığı */
export function yildizlar(sayi = 520, tohum = 1453) {
  const r = tohumlu(tohum), liste = [];
  for (let i = 0; i < sayi; i++) {
    const kadir = Math.pow(r(), 2.6);                // çoğu sönük, azı parlak
    liste.push({ ra: r() * 360, dek: asin(lerp(-0.55, 1, r())), p: 0.25 + kadir * 0.95, ton: r() });
  }
  return liste;
}
export const yildizKonumu = (y, n) => ekvatordanUfka(y.ra, y.dek, n);

/** Adres: #t=2026-12-05T18:30&h=600 (canlıysa yalnız hız) */
export function adresYaz(S) {
  const p = new URLSearchParams();
  if (!S.canli) p.set('t', new Date(S.t + UTC_FARK * 3600000).toISOString().slice(0, 16));
  if (S.hiz !== 1) p.set('h', String(S.hiz));
  const s = p.toString();
  return s ? '#' + s : '';
}
export function adresOku(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const S = { canli: true, t: Date.now(), hiz: 1 };
  const t = p.get('t');
  if (t && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t)) {
    const ms = Date.parse(t + ':00Z') - UTC_FARK * 3600000;
    if (Number.isFinite(ms)) { S.t = ms; S.canli = false; }
  }
  const h = Number(p.get('h'));
  if ([1, 60, 600, 3600].includes(h)) S.hiz = h;
  return S;
}
