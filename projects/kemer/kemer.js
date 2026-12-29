// Kemer geometrisi ve itki çizgisi (statik). DOM yok.
//
// Kemerin orta eğrisi bir biçim işleviyle verilir; taşlar (kemer taşları, voussoir) orta eğri boyunca eşit yay
// uzunluğunda bölünür, derzler eğriye diktir. İtki çizgisi, taşların ağırlıklarını ve üstteki yükleri sol
// ayaktan sağ ayağa taşıyan basınç kuvvetinin etki çizgisidir. Heyman'ın güvenli sınır kuramına göre kemer,
// bu çizgi her derzde taşın içinde kalabiliyorsa durur. Çizgi derzin kenarına değdiği yerde mafsal açılır;
// dört mafsal kemeri mekanizmaya çevirir ve kemer yıkılır.

export const BICIMLER = {
  yarim: { ad: 'Yarım daire', aciklama: 'Roma ve Selçuklu köprülerinin kemeri.' },
  sivri: { ad: 'Sivri', aciklama: 'İki yaydan; tepesi sivri, itkisi daha dik.' },
  basik: { ad: 'Basık', aciklama: 'Yarım daireden alçak bir yay; ayaklara daha yatık iter.' },
  katener: { ad: 'Zincir eğrisi', aciklama: 'Ters çevrilmiş asılı zincirin biçimi; kendi ağırlığı için en uygun kemer.' },
};

export const VARSAYILAN = {
  bicim: 'yarim',
  aciklik: 8, // orta eğrinin iki ayak arası (m)
  kalinlik: 0.9, // taşın derz boyunca kalınlığı (m)
  tas: 11, // tek sayı: ortada kilit taşı
  ayakYuksekligi: 2.4,
  yogunluk: 2400, // kg/m³ (birim kalınlıkta kg/m²)
};

/** Orta eğri: u ∈ [0, 1] → nokta ve dışa bakan birim normal. Sol ayak u=0. */
function egri(a) {
  const R = a.aciklik / 2;
  switch (a.bicim) {
    case 'sivri': {
      const c = 0.32 * R; // yay merkezleri karşı yanda
      const rho = R + c;
      const phi = Math.acos(-c / rho); // tepe açısı (sol yay için)
      return (u) => {
        if (u <= 0.5) {
          const th = Math.PI - (Math.PI - phi) * (u / 0.5);
          return { x: c + rho * Math.cos(th), y: rho * Math.sin(th), nx: Math.cos(th), ny: Math.sin(th) };
        }
        const th = phi + (Math.PI - phi) * ((u - 0.5) / 0.5);
        // sağ yay: sol yayın aynası
        return { x: -(c + rho * Math.cos(th)), y: rho * Math.sin(th), nx: -Math.cos(th), ny: Math.sin(th) };
      };
    }
    case 'basik': {
      const alfa = (40 * Math.PI) / 180; // ayakta yayın yatayla açısı
      const rho = R / Math.cos(alfa);
      const d = rho * Math.sin(alfa); // merkez ayak düzeyinin altında
      return (u) => {
        const th = Math.PI - alfa - (Math.PI - 2 * alfa) * u;
        return { x: rho * Math.cos(th), y: rho * Math.sin(th) - d, nx: Math.cos(th), ny: Math.sin(th) };
      };
    }
    case 'katener': {
      // y = f - k (cosh(x/k) - 1), y(±R) = 0, f = R (yarım daireyle aynı yükseklik)
      const f = R;
      let k = R;
      for (let i = 0; i < 60; i++) {
        // k (cosh(R/k) - 1) = f; Newton
        const g = k * (Math.cosh(R / k) - 1) - f;
        const dg = Math.cosh(R / k) - 1 - (R / k) * Math.sinh(R / k);
        k -= g / dg;
      }
      return (u) => {
        const x = -R + 2 * R * u;
        const y = f - k * (Math.cosh(x / k) - 1);
        const egim = -Math.sinh(x / k); // dy/dx
        const l = Math.hypot(1, egim);
        return { x, y, nx: -egim / l, ny: 1 / l };
      };
    }
    default:
      return (u) => {
        const th = Math.PI * (1 - u);
        return { x: R * Math.cos(th), y: R * Math.sin(th), nx: Math.cos(th), ny: Math.sin(th) };
      };
  }
}

/**
 * Kemerin taşları, derzleri, ayakları ve kalıbı.
 * @returns {{ derzler: {ic:[number,number], dis:[number,number], orta:[number,number], n:[number,number]}[],
 *   taslar: number[][][], ayaklar: number[][][], kalip: number[][][], yukseklik: number, zemin: number }}
 */
export function kur(a) {
  const e = egri(a);
  // yay uzunluğuna göre eşit bölmek için tablo
  const M = 2000;
  const tablo = [0];
  let onceki = e(0);
  for (let i = 1; i <= M; i++) {
    const p = e(i / M);
    tablo.push(tablo[i - 1] + Math.hypot(p.x - onceki.x, p.y - onceki.y));
    onceki = p;
  }
  const L = tablo[M];
  const uBul = (s) => {
    let lo = 0;
    let hi = M;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (tablo[m] < s) lo = m;
      else hi = m;
    }
    const f = (s - tablo[lo]) / (tablo[hi] - tablo[lo] || 1);
    return (lo + f) / M;
  };
  const t2 = a.kalinlik / 2;
  const derzler = [];
  for (let i = 0; i <= a.tas; i++) {
    const p = e(i === 0 ? 0 : i === a.tas ? 1 : uBul((L * i) / a.tas));
    derzler.push({
      orta: [p.x, p.y],
      n: [p.nx, p.ny],
      ic: [p.x - p.nx * t2, p.y - p.ny * t2],
      dis: [p.x + p.nx * t2, p.y + p.ny * t2],
    });
  }
  const taslar = [];
  for (let i = 0; i < a.tas; i++) {
    const d0 = derzler[i];
    const d1 = derzler[i + 1];
    taslar.push([d0.ic, d1.ic, d1.dis, d0.dis]);
  }
  const zemin = Math.min(derzler[0].ic[1], derzler[0].dis[1]) - a.ayakYuksekligi;
  const ayak = (d, yon) => {
    // yon -1 sol, +1 sağ; ayak derzin dışına doğru uzanır
    const ic = d.ic;
    const dis = d.dis;
    const disX = dis[0] + yon * 0.6;
    const noktalar = [
      [ic[0], zemin],
      ic,
      dis,
      [disX, Math.min(dis[1], Math.max(dis[1], ic[1]))],
      [disX, zemin],
    ];
    return yon < 0 ? noktalar : noktalar;
  };
  const ayaklar = [ayak(derzler[0], -1), ayak(derzler[a.tas], 1)];
  // kalıp: her taşın altında, iç yüzeyle aynı üst kenarlı bir parça
  const tabanY = Math.min(derzler[0].ic[1], derzler[a.tas].ic[1]) - 0.35;
  const kalip = [];
  for (let i = 0; i < a.tas; i++) {
    const p = derzler[i].ic;
    const q = derzler[i + 1].ic;
    kalip.push([[p[0], tabanY], [q[0], tabanY], q, p]);
  }
  const yukseklik = Math.max(...derzler.map((d) => d.dis[1]));
  return { derzler, taslar, ayaklar, kalip, yukseklik, zemin };
}

/** Çokgen alanı ve ağırlık merkezi. */
export function agirlikMerkezi(p) {
  let A = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    const k = x1 * y2 - x2 * y1;
    A += k;
    cx += (x1 + x2) * k;
    cy += (y1 + y2) * k;
  }
  A /= 2;
  return { alan: Math.abs(A), x: cx / (6 * A), y: cy / (6 * A) };
}

/**
 * İtki çizgisi. Düşey yükler: her taşın ağırlığı (ağırlık merkezinden) ve taşların üstündeki noktasal yükler.
 * Bilinmeyenler sol ayaktaki tepkinin yatay (H) ve düşey (V) bileşeni ile ayak derzindeki geçiş noktası.
 * Her derzden geçen kuvvet, derzin solundaki bütün yüklerin bileşkesidir; kuvvetin etki çizgisi derzi tek bir
 * noktada keser. Arama, bütün derzlerde merkezden en büyük göreli sapmayı (|e| / (kalınlık/2)) en aza indirir.
 *
 * @param {ReturnType<typeof kur>} k
 * @param {{taş: number, x: number, F: number}[]} yukler  noktasal düşey yükler (N), hangi taşın üstünde
 * @param {number} yogunluk
 * @returns {{ oran: number, H: number, V: number, noktalar: [number, number][], sapmalar: number[],
 *   mafsallar: number[], kayma: number, agirlik: number }}
 */
export function itkiCizgisi(k, yukler, yogunluk, g = 9.81) {
  const N = k.taslar.length;
  // derz j'nin solundaki yüklerin toplamı ve x momenti
  const W = [0];
  const Mx = [0];
  for (let i = 0; i < N; i++) {
    const m = agirlikMerkezi(k.taslar[i]);
    let w = m.alan * yogunluk * g;
    let mx = w * m.x;
    for (const y of yukler) {
      if (y.tas === i) {
        w += y.F;
        mx += y.F * y.x;
      }
    }
    W.push(W[i] + w);
    Mx.push(Mx[i] + mx);
  }
  const top = W[N];
  const d = k.derzler;

  // verilen (lambda0, H, V) için her derzde lambda (0 iç yüz, 1 dış yüz)
  const hesap = (l0, H, V, tut) => {
    const a0 = d[0].ic;
    const b0 = [d[0].dis[0] - a0[0], d[0].dis[1] - a0[1]];
    const P0 = [a0[0] + l0 * b0[0], a0[1] + l0 * b0[1]];
    const M0 = P0[0] * V - P0[1] * H;
    let enKotu = Math.abs(2 * l0 - 1);
    for (let j = 1; j <= N; j++) {
      const Vj = V - W[j];
      const Mj = M0 - Mx[j];
      const a = d[j].ic;
      const bx = d[j].dis[0] - a[0];
      const by = d[j].dis[1] - a[1];
      const pay = bx * Vj - by * H;
      if (Math.abs(pay) < 1e-9) return Infinity;
      const l = (Mj - a[0] * Vj + a[1] * H) / pay;
      const e = Math.abs(2 * l - 1);
      if (e > enKotu) enKotu = e;
      if (tut) tut.push(l);
      if (enKotu > 50) return enKotu;
    }
    return enKotu;
  };

  // kaba ızgara, sonra daralan ızgaralar
  let en = { o: Infinity, l0: 0.5, H: top, V: top / 2 };
  const ara = (l0s, Hs, Vs) => {
    for (const l0 of l0s) for (const H of Hs) for (const V of Vs) {
      const o = hesap(l0, H, V);
      if (o < en.o) en = { o, l0, H, V };
    }
  };
  const aralik = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
  const logAralik = (a, b, n) => Array.from({ length: n }, (_, i) => a * (b / a) ** (i / (n - 1)));
  ara(aralik(0, 1, 11), logAralik(0.02 * top, 4 * top, 48), aralik(-0.3 * top, 1.3 * top, 49));
  let [dl, dH, dV] = [0.1, en.H * 0.15, top * 0.035];
  for (let tur = 0; tur < 7; tur++) {
    ara(aralik(Math.max(0, en.l0 - dl), Math.min(1, en.l0 + dl), 9), aralik(Math.max(1e-6, en.H - dH), en.H + dH, 9), aralik(en.V - dV, en.V + dV, 9));
    dl /= 2.5;
    dH /= 2.5;
    dV /= 2.5;
  }

  const lambdalar = [en.l0];
  hesap(en.l0, en.H, en.V, lambdalar);
  const noktalar = lambdalar.map((l, j) => [d[j].ic[0] + l * (d[j].dis[0] - d[j].ic[0]), d[j].ic[1] + l * (d[j].dis[1] - d[j].ic[1])]);
  const sapmalar = lambdalar.map((l) => 2 * l - 1);
  const mafsallar = sapmalar.map((e, j) => [e, j]).filter(([e]) => Math.abs(e) >= 0.97 * en.o).map(([, j]) => j);
  // kayma: derzdeki kuvvetin derz yüzeyi boyunca bileşeninin dik bileşene oranı
  let kayma = 0;
  for (let j = 0; j <= N; j++) {
    const Vj = en.V - W[j];
    const [nx, ny] = d[j].n; // derz doğrultusu (iç → dış)
    // derz yüzeyinin normali, eğri teğeti: n'ye dik
    const tx = ny;
    const ty = -nx;
    const dik = Math.abs(en.H * tx + Vj * ty);
    const boy = Math.abs(en.H * nx + Vj * ny);
    if (dik > 1e-9) kayma = Math.max(kayma, boy / dik);
  }
  return { oran: en.o, H: en.H, V: en.V, noktalar, sapmalar, mafsallar, kayma, agirlik: top };
}
