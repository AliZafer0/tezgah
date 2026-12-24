// Işık karakteri → zaman çizelgesi. Saf modül: DOM yok.
//
// Bir ışığın ritmi adımlar listesidir: [süre (s), açık mı, renk sırası].
// Kaynak sırası: OSM "sequence" etiketi (fener listesindeki gerçek süreler) varsa o;
// yoksa karakter + grup + periyottan IALA önerileriyle türetilir ve "iala" diye işaretlenir.

/** OSM renk kısaltmaları → ekranda kullanılan ışık rengi. */
export const RENKLER = {
  W: { ad: 'beyaz', isik: '#fff3d6' },
  R: { ad: 'kırmızı', isik: '#ff4b3e' },
  G: { ad: 'yeşil', isik: '#3dff8f' },
  Y: { ad: 'sarı', isik: '#ffd23a' },
  Bu: { ad: 'mavi', isik: '#5aa8ff' },
  Or: { ad: 'turuncu', isik: '#ff9a3a' },
  Vi: { ad: 'mor', isik: '#c07bff' },
};

/** Karakter kısaltmalarının Türkçe adları (ayrıntı kartı için). */
export const KARAKTER_ADI = {
  F: 'sabit',
  Fl: 'çakar',
  LFl: 'uzun çakar',
  Q: 'hızlı çakar',
  VQ: 'çok hızlı çakar',
  UQ: 'aşırı hızlı çakar',
  IQ: 'kesintili hızlı çakar',
  Iso: 'eş aralıklı',
  Oc: 'kararır (ışık karanlıktan uzun)',
  Mo: 'Mors',
  'Al.Fl': 'renk değiştiren çakar',
  'Al.Oc': 'renk değiştiren karartmalı',
  'Al.Iso': 'renk değiştiren eş aralıklı',
  'Q+LFl': 'hızlı çakar + uzun çakar',
  'VQ+LFl': 'çok hızlı çakar + uzun çakar',
};

const MORS = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};

const yuvarla = (x) => Math.round(x * 1000) / 1000;

/**
 * "1+(2)+1+(8)" → [[1,true],[2,false],[1,true],[8,false]]. Parantez karanlık, çıplak sayı ışık.
 * Bozuk ya da boş ise null.
 */
export function sirayiOku(metin) {
  if (typeof metin !== 'string') return null;
  const parcalar = metin.replace(/\s+/g, '').split(/[+,]/).filter(Boolean);
  if (!parcalar.length) return null;
  const adimlar = [];
  for (const p of parcalar) {
    const m = /^(\()?(\d+(?:[.,]\d+)?)(\))?$/.exec(p);
    if (!m || Boolean(m[1]) !== Boolean(m[3])) return null;
    const sure = Number(m[2].replace(',', '.'));
    if (!(sure > 0)) return null;
    const acik = !m[1];
    const son = adimlar[adimlar.length - 1];
    if (son && son[1] === acik) son[0] = yuvarla(son[0] + sure); // ardışık aynı durum birleşir
    else adimlar.push([sure, acik]);
  }
  return adimlar.some((a) => a[1]) ? adimlar : null;
}

/** "2+1" → [2,1]; "3" → [3]; yoksa [1]. Mors için harf, IALA dışı biçimde null. */
function gruplar(g) {
  if (g == null || g === '') return [1];
  const p = String(g).split('+').map((x) => Number(x));
  return p.every((x) => Number.isInteger(x) && x > 0 && x < 20) ? p : null;
}

/** Adımları periyoda tamamlar: toplam periyottan kısaysa sona karanlık eklenir. */
function tamamla(adimlar, periyot) {
  const toplam = adimlar.reduce((s, a) => s + a[0], 0);
  if (periyot && periyot > toplam + 1e-6) {
    const son = adimlar[adimlar.length - 1];
    if (!son[1]) son[0] = yuvarla(son[0] + periyot - toplam);
    else adimlar.push([yuvarla(periyot - toplam), false]);
  }
  return adimlar;
}

/** Çakar grubu: n çakış, aralarında karanlık. */
function cakislar(n, cakis, ara) {
  const a = [];
  for (let i = 0; i < n; i++) {
    a.push([cakis, true]);
    if (i < n - 1) a.push([ara, false]);
  }
  return a;
}

/**
 * IALA önerilerine göre süre türetir (OSM'de "sequence" yoksa).
 * Dönen adımlar periyodu doldurur; çözülemeyen karakterde null.
 */
export function ialaRitmi(k, g, p) {
  const per = Number(p) || 0;
  const kisa = per > 0 && per <= 3;
  if (k === 'F') return { adimlar: [[1, true]], periyot: 0 };

  if (k === 'Fl' || k === 'LFl' || k === 'Al.Fl' || k === 'Al.LFl') {
    const gr = gruplar(g);
    if (!gr || !per) return null;
    const uzun = k.endsWith('LFl');
    const cakis = uzun ? 2 : kisa ? 0.3 : 0.5;
    const ara = uzun ? 2 : per < 6 ? 0.7 : 1;
    const grupArasi = 2.5;
    let a = [];
    gr.forEach((n, i) => {
      a = a.concat(cakislar(n, cakis, ara));
      if (i < gr.length - 1) a.push([grupArasi, false]);
    });
    if (a.reduce((s, x) => s + x[0], 0) >= per) return null;
    return { adimlar: tamamla(a, per), periyot: per };
  }

  if (k === 'Q' || k === 'VQ' || k === 'UQ' || k === 'IQ' || k === 'Q+LFl' || k === 'VQ+LFl') {
    const cevrim = k.startsWith('VQ') ? 0.5 : k === 'UQ' ? 0.25 : 1;
    const cakis = cevrim * 0.3;
    const gr = gruplar(g);
    if (!gr) return null;
    const n = g ? gr.reduce((s, x) => s + x, 0) : 1;
    let a = cakislar(n, yuvarla(cakis), yuvarla(cevrim - cakis));
    if (k.endsWith('+LFl')) a.push([yuvarla(cevrim - cakis), false], [2, true]);
    if (!per) {
      if (g || k.endsWith('+LFl')) return null; // gruplu hızlı çakarda periyot gerekir
      return { adimlar: [[yuvarla(cakis), true], [yuvarla(cevrim - cakis), false]], periyot: cevrim };
    }
    if (a.reduce((s, x) => s + x[0], 0) >= per) return null;
    return { adimlar: tamamla(a, per), periyot: per };
  }

  if (k === 'Iso' || k === 'Al.Iso') {
    if (!per) return null;
    return { adimlar: [[per / 2, true], [per / 2, false]], periyot: per };
  }

  if (k === 'Oc' || k === 'Al.Oc') {
    const gr = gruplar(g);
    if (!gr || !per) return null;
    const n = gr.reduce((s, x) => s + x, 0);
    const karanlik = per < 5 ? 0.5 : 1;
    const a = [];
    for (let i = 0; i < n; i++) {
      a.push([karanlik, false]);
      if (i < n - 1) a.push([1, true]);
    }
    const kalan = per - a.reduce((s, x) => s + x[0], 0);
    if (kalan <= 0) return null;
    a.push([yuvarla(kalan), true]);
    return { adimlar: a, periyot: per };
  }

  if (k === 'Mo') {
    const kod = MORS[String(g || '').toUpperCase()];
    if (!kod || !per) return null;
    const a = [];
    [...kod].forEach((c, i) => {
      if (i) a.push([0.5, false]);
      a.push([c === '.' ? 0.5 : 1.5, true]);
    });
    if (a.reduce((s, x) => s + x[0], 0) >= per) return null;
    return { adimlar: tamamla(a, per), periyot: per };
  }
  return null;
}

/**
 * Bir ışık kaydının ({k, g, p, s, c}) ritmi:
 * { adimlar: [[süre, açık, renkSırası]], periyot, kaynak: 'veri' | 'iala' | 'sabit', celiski? } ya da null.
 * celiski: verideki ritmin toplamı periyotla uyuşmadığında o toplam (süreler o zaman IALA'dan).
 */
export function ritim(isik) {
  if (!isik || !isik.k) return null;
  const renkSayisi = Math.max(1, (isik.c || []).length);
  const degisen = isik.k.startsWith('Al.');
  let sonuc = null;
  let kaynak = 'iala';

  if (isik.k === 'F') {
    sonuc = { adimlar: [[1, true]], periyot: 0 };
    kaynak = 'sabit';
  } else {
    const okunan = sirayiOku(isik.s);
    const toplam = okunan ? yuvarla(okunan.reduce((s, a) => s + a[0], 0)) : 0;
    const celiski = okunan && isik.p > 0 && Math.abs(toplam - isik.p) > Math.max(0.1, isik.p * 0.03);
    if (okunan && !celiski) {
      sonuc = { adimlar: okunan, periyot: toplam };
      kaynak = 'veri';
    } else {
      // ritim periyotla çelişiyorsa periyot esas alınır (fener listelerinde birincil bilgi odur)
      sonuc = ialaRitmi(isik.k, isik.g, isik.p);
      if (sonuc && celiski) sonuc.celiski = toplam;
    }
  }
  if (!sonuc) return null;

  // Renk: Al. karakterlerde her ışık adımı sıradaki rengi alır. Değişen renkli ışıkta
  // tek çevrim renk sayısı kadar tekrarlanmalıysa (Al.Fl W R 6s: W çakar, R çakar) ritim zaten öyle verilir.
  let sira = 0;
  const adimlar = sonuc.adimlar.map(([sure, acik]) => {
    const renk = degisen && acik ? sira++ % renkSayisi : 0;
    return [sure, acik, renk];
  });
  if (degisen && renkSayisi > 1 && sira % renkSayisi !== 0) {
    // tek çevrimde renkler tamamlanmıyorsa (Al.Iso W R 4s gibi) çevrimi renk sayısı kadar uzat
    const kopya = [];
    for (let t = 1; t < renkSayisi; t++) {
      for (const [sure, acik] of sonuc.adimlar) kopya.push([sure, acik, acik ? sira++ % renkSayisi : 0]);
    }
    adimlar.push(...kopya);
    sonuc.periyot = yuvarla(sonuc.periyot * renkSayisi);
  }
  const r = { adimlar, periyot: sonuc.periyot, kaynak };
  if (sonuc.celiski) r.celiski = sonuc.celiski;
  return r;
}

/** Çizelgede t anı (s) için { acik, renk, yogunluk 0..1 }. Akkor lamba gibi kısa yumuşak geçiş. */
export function durum(r, t) {
  if (!r) return { acik: false, renk: 0, yogunluk: 0 };
  if (!r.periyot) return { acik: true, renk: 0, yogunluk: 1 };
  let z = ((t % r.periyot) + r.periyot) % r.periyot;
  for (const [sure, acik, renk] of r.adimlar) {
    if (z < sure) {
      if (!acik) return { acik: false, renk, yogunluk: 0 };
      const rampa = Math.min(0.06, sure / 4);
      const y = Math.min(1, z / rampa, (sure - z) / rampa);
      return { acik: true, renk, yogunluk: Math.max(0.15, y) };
    }
    z -= sure;
  }
  return { acik: false, renk: 0, yogunluk: 0 };
}

const sayiYaz = (x) => (Number.isInteger(x) ? String(x) : String(x).replace('.', ','));

/** Fener listesi gösterimi: "Fl(2) W 10s 23m 15M". Sektörlü ışıklarda renkler birleşik (WRG). */
export function gosterim(isik) {
  if (!isik) return '';
  let k = isik.k;
  if (isik.g && isik.k !== 'Iso') k += `(${isik.g})`;
  const parca = [k];
  const renk = (isik.c || []).join('');
  if (renk) parca.push(renk);
  if (isik.p) parca.push(`${sayiYaz(isik.p)}s`);
  if (isik.h) parca.push(`${sayiYaz(isik.h)}m`);
  if (isik.m) parca.push(`${sayiYaz(isik.m)}M`);
  return parca.join(' ');
}

/** Bir kaydın ana ışığı: sektörsüz olan ya da menzili en uzun olan. */
export function anaIsik(kayit) {
  const l = kayit.l || [];
  return l.reduce((en, i) => (!en || (i.m || 0) > (en.m || 0) ? i : en), null);
}

/** Ayrı ritimli ışıkların birbirine kilitlenmemesi için kimlikten sabit bir faz kayması (s). */
export function faz(kimlik) {
  let h = 2166136261;
  for (let i = 0; i < kimlik.length; i++) {
    h ^= kimlik.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 1000;
}
