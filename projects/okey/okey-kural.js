// Okey: taşlar, dağıtım, per/seri denetimi ve eli bitiren dizilimi arayan çözücü. DOM'suz, Node'da da çalışır.
//
// 106 taş: dört renk × 1–13 × iki takım = 104, artı iki sahte okey. Gösterge taşının bir üstü (aynı renk,
// 13'ten sonra 1) okeydir; okey taşları her taşın yerine geçer, sahte okey ise okeyin kendi değerini taşır.
// Per: aynı sayı, farklı renk, 3–4 taş. Seri: aynı renk, ardışık en az 3 taş; 12-13-1 olur, 13-1-2 olmaz.

export const RENK_ADI = ['sarı', 'mavi', 'siyah', 'kırmızı'];
export const TAS_SAYISI = 106;
export const SAHTE = [104, 105];

/** Taş kimliği (0–105) → { renk 0–3, sayi 1–13 }; sahte okeyde renk −1. */
export function tas(id) {
  if (id >= 104) return { renk: -1, sayi: 0, sahte: true };
  return { renk: Math.floor(id / 26), sayi: Math.floor((id % 26) / 2) + 1, sahte: false };
}

/** Göstergenin bir üstü: okey. */
export function okeyBul(gosterge) {
  const g = tas(gosterge);
  return { renk: g.renk, sayi: g.sayi === 13 ? 1 : g.sayi + 1 };
}

/** Okey taşı mı (joker)? */
export const okeyMi = (id, okey) => id < 104 && tas(id).renk === okey.renk && tas(id).sayi === okey.sayi;

/**
 * Taşın elde geçtiği değer: okey taşıysa −1 (joker); sahte okey okeyin değerini, öteki taşlar kendi
 * değerini alır. Değer = renk·13 + sayı − 1 (0–51).
 */
export function etkin(id, okey) {
  if (okeyMi(id, okey)) return -1;
  if (id >= 104) return okey.renk * 13 + okey.sayi - 1;
  const t = tas(id);
  return t.renk * 13 + t.sayi - 1;
}

const degerRenk = (v) => Math.floor(v / 13);
const degerSayi = (v) => (v % 13) + 1;
const deger = (renk, sayi) => renk * 13 + sayi - 1;

/** Tohumlu sözde rastgele (mulberry32). */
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
 * Dağıtım: karıştır, göstergeyi aç (sahte okey gösterge olamaz), başlayana 15, ötekilere 14 taş.
 * @returns {{ gosterge: number, okey: {renk:number,sayi:number}, eller: number[][], deste: number[] }}
 */
export function dagit(tohum, oyuncu = 4, baslayan = 0) {
  const r = rastgele(tohum);
  const d = Array.from({ length: TAS_SAYISI }, (_, i) => i);
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  const gosterge = d.splice(d.findIndex((x) => x < 104), 1)[0];
  const eller = [];
  for (let p = 0; p < oyuncu; p++) eller.push(d.splice(0, p === baslayan ? 15 : 14));
  return { gosterge, okey: okeyBul(gosterge), eller, deste: d };
}

// ---------- Grup denetimi ----------

/**
 * Bir taş öbeği geçerli bir per ya da seri mi? Sıraya bakmaz; okeyler eksik yerleri doldurur.
 * @returns {'per'|'seri'|null}
 */
export function grupTuru(ids, okey) {
  if (ids.length < 3) return null;
  const v = ids.map((id) => etkin(id, okey));
  const gercek = v.filter((x) => x >= 0);
  if (!gercek.length) return ids.length <= 4 ? 'per' : ids.length <= 13 ? 'seri' : null;
  // per: aynı sayı, hepsi farklı renk, en çok 4
  const sayilar = new Set(gercek.map(degerSayi));
  const renkler = new Set(gercek.map(degerRenk));
  if (ids.length <= 4 && sayilar.size === 1 && renkler.size === gercek.length) return 'per';
  // seri: tek renk, farklı sayılar; 1 başta (1) ya da sonda (14) olabilir
  if (renkler.size !== 1 || sayilar.size !== gercek.length || ids.length > 13) return null;
  const L = ids.length;
  for (const birSonda of [false, true]) {
    const p = gercek.map((x) => (degerSayi(x) === 1 && birSonda ? 14 : degerSayi(x)));
    const lo = Math.min(...p);
    const hi = Math.max(...p);
    // L uzunluğunda bir pencere [a, a+L−1] ⊂ [1, 14] bütün konumları kapsamalı
    if (Math.max(1, hi - L + 1) <= Math.min(lo, 15 - L)) return 'seri';
  }
  return null;
}

/** Bir öbeği seri ise sayı sırasına, okeyleri boşluklara koyar; per ise renk sırasına dizer. */
export function grupSirala(ids, okey) {
  const tur = grupTuru(ids, okey);
  const jok = ids.filter((id) => etkin(id, okey) < 0);
  const gercek = ids.filter((id) => etkin(id, okey) >= 0);
  if (tur === 'per') return [...gercek.sort((a, b) => etkin(a, okey) - etkin(b, okey)), ...jok];
  if (tur !== 'seri' || !gercek.length) return [...ids];
  const L = ids.length;
  for (const birSonda of [false, true]) {
    const p = gercek.map((id) => {
      const s = degerSayi(etkin(id, okey));
      return s === 1 && birSonda ? 14 : s;
    });
    const lo = Math.min(...p);
    const hi = Math.max(...p);
    if (hi - lo + 1 > L) continue;
    const bas = Math.max(1, Math.min(lo, 14 - L + 1));
    const sira = new Array(L).fill(null);
    gercek.forEach((id, i) => (sira[p[i] - bas] = id));
    const kalan = [...jok];
    return sira.map((x) => (x === null ? kalan.shift() : x));
  }
  return [...ids];
}

// ---------- Çözücü ----------

/**
 * Bir elin en iyi dizilimi: perlere ve serilere giren taş sayısını en çoğa çıkaran öbekleme.
 * Durum, 52 değerin sayısı ve okey sayısıdır; en küçük değerli taş ya açıkta kalır ya da onu içeren
 * bir öbeğe girer. Okeyler ancak gerçek taş bulunmayan yerlere konur (değiş tokuş savıyla bu yeterli).
 * Aynı durumlar bir kez çözülür (not defteri), 15 taşlık bir el milisaniyeler içinde biter.
 */
export function cozucu() {
  const not = new Map();
  const cnt = new Int8Array(52);
  let jok = 0;

  function f() {
    let i = 0;
    while (i < 52 && cnt[i] === 0) i++;
    if (i === 52) return { k: 0, g: [], l: [] };
    const anahtar = cnt.join('') + jok;
    const hazir = not.get(anahtar);
    if (hazir) return hazir;

    cnt[i]--;
    // i açıkta kalır
    const a = f();
    let en = { k: a.k, g: a.g, l: [i, ...a.l] };
    const dene = (konumlar, tur, q = 0) => {
      // konumlar: [{ v, j }] — j: okey bu değerin yerine geçiyor
      let k = 1;
      for (const x of konumlar) if (!x.j) cnt[x.v]--;
      const kullanilan = konumlar.filter((x) => x.j).length;
      jok -= kullanilan;
      const b = f();
      jok += kullanilan;
      for (const x of konumlar) if (!x.j) cnt[x.v]++;
      k += konumlar.length + b.k;
      if (k > en.k) {
        const ana = { v: i, j: false, s: q };
        const g = tur === 'seri' ? [...konumlar, ana].sort((p, q) => p.s - q.s) : [ana, ...konumlar];
        en = { k, g: [{ tur, t: g.map(({ v, j }) => ({ v, j })) }, ...b.g], l: b.l };
      }
    };
    const renk = degerRenk(i);
    const sayi = degerSayi(i);
    // seriler: i'nin konumu sayi (ve 1 ise 14)
    for (const q of sayi === 1 ? [1, 14] : [sayi]) {
      for (let bas = q; bas >= Math.max(1, q - 12); bas--) {
        // bas..q-1 arası
        let altJ = 0;
        const alt = [];
        for (let p = bas; p < q; p++) {
          const v = deger(renk, p === 14 ? 1 : p);
          const gercek = cnt[v] > 0;
          if (!gercek) altJ++;
          alt.push({ v, j: !gercek, s: p });
        }
        if (altJ > jok) break;
        let ustJ = 0;
        const ust = [];
        for (let son = q + 1; son <= Math.min(14, bas + 12); son++) {
          const v = deger(renk, son === 14 ? 1 : son);
          // aynı değer iki kez gerekirse (1 ve 14) ikinci kopyaya bak
          const gerekli = 1 + alt.filter((x) => x.v === v && !x.j).length;
          const gercek = cnt[v] >= gerekli;
          if (!gercek) ustJ++;
          if (altJ + ustJ > jok) break;
          ust.push({ v, j: !gercek, s: son });
          if (son - bas + 1 >= 3) dene([...alt, ...ust], 'seri', q);
        }
        if (q - bas + 1 >= 3) dene(alt, 'seri', q);
      }
    }
    // perler: öteki üç renkten 2 ya da 3'ü
    const oteki = [0, 1, 2, 3].filter((r) => r !== renk);
    for (const alt of [[0, 1], [0, 2], [1, 2], [0, 1, 2]]) {
      const konumlar = alt.map((x) => {
        const v = deger(oteki[x], sayi);
        return { v, j: cnt[v] === 0 };
      });
      if (konumlar.filter((x) => x.j).length <= jok) dene(konumlar, 'per');
    }
    cnt[i]++;
    not.set(anahtar, en);
    return en;
  }

  /**
   * @param {number[]} ids taşlar
   * @param {{renk:number,sayi:number}} okey
   * @returns {{ kapsam: number, gruplar: {tur:string, taslar:number[]}[], acik: number[] }}
   */
  function coz(ids, okey) {
    cnt.fill(0);
    jok = 0;
    const havuz = new Map();
    const jokerler = [];
    for (const id of ids) {
      const v = etkin(id, okey);
      if (v < 0) {
        jokerler.push(id);
        jok++;
      } else {
        cnt[v]++;
        if (!havuz.has(v)) havuz.set(v, []);
        havuz.get(v).push(id);
      }
    }
    const s = f();
    // değerlerden taşlara
    const gruplar = s.g.map((g) => ({
      tur: g.tur,
      taslar: g.t.map((x) => (x.j ? jokerler.pop() : havuz.get(x.v).pop())),
      degerler: g.t.map((x) => x.v),
    }));
    const acik = s.l.map((v) => havuz.get(v).pop());
    // artan okeyleri bir öbeğe ekle: seriyi uzat ya da peri dörde tamamla
    while (jokerler.length) {
      const id = jokerler.pop();
      const yer = gruplar.find((g) => g.taslar.length < (g.tur === 'per' ? 4 : 13));
      if (!yer) {
        acik.push(id);
        continue;
      }
      yer.taslar.push(id);
      yer.taslar = grupSirala(yer.taslar, okey);
    }
    for (const g of gruplar) delete g.degerler;
    return { kapsam: ids.length - acik.length, gruplar, acik };
  }
  return coz;
}

const ortak = cozucu();
/** Tek seferlik çözüm (paylaşılan not defteriyle). */
export const coz = (ids, okey) => ortak(ids, okey);

/** Çift sayısı: aynı iki taş bir çift; okey açıkta kalan bir taşla ya da öteki okeyle çift olur. */
export function ciftSay(ids, okey) {
  const say = new Map();
  let j = 0;
  for (const id of ids) {
    const v = etkin(id, okey);
    if (v < 0) j++;
    else say.set(v, (say.get(v) ?? 0) + 1);
  }
  let cift = 0;
  let tek = 0;
  for (const n of say.values()) {
    cift += Math.floor(n / 2);
    tek += n % 2;
  }
  const jt = Math.min(j, tek);
  return cift + jt + Math.floor((j - jt) / 2);
}

/** 14 taşlık el bitmiş mi? Seri/per ile ya da yedi çiftle. */
export function bittiMi(ids, okey) {
  if (ids.length !== 14) return null;
  if (coz(ids, okey).kapsam === 14) return 'per';
  if (ciftSay(ids, okey) >= 7) return 'cift';
  return null;
}

/** Taşın elde başka taşlara yakınlığı: aynı sayı başka renk, aynı renk ±2. Atılacak taşı seçerken. */
function yakinlik(id, ids, okey) {
  const v = etkin(id, okey);
  if (v < 0) return 99;
  let n = 0;
  for (const o of ids) {
    if (o === id) continue;
    const w = etkin(o, okey);
    if (w < 0) continue;
    if (w === v) n += 1.5;
    else if (degerSayi(w) === degerSayi(v)) n += 1;
    else if (degerRenk(w) === degerRenk(v)) {
      const a = degerSayi(v);
      const b = degerSayi(w);
      // 1, 13'ün ardından da gelebilir (12-13-1)
      const d = Math.min(Math.abs(a - b), a === 1 ? 14 - b : 99, b === 1 ? 14 - a : 99);
      if (d <= 2) n += 1.2;
    }
  }
  return n;
}

/**
 * 15 taşlık elden hangi taş atılmalı? Her farklı değeri atıp kalan 14 taşı çözer.
 * Bitiren atış varsa onu (okey atarak bitirmek yeğlenir), yoksa en çok taşı dizili bırakanı seçer.
 * @returns {{ at: number, bitis: 'per'|'cift'|null, kapsam: number, cift: number, sonuc: object }}
 */
export function enIyiAtis(ids, okey) {
  const denendi = new Set();
  let en = null;
  for (const id of ids) {
    const v = etkin(id, okey);
    if (denendi.has(v)) continue;
    denendi.add(v);
    const kalan = ids.filter((x) => x !== id);
    const sonuc = coz(kalan, okey);
    const cift = ciftSay(kalan, okey);
    const bitis = sonuc.kapsam === 14 ? 'per' : cift >= 7 ? 'cift' : null;
    // puan: bitirmek her şeyden önce; sonra dizili taş, sonra çift, sonra atılanın yalnızlığı
    const puan = (bitis ? 1000 + (v < 0 ? 50 : 0) : 0) + sonuc.kapsam * 10 + cift * 1.5 - yakinlik(id, ids, okey);
    if (!en || puan > en.puan) en = { at: id, bitis, kapsam: sonuc.kapsam, cift, sonuc, puan };
  }
  return en;
}

/** 14 taşlık elin değeri (yandan almaya değer mi?): dizili taş ve çift potansiyeli. */
export function elDegeri(ids, okey) {
  return coz(ids, okey).kapsam * 10 + ciftSay(ids, okey) * 1.5;
}

// ---------- Istaka dizme ----------

/**
 * Öbekleri ıstakaya yerleştirir: öbekler arasında bir boşluk, sığmayan öbek alt sıraya.
 * @param {number[][]} obekler
 * @param {number} sutun sıra başına yuva
 * @returns {(number|null)[]} 2·sutun yuva
 */
export function istakayaDiz(obekler, sutun = 15) {
  const yuva = new Array(sutun * 2).fill(null);
  let sira = 0;
  let x = 0;
  const tasan = [];
  for (const o of obekler) {
    if (!o.length) continue;
    if (x && x + o.length > sutun) {
      sira++;
      x = 0;
    }
    if (sira > 1 || o.length > sutun) {
      tasan.push(...o);
      continue;
    }
    o.forEach((id, i) => (yuva[sira * sutun + x + i] = id));
    x += o.length + 1;
  }
  // sığmayanlar boş yuvalara
  for (const id of tasan) {
    const i = yuva.indexOf(null);
    if (i >= 0) yuva[i] = id;
  }
  return yuva;
}

/** Klasik "seri diz": renge ve sayıya göre sırala, ardışık olmayan yerlerde öbeği böl. */
export function seriDiz(ids, okey) {
  const jok = ids.filter((id) => etkin(id, okey) < 0);
  const gercek = ids.filter((id) => etkin(id, okey) >= 0).sort((a, b) => etkin(a, okey) - etkin(b, okey) || a - b);
  const obekler = [];
  let o = [];
  for (const id of gercek) {
    const son = o[o.length - 1];
    if (son !== undefined && !(degerRenk(etkin(son, okey)) === degerRenk(etkin(id, okey)) && etkin(id, okey) - etkin(son, okey) === 1)) {
      obekler.push(o);
      o = [];
    }
    o.push(id);
  }
  if (o.length) obekler.push(o);
  if (jok.length) obekler.push(jok);
  return obekler;
}

/** "Çift diz": eş taşlar yan yana, tekler sonda. */
export function ciftDiz(ids, okey) {
  const jok = ids.filter((id) => etkin(id, okey) < 0);
  const say = new Map();
  for (const id of ids) {
    const v = etkin(id, okey);
    if (v < 0) continue;
    if (!say.has(v)) say.set(v, []);
    say.get(v).push(id);
  }
  const ciftler = [];
  const tekler = [];
  for (const [, l] of [...say].sort((a, b) => a[0] - b[0])) (l.length >= 2 ? ciftler : tekler).push(l.length >= 2 ? l : l[0]);
  // okeyleri teklerle eşle
  const obek = [];
  for (const c of ciftler) obek.push(c);
  const t = [...tekler];
  for (const j of jok) obek.push(t.length ? [t.shift(), j] : [j]);
  if (t.length) obek.push(t);
  return obek;
}

/** Çözücünün dizilimi: öbekler, sonra açıkta kalanlar. */
export function cozucuDiz(ids, okey) {
  const s = coz(ids, okey);
  return [...s.gruplar.map((g) => grupSirala(g.taslar, okey)), ...(s.acik.length ? [s.acik.sort((a, b) => etkin(a, okey) - etkin(b, okey))] : [])];
}

/** Istakadaki öbekler: bir sıradaki ardışık dolu yuvalar. */
export function istakaObekleri(yuva, sutun = 15) {
  const obekler = [];
  for (let s = 0; s < 2; s++) {
    let o = [];
    for (let x = 0; x < sutun; x++) {
      const id = yuva[s * sutun + x];
      if (id === null || id === undefined) {
        if (o.length) obekler.push(o);
        o = [];
      } else o.push(id);
    }
    if (o.length) obekler.push(o);
  }
  return obekler;
}

/** Taşın okunur adı. */
export function tasAdi(id, okey) {
  if (id >= 104) return `sahte okey (${RENK_ADI[okey.renk]} ${okey.sayi})`;
  const t = tas(id);
  return `${RENK_ADI[t.renk]} ${t.sayi}${okey && okeyMi(id, okey) ? ' (okey)' : ''}`;
}
