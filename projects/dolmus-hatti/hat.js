// Dolmuş hattı benzetimi (DOM'suz). Halka bir hatta araçlar dolaşır; yolcular duraklara rastgele (Poisson)
// gelir, gidecekleri durağa göre biner ve iner. Kümelenmenin (bunching) kaynağı geri beslemedir: geciken araç
// durakta birikmiş daha çok yolcu bulur, bindirmek uzun sürer, daha da gecikir; arkasındaki araç boşalmış
// duraklardan hızla geçer ve yetişir. Sonunda araçlar ikişer üçer gelir, aralarında uzun boşluklar kalır.

export const DURAKLAR = [
  { ad: 'Garaj', x: 0, agirlik: 1.4 },
  { ad: 'Çarşı', x: 900, agirlik: 1.6 },
  { ad: 'Hükümet', x: 1750, agirlik: 1.1 },
  { ad: 'Hastane', x: 2800, agirlik: 1.3 },
  { ad: 'Lise', x: 3700, agirlik: 0.9 },
  { ad: 'Sanayi', x: 4900, agirlik: 0.8 },
  { ad: 'Köprübaşı', x: 5900, agirlik: 1.0 },
  { ad: 'Pazar yeri', x: 6800, agirlik: 1.3 },
  { ad: 'Üniversite', x: 7900, agirlik: 1.5 },
  { ad: 'Stadyum', x: 8900, agirlik: 0.7 },
  { ad: 'Yeni Mahalle', x: 9900, agirlik: 1.0 },
  { ad: 'İskele', x: 10900, agirlik: 1.4 },
];
export const UZUNLUK = 12000; // m, halka
export const KAPASITE = 14; // dolmuşta ayakta yolcu yok
export const HIZ = 8.5; // m/s (~30 km/sa), trafik dalgalanmasından önce
export const KAPI = 7; // s, durup kalkma ve kapı payı
export const INIS = 1.5; // s, inen yolcu başına
export const DT = 0.5; // s, benzetim adımı
const BOSLUK = 18; // m, sollama yoksa öndeki araçla en az aralık
const TUTMA_EN_COK = 120; // s, aralık tutmada en uzun bekleme
const DOLMA_EN_COK = 240; // s, "dolmadan kalkmaz"da en uzun bekleme
export const KONTROL = [0, 4, 8]; // aralık tutulan duraklar

export const ONLEMLER = {
  yok: 'Önlem yok',
  aralik: 'Aralık tut (kontrol duraklarında bekle)',
  dolmus: 'Dolmadan kalkmaz (garajda dolana dek bekle)',
};

/** Tohumlu rastgele sayı üreteci (mulberry32). */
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

/** Halkada a'dan ileri doğru b'ye uzaklık (0 ≤ d < UZUNLUK). */
export const ileri = (a, b) => (((b - a) % UZUNLUK) + UZUNLUK) % UZUNLUK;

export const VARSAYILAN = {
  arac: 7,
  yogunluk: 0.45, // yolcu / dakika / durak (ortalama)
  binis: 3.5, // s, binen yolcu başına (para uzatma: "şoför bey iki kişi")
  trafik: 0.15, // hız dalgalanması (0–0,4)
  sollama: true,
  inecekVar: true, // durak dışı iniş: yolcu tam gideceği yerde "inecek var" der
  onlem: 'yok',
  tohum: 1,
};

/**
 * Yeni benzetim. Araçlar eşit aralıkla dizilir; duraklarda yolcu yoktur.
 * @param {Partial<typeof VARSAYILAN>} ayar
 */
export function yeniHat(ayar = {}) {
  const a = { ...VARSAYILAN, ...ayar };
  const r = rastgele(a.tohum);
  const araclar = [];
  for (let i = 0; i < a.arac; i++) araclar.push(yeniArac(i, (UZUNLUK * i) / a.arac));
  // Ters sıra: 0 numaralı araç önde, 1 onun arkasında… (konumlar artarak sıralı olsun diye x'i azalt)
  araclar.forEach((v, i) => (v.x = ileri(0, -(UZUNLUK * i) / a.arac)));
  const h = {
    ayar: a,
    r,
    t: 0,
    araclar,
    duraklar: DURAKLAR.map((d) => ({ ...d, bekleyen: [] })),
    // ölçümler
    bindi: 0,
    beklemeToplam: 0,
    beklemeler: [], // [biniş zamanı, bekleme] çiftleri (kayan pencere)
    gecisler: DURAKLAR.map(() => []), // durak → araç geçiş zamanları
    tasinan: 0,
    yolculukToplam: 0,
    olaylar: [],
  };
  return h;
}

function yeniArac(no, x) {
  return {
    no,
    x,
    v: HIZ,
    yolcular: [], // {hedefX, binis, gelis}
    durum: 'yol', // 'yol' | 'durak' | 'tutma' | 'inis'
    kalan: 0, // durakta kalan iş süresi (s)
    durak: -1, // en son durduğu durak
    tutmaBitis: 0,
    hizCarpan: 1,
    hizSayac: 0,
    gecikme: 0, // dışarıdan verilen (Geciktir)
    iz: [], // [t, x] örnekleri
  };
}

/** Bir sonraki durak (konumdan ileride, en yakın). */
export function sonrakiDurak(x) {
  let en = 0;
  let enD = Infinity;
  DURAKLAR.forEach((d, i) => {
    const u = ileri(x, d.x);
    if (u > 0.01 && u < enD) {
      enD = u;
      en = i;
    }
  });
  return [en, enD];
}

/** Yolcu üret: her durakta λ·dt olasılıkla (dt küçük, Poisson yaklaşımı). */
function yolcuGelsin(h) {
  const a = h.ayar;
  const toplamAgirlik = DURAKLAR.reduce((s, d) => s + d.agirlik, 0);
  for (const [i, d] of h.duraklar.entries()) {
    const lambda = (a.yogunluk / 60) * (d.agirlik * DURAKLAR.length) / toplamAgirlik; // yolcu/s
    let p = lambda * DT;
    while (p > 0) {
      if (h.r() < Math.min(p, 1)) {
        // gidilecek yer: 1–6 durak ötesi; "inecek var" açıksa o aralıkta rastgele bir nokta
        const kac = 1 + Math.floor(h.r() * 6);
        const hedefDurak = (i + kac) % DURAKLAR.length;
        let hedefX = DURAKLAR[hedefDurak].x;
        if (a.inecekVar) {
          const onceki = DURAKLAR[(hedefDurak - 1 + DURAKLAR.length) % DURAKLAR.length].x;
          hedefX = (onceki + ileri(onceki, hedefX) * (0.15 + 0.85 * h.r())) % UZUNLUK;
        }
        d.bekleyen.push({ gelis: h.t, hedefX, hedefDurak });
      }
      p -= 1;
    }
  }
}

/** Öndeki araçla aralık (m) ve öndeki araç. */
function onundeki(h, v) {
  let en = null;
  let enD = Infinity;
  for (const w of h.araclar) {
    if (w === v) continue;
    const d = ileri(v.x, w.x);
    if (d > 0 && d < enD) {
      enD = d;
      en = w;
    }
  }
  return [en, enD];
}

/** Hedef aralık (s): bir turun araç sayısına bölümü, ortalama tur süresinden. */
export function hedefAralik(h) {
  const tur = turSuresiTahmini(h);
  return tur / h.araclar.length;
}
function turSuresiTahmini(h) {
  const a = h.ayar;
  // yolda geçen süre + duraklarda ortalama bekleme (yolcu sayısıyla)
  const yol = UZUNLUK / HIZ;
  const yolcuTur = (a.yogunluk / 60) * DURAKLAR.length; // yolcu/s bütün hatta
  const durakBasi = KAPI + ((yolcuTur * (yol + DURAKLAR.length * KAPI)) / h.araclar.length / DURAKLAR.length) * (a.binis + INIS);
  return yol + DURAKLAR.length * Math.min(durakBasi, 60);
}

/** Araç ilerisindeki aracın geçtiği son zamana göre ileri aralık (s). */
function ileriAralikSn(h, v) {
  const [on, d] = onundeki(h, v);
  if (!on) return Infinity;
  return d / HIZ;
}

/** Bir adım (DT saniye). */
export function adim(h) {
  const a = h.ayar;
  h.t += DT;
  yolcuGelsin(h);
  for (const v of h.araclar) {
    // trafik: hız çarpanı birkaç saniyede bir yenilenir
    if ((v.hizSayac -= DT) <= 0) {
      v.hizSayac = 8 + h.r() * 12;
      v.hizCarpan = 1 + a.trafik * (h.r() * 2 - 1);
    }
    if (v.gecikme > 0) {
      v.gecikme = Math.max(0, v.gecikme - DT);
      v.v = 0;
      continue;
    }
    if (v.durum === 'durak' || v.durum === 'inis') {
      v.kalan -= DT;
      v.v = 0;
      if (v.durum === 'durak') durakta(h, v);
      if (v.kalan <= 0) kalkis(h, v);
      continue;
    }
    if (v.durum === 'tutma') {
      v.v = 0;
      if (v.durak >= 0) durakta(h, v); // beklerken gelen yolcu da biner
      if (h.t >= v.tutmaBitis || tutmaBitsinMi(h, v)) {
        v.durum = 'yol';
        gecti(h, v.durak);
      }
      continue;
    }
    // yolda
    let hiz = HIZ * v.hizCarpan;
    if (!a.sollama) {
      const [, d] = onundeki(h, v);
      if (d < BOSLUK + hiz * DT) hiz = Math.max(0, (d - BOSLUK) / DT);
    }
    const yol = hiz * DT;
    // bu adımda geçilen durak ya da inecek yolcu
    const [di, dd] = sonrakiDurak(v.x);
    const inecek = inecekYolcu(v, yol);
    if (inecek && inecek.u <= Math.min(yol, dd)) {
      v.x = (v.x + inecek.u) % UZUNLUK;
      v.v = hiz;
      durakDisiInis(h, v);
      continue;
    }
    if (dd <= yol) {
      v.x = DURAKLAR[di].x;
      v.v = hiz;
      durakaGel(h, v, di);
      continue;
    }
    v.x = (v.x + yol) % UZUNLUK;
    v.v = hiz;
  }
  // iz (çizelge için)
  if (Math.round(h.t / DT) % 4 === 0) {
    for (const v of h.araclar) {
      v.iz.push(h.t, v.x);
      if (v.iz.length > 2 * 2400) v.iz.splice(0, 2);
    }
  }
}

function inecekYolcu(v, yol) {
  let en = null;
  for (const y of v.yolcular) {
    if (y.hedefDurak !== undefined && DURAKLAR[y.hedefDurak].x === y.hedefX) continue; // durakta inecek
    const u = ileri(v.x, y.hedefX);
    if (u > 0 && u <= yol && (!en || u < en.u)) en = { y, u };
  }
  return en;
}

function durakDisiInis(h, v) {
  const inenler = v.yolcular.filter((y) => Math.abs(ileri(y.hedefX, v.x)) < 0.5 || ileri(y.hedefX, v.x) > UZUNLUK - 0.5);
  v.yolcular = v.yolcular.filter((y) => !inenler.includes(y));
  for (const y of inenler) yolcuIndi(h, y);
  v.durum = 'inis';
  v.kalan = KAPI * 0.6 + INIS * inenler.length;
}

function yolcuIndi(h, y) {
  h.tasinan++;
  h.yolculukToplam += h.t - y.binis;
}

/** Araç duraktan ayrıldı (durup kalktı ya da durmadan geçti): yolcunun gördüğü aralık kalkıştan kalkışadır. */
function gecti(h, di) {
  h.gecisler[di].push(h.t);
  if (h.gecisler[di].length > 400) h.gecisler[di].shift();
}

function durakaGel(h, v, di) {
  v.durak = di;
  const inenler = v.yolcular.filter((y) => y.hedefDurak === di && Math.abs(ileri(DURAKLAR[di].x, y.hedefX)) < 0.5);
  v.yolcular = v.yolcular.filter((y) => !inenler.includes(y));
  for (const y of inenler) yolcuIndi(h, y);
  const d = h.duraklar[di];
  const binecek = Math.min(d.bekleyen.length, KAPASITE - v.yolcular.length);
  const kontrol = h.ayar.onlem === 'aralik' && KONTROL.includes(di);
  const dolmus = h.ayar.onlem === 'dolmus' && di === 0;
  if (inenler.length === 0 && binecek === 0 && !kontrol && !dolmus) return gecti(h, di); // durmadan geç
  v.durum = 'durak';
  v.kalan = KAPI + INIS * inenler.length;
  durakta(h, v);
}

/** Durakta beklerken: kapasite elverdikçe yolcu bindir; her binen süreyi uzatır. */
function durakta(h, v) {
  const d = h.duraklar[v.durak];
  while (d.bekleyen.length && v.yolcular.length < KAPASITE) {
    const y = d.bekleyen.shift();
    y.binis = h.t;
    const w = h.t - y.gelis;
    h.bindi++;
    h.beklemeToplam += w;
    h.beklemeler.push(h.t, w);
    if (h.beklemeler.length > 2 * 6000) h.beklemeler.splice(0, 2);
    v.yolcular.push(y);
    if (v.durum === 'durak') v.kalan += h.ayar.binis;
  }
}

function kalkis(h, v) {
  const a = h.ayar;
  if (v.durum === 'inis') {
    v.durum = 'yol';
    return;
  }
  const tut = (a.onlem === 'aralik' && KONTROL.includes(v.durak)) || (a.onlem === 'dolmus' && v.durak === 0);
  if (tut && v.durum === 'durak' && !tutmaBitsinMi(h, v)) {
    v.durum = 'tutma';
    v.tutmaBitis = h.t + (a.onlem === 'dolmus' ? DOLMA_EN_COK : TUTMA_EN_COK);
    return;
  }
  v.durum = 'yol';
  gecti(h, v.durak);
}

function tutmaBitsinMi(h, v) {
  if (h.ayar.onlem === 'dolmus') return v.yolcular.length >= KAPASITE;
  // ileri aralık hedefin %85'ine ulaşınca kalk; arkadaki araç çok yaklaştıysa da bekleme
  const hedef = hedefAralik(h);
  return ileriAralikSn(h, v) >= 0.85 * hedef;
}

/** Bir aracı dışarıdan geciktir (kaza, trafik ışığı, yakıt). */
export function geciktir(h, no, sn = 60) {
  const v = h.araclar.find((w) => w.no === no) ?? h.araclar[0];
  v.gecikme += sn;
  h.olaylar.push({ t: h.t, tur: 'gecikme', no: v.no, sn });
}

/** Araçları yeniden eşit aralıkla diz (yolcular araçta kalır). */
export function esitDiz(h) {
  const sirali = [...h.araclar].sort((p, q) => q.x - p.x);
  const bas = sirali[0].x;
  sirali.forEach((v, i) => {
    v.x = ileri(0, bas - (UZUNLUK * i) / sirali.length);
    v.durum = 'yol';
    v.kalan = 0;
    v.gecikme = 0;
  });
}

/** Ölçümler: ortalama bekleme, aralıkların değişkenlik katsayısı, kümelenme oranı, doluluk. */
export function ozet(h, pencere = 3600) {
  const bas = h.t - pencere;
  const araliklar = [];
  for (const g of h.gecisler) {
    const son = g.filter((t) => t >= bas);
    for (let i = 1; i < son.length; i++) araliklar.push(son[i] - son[i - 1]);
  }
  const ort = araliklar.length ? araliklar.reduce((s, x) => s + x, 0) / araliklar.length : 0;
  const sd = araliklar.length ? Math.sqrt(araliklar.reduce((s, x) => s + (x - ort) ** 2, 0) / araliklar.length) : 0;
  const cv = ort ? sd / ort : 0;
  const kume = araliklar.length ? araliklar.filter((x) => x < 0.25 * ort).length / araliklar.length : 0;
  let bt = 0;
  let bn = 0;
  for (let i = 0; i < h.beklemeler.length; i += 2) {
    if (h.beklemeler[i] < bas) continue;
    bt += h.beklemeler[i + 1];
    bn++;
  }
  const bekleme = bn ? bt / bn : 0;
  const bekleyen = h.duraklar.reduce((s, d) => s + d.bekleyen.length, 0);
  const doluluk = h.araclar.reduce((s, v) => s + v.yolcular.length, 0) / (h.araclar.length * KAPASITE);
  // Bekleme paradoksu: rastgele gelen yolcunun beklediği E[H]/2·(1+CV²)
  const beklenen = (ort / 2) * (1 + cv * cv);
  return { aralik: ort, cv, kume, bekleme, beklenen, bekleyen, doluluk, bindi: h.bindi, tasinan: h.tasinan, n: araliklar.length };
}
