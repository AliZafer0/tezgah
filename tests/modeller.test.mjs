// Model doğrulamaları: çalışmaların hesapları bağımsız kaynaklara karşı. 2027-01-02 denetiminde kanıt klasöründe
// elle çalıştırılan betikler (kanit/model-dogrula.mjs, istanbul-saati-dogrula.mjs) buraya taşındı; artık her
// `npm test`te ve CI'da tekrar üretilir. Eşikler denetimde ölçülen değerlerin üstünde, makul paylarla.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../projects/takvim-yapragi/takvim.js';
import * as F from '../projects/fisek/fizik.js';
import * as S from '../projects/saat-kulesi/mekanizma.js';
import * as G from '../projects/istanbul-saati/gok.js';

const GUN = 864e5;

test('Takvim: miladi ↔ Jülyen gün sayısı ve haftanın günü, 1900–2099 her gün JS Date ile aynı', () => {
  let hata = 0, gun = 0;
  for (let t = Date.UTC(1900, 0, 1); t <= Date.UTC(2099, 11, 31); t += GUN) {
    const d = new Date(t);
    const [y, m, g] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
    const j = T.miladidenJgs(y, m, g);
    gun++;
    if (j !== Math.round(t / GUN + 2440587.5) || T.haftaGunu(j) !== d.getUTCDay()) hata++;
    const b = T.jgsdenMiladi(j);
    if (b.y !== y || b.m !== m || b.d !== g) hata++;
  }
  assert.equal(gun, 73049);
  assert.equal(hata, 0);
});

test('Takvim: hicri takvim ICU islamic-civil ile her gün aynı (1900–2099)', (t) => {
  let icu;
  try {
    icu = new Intl.DateTimeFormat('en-u-ca-islamic-civil', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
    if (icu.resolvedOptions().calendar !== 'islamic-civil') throw 0;
  } catch {
    return t.skip('Node ICU islamic-civil takvimini içermiyor');
  }
  let hata = 0;
  for (let ms = Date.UTC(1900, 0, 1); ms <= Date.UTC(2099, 11, 31); ms += GUN) {
    const d = new Date(ms);
    const p = Object.fromEntries(icu.formatToParts(d).map((x) => [x.type, x.value]));
    const h = T.hicri(T.miladidenJgs(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
    if (h.y !== parseInt(p.year, 10) || h.m !== +p.month || h.d !== +p.day) hata++;
  }
  assert.equal(hata, 0);
});

test('Takvim: ISO hafta numarası bağımsız algoritmayla aynı; Jülyen ve rumi çapalar', () => {
  let hata = 0;
  for (let t = Date.UTC(1990, 0, 1); t <= Date.UTC(2040, 11, 31); t += GUN) {
    const dd = new Date(t);
    const wd = (dd.getUTCDay() + 6) % 7;
    dd.setUTCDate(dd.getUTCDate() - wd + 3);
    const iy = dd.getUTCFullYear();
    const w = 1 + Math.floor((dd - Date.UTC(iy, 0, 4)) / GUN / 7 + ((new Date(Date.UTC(iy, 0, 4)).getUTCDay() + 6) % 7) / 7);
    const d = new Date(t);
    const iso = T.isoHafta(T.miladidenJgs(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
    if (iso.y !== iy || iso.hafta !== w) hata++;
  }
  assert.equal(hata, 0);
  // Gregoryen geçiş: 15 Ekim 1582 = Jülyen 5 Ekim 1582
  assert.deepEqual({ ...T.jgsdenJulyen(T.miladidenJgs(1582, 10, 15)) }, { y: 1582, m: 10, d: 5 });
  // Rumi (mali) takvim: 2 Ocak 2027 = 20 Kânunuevvel 1442 (Jülyen 20.12.2026, Mart başı yıl)
  const r = T.rumi(T.miladidenJgs(2027, 1, 2));
  assert.deepEqual([r.y, r.m, r.d], [1442, 12, 20]);
});

test('Takvim: ay evresi gerçek tutulma anlarında doğru ad, kavuşuma sapma 8 saatten az', () => {
  const jdUT = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h, mi) / GUN + 2440587.5;
  for (const [jd, beklenen, ad] of [[jdUT(2024, 4, 8, 18, 21), 0, 'Yeni ay'], [jdUT(2025, 3, 14, 6, 55), 0.5, 'Dolunay'], [jdUT(2027, 8, 2, 10, 5), 0, 'Yeni ay']]) {
    const e = T.ayEvresi(jd);
    assert.equal(e.ad, ad);
    let fark = e.yas / T.KAVUSUM - beklenen;
    if (fark > 0.5) fark -= 1;
    assert.ok(Math.abs(fark * T.KAVUSUM * 24) < 8, `${ad}: ${(fark * T.KAVUSUM * 24).toFixed(1)} saat`);
  }
});

/** Bağımsız gün doğumu/batımı: USNO "Almanac for Computers" (1990) algoritması, dakika (yerel). */
function usno(y, m, d, lat, lng, tz, dogum) {
  const R = Math.PI / 180;
  const N = Math.floor((275 * m) / 9) - Math.floor((m + 9) / 12) * (1 + Math.floor((y - 4 * Math.floor(y / 4) + 2) / 3)) + d - 30;
  const lh = lng / 15;
  const t = N + ((dogum ? 6 : 18) - lh) / 24;
  const M = 0.9856 * t - 3.289;
  let L = M + 1.916 * Math.sin(M * R) + 0.02 * Math.sin(2 * M * R) + 282.634;
  L = (L + 360) % 360;
  let RA = Math.atan(0.91764 * Math.tan(L * R)) / R;
  RA = (RA + 360) % 360;
  RA += Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90;
  RA /= 15;
  const sd = 0.39782 * Math.sin(L * R);
  const cd = Math.cos(Math.asin(sd));
  const ch = (Math.cos(90.833 * R) - sd * Math.sin(lat * R)) / (cd * Math.cos(lat * R));
  let H = Math.acos(ch) / R;
  H = (dogum ? 360 - H : H) / 15;
  const UT = (((H + RA - 0.06571 * t - 6.622 - lh) % 24) + 24) % 24;
  return ((UT + tz) % 24) * 60;
}

test('Takvim: gün doğumu ve batımı bağımsız USNO algoritmasıyla 1 dakikadan az farklı (3 şehir × 12 ay)', () => {
  let enBuyuk = 0;
  for (const [lat, lng] of [[41.0082, 28.9784], [38.5012, 43.3729], [41.6771, 26.5557]]) {
    for (let ay = 1; ay <= 12; ay++) {
      const g = T.gunes(T.miladidenJgs(2027, ay, 15), lat, lng, 3);
      enBuyuk = Math.max(enBuyuk, Math.abs(g.dogum - usno(2027, ay, 15, lat, lng, 3, true)), Math.abs(g.batim - usno(2027, ay, 15, lat, lng, 3, false)));
    }
  }
  assert.ok(enBuyuk < 1, `${enBuyuk.toFixed(2)} dk`);
});

test('Fişek: karesel sürüklemeli dikey atışın tepe yüksekliği ve süresi analitik çözüme %0,5 yakın', () => {
  let n = 0;
  for (const [kal, v] of Object.entries(F.KALIBRELER)) {
    const k = F.surukleme(v.cap ?? v.d ?? v.capM, v.kutle ?? v.m);
    assert.ok(Number.isFinite(k) && k > 0, `${kal}: sürükleme katsayısı`);
    const v0 = 120;
    const s = F.tepe(v0, k);
    const H = Math.log(1 + (k * v0 * v0) / F.G) / (2 * k);
    const tt = Math.atan(v0 * Math.sqrt(k / F.G)) / Math.sqrt(F.G * k);
    assert.ok(Math.abs(s.h - H) / H < 0.005, `${kal}: tepe ${s.h} / ${H}`);
    assert.ok(Math.abs(s.t - tt) / tt < 0.005, `${kal}: süre ${s.t} / ${tt}`);
    n++;
  }
  assert.ok(n >= 4);
  const s0 = F.tepe(50, 0);
  assert.ok(Math.abs(s0.h - 2500 / 2 / F.G) / (2500 / 2 / F.G) < 0.001, 'sürüklemesiz v²/2g');
});

test('Saat kulesi: sarkacın ölçülen yarım periyodu büyük genlik serisine günde 10 saniyeden yakın', () => {
  const s = S.yeniSaat();
  const dt = 1 / 2000;
  for (let i = 0; i < 2000 * 240; i++) S.adim(s, dt);
  const o = S.olcum(s);
  assert.ok(o, 'ölçüm yok');
  const th = s.genlik ?? s.enBuyuk;
  const L = S.boy(s);
  const seri = Math.PI * Math.sqrt(L / S.G) * (1 + (th * th) / 16 + (11 * th ** 4) / 3072);
  const gunlukFark = ((o.yarim - seri) / seri) * 86400;
  assert.ok(Math.abs(gunlukFark) < 10, `${gunlukFark.toFixed(1)} s/gün`);
  assert.ok(Math.abs(S.kuramsalYarim(L, th) - seri) / seri < 1e-5, 'kodun kendi tahmini seriyle aynı');
});

test('İstanbul saati: gün doğumu/batımı doğrulanmış Takvim hesabına 1 dakikadan yakın; ay evresi tutulmalarda 1 saatten yakın', () => {
  let enb = 0;
  const dk = (x) => ((((x / 60000 + 180) % 1440) + 1440) % 1440);
  for (let ay = 1; ay <= 12; ay++) {
    const o = G.gunesOlaylari(Date.UTC(2027, ay - 1, 15, 9));
    const t = T.gunes(T.miladidenJgs(2027, ay, 15), G.ENLEM, G.BOYLAM, 3);
    enb = Math.max(enb, Math.abs(dk(o.dogus) - t.dogum), Math.abs(dk(o.batis) - t.batim));
  }
  assert.ok(enb < 1, `${enb.toFixed(2)} dk`);
  for (const [ms, bek, ad] of [[Date.UTC(2024, 3, 8, 18, 21), 0, 'Yeni ay'], [Date.UTC(2025, 2, 14, 6, 55), 0.5, 'Dolunay'], [Date.UTC(2027, 7, 2, 10, 5), 0, 'Yeni ay']]) {
    const a = G.ay(ms);
    assert.equal(G.evreAdi(a), ad);
    let f = a.evre - bek;
    if (f > 0.5) f -= 1;
    if (f < -0.5) f += 1;
    assert.ok(Math.abs(f * 29.530588853 * 24) < 1, `${ad}: ${(f * 29.530588853 * 24).toFixed(2)} saat`);
  }
});
