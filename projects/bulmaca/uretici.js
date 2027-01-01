// Bulmaca üreticisi: sözlükten tohumlu rastgele seçimle, sözcükleri birbirini kesecek biçimde kare ızgaraya
// yerleştirir. Saf işlevler; DOM'a dokunmaz. Aynı tohum ve boyut her zaman aynı bulmacayı verir.
//
// Kurallar (gazete bulmacasındaki gibi):
//  - Her sözcük en az bir başka sözcüğü keser (ilki hariç); bulmaca tek parçadır.
//  - Sözcüğün hemen önü ve arkası kara karedir (ya da ızgaranın kenarı): sözcük uzatılamaz.
//  - Yeni yazılan bir harfin yanında, kesişme dışında, başka harf olamaz: istenmeden oluşan sözcük yok.
//  - Aynı sözcük iki kez kullanılmaz.

export const YATAY = 0;
export const DIKEY = 1;

/** Dizgeden 32 bitlik tohum (FNV-1a). */
export function tohumSayisi(metin) {
  let h = 0x811c9dc5;
  for (const c of String(metin)) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** mulberry32: küçük, hızlı, tohumlanabilir üreteç. [0, 1) döner. */
export function uretec(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function karistir(dizi, rnd) {
  const d = dizi.slice();
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

/**
 * Sözcük (r, c) başlangıcıyla yon doğrultusunda yazılabilir mi? Yazılabiliyorsa kesişme sayısını, değilse -1 döner.
 * @param {string[]} harf N*N, boş kare ''
 * @param {Uint8Array} yonler her karede o kareden geçen doğrultuların bit maskesi (1 yatay, 2 dikey)
 */
export function yerlesim(harf, yonler, N, kelime, r, c, yon) {
  const dr = yon === DIKEY ? 1 : 0;
  const dc = yon === YATAY ? 1 : 0;
  const L = kelime.length;
  const sonR = r + dr * (L - 1);
  const sonC = c + dc * (L - 1);
  if (r < 0 || c < 0 || sonR >= N || sonC >= N) return -1;
  const dolu = (rr, cc) => rr >= 0 && cc >= 0 && rr < N && cc < N && harf[rr * N + cc] !== '';
  // önü ve arkası boş olmalı
  if (dolu(r - dr, c - dc) || dolu(sonR + dr, sonC + dc)) return -1;
  const bit = yon === YATAY ? 1 : 2;
  let kesisme = 0;
  let yeni = 0;
  for (let i = 0; i < L; i++) {
    const rr = r + dr * i;
    const cc = c + dc * i;
    const k = rr * N + cc;
    const h = harf[k];
    if (h === '') {
      // yanlarda (dik doğrultuda) harf olmamalı
      if (dolu(rr - dc, cc - dr) || dolu(rr + dc, cc + dr)) return -1;
      yeni++;
    } else {
      if (h !== kelime[i] || yonler[k] & bit) return -1;
      kesisme++;
    }
  }
  return yeni === 0 ? -1 : kesisme;
}

function yaz(harf, yonler, N, kelime, r, c, yon) {
  const dr = yon === DIKEY ? 1 : 0;
  const dc = yon === YATAY ? 1 : 0;
  const bit = yon === YATAY ? 1 : 2;
  for (let i = 0; i < kelime.length; i++) {
    const k = (r + dr * i) * N + c + dc * i;
    harf[k] = kelime[i];
    yonler[k] |= bit;
  }
}

/** Bir denemede ızgarayı doldurur. Yerleşen sözcükleri döner. */
function dene(sozluk, N, rnd, hedef) {
  const harf = new Array(N * N).fill('');
  const yonler = new Uint8Array(N * N);
  const uygun = karistir(sozluk.filter((s) => s.kelime.length <= N), rnd);
  const kullanilan = new Set();
  const yerlesen = [];

  // İlk sözcük: uzunca, ortadan geçen bir satıra ya da sütuna.
  const uzun = uygun.filter((s) => s.kelime.length >= Math.min(N - 2, 7));
  const ilk = (uzun.length ? uzun : uygun)[Math.floor(rnd() * (uzun.length || uygun.length))];
  const yon0 = rnd() < 0.5 ? YATAY : DIKEY;
  const orta = Math.floor(N / 2);
  const bas = Math.floor(rnd() * (N - ilk.kelime.length + 1));
  const [r0, c0] = yon0 === YATAY ? [orta, bas] : [bas, orta];
  yaz(harf, yonler, N, ilk.kelime, r0, c0, yon0);
  yerlesen.push({ ...ilk, r: r0, c: c0, yon: yon0 });
  kullanilan.add(ilk.kelime);

  // Harf → o harfin bulunduğu kareler (yeni yazdıkça güncellenir)
  const konumlar = new Map();
  const konumEkle = () => {
    konumlar.clear();
    for (let k = 0; k < harf.length; k++) {
      if (!harf[k]) continue;
      if (!konumlar.has(harf[k])) konumlar.set(harf[k], []);
      konumlar.get(harf[k]).push(k);
    }
  };
  konumEkle();

  let bosTur = 0;
  let sira = 0;
  while (yerlesen.length < hedef && bosTur < 3) {
    // Her turda sözlükten bir dilim aday dene; en çok kesişen (eşitlikte rastgele) yerleşimi seç.
    let enIyi = null;
    let enIyiPuan = -1;
    let bakilan = 0;
    for (let n = 0; n < uygun.length && bakilan < 70; n++) {
      const aday = uygun[(sira + n) % uygun.length];
      if (kullanilan.has(aday.kelime)) continue;
      bakilan++;
      const w = aday.kelime;
      for (let i = 0; i < w.length; i++) {
        const yerler = konumlar.get(w[i]);
        if (!yerler) continue;
        for (const k of yerler) {
          const kr = Math.floor(k / N);
          const kc = k % N;
          for (const yon of [YATAY, DIKEY]) {
            const r = yon === DIKEY ? kr - i : kr;
            const c = yon === YATAY ? kc - i : kc;
            const kes = yerlesim(harf, yonler, N, w, r, c, yon);
            if (kes < 1) continue;
            // Uzun sözcük ve çok kesişme iyi; küçük rastgele pay eşitliği bozar.
            const puan = kes * 3 + w.length * 0.5 + rnd();
            if (puan > enIyiPuan) {
              enIyiPuan = puan;
              enIyi = { ...aday, r, c, yon };
            }
          }
        }
      }
    }
    sira = (sira + 70) % Math.max(1, uygun.length);
    if (!enIyi) {
      bosTur++;
      continue;
    }
    bosTur = 0;
    yaz(harf, yonler, N, enIyi.kelime, enIyi.r, enIyi.c, enIyi.yon);
    yerlesen.push(enIyi);
    kullanilan.add(enIyi.kelime);
    konumEkle();
  }
  return { harf, yerlesen };
}

/** Bulmacanın iyiliği: dolu kare oranı ve sözcük başına kesişme. */
function puanla(harf, yerlesen) {
  const dolu = harf.filter(Boolean).length;
  let harfToplam = 0;
  for (const y of yerlesen) harfToplam += y.kelime.length;
  const kesisme = harfToplam - dolu; // her kesişme bir harfi iki kez sayar
  return dolu / harf.length + (kesisme / Math.max(1, yerlesen.length)) * 0.25;
}

/** Boş kenar satır ve sütunlarını atıp ızgarayı sıkıştırır. */
function kirp(harf, yerlesen, N) {
  let ust = N, alt = -1, sol = N, sag = -1;
  for (let k = 0; k < harf.length; k++) {
    if (!harf[k]) continue;
    const r = Math.floor(k / N), c = k % N;
    ust = Math.min(ust, r); alt = Math.max(alt, r);
    sol = Math.min(sol, c); sag = Math.max(sag, c);
  }
  const satir = alt - ust + 1;
  const sutun = sag - sol + 1;
  const yeni = new Array(satir * sutun).fill('');
  for (let r = 0; r < satir; r++) for (let c = 0; c < sutun; c++) yeni[r * sutun + c] = harf[(r + ust) * N + c + sol];
  return {
    satir,
    sutun,
    cozum: yeni,
    sozcukler: yerlesen.map((y) => ({ ...y, r: y.r - ust, c: y.c - sol })),
  };
}

/** Başlangıç karelerine gazete düzeninde (soldan sağa, yukarıdan aşağı okuma sırasıyla) numara verir. */
function numarala(b) {
  const baslar = new Map();
  for (const s of b.sozcukler) {
    const k = s.r * b.sutun + s.c;
    if (!baslar.has(k)) baslar.set(k, 0);
  }
  [...baslar.keys()].sort((a, c) => a - c).forEach((k, i) => baslar.set(k, i + 1));
  for (const s of b.sozcukler) s.no = baslar.get(s.r * b.sutun + s.c);
  b.sozcukler.sort((a, c) => a.yon - c.yon || a.no - c.no);
  b.numaralar = baslar; // kare dizini → numara
  return b;
}

/**
 * Bulmaca üretir.
 * @param {ReadonlyArray<{kelime:string, tanim:string}>} sozluk
 * @param {{boyut:number, tohum:string|number, deneme?:number}} ayar
 * @returns {{satir:number, sutun:number, cozum:string[], sozcukler:Array<{kelime:string,tanim:string,r:number,c:number,yon:number,no:number}>, numaralar:Map<number,number>}}
 */
export function bulmacaUret(sozluk, { boyut, tohum, deneme = 24 }) {
  const N = boyut;
  const rnd = uretec(tohumSayisi(`${tohum}:${N}`));
  const hedef = Math.round(N * N * 0.2); // 9→16, 11→24, 13→34 sözcüğe kadar
  let enIyi = null;
  let enIyiPuan = -Infinity;
  for (let i = 0; i < deneme; i++) {
    const { harf, yerlesen } = dene(sozluk, N, rnd, hedef);
    const p = puanla(harf, yerlesen);
    if (p > enIyiPuan) {
      enIyiPuan = p;
      enIyi = { harf, yerlesen };
    }
  }
  return numarala(kirp(enIyi.harf, enIyi.yerlesen, N));
}

/** Bir karenin ait olduğu sözcükler (en çok iki: biri yatay, biri dikey). */
export function karedekiSozcukler(b, k) {
  const r = Math.floor(k / b.sutun);
  const c = k % b.sutun;
  return b.sozcukler.filter((s) =>
    s.yon === YATAY ? s.r === r && c >= s.c && c < s.c + s.kelime.length : s.c === c && r >= s.r && r < s.r + s.kelime.length,
  );
}

/** Sözcüğün karelerinin dizinleri. */
export function sozcukKareleri(b, s) {
  return Array.from({ length: s.kelime.length }, (_, i) =>
    s.yon === YATAY ? s.r * b.sutun + s.c + i : (s.r + i) * b.sutun + s.c,
  );
}

/** Harf girdisini bulmaca harfine çevirir (Türkçe büyük harf: i → İ, ı → I). Türk alfabesinde yoksa null. */
export function harfCevir(girdi, harfler) {
  if (typeof girdi !== 'string' || [...girdi].length !== 1) return null;
  let h = girdi.toLocaleUpperCase('tr');
  // Şapkalı harfleri düzle (ızgarada şapka yok)
  h = { Â: 'A', Î: 'İ', Û: 'U' }[h] ?? h;
  return harfler.includes(h) ? h : null;
}
