// İstanbul Saati — silüet üretimi (DOM'suz, Path2D hariç): tepe, camiler, kule, evler, pencereler.
// Her şey tohumlu rastgeleyle ekran boyutundan bir kez üretilir; çizim her karede yalnızca renkleri değiştirir.
import { tohumlu, lerp } from './gok.js';

/** Yarım elips kubbe; her kubbe ayrı alt yol (öncekiyle çizgiyle bağlanmasın) */
function kubbe(yol, x, y, rx, ry) {
  yol.moveTo(x - rx, y);
  yol.ellipse(x, y, rx, ry, 0, Math.PI, 0);
  yol.closePath();
}

/**
 * Cami: orta kubbe (kasnakla), iki yanda yarım kubbeler, küçük kubbeler, 2–6 minare (şerefeli, külahlı).
 * Bütün ölçüler m birimiyle; (x, y) zeminin ortası.
 */
function cami(govde, kubbeler, isiklar, x, y, m, minareSayisi, r) {
  const gen = 210 * m;
  govde.rect(x - gen / 2, y - 38 * m, gen, 38 * m + 2);
  // yarım kubbeler ve küçük kubbeler
  for (const yon of [-1, 1]) {
    kubbe(kubbeler, x + yon * 52 * m, y - 38 * m, 34 * m, 26 * m);
    for (let i = 0; i < 3; i++) kubbe(kubbeler, x + yon * (84 + i * 18) * m, y - 38 * m, 9 * m, 8 * m);
  }
  // kasnak + ana kubbe + alem
  govde.rect(x - 46 * m, y - 58 * m, 92 * m, 21 * m);
  kubbe(kubbeler, x, y - 58 * m, 50 * m, 44 * m);
  govde.rect(x - 1.2 * m, y - 112 * m, 2.4 * m, 11 * m);
  // minareler
  const yerler = minareSayisi === 2 ? [-1, 1].map((s) => s * 128) : minareSayisi === 4 ? [-150, -118, 118, 150] : [-176, -146, -118, 118, 146, 176];
  const ust = [];
  yerler.forEach((dx, i) => {
    const dista = Math.abs(dx) > 140 || minareSayisi === 2;
    const boy = (dista ? 190 : 160) * m * lerp(0.96, 1.04, r());
    const mx = x + dx * m, g = 7.5 * m;
    govde.rect(mx - g / 2, y - boy, g, boy);
    const serefe = minareSayisi === 6 && dista ? [0.58, 0.72, 0.84] : [0.66, 0.82];
    for (const s of serefe) {
      govde.rect(mx - g * 0.85, y - boy * s - 2 * m, g * 1.7, 3 * m);
      isiklar.push({ x: mx, y: y - boy * s - 3 * m, r: 1.6 * m });
    }
    govde.moveTo(mx - g * 0.62, y - boy); govde.lineTo(mx, y - boy - 34 * m); govde.lineTo(mx + g * 0.62, y - boy); govde.closePath();
    ust.push({ x: mx, y: y - boy * 0.84 - 6 * m, sira: i });
  });
  return ust;
}

/** Yuvarlak taş kule: gövde, seyir katı, külah */
function kule(govde, isiklar, x, y, m) {
  const g = 34 * m, boy = 150 * m;
  govde.rect(x - g / 2, y - boy, g, boy);
  govde.rect(x - g * 0.62, y - boy - 4 * m, g * 1.24, 6 * m);
  govde.moveTo(x - g * 0.56, y - boy - 4 * m); govde.lineTo(x, y - boy - 62 * m); govde.lineTo(x + g * 0.56, y - boy - 4 * m); govde.closePath();
  for (let i = -1; i <= 1; i++) isiklar.push({ x: x + i * 9 * m, y: y - boy + 10 * m, r: 2 * m, pencere: true });
}

/**
 * Bir sıra ev: gelişigüzel genişlik ve yükseklik, düz ya da kırma çatı, pencere ızgarası.
 * Her pencereye sabit bir eşik ve saat kayması verilir (yanma sırası).
 */
function evler(yol, pencereler, W, taban, s, r, { min, max, sik }) {
  let x = -20 * s;
  while (x < W + 20 * s) {
    const g = lerp(28, 86, r()) * s, boy = lerp(min, max, Math.pow(r(), 1.4)) * s;
    const ust = taban - boy;
    yol.rect(x, ust, g + 1, boy + 2);
    if (r() < 0.45) { yol.moveTo(x - 2 * s, ust); yol.lineTo(x + g / 2, ust - g * 0.28); yol.lineTo(x + g + 2 * s, ust); yol.closePath(); }
    const sut = Math.max(1, Math.floor((g - 8 * s) / (11 * s))), sat = Math.max(1, Math.floor((boy - 10 * s) / (15 * s)));
    const pw = 4.6 * s, ph = 6.6 * s, bosx = (g - sut * 11 * s) / 2 + 3.2 * s;
    for (let j = 0; j < sat; j++) for (let i = 0; i < sut; i++) {
      if (r() > sik) continue;
      pencereler.push({ x: x + bosx + i * 11 * s, y: ust + 7 * s + j * 15 * s, w: pw, h: ph, esik: r(), kayma: (r() - 0.5) * 1.4, ton: r() });
    }
    x += g + (r() < 0.25 ? r() * 10 * s : 0);
  }
}

export function sehirKur(W, H, tohum = 1453) {
  const r = tohumlu(tohum);
  const dikey = W / H < 0.9;
  const y0 = Math.round(H * (dikey ? 0.5 : 0.66));
  const s = Math.min(H / 900, W / 700);          // ölçek: dar ekranda silüet küçülür, sığar
  const tepe = (x) => y0 - s * (46 + 26 * Math.sin(x / W * 5.1 + 0.6) + 14 * Math.sin(x / W * 11.3 + 2.1) + 18 * Math.exp(-((x / W - 0.5) ** 2) * 18));

  // Uzak katman: tepe + camiler + kule
  const uzak = new Path2D(), kubbeYolu = new Path2D(), isik = [];
  uzak.moveTo(-10, y0 + 2);
  for (let x = -10; x <= W + 10; x += 6) uzak.lineTo(x, tepe(x));
  uzak.lineTo(W + 10, y0 + 2); uzak.closePath();
  const camiler = dikey ? [[0.5, 1.05, 6]] : [[0.2, 0.82, 4], [0.5, 1.08, 6], [0.8, 0.9, 4]];
  const ustler = [];
  for (const [fx, buyukluk, minare] of camiler) {
    const x = fx * W;
    ustler.push(cami(uzak, kubbeYolu, isik, x, tepe(x) + 6 * s, s * buyukluk, minare, r));
  }
  // Küçük mahalle camileri: tek kubbe, tek minare
  for (const fx of dikey ? [0.16, 0.86] : [0.07, 0.35, 0.64, 0.94]) {
    const x = fx * W, y = tepe(x) + 4 * s, m = s * 0.5;
    uzak.rect(x - 34 * m, y - 30 * m, 68 * m, 30 * m);
    kubbe(kubbeYolu, x, y - 30 * m, 30 * m, 26 * m);
    uzak.rect(x + 44 * m, y - 120 * m, 7 * m, 120 * m);
    uzak.moveTo(x + 43 * m, y - 120 * m); uzak.lineTo(x + 47.5 * m, y - 146 * m); uzak.lineTo(x + 52 * m, y - 120 * m); uzak.closePath();
    isik.push({ x: x + 47.5 * m, y: y - 92 * m, r: 1.4 * m });
  }

  // Orta katman: kule ve sık evler
  const orta = new Path2D(), ortaPencere = [];
  evler(orta, ortaPencere, W, y0 - 10 * s, s * 0.8, r, { min: 26, max: 74, sik: 0.7 });
  kule(orta, isik, W * (dikey ? 0.78 : 0.9), y0 - 14 * s, s * 0.9);

  // Yakın katman: kıyı yapıları
  const yakin = new Path2D(), yakinPencere = [];
  evler(yakin, yakinPencere, W, y0 + 1, s, r, { min: 14, max: 46, sik: 0.8 });
  yakin.rect(-10, y0 - 3 * s, W + 20, 4 * s + 2);  // rıhtım

  // Mahya: ortadaki caminin en dıştaki iki minaresi arasına
  const orti = ustler[Math.floor(ustler.length / 2)];
  const mahya = orti && orti.length >= 2 ? { x1: orti[0].x, x2: orti.at(-1).x, y: orti[0].y - 4 * s } : null;

  return { W, H, y0, s, dikey, uzak, kubbe: kubbeYolu, isik, orta, ortaPencere, yakin, yakinPencere, mahya };
}
