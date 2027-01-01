// Takvim hesapları: hepsi Jülyen gün sayısı (JGS) üzerinden. Saf işlevler, DOM yok.

export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const HICRI_AYLAR = ['Muharrem', 'Safer', 'Rebîülevvel', 'Rebîülâhir', 'Cemâziyelevvel', 'Cemâziyelâhir', 'Recep', 'Şâban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'];
// Rumi takvimin ay adları Jülyen aylarına karşılık gelir; yıl Mart'ta başlar.
export const RUMI_AYLAR = ['Kânunusani', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Teşrinievvel', 'Teşrinisani', 'Kânunuevvel'];

const bol = (a, b) => Math.floor(a / b);

// Miladi (Gregoryen) → JGS, Fliegel ve Van Flandern (1968).
export function miladidenJgs(y, m, d) {
  const a = bol(14 - m, 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + bol(153 * mm + 2, 5) + 365 * yy + bol(yy, 4) - bol(yy, 100) + bol(yy, 400) - 32045;
}
export function jgsdenMiladi(j) {
  const a = j + 32044;
  const b = bol(4 * a + 3, 146097);
  const c = a - bol(146097 * b, 4);
  const d = bol(4 * c + 3, 1461);
  const e = c - bol(1461 * d, 4);
  const m = bol(5 * e + 2, 153);
  return { y: 100 * b + d - 4800 + bol(m, 10), m: m + 3 - 12 * bol(m, 10), d: e - bol(153 * m + 2, 5) + 1 };
}
// JGS → Jülyen takvimi
export function jgsdenJulyen(j) {
  const c = j + 32082;
  const d = bol(4 * c + 3, 1461);
  const e = c - bol(1461 * d, 4);
  const m = bol(5 * e + 2, 153);
  return { y: d - 4800 + bol(m, 10), m: m + 3 - 12 * bol(m, 10), d: e - bol(153 * m + 2, 5) + 1 };
}
export function julyendenJgs(y, m, d) {
  const a = bol(14 - m, 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + bol(153 * mm + 2, 5) + 365 * yy + bol(yy, 4) - 32083;
}

// Haftanın günü: 0 Pazar … 6 Cumartesi
export const haftaGunu = (j) => (j + 1) % 7;

// Rumi (mali) tarih: Jülyen günü ve ayı, yıl = Jülyen yılı − 584 (Mart–Aralık) ya da − 585 (Ocak–Şubat).
export function rumi(j) {
  const t = jgsdenJulyen(j);
  return { y: t.y - (t.m >= 3 ? 584 : 585), m: t.m, d: t.d };
}

// Hicri tarih: aritmetik (tablo) takvim, 30 yılda 11 artık yıl (2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29),
// sivil başlangıç 16 Temmuz 622 Jülyen = JGS 1948440. Diyanet'in ilan ettiği tarih gökyüzü hesabına
// dayandığı için bir gün sapabilir.
const HICRI_BAS = 1948440;
export function hicridenJgs(y, m, d) {
  return d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + bol(3 + 11 * y, 30) + HICRI_BAS - 1;
}
export function hicri(j) {
  const y = bol(30 * (j - HICRI_BAS) + 10646, 10631);
  const m = Math.min(12, Math.ceil((j - 29 - hicridenJgs(y, 1, 1)) / 29.5) + 1);
  return { y, m, d: j - hicridenJgs(y, m, 1) + 1 };
}

// Hızır ve Kasım günleri: halk takviminde yıl ikiye bölünür. Hızır 6 Mayıs'ta, Kasım 8 Kasım'da başlar.
export function hizirKasim(j) {
  const { y } = jgsdenMiladi(j);
  const hizir = miladidenJgs(y, 5, 6);
  const kasim = miladidenJgs(y, 11, 8);
  if (j >= hizir && j < kasim) return { ad: 'Hızır', gun: j - hizir + 1 };
  return { ad: 'Kasım', gun: j - (j >= kasim ? kasim : miladidenJgs(y - 1, 11, 8)) + 1 };
}

export function yilinGunu(j) {
  const { y } = jgsdenMiladi(j);
  const bas = miladidenJgs(y, 1, 1);
  return { gun: j - bas + 1, toplam: miladidenJgs(y + 1, 1, 1) - bas };
}

// ISO 8601 hafta numarası: hafta pazartesi başlar, yılın ilk perşembesini içeren hafta 1.
export function isoHafta(j) {
  const gun = (haftaGunu(j) + 6) % 7; // 0 pazartesi
  const persembe = j - gun + 3;
  const { y } = jgsdenMiladi(persembe);
  return { y, hafta: bol(persembe - miladidenJgs(y, 1, 1), 7) + 1 };
}

// Güneş: NOAA'nın güneş hesabı (Meeus'tan sadeleştirilmiş). Gün doğumu ve batımı, güneş diskinin üst
// kenarının ufku geçtiği an (kırılma ile −0,833°). Sonuç yerel saatle dakika (gece yarısından).
const rad = Math.PI / 180;
function gunesKonumu(jd) {
  const T = (jd - 2451545) / 36525;
  const L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * rad) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * rad) * 0.000289;
  const omega = 125.04 - 1934.136 * T;
  const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * rad);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * rad);
  const dek = Math.asin(Math.sin(eps * rad) * Math.sin(lambda * rad));
  const yv = Math.tan((eps / 2) * rad) ** 2;
  const denk = 4 / rad * (yv * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * yv * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - 0.5 * yv * yv * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
  return { dek, denk };
}
export function gunes(j, enlem, boylam, saatDilimi = 3, ufuk = -0.833) {
  // Önce öğle için hesapla, sonra doğum ve batım anlarında bir kez daha (dakika altı doğruluk).
  const an = (dk) => j - 0.5 + (dk - saatDilimi * 60) / 1440;
  let ogle = 720 - 4 * boylam + saatDilimi * 60;
  ogle = 720 - 4 * boylam - gunesKonumu(an(ogle)).denk + saatDilimi * 60;
  const saatAcisi = (dk) => {
    const { dek } = gunesKonumu(an(dk));
    const x = (Math.cos((90 - ufuk) * rad) - Math.sin(enlem * rad) * Math.sin(dek)) / (Math.cos(enlem * rad) * Math.cos(dek));
    return x < -1 || x > 1 ? null : Math.acos(x) / rad;
  };
  const h0 = saatAcisi(ogle);
  if (h0 === null) return { ogle, dogum: null, batim: null };
  let dogum = ogle - 4 * h0;
  let batim = ogle + 4 * h0;
  for (let i = 0; i < 2; i++) {
    const hd = saatAcisi(dogum);
    const hb = saatAcisi(batim);
    const od = 720 - 4 * boylam - gunesKonumu(an(dogum)).denk + saatDilimi * 60;
    const ob = 720 - 4 * boylam - gunesKonumu(an(batim)).denk + saatDilimi * 60;
    if (hd !== null) dogum = od - 4 * hd;
    if (hb !== null) batim = ob + 4 * hb;
  }
  return { ogle, dogum, batim };
}

// Ay evresi: ortalama kavuşum (yeni ay 6 Ocak 2000 18:14 UT) ve 29,530588853 günlük ortalama ay.
// Gerçek yeni ay ortalamadan ±14 saat sapabilir.
export const KAVUSUM = 29.530588853;
export function ayEvresi(jd) {
  const yas = ((((jd - 2451550.2597) % KAVUSUM) + KAVUSUM) % KAVUSUM);
  const aydinlik = (1 - Math.cos((2 * Math.PI * yas) / KAVUSUM)) / 2;
  // Ad aydınlık orana göre verilir: dördün yarı yarıya aydınlıktır, hilal yarıdan az, şişkin ay yarıdan çok.
  const buyuyen = yas < KAVUSUM / 2;
  let ad;
  if (aydinlik < 0.03) ad = 'Yeni ay';
  else if (aydinlik > 0.97) ad = 'Dolunay';
  else if (Math.abs(aydinlik - 0.5) < 0.06) ad = buyuyen ? 'İlk dördün' : 'Son dördün';
  else ad = `${buyuyen ? 'Büyüyen' : 'Küçülen'} ${aydinlik < 0.5 ? 'hilal' : 'şişkin ay'}`;
  return { yas, aydinlik, ad };
}

export const saatYaz = (dk) => {
  if (dk === null || !Number.isFinite(dk)) return '–';
  const t = Math.round(dk);
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
