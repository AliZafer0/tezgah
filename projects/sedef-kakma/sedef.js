// Sedefin rengi: ince katman girişimi.
//
// Sedef (nacre) yarım mikronluk aragonit tabletlerinin ince organik zarlarla (konkiyolin) üst üste dizilmesidir.
// Işık her sınırda biraz yansır; yansıyan dalgalar katman kalınlığına, kırılma indisine ve geliş açısına göre
// bazı dalga boylarında güçlenir, bazılarında söner. Bakış açısı değişince yol farkı değişir, renk kayar.
//
// Yansıma aktarım matrisiyle (characteristic matrix, Born & Wolf) hesaplanır. Kayıpsız katmanlarda matris
// [[a, i·b], [i·c, d]] biçimini korur (a, b, c, d gerçel); çarpım bu dört sayıyla yapılır.

export const ARAGONIT = 1.68;   // tabletin kırılma indisi (sedef çalışmalarında yaygın değer)
export const ORGANIK = 1.43;    // tabletler arası zar
export const ZAR = 25;          // nm, organik zarın kalınlığı

/**
 * Çok katmanlı yığının yansıtırlığı (s ve p kutuplanmasının ortalaması, kutuplanmamış ışık).
 * @param {number} lambda dalga boyu (nm)
 * @param {number} cos0 havadaki geliş açısının kosinüsü
 * @param {number} tablet tablet kalınlığı (nm)
 * @param {number} donem tablet + zar çifti sayısı
 */
export function yansitirlik(lambda, cos0, tablet, donem = 8) {
  const n0 = 1;
  const sin0 = Math.sqrt(Math.max(0, 1 - cos0 * cos0));
  const katman = [[ARAGONIT, tablet], [ORGANIK, ZAR]];
  let R = 0;
  for (const kutup of [0, 1]) {
    // her katmanda Snell: n0 sin θ0 = n sin θ
    const eta = (n) => {
      const c = Math.sqrt(1 - (n0 * sin0 / n) ** 2);
      return kutup === 0 ? n * c : n / c;
    };
    const tek = katman.map(([n, d]) => {
      const c = Math.sqrt(1 - (n0 * sin0 / n) ** 2);
      const delta = (2 * Math.PI * n * d * c) / lambda;
      const e = eta(n);
      return [Math.cos(delta), Math.sin(delta) / e, e * Math.sin(delta), Math.cos(delta)];
    });
    // bir dönemin matrisi, sonra dönem sayısı kadar
    const carp = ([a1, b1, c1, d1], [a2, b2, c2, d2]) => [a1 * a2 - b1 * c2, a1 * b2 + b1 * d2, c1 * a2 + d1 * c2, d1 * d2 - c1 * b2];
    const bir = carp(tek[0], tek[1]);
    let M = [1, 0, 0, 1];
    for (let k = 0; k < donem; k++) M = carp(M, bir);
    const [a, b, c, d] = M;
    const e0 = eta(n0);
    const es = eta(ARAGONIT); // altta yine sedef
    const pay = (e0 * a - d * es) ** 2 + (e0 * b * es - c) ** 2;
    const payda = (e0 * a + d * es) ** 2 + (e0 * b * es + c) ** 2;
    R += pay / payda / 2;
  }
  return R;
}

// CIE 1931 renk eşleme işlevlerinin çok terimli Gauss yaklaşımı (Wyman, Sloan, Shirley 2013).
function g(x, mu, s1, s2) {
  const t = (x - mu) / (x < mu ? s1 : s2);
  return Math.exp(-0.5 * t * t);
}
export function cie(l) {
  return [
    1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2),
    0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1),
    1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8),
  ];
}

export const DALGALAR = Array.from({ length: 31 }, (_, i) => 400 + i * 10);
const AGIRLIK = DALGALAR.map(cie);
const BEYAZ = AGIRLIK.reduce((t, [x, y, z]) => [t[0] + x, t[1] + y, t[2] + z], [0, 0, 0]);

/** Yansıma tayfından doğrusal sRGB (eşit enerjili beyaz ışık altında; R = 1 her dalgada beyaz verir). */
export function tayftanRenk(R) {
  let X = 0;
  let Y = 0;
  let Z = 0;
  R.forEach((r, i) => {
    X += r * AGIRLIK[i][0];
    Y += r * AGIRLIK[i][1];
    Z += r * AGIRLIK[i][2];
  });
  X /= BEYAZ[0]; Y /= BEYAZ[1]; Z /= BEYAZ[2];
  // eşit enerjili beyazı (E) D65'e taşımadan, X=Y=Z beyaz olacak biçimde: XYZ'yi E-beyazına göre ölçekleyip sRGB
  const xw = 0.9505; const zw = 1.089;
  X *= xw; Z *= zw;
  return [
    3.2406 * X - 1.5372 * Y - 0.4986 * Z,
    -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
    0.0557 * X - 0.204 * Y + 1.057 * Z,
  ];
}

export function tayf(cos0, tablet, donem) {
  return DALGALAR.map((l) => yansitirlik(l, cos0, tablet, donem));
}

/** Tayfın en parlak dalga boyu. */
export function tepe(R) {
  let i = 0;
  R.forEach((r, k) => { if (r > R[i]) i = k; });
  return DALGALAR[i];
}

export const KALINLIK = [300, 620]; // nm, arama tablosunun tablet kalınlığı aralığı

/**
 * Arama tablosu: x geliş açısının kosinüsü (0…1), y tablet kalınlığı (KALINLIK aralığı). Her hücrede doğrusal
 * RGB, rengin parlaklığı ayrıca A'da. Gölgelendirici bunu okur; fizik GPU'da değil burada bir kez hesaplanır.
 * Değerler 0…1'e sıkıştırılmış ve kare kökle kodlanmış 8 bitlik RGBA'dır.
 */
export function tablo(boy = 96, donem = 8) {
  const out = new Uint8Array(boy * boy * 4);
  for (let y = 0; y < boy; y++) {
    const d = KALINLIK[0] + (KALINLIK[1] - KALINLIK[0]) * (y / (boy - 1));
    for (let x = 0; x < boy; x++) {
      const cos0 = 0.04 + 0.96 * (x / (boy - 1));
      const R = tayf(cos0, d, donem);
      const rgb = tayftanRenk(R);
      const ort = R.reduce((t, r) => t + r, 0) / R.length;
      const i = (y * boy + x) * 4;
      for (let k = 0; k < 3; k++) out[i + k] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, rgb[k] * 1.6))));
      out[i + 3] = Math.round(255 * Math.sqrt(Math.min(1, ort * 1.6)));
    }
  }
  return out;
}

/** Dalga boyunun yaklaşık rengi (tayf çizimi için), sRGB 0–255. */
export function dalgaRengi(l) {
  const [r, g2, b] = tayftanRenk(DALGALAR.map((x) => (Math.abs(x - l) < 6 ? 1 : 0)));
  const m = Math.max(r, g2, b, 1e-6);
  return [r, g2, b].map((v) => Math.round(255 * Math.max(0, v / m) ** (1 / 2.2)));
}
