// Kakma desenleri: her desen bir maske tuvaline çizilir.
//   R: 255 sedef, 0 ahşap · G: sedef parçasının numarası (1–255) · B: 255 abanoz fitil (parçalar arası çizgi)
// Gerçek kakmada her parça kabuğun başka yerinden kesilir; bu yüzden her parçanın kendi eğimi ve tablet
// kalınlığı vardır (parcaTablosu). Pano eğilince parçalar ayrı ayrı parlar.

export const EN = 1024;
export const BOY = 768;

/** Tohumlu rastgele (mulberry32). */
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

/** 256 parçanın her biri için [eğimX, eğimY, kalınlık sapması], hepsi −0,5…0,5. */
export function parcaTablosu(tohum = 7) {
  const r = rastgele(tohum);
  return Array.from({ length: 256 }, () => [r() - 0.5, r() - 0.5, r() - 0.5]);
}

function cokgen(g, noktalar, id) {
  g.beginPath();
  noktalar.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = `rgb(255,${id},0)`;
  g.fill();
  g.strokeStyle = 'rgb(0,0,255)';
  g.stroke();
}

const DESENLER = {
  // Sekiz köşeli yıldızlar; her yıldız sekiz uçtan (sekiz ayrı sedef parçası) oluşur, aralar ceviz.
  yildiz(g, yeniId) {
    const s = 150;
    for (let cy = -s / 2; cy < BOY + s; cy += s) {
      for (let cx = -s / 2; cx < EN + s; cx += s) {
        const dis = s * 0.47;
        const ic = dis * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8); // iki karenin kesişimi
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4 - Math.PI / 2;
          const n = (aci, r) => [cx + r * Math.cos(aci), cy + r * Math.sin(aci)];
          cokgen(g, [[cx, cy], n(a - Math.PI / 8, ic), n(a, dis), n(a + Math.PI / 8, ic)], yeniId());
        }
        // aradaki dört köşeli yıldızın ortası: küçük bir sedef kare
        const q = s * 0.09;
        const x = cx + s / 2;
        const y = cy + s / 2;
        cokgen(g, [[x, y - q], [x + q, y], [x, y + q], [x - q, y]], yeniId());
      }
    }
  },
  // Altıgen petek: her altıgen altı üçgen parçadan; aralarda ince ceviz şerit.
  altigen(g, yeniId) {
    const r = 78;
    const w = Math.sqrt(3) * r;
    for (let sira = -1, y = -r; y < BOY + r; y += 1.5 * r, sira++) {
      for (let x = sira % 2 ? w / 2 : 0; x < EN + w; x += w) {
        const ic = r * 0.86;
        for (let k = 0; k < 6; k++) {
          const a1 = (k * Math.PI) / 3 + Math.PI / 6;
          const a2 = a1 + Math.PI / 3;
          cokgen(g, [[x, y], [x + ic * Math.cos(a1), y + ic * Math.sin(a1)], [x + ic * Math.cos(a2), y + ic * Math.sin(a2)]], yeniId());
        }
      }
    }
  },
  // Balık sırtı: eğik şeritler sıra sıra yön değiştirir; ince uzun parçalar bakışla dalga dalga parlar.
  balik(g, yeniId) {
    const en = 60;
    const uz = 150;
    const egim = 55;
    for (let sira = 0, y = -uz; y < BOY + uz; y += uz, sira++) {
      const yon = sira % 2 ? 1 : -1;
      for (let x = -2 * en; x < EN + 2 * en; x += en) {
        const ust = y;
        const alt = y + uz * 0.94;
        cokgen(g, [[x, ust], [x + en * 0.92, ust], [x + en * 0.92 + yon * egim, alt], [x + yon * egim, alt]], yeniId());
      }
    }
  },
};

export const DESEN_ADLARI = { yildiz: 'Sekiz köşeli yıldız', altigen: 'Altıgen petek', balik: 'Balık sırtı' };

/** Deseni maske tuvaline çizer ve tuvali döner. */
export function maske(ad, tuval = document.createElement('canvas')) {
  tuval.width = EN;
  tuval.height = BOY;
  const g = tuval.getContext('2d', { willReadFrequently: true });
  g.fillStyle = 'rgb(0,0,0)';
  g.fillRect(0, 0, EN, BOY);
  g.lineWidth = 3;
  g.lineJoin = 'round';
  let sayac = 0;
  DESENLER[ad](g, () => (sayac++ % 255) + 1); // parça numarası 1–255, sonra yeniden başlar
  // çerçeve: abanoz fitil ve ceviz pervaz
  g.strokeStyle = 'rgb(0,0,255)';
  g.lineWidth = 6;
  g.strokeRect(46, 46, EN - 92, BOY - 92);
  g.fillStyle = 'rgb(0,0,0)';
  g.fillRect(0, 0, EN, 43);
  g.fillRect(0, BOY - 43, EN, 43);
  g.fillRect(0, 0, 43, BOY);
  g.fillRect(EN - 43, 0, 43, BOY);
  return { tuval, parca: sayac };
}
