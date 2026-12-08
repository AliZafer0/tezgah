// Hurufat: harf kasası, harf aileleri ve süs harfleri.
// Alt kasada küçük harfler ve noktalama, üst kasada büyük harfler ve rakamlar durur
// ("büyük harf / küçük harf" ayrımının İngilizcedeki adı da buradan gelir: upper case, lower case).
// Göz büyüklükleri Türkçedeki harf sıklığına göre: dizgici "a"ya en çok uzanır.

export const AILELER = {
  antika: { ad: 'Antika', font: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, "Times New Roman", serif', agirlik: '400' },
  grotesk: { ad: 'Grotesk', font: '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", "DejaVu Sans", sans-serif', agirlik: '700' },
  afis: { ad: 'Afiş', font: 'Impact, Haettenschweiler, "Arial Narrow Bold", "Franklin Gothic Bold", "DejaVu Sans Condensed", sans-serif', agirlik: '700' },
};

// Türkçe metinlerde harf sıklığı (%), yaklaşık. Gözün eni buna göre büyür.
const SIKLIK = {
  a: 11.9, e: 8.9, i: 8.6, n: 7.5, r: 6.9, l: 5.9, ı: 5.1, k: 4.7, d: 4.6, m: 3.7, y: 3.3, u: 3.2, t: 3.0,
  s: 3.0, b: 2.8, o: 2.5, ü: 1.9, ş: 1.8, z: 1.5, g: 1.3, ç: 1.2, h: 1.2, ğ: 1.1, v: 1.0, c: 1.0, ö: 0.8,
  p: 0.8, f: 0.5, j: 0.1, â: 0.1,
};

// Süs harfleri (fleuron): fontta değil, burada çizilir.
export const SUSLER = { '❀': 'lale', '✦': 'yildiz' };

/** Kasa düzenleri: her satır, gözlerin listesi. Göz: [karakter, göreli en]. */
export const KASALAR = {
  alt: [
    ['b', 'c', 'ç', 'd', 'e', 'f', 'g', 'ğ', 'h'],
    ['ı', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'ö'],
    ['p', 'r', 's', 'ş', 't', 'u', 'ü', 'v', 'y', 'z'],
    ['a', 'â', '.', ',', ';', ':', '!', '?', '-', '’', '(', ')', '❀', '✦'],
  ].map((sira) => sira.map((ch) => [ch, 1 + Math.sqrt(SIKLIK[ch] ?? 0.2) * 0.55])),
  ust: [
    ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H'],
    ['I', 'İ', 'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P'],
    ['R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z', '&'],
    ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '«', '»', '“', '”'],
  ].map((sira) => sira.map((ch) => [ch, 1])),
};

/** Karakterin hangi kasada olduğu (yoksa null). */
export function kasaBul(ch) {
  for (const [ad, satirlar] of Object.entries(KASALAR)) {
    if (satirlar.some((s) => s.some(([c]) => c === ch))) return ad;
  }
  return null;
}

/** Klavyeden gelen karakteri kasadaki karşılığına çevirir (düz tırnak → kıvrık vb.). */
export function klavyeKarakteri(key) {
  const es = { "'": '’', '"': '“', '–': '-', '—': '-' };
  return es[key] ?? key;
}

/** Kasayı verilen dikdörtgene yerleştirir: [{ch, x, y, w, h}] */
export function kasaDuzeni(ad, x, y, w, h, ara = 3) {
  const satirlar = KASALAR[ad];
  const gh = (h - ara * (satirlar.length + 1)) / satirlar.length;
  const gozler = [];
  satirlar.forEach((sira, si) => {
    const toplam = sira.reduce((t, [, e]) => t + e, 0);
    const birim = (w - ara * (sira.length + 1)) / toplam;
    let gx = x + ara;
    for (const [ch, e] of sira) {
      const gw = e * birim;
      gozler.push({ ch, x: gx, y: y + ara + si * (gh + ara), w: gw, h: gh });
      gx += gw + ara;
    }
  });
  return gozler;
}

// ── Süs harfleri: em kutusunda, taban çizgisi y=0, yukarı eksi ──
function lale(g, em) {
  const s = em / 100;
  g.save();
  g.scale(s, s);
  g.beginPath();
  // taç yaprakları
  g.moveTo(0, -78);
  g.bezierCurveTo(14, -66, 18, -48, 10, -32);
  g.bezierCurveTo(22, -46, 34, -54, 40, -70);
  g.bezierCurveTo(46, -44, 36, -20, 12, -14);
  g.lineTo(-12, -14);
  g.bezierCurveTo(-36, -20, -46, -44, -40, -70);
  g.bezierCurveTo(-34, -54, -22, -46, -10, -32);
  g.bezierCurveTo(-18, -48, -14, -66, 0, -78);
  g.closePath();
  // sap ve yapraklar
  g.moveTo(-3, -14); g.lineTo(3, -14); g.lineTo(3, 0); g.lineTo(-3, 0); g.closePath();
  g.moveTo(3, -4);
  g.bezierCurveTo(16, -10, 30, -10, 38, -24);
  g.bezierCurveTo(30, -6, 16, -2, 3, 0);
  g.closePath();
  g.moveTo(-3, -4);
  g.bezierCurveTo(-16, -10, -30, -10, -38, -24);
  g.bezierCurveTo(-30, -6, -16, -2, -3, 0);
  g.closePath();
  g.restore();
  g.fill('nonzero');
}

function yildiz(g, em) {
  const s = em / 100;
  g.save();
  g.scale(s, s);
  g.translate(0, -36);
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 15 : 36;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.moveTo(7, 0);
  g.arc(0, 0, 7, 0, Math.PI * 2, true);
  g.restore();
  g.fill('nonzero');
}

/** Süs harfinin eni (em cinsinden). */
export const SUS_EN = 0.9;

/**
 * Bir harfi (ya da süsü) çizer: (x, taban) sol taban noktası. Ayna için önceden ölçekle.
 * @param {CanvasRenderingContext2D} g
 */
export function harfCiz(g, ch, aile, em, x, taban) {
  const sus = SUSLER[ch];
  if (sus) {
    g.save();
    g.translate(x + (em * SUS_EN) / 2, taban);
    (sus === 'lale' ? lale : yildiz)(g, em);
    g.restore();
    return;
  }
  g.font = `${AILELER[aile].agirlik} ${em}px ${AILELER[aile].font}`;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillText(ch, x + em * 0.02, taban);
}

const olcuOnbellek = new Map();
let olcuTuval;
/** Harfin gövde eni (dizgideki yeri): ilerleme eni + iki yanda ince bir pay. */
export function harfEni(ch, aile, em) {
  if (ch === ' ') return em * 0.3;
  if (SUSLER[ch]) return em * SUS_EN;
  const anah = `${aile}|${ch}`;
  let oran = olcuOnbellek.get(anah);
  if (oran === undefined) {
    olcuTuval ??= document.createElement('canvas').getContext('2d');
    olcuTuval.font = `${AILELER[aile].agirlik} 100px ${AILELER[aile].font}`;
    oran = olcuTuval.measureText(ch).width / 100;
    olcuOnbellek.set(anah, oran);
  }
  return em * (oran + 0.04);
}
