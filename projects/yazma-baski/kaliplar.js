// Yazma Baskı: tahta kalıpların biçimleri.
// Her kalıbın iki yüzü var: "dolgu" (renkli boya basan kalıp) ve "hat" (siyah dış çizgi kalıbı).
// Gerçek yazmacılıkta da önce hat, sonra her renk için ayrı bir kalıp vurulur.
// Biçimler birim kutuda çizilir: x, y ∈ [-1, 1] (kenar kalıbında x ∈ [-2, 2]). y aşağı doğru artar.

const TAM = Math.PI * 2;

/** Yaprak: (x1,y1)'den (x2,y2)'ye iki yay; gen = yarı genişlik oranı. */
function yaprak(c, x1, y1, x2, y2, gen = 0.32) {
  const dx = x2 - x1, dy = y2 - y1, nx = -dy * gen, ny = dx * gen;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  c.moveTo(x1, y1);
  c.quadraticCurveTo(mx + nx * 1.6, my + ny * 1.6, x2, y2);
  c.quadraticCurveTo(mx - nx * 1.6, my - ny * 1.6, x1, y1);
  c.closePath();
}

function daire(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAM); c.closePath(); }

// ── Karanfil: yelpaze taç, çanak, sap ve iki yaprak ──
function karanfilTac(c) {
  const ox = 0, oy = -0.02, n = 7, r1 = 0.36, r2 = 0.72;
  c.moveTo(ox - 0.2, oy + 0.04);
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (1.08 + (0.84 * i) / n);
    const ar = a + (0.84 * Math.PI) / n / 2;
    c.lineTo(ox + Math.cos(a) * r1, oy + Math.sin(a) * r1);
    if (i < n) c.quadraticCurveTo(ox + Math.cos(ar) * r2 * 1.12, oy + Math.sin(ar) * r2 * 1.12, ox + Math.cos(a + (0.84 * Math.PI) / n) * r1, oy + Math.sin(a + (0.84 * Math.PI) / n) * r1);
  }
  c.lineTo(ox + 0.2, oy + 0.04);
  c.closePath();
}
function karanfilCanak(c) {
  c.moveTo(-0.22, -0.02); c.lineTo(0.22, -0.02); c.quadraticCurveTo(0.16, 0.2, 0.05, 0.26); c.lineTo(-0.05, 0.26); c.quadraticCurveTo(-0.16, 0.2, -0.22, -0.02); c.closePath();
}
const KARANFIL = {
  ad: 'Karanfil',
  dolgu(c) {
    c.beginPath(); karanfilTac(c); c.fill();
    c.beginPath(); yaprak(c, -0.03, 0.58, -0.62, 0.34, 0.3); yaprak(c, 0.03, 0.72, 0.6, 0.5, 0.3); c.fill();
  },
  hat(c) {
    c.lineWidth = 0.055;
    c.beginPath(); karanfilTac(c); c.stroke();
    c.beginPath(); karanfilCanak(c); c.fill();
    c.beginPath(); yaprak(c, -0.03, 0.58, -0.62, 0.34, 0.3); yaprak(c, 0.03, 0.72, 0.6, 0.5, 0.3); c.stroke();
    c.beginPath(); c.moveTo(0, 0.24); c.quadraticCurveTo(0.05, 0.6, -0.02, 0.96); c.lineWidth = 0.07; c.stroke();
    // taç içindeki dişler: merkezden yelpaze çizgileri
    c.lineWidth = 0.035; c.beginPath();
    for (let i = 1; i < 7; i++) { const a = Math.PI * (1.08 + (0.84 * i) / 7); c.moveTo(Math.cos(a) * 0.16, -0.02 + Math.sin(a) * 0.16); c.lineTo(Math.cos(a) * 0.5, -0.02 + Math.sin(a) * 0.5); }
    c.stroke();
    c.beginPath(); c.moveTo(-0.08, 0.52); c.lineTo(-0.5, 0.37); c.moveTo(0.08, 0.66); c.lineTo(0.5, 0.51); c.lineWidth = 0.03; c.stroke();
  },
};

// ── Lale: üç uçlu taç, kıvrık sap, uzun yapraklar ──
function laleTac(c) {
  c.moveTo(0, 0.12);
  c.bezierCurveTo(-0.42, 0.08, -0.5, -0.32, -0.36, -0.86);
  c.quadraticCurveTo(-0.22, -0.6, -0.13, -0.56);
  c.quadraticCurveTo(-0.08, -0.82, 0, -0.96);
  c.quadraticCurveTo(0.08, -0.82, 0.13, -0.56);
  c.quadraticCurveTo(0.22, -0.6, 0.36, -0.86);
  c.bezierCurveTo(0.5, -0.32, 0.42, 0.08, 0, 0.12);
  c.closePath();
}
const LALE = {
  ad: 'Lale',
  dolgu(c) {
    c.beginPath(); laleTac(c); c.fill();
    c.beginPath(); yaprak(c, 0.02, 0.92, -0.5, 0.06, 0.16); yaprak(c, 0.02, 0.92, 0.52, 0.22, 0.16); c.fill();
  },
  hat(c) {
    c.lineWidth = 0.055;
    c.beginPath(); laleTac(c); c.stroke();
    c.beginPath(); yaprak(c, 0.02, 0.92, -0.5, 0.06, 0.16); yaprak(c, 0.02, 0.92, 0.52, 0.22, 0.16); c.stroke();
    c.beginPath(); c.moveTo(0, 0.1); c.bezierCurveTo(0.06, 0.4, -0.06, 0.7, 0.02, 0.96); c.lineWidth = 0.07; c.stroke();
    c.lineWidth = 0.035; c.beginPath();
    c.moveTo(0, 0.04); c.quadraticCurveTo(-0.02, -0.4, 0, -0.8);
    c.moveTo(-0.06, 0.04); c.quadraticCurveTo(-0.3, -0.25, -0.3, -0.7);
    c.moveTo(0.06, 0.04); c.quadraticCurveTo(0.3, -0.25, 0.3, -0.7);
    c.stroke();
  },
};

// ── Servi: sivri uçlu selvi, içinde üst üste köşeli dallar ──
function serviYol(c, k = 1) {
  c.moveTo(0, -0.96 * k);
  c.bezierCurveTo(0.18 * k, -0.6 * k, 0.46 * k, 0.1 * k, 0.4 * k, 0.5 * k);
  c.bezierCurveTo(0.36 * k, 0.82 * k, 0.12 * k, 0.86 * k, 0, 0.86 * k);
  c.bezierCurveTo(-0.12 * k, 0.86 * k, -0.36 * k, 0.82 * k, -0.4 * k, 0.5 * k);
  c.bezierCurveTo(-0.46 * k, 0.1 * k, -0.18 * k, -0.6 * k, 0, -0.96 * k);
  c.closePath();
}
const SERVI = {
  ad: 'Servi',
  dolgu(c) { c.beginPath(); serviYol(c, 0.92); c.fill(); },
  hat(c) {
    c.lineWidth = 0.06; c.beginPath(); serviYol(c); c.stroke();
    c.lineWidth = 0.04; c.beginPath();
    c.moveTo(0, -0.7); c.lineTo(0, 0.8);
    for (let i = 0; i < 6; i++) {
      const y = -0.5 + i * 0.23, w = Math.min(0.34, 0.12 + i * 0.06);
      c.moveTo(-w, y + 0.16); c.lineTo(0, y); c.lineTo(w, y + 0.16);
    }
    c.stroke();
    c.beginPath(); c.rect(-0.05, 0.84, 0.1, 0.14); c.fill();
  },
};

// ── Çintemani: üç benek ve iki dalgalı çizgi ──
const BENEK = [[0, -0.42], [-0.32, 0.08], [0.32, 0.08]];
function dalga(c, y, gen = 0.12) {
  c.moveTo(-0.72, y);
  for (let i = 0; i < 3; i++) {
    const x = -0.72 + i * 0.48;
    c.bezierCurveTo(x + 0.12, y - gen * 2, x + 0.24, y - gen * 2, x + 0.24, y);
    c.bezierCurveTo(x + 0.24, y + gen * 2, x + 0.36, y + gen * 2, x + 0.48, y);
  }
}
const CINTEMANI = {
  ad: 'Çintemani',
  dolgu(c) {
    c.beginPath(); for (const [x, y] of BENEK) daire(c, x, y, 0.25); c.fill();
  },
  hat(c) {
    c.lineWidth = 0.06; c.beginPath(); for (const [x, y] of BENEK) daire(c, x, y, 0.27); c.stroke();
    // her beneğin içinde hilal
    for (const [x, y] of BENEK) {
      c.beginPath(); c.arc(x, y, 0.14, Math.PI * 0.15, Math.PI * 1.15); c.arc(x + 0.04, y - 0.03, 0.09, Math.PI * 1.15, Math.PI * 0.15, true); c.closePath(); c.fill();
    }
    c.lineWidth = 0.075; c.lineCap = 'round';
    c.beginPath(); dalga(c, 0.56); c.stroke();
    c.beginPath(); dalga(c, 0.8); c.stroke();
  },
};

// ── Gül göbeği: sekiz yapraklı rozet ──
const GUL = {
  ad: 'Gül',
  dolgu(c) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAM;
      yaprak(c, Math.cos(a) * 0.2, Math.sin(a) * 0.2, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.36);
    }
    c.fill();
  },
  hat(c) {
    c.lineWidth = 0.05; c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAM;
      yaprak(c, Math.cos(a) * 0.2, Math.sin(a) * 0.2, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.36);
    }
    c.stroke();
    c.beginPath(); daire(c, 0, 0, 0.22); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out';
    c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAM; daire(c, Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0.035); } daire(c, 0, 0, 0.04); c.fill();
    c.restore();
    c.lineWidth = 0.03; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAM; c.moveTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3); c.lineTo(Math.cos(a) * 0.62, Math.sin(a) * 0.62); daire(c, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.035); }
    c.stroke();
  },
};

// ── Su yolu: kenar kalıbı (2:1). Dört birim boyunda iki tam dalga; yan yana vurulunca dikişsiz uzar. ──
function suDalga(c) {
  c.moveTo(-2, 0);
  for (let i = 0; i < 2; i++) {
    const x = -2 + i * 2;
    c.bezierCurveTo(x + 0.35, -0.62, x + 0.65, -0.62, x + 1, 0);
    c.bezierCurveTo(x + 1.35, 0.62, x + 1.65, 0.62, x + 2, 0);
  }
}
const KENAR = {
  ad: 'Su yolu',
  oran: 2,
  dolgu(c) {
    c.beginPath();
    for (let i = 0; i < 2; i++) {
      const x = -2 + i * 2;
      yaprak(c, x + 0.5, 0.05, x + 0.5, 0.58, 0.42);
      yaprak(c, x + 1.5, -0.05, x + 1.5, -0.58, 0.42);
    }
    c.fill();
    c.fillRect(-2, -0.98, 4, 0.16); c.fillRect(-2, 0.82, 4, 0.16);
  },
  hat(c) {
    c.fillRect(-2, -0.86, 4, 0.08); c.fillRect(-2, 0.78, 4, 0.08);
    c.lineWidth = 0.09; c.beginPath(); suDalga(c); c.stroke();
    c.beginPath();
    for (let i = 0; i < 2; i++) {
      const x = -2 + i * 2;
      daire(c, x + 0.5, -0.4, 0.09); daire(c, x + 1.5, 0.4, 0.09);
    }
    c.fill();
    c.lineWidth = 0.04; c.beginPath();
    for (let i = 0; i < 2; i++) {
      const x = -2 + i * 2;
      yaprak(c, x + 0.5, 0.05, x + 0.5, 0.58, 0.42);
      yaprak(c, x + 1.5, -0.05, x + 1.5, -0.58, 0.42);
    }
    c.stroke();
  },
};

export const KALIPLAR = { karanfil: KARANFIL, lale: LALE, servi: SERVI, cintemani: CINTEMANI, gul: GUL, kenar: KENAR };
export const KALIP_SIRA = Object.keys(KALIPLAR);

/**
 * Kalıbın bir yüzünü verilen piksel boyunda alfa maskesine çizer.
 * boy: kalıbın yüksekliği (px). Genişlik = boy × oran. Dönüş: { cv, w, h, alfa (Uint8Array) }.
 */
export function maskeCiz(ad, yuz, boy) {
  const k = KALIPLAR[ad], oran = k.oran || 1;
  const pay = 3, h = Math.max(8, Math.round(boy)) + pay * 2, w = Math.round(boy * oran) + pay * 2;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.translate(w / 2, h / 2);
  c.scale(boy / 2, boy / 2);
  c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.lineCap = 'round';
  k[yuz](c);
  const d = c.getImageData(0, 0, w, h).data, alfa = new Uint8Array(w * h);
  for (let i = 0; i < alfa.length; i++) alfa[i] = d[i * 4 + 3];
  return { cv, w, h, alfa };
}
