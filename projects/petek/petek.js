// Petek fiziği: DOM'a dokunmaz, node'da da çalışır.
//
// Birimler: hücre merkezleri arası uzaklık a = 1, zaman saniye, sıcaklık °C.
// Her hücre, merkezinden K yönde ölçülen yarıçaplarla (kutupsal halka) tutulur. Arılar hücreyi yuvarlak örer.
// Mum ısınınca akışkanlaşır (Karihaloo ve ark. 2013: yaklaşık 45 °C'de mum akan bir sıvı gibi davranır):
//  - iç basınç hücreyi komşusuyla arasındaki duvar düzlemine doğru iter (iki komşunun ortası, yarım duvar kalınlığı içeride),
//  - yüzey gerilimi halkayı düzleştirir (kutupsal Laplace: köşeleri yuvarlar),
//  - kavşaklardaki fazla mum duvarlara akar, hücrenin hedef alanı büyür.
// Soğuyan mum katılaşır, biçim donar. 62 °C'nin üstünde mum erir, hücre çöker.

export const K = 48;
export const DUVAR = 0.08;
export const R0 = 0.5 - DUVAR / 2;
export const AMBIYANS = 35;
export const YUMUSAMA = 37;
export const AKMA = 45;
export const ERIME = 62;
export const ALTIGEN_ESIK = 0.7;

const ACILAR = Array.from({ length: K }, (_, k) => (2 * Math.PI * k) / K);
const COS = ACILAR.map(Math.cos);
const SIN = ACILAR.map(Math.sin);
const KOK3 = Math.sqrt(3);

/** Tohumlu rastgele sayı (mulberry32). */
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

/** Mumun akışkanlığı: 37 °C altında katı (0), 45 °C ve üstünde tam akışkan (1). */
export function akiskanlik(T) {
  const x = Math.min(1, Math.max(0, (T - YUMUSAMA) / (AKMA - YUMUSAMA)));
  return x * x * (3 - 2 * x);
}

/** Kutupsal halkanın alanı. */
export function alan(r) {
  let s = 0;
  const d = Math.sin((2 * Math.PI) / K) / 2;
  for (let k = 0; k < K; k++) s += r[k] * r[(k + 1) % K] * d;
  return s;
}

/** Kutupsal halkanın çevresi. */
export function cevre(r) {
  let s = 0;
  for (let k = 0; k < K; k++) {
    const j = (k + 1) % K;
    s += Math.hypot(r[j] * COS[j] - r[k] * COS[k], r[j] * SIN[j] - r[k] * SIN[k]);
  }
  return s;
}

/**
 * Petek ızgarası: yatay sıralar, tek sıralar yarım hücre kayık. Merkezlere küçük bir sapma eklenir
 * (arılar hücreleri kusursuz bir ızgaraya örmez; gerçek peteklerde de altıgenler düzensizdir).
 */
export function petekKur({ sutun = 11, satir = 9, sapma = 0.06, tohum = 1, dolu = 2 } = {}) {
  const rnd = rastgele(tohum);
  const hucreler = [];
  for (let s = 0; s < satir; s++) {
    for (let c = 0; c < sutun; c++) {
      const x = c + (s % 2 ? 0.5 : 0) + (rnd() - 0.5) * 2 * sapma;
      const y = s * (KOK3 / 2) + (rnd() - 0.5) * 2 * sapma;
      hucreler.push({ i: hucreler.length, s, c, x, y, r: new Float64Array(K), A0: 0, T: AMBIYANS, durum: 'bos', yapim: 0, bal: 0, sogukSure: 0, akmaSure: 0, orme: 0, erime: 0, alt: 0, kapali: false, komsu: [] });
    }
  }
  const at = (s, c) => (s >= 0 && s < satir && c >= 0 && c < sutun ? s * sutun + c : -1);
  for (const h of hucreler) {
    const tek = h.s % 2;
    const adaylar = [[h.s, h.c - 1], [h.s, h.c + 1], [h.s - 1, h.c - 1 + tek], [h.s - 1, h.c + tek], [h.s + 1, h.c - 1 + tek], [h.s + 1, h.c + tek]];
    h.komsu = adaylar.map(([s, c]) => at(s, c)).filter((j) => j >= 0);
  }
  const p = { sutun, satir, hucreler, zaman: 0, damlalar: [], rnd, kirli: true, genislik: sutun - 0.5 + 1, yukseklik: (satir - 1) * (KOK3 / 2) + 1 };
  // Üstteki sıralar baştan örülü: petek tepedeki çıtadan aşağı doğru büyür.
  for (const h of hucreler) if (h.s < dolu) or(p, h, 1);
  onbellek(p);
  return p;
}

/** Hücreyi örmeye başlat (yapim 0→1 arası büyür). */
export function or(p, h, yapim = 0) {
  h.durum = yapim >= 1 ? 'hucre' : 'yapim';
  h.yapim = yapim;
  h.T = Math.max(h.T, AMBIYANS);
  h.bal = 0;
  h.erime = 0;
  h.akmaSure = 0;
  h.orme = 0;
  const r = R0 * Math.max(0.05, yapim);
  h.r.fill(r);
  h.A0 = Math.PI * R0 * R0;
  sinirla(p, h);
  p.kirli = true;
}

/**
 * Önbellek: her hücrenin kapalı olup olmadığı ve altıgenliği. Komşuluk değişince (örme, erime) hepsi,
 * yoksa yalnız biçimi değişen (akan, örülen) hücreler yeniden hesaplanır.
 */
export function onbellek(p, yalniz = null) {
  for (const h of p.hucreler) {
    if (!p.kirli && yalniz && !yalniz(h)) continue;
    h.kapali = kapaliMi(p, h);
    h.alt = h.durum === 'hucre' && h.kapali ? altigenlik(p, h) : 0;
  }
  p.kirli = false;
}

const etkin = (h) => h.durum === 'hucre' || h.durum === 'yapim';

/**
 * Her yöndeki en büyük yarıçap: etkin komşularla arasındaki duvarın iç yüzü. Komşusu olmayan (kenar) yönde
 * mum serbesttir; orada yarıçap R0'ın biraz üstüne çıkabilir.
 * Sonuç ikinci dizide: o yön bir komşuya mı bakıyor (true) yoksa serbest mi.
 */
export function enBuyuk(p, h, out = new Float64Array(K), kapali = null) {
  const serbest = R0 * 1.08;
  out.fill(serbest);
  if (kapali) kapali.fill(0);
  for (const j of h.komsu) {
    const n = p.hucreler[j];
    if (!etkin(n)) continue;
    const dx = n.x - h.x;
    const dy = n.y - h.y;
    const L = Math.hypot(dx, dy);
    const d = L / 2 - DUVAR / 2;
    const ux = dx / L;
    const uy = dy / L;
    for (let k = 0; k < K; k++) {
      const c = COS[k] * ux + SIN[k] * uy;
      if (c <= 1e-3) continue;
      const m = d / c;
      if (m < out[k]) {
        out[k] = m;
        if (kapali) kapali[k] = 1;
      }
    }
  }
  return out;
}

/** Hücre komşularıyla tümüyle çevrili mi (kenar hücresi değil). */
export function kapaliMi(p, h) {
  return h.komsu.length === 6 && h.komsu.every((j) => etkin(p.hucreler[j]));
}

const _rmax = new Float64Array(K);

function sinirla(p, h) {
  enBuyuk(p, h, _rmax);
  for (let k = 0; k < K; k++) if (h.r[k] > _rmax[k]) h.r[k] = _rmax[k];
}

/**
 * Altıgenlik: hücrenin alanı içine sığan en büyük daireden (0) duvarların çizdiği çokgene (1) ne kadar yaklaştı.
 * Yalnız kapalı hücrelerde anlamlıdır.
 */
export function altigenlik(p, h) {
  enBuyuk(p, h, _rmax);
  let ic = Infinity;
  for (let k = 0; k < K; k++) ic = Math.min(ic, _rmax[k]);
  const Aic = Math.PI * ic * ic;
  const Avor = alan(_rmax);
  if (Avor - Aic < 1e-6) return 1;
  return Math.min(1, Math.max(0, (alan(h.r) - Aic) / (Avor - Aic)));
}

/**
 * Mum tasarrufu: kapalı hücrelerde duvar ve kavşaklarda kalan mumun, yuvarlak hücrelerle örülmüş aynı peteğe oranla
 * ne kadar azaldığı. Altıgen petek aynı bal hacmini daha az mumla tutar.
 */
export function mumOrani(p) {
  let simdi = 0;
  let yuvarlak = 0;
  for (const h of p.hucreler) {
    if (h.durum !== 'hucre' || !h.kapali) continue;
    // Duvarsız Voronoi alanı: komşulara uzaklığın yarısı.
    enBuyuk(p, h, _rmax);
    let ic = Infinity;
    for (let k = 0; k < K; k++) ic = Math.min(ic, _rmax[k]);
    const kafes = alan(_rmax.map((v) => v + DUVAR / 2));
    simdi += kafes - alan(h.r);
    yuvarlak += kafes - Math.PI * ic * ic;
  }
  return yuvarlak > 0 ? 1 - simdi / yuvarlak : 0;
}

/** Ayarlar: testler ve arayüz aynı sayıları kullanır. */
export const AYAR = {
  basinc: 2.2,       // alan açığını kapatma hızı
  gerilim: 6,        // yüzey gerilimi (kutupsal Laplace katsayısı; açık adımda kararlılık için dt·gerilim < 0,5)
  akma: 0.35,        // kavşak mumunun duvarlara akma hızı (hedef alanın büyümesi)
  sogutma: 0.35,     // ortama ısı kaybı (1/s)
  yayilma: 0.15,     // komşuya ısı geçişi (1/s); mum ısıyı kötü iletir
  ariIsi: 6.0,       // bir arının kas titremesiyle ürettiği ısı (°C/s, hücreye)
  yapimSure: 2.2,    // bir hücreyi örme süresi (s)
};

const _r2 = new Float64Array(K);
const _kap = new Uint8Array(K);

/**
 * Bir adım ilerlet.
 * @param {object} p petek
 * @param {number} dt saniye
 * @param {Float64Array|number[]} isi hücre başına dışarıdan gelen ısı (°C/s), arılardan
 */
export function adim(p, dt, isi = null) {
  const H = p.hucreler;
  p.zaman += dt;

  // 1) Sıcaklık: arı ısısı, ortama kayıp, komşuya yayılma.
  const yeniT = new Float64Array(H.length);
  for (const h of H) {
    let dT = (isi ? isi[h.i] : 0) - AYAR.sogutma * (h.T - AMBIYANS);
    for (const j of h.komsu) dT += AYAR.yayilma * (H[j].T - h.T) * (etkin(H[j]) ? 1 : 0.3);
    yeniT[h.i] = h.T + dT * dt;
  }
  for (const h of H) h.T = yeniT[h.i];

  // 2) Erime: mum 62 °C'yi geçince hücre çöker, mum damlar.
  for (const h of H) {
    if (etkin(h) && h.T >= ERIME) {
      h.durum = 'erimis';
      h.erime = 0;
      p.kirli = true;
      h.bal = 0;
      for (let n = 0; n < 4; n++) p.damlalar.push({ x: h.x + (p.rnd() - 0.5) * 0.5, y: h.y + (p.rnd() - 0.2) * 0.3, vy: p.rnd() * 0.3, yas: 0, boy: 0.08 + p.rnd() * 0.08 });
    }
  }
  for (const h of H) {
    if (h.durum !== 'erimis') continue;
    h.erime += dt;
    // Soğuyup katılaşınca hücre yeniden örülebilir.
    if (h.erime > 3 && h.T < AKMA - 3) {
      h.durum = 'bos';
      h.r.fill(0);
      p.kirli = true;
    }
  }

  // 3) Yapım: arılar yeni hücreyi yuvarlak örer.
  for (const h of H) {
    if (h.durum !== 'yapim') continue;
    h.yapim = Math.min(1, h.yapim + dt / AYAR.yapimSure);
    const hedef = R0 * h.yapim;
    for (let k = 0; k < K; k++) h.r[k] = Math.max(h.r[k], hedef);
    sinirla(p, h);
    if (h.yapim >= 1) h.durum = 'hucre';
  }

  // 4) Akış: yalnız ısınmış mum biçim değiştirir.
  for (const h of H) {
    if (h.durum !== 'hucre') continue;
    const m = akiskanlik(h.T);
    h.akmaSure += m * dt; // ne kadar akış gördü: varacağı biçime vardıysa arılar ısıtmayı bırakır
    h.akti = m > 0;
    if (m <= 0) continue;
    enBuyuk(p, h, _rmax, _kap);
    // Kavşaklardaki mum duvarlara akar: hedef alan duvarların izin verdiği alana yaklaşır.
    let Amax = 0;
    for (let k = 0; k < K; k++) _r2[k] = _rmax[k];
    Amax = alan(_r2);
    h.A0 += (Amax - h.A0) * Math.min(1, AYAR.akma * m * dt);
    const A = alan(h.r);
    const basinc = AYAR.basinc * (h.A0 / Math.max(A, 1e-6) - 1);
    const ort = Math.sqrt(A / Math.PI);
    for (let k = 0; k < K; k++) {
      const lap = h.r[(k + K - 1) % K] + h.r[(k + 1) % K] - 2 * h.r[k];
      // Serbest kenarda (komşusuz) yüzey gerilimi daireye çeker: yuvarlak dış hücreler kalır.
      const geri = _kap[k] ? 0 : (ort - h.r[k]) * 0.5;
      _r2[k] = h.r[k] + m * dt * (basinc * ort + AYAR.gerilim * lap + geri);
    }
    for (let k = 0; k < K; k++) h.r[k] = Math.min(_rmax[k], Math.max(R0 * 0.3, _r2[k]));
  }

  onbellek(p, (h) => h.akti || h.durum === 'yapim');
  for (const h of H) h.akti = false;

  // 5) Bal: soğumuş altıgen hücreleri arılar balla doldurur.
  for (const h of H) {
    if (h.durum !== 'hucre') continue;
    if (h.T < 39) h.sogukSure += dt;
    else h.sogukSure = 0;
    if (h.sogukSure > 2 && h.kapali && h.alt >= ALTIGEN_ESIK) h.bal = Math.min(1, h.bal + dt * 0.12);
  }

  // 6) Damlalar.
  for (const d of p.damlalar) {
    d.vy += 2.5 * dt;
    d.y += d.vy * dt;
    d.yas += dt;
  }
  p.damlalar = p.damlalar.filter((d) => d.yas < 3 && d.y < p.yukseklik + 2);
}

/** Örülebilecek hücreler: boş, ve ya en üst sırada ya da örülmüş bir komşusu var. */
export function cephe(p) {
  return p.hucreler.filter((h) => h.durum === 'bos' && (h.s === 0 || h.komsu.some((j) => p.hucreler[j].durum === 'hucre')));
}

/** Özet sayılar. */
export function ozet(p) {
  let hucre = 0;
  let kapali = 0;
  let altigen = 0;
  let erimis = 0;
  let toplamT = 0;
  let enSicak = -Infinity;
  let bal = 0;
  for (const h of p.hucreler) {
    if (h.durum === 'erimis') erimis++;
    if (!etkin(h)) continue;
    hucre++;
    toplamT += h.T;
    enSicak = Math.max(enSicak, h.T);
    bal += h.bal;
    if (h.durum === 'hucre' && h.kapali) {
      kapali++;
      if (h.alt >= ALTIGEN_ESIK) altigen++;
    }
  }
  return { hucre, kapali, altigen, erimis, bal, ortT: hucre ? toplamT / hucre : AMBIYANS, enSicak: hucre ? enSicak : AMBIYANS, mum: mumOrani(p), toplam: p.hucreler.length };
}
