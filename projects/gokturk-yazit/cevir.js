// Türkçe (Latin harfli) metni Göktürk (Orhun) harflerine çevirir. DOM'a dokunmaz.
//
// Kurallar, Orhun yazıtlarının yazım düzenini sadeleştirerek izler:
// - Ünsüzlerin çoğunun kalın (a, ı, o, u) ve ince (e, i, ö, ü) ünlülerle kullanılan iki biçimi vardır.
//   Bir ünsüz, kendi hecesinin ünlüsüne göre seçilir: ardından ünlü geliyorsa o ünlü, gelmiyorsa
//   önündeki ünlü. "kitap" → k (i ile ince), t (a ile kalın), p.
// - K sesinin beş biçimi vardır: a ile, ı ile, o/u ile, e/i ile, ö/ü ile.
// - Bitişik harfler: nt/nd, nç, ny, lt/ld ve ñ (ng) tek harfle yazılır.
// - Yazıt usulünde a/e yalnız söz sonunda yazılır; öteki ünlüler yazılır. "Hepsi" seçilirse her ünlü yazılır.
// - Eski Türkçede olmayan sesler en yakınına çevrilir: c, j → ç; f → p; v, w → b; h → k; x → ks; q → k.
// - Sözler iki noktalı ayraçla (⁚) ayrılır. Rakamlar ve öteki işaretler yazıta geçmez, sayılıp bildirilir.

const KALIN = new Set(['a', 'ı', 'o', 'u']);
const INCE = new Set(['e', 'i', 'ö', 'ü']);
const UNLU = new Set([...KALIN, ...INCE]);

/** Ünsüz → [kalın biçim, ince biçim] (kod noktası, onaltılık). */
const IKILI = {
  b: ['10c09', '10c0b'],
  g: ['10c0d', '10c0f'],
  d: ['10c11', '10c13'],
  y: ['10c16', '10c18'],
  l: ['10c1e', '10c20'],
  n: ['10c23', '10c24'],
  r: ['10c3a', '10c3c'],
  s: ['10c3d', '10c3e'],
  ş: ['10c3f', '10c41'],
  t: ['10c43', '10c45'],
};
const TEKIL = { z: '10c14', m: '10c22', p: '10c2f', ç: '10c32', ñ: '10c2d' };
const UNLU_HARF = { a: '10c00', e: '10c00', ı: '10c03', i: '10c03', o: '10c06', u: '10c06', ö: '10c07', ü: '10c07' };

/** Yabancı sesler: harf → yerine geçen harf(ler). */
const YAKIN = { c: 'ç', j: 'ç', f: 'p', v: 'b', w: 'b', h: 'k', q: 'k', x: 'ks', ğ: 'g', â: 'a', î: 'i', û: 'u', ô: 'o', ê: 'e' };

export const AYRAC = '\u205a'; // ⁚ iki nokta

function kHarfi(unlu) {
  if (unlu === 'a') return '10c34';
  if (unlu === 'ı') return '10c36';
  if (unlu === 'o' || unlu === 'u') return '10c38';
  if (unlu === 'ö' || unlu === 'ü') return '10c1c';
  return '10c1a'; // e, i
}

/**
 * Metni sözlere ayırıp her harfin kaynağını (özgün metindeki yeri) tutar.
 * @returns {{ sozler: {harfler: {h: string, i: number, j: number}[]}[][], atlanan: string[] }}
 *   satırlar → sözler; her harf küçük, yakın sese çevrilmiş; i..j özgün metindeki aralık
 */
export function ayristir(metin) {
  const satirlar = [[]];
  const atlanan = [];
  let soz = null;
  const bitir = () => {
    if (soz && soz.harfler.length) satirlar.at(-1).push(soz);
    soz = null;
  };
  const dizi = [...String(metin)];
  let konum = 0;
  for (let k = 0; k < dizi.length; k++) {
    const ham = dizi[k];
    const i = konum;
    konum += ham.length;
    const c = ham.toLocaleLowerCase('tr');
    if (ham === '\n') {
      bitir();
      satirlar.push([]);
      continue;
    }
    const harf = YAKIN[c] ?? c;
    if (/^[a-zçğıöşüñ]+$/u.test(harf)) {
      soz ??= { harfler: [] };
      for (const h of harf) soz.harfler.push({ h, i, j: konum });
    } else {
      bitir();
      if (!/\s|[.,;:!?'"’“”()\-–—…⁚]/u.test(ham)) atlanan.push(ham);
    }
  }
  bitir();
  return { satirlar, atlanan };
}

/** Bir ünsüzün hecesinin ünlüsü: ardından ünlü varsa o, yoksa önündeki, o da yoksa sonraki ilk ünlü. */
function heceUnlusu(harfler, k) {
  if (UNLU.has(harfler[k + 1]?.h)) return harfler[k + 1].h;
  for (let m = k - 1; m >= 0; m--) if (UNLU.has(harfler[m].h)) return harfler[m].h;
  for (let m = k + 1; m < harfler.length; m++) if (UNLU.has(harfler[m].h)) return harfler[m].h;
  return 'a';
}

/**
 * Tek bir sözü Göktürk harflerine çevirir.
 * @param {{h: string, i: number, j: number}[]} harfler
 * @param {{unluler?: 'yazit'|'hepsi', bitisik?: boolean}} [secenek]
 * @returns {{cp: string, i: number, j: number, latin: string}[]} okuma sırasıyla (sağdan sola yazılacak)
 */
export function sozCevir(harfler, secenek = {}) {
  const yazit = (secenek.unluler ?? 'yazit') === 'yazit';
  const bitisik = secenek.bitisik ?? true;
  const out = [];
  const ekle = (cp, bas, son) => out.push({ cp, i: harfler[bas].i, j: harfler[son].j, latin: harfler.slice(bas, son + 1).map((x) => x.h).join('') });
  for (let k = 0; k < harfler.length; k++) {
    const h = harfler[k].h;
    const sonraki = harfler[k + 1]?.h;
    if (UNLU.has(h)) {
      const sonda = k === harfler.length - 1;
      if (!yazit || !(h === 'a' || h === 'e') || sonda) ekle(UNLU_HARF[h], k, k);
      continue;
    }
    if (bitisik && h === 'n' && (sonraki === 't' || sonraki === 'd')) {
      ekle('10c26', k, k + 1);
      k++;
      continue;
    }
    if (bitisik && h === 'n' && sonraki === 'ç') {
      ekle('10c28', k, k + 1);
      k++;
      continue;
    }
    if (bitisik && h === 'n' && sonraki === 'y') {
      ekle('10c2a', k, k + 1);
      k++;
      continue;
    }
    if (bitisik && h === 'l' && (sonraki === 't' || sonraki === 'd')) {
      ekle('10c21', k, k + 1);
      k++;
      continue;
    }
    if (h === 'n' && sonraki === 'g' && !UNLU.has(harfler[k + 2]?.h)) {
      // ng → ñ: bitişik harf kapalıyken de yazıtlardaki gibi tek ses sayılır (teñri)
      ekle('10c2d', k, k + 1);
      k++;
      continue;
    }
    if (h === 'k') {
      ekle(kHarfi(heceUnlusu(harfler, k)), k, k);
      continue;
    }
    if (IKILI[h]) {
      ekle(IKILI[h][INCE.has(heceUnlusu(harfler, k)) ? 1 : 0], k, k);
      continue;
    }
    if (TEKIL[h]) {
      ekle(TEKIL[h], k, k);
      continue;
    }
  }
  return out;
}

/**
 * Bütün metin: satırlar → sözler → harfler.
 * @returns {{ satirlar: {cp: string, i: number, j: number, latin: string}[][][], atlanan: string[], harfSayisi: number }}
 */
export function cevir(metin, secenek = {}) {
  const { satirlar, atlanan } = ayristir(metin);
  let harfSayisi = 0;
  const out = satirlar.map((sozler) =>
    sozler
      .map((s) => sozCevir(s.harfler, secenek))
      .filter((s) => s.length)
      .map((s) => ((harfSayisi += s.length), s)),
  );
  return { satirlar: out, atlanan, harfSayisi };
}

/** Unicode Göktürk metni (mantıksal sırada; tarayıcı sağdan sola gösterir). */
export function unicodeMetin(sonuc) {
  return sonuc.satirlar
    .map((sozler) => sozler.map((s) => s.map((h) => String.fromCodePoint(parseInt(h.cp, 16))).join('')).join(AYRAC))
    .join('\n');
}
