// Küçük bir 2B katı cisim motoru: dışbükey çokgenler, sürtünmeli temas, alt adımlı yumuşak çözücü.
// Çözücü Box2D v3'ün "soft step" yöntemini izler (Erin Catto, Solver2D, 2024): her adımda çarpışma bir kez
// bulunur; alt adımlarda hız tümlenir, birikmiş itkilerle sıcak başlanır, temaslar yumuşak kısıtla çözülür,
// konum tümlenir ve sapmasız bir gevşetme geçişi yapılır. Ayrılma, alt adımlarda temas noktalarının cisme bağlı
// çapalarından yeniden hesaplanır. Bu yöntem kemer gibi yalnız sürtünme ve basınçla duran yığınları ayakta tutar.
// DOM yok.

export const AYAR = {
  yercekimi: 9.81,
  altAdim: 4,
  temasHz: 30,
  temasSonum: 10,
  itmeHizi: 3, // iç içe geçmeden çıkarken en çok hız (m/s)
  pay: 0.005, // doğrusal pay (m)
  sezgi: 0.02, // öngörülü temas uzaklığı (m)
  acisalSonum: 0.02,
};

let sayac = 0;

const dondur = (c, s, x, y) => [c * x - s * y, s * x + c * y];

/** Dışbükey çokgen cisim. `noktalar` dünya koordinatlarında (saat yönünün tersine çevrilir). */
export function govde(noktalar, { tur = 'dinamik', yogunluk = 2400, surtunme = 0.7, ad = '' } = {}) {
  let p = temizle(noktalar);
  if (alan(p) < 0) p = p.slice().reverse();
  const A = alan(p);
  // ağırlık merkezi ve eylemsizlik (birim kalınlık)
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    const k = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * k;
    cy += (y1 + y2) * k;
  }
  cx /= 6 * A;
  cy /= 6 * A;
  const yerel = p.map(([x, y]) => [x - cx, y - cy]);
  let I = 0;
  for (let i = 0; i < yerel.length; i++) {
    const [x1, y1] = yerel[i];
    const [x2, y2] = yerel[(i + 1) % yerel.length];
    const k = x1 * y2 - x2 * y1;
    I += k * (x1 * x1 + x1 * x2 + x2 * x2 + y1 * y1 + y1 * y2 + y2 * y2);
  }
  I = (I / 12) * yogunluk;
  const m = A * yogunluk;
  const normaller = yerel.map((v, i) => {
    const w = yerel[(i + 1) % yerel.length];
    const ex = w[0] - v[0];
    const ey = w[1] - v[1];
    const l = Math.hypot(ex, ey);
    return [ey / l, -ex / l];
  });
  const dinamik = tur === 'dinamik';
  return {
    id: ++sayac,
    ad,
    tur,
    x: cx,
    y: cy,
    a: 0,
    vx: 0,
    vy: 0,
    w: 0,
    kutle: m,
    alan: A,
    invM: dinamik ? 1 / m : 0,
    invI: dinamik ? 1 / I : 0,
    yerel,
    normaller,
    yaricap: Math.max(...yerel.map(([x, y]) => Math.hypot(x, y))),
    surtunme,
    // çarpışmadan bu yana konum değişimi (alt adımlarda ayrılmayı yeniden hesaplamak için)
    dx: 0,
    dy: 0,
    da: 0,
  };
}

function temizle(p) {
  const out = [];
  for (const q of p) {
    const s = out[out.length - 1];
    if (!s || Math.hypot(q[0] - s[0], q[1] - s[1]) > 1e-6) out.push(q);
  }
  if (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-6) out.pop();
  // doğrudaş noktaları at
  for (let i = 0; i < out.length && out.length > 3; ) {
    const a = out[(i + out.length - 1) % out.length];
    const b = out[i];
    const c = out[(i + 1) % out.length];
    const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cr) < 1e-9) out.splice(i, 1);
    else i++;
  }
  return out;
}

export function alan(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

/** Cismin dünya koordinatlarındaki köşeleri. */
export function koseler(b) {
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  return b.yerel.map(([x, y]) => {
    const [rx, ry] = dondur(c, s, x, y);
    return [b.x + rx, b.y + ry];
  });
}

function dunyaNormalleri(b) {
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  return b.normaller.map(([x, y]) => dondur(c, s, x, y));
}

// ---------------------------------------------------------------- çarpışma (SAT + kenar kırpma)

function enBuyukAyrilma(vA, nA, vB) {
  let enIyi = -Infinity;
  let kenar = 0;
  for (let i = 0; i < vA.length; i++) {
    const [nx, ny] = nA[i];
    const [px, py] = vA[i];
    let enAz = Infinity;
    for (const [qx, qy] of vB) {
      const s = nx * (qx - px) + ny * (qy - py);
      if (s < enAz) enAz = s;
    }
    if (enAz > enIyi) {
      enIyi = enAz;
      kenar = i;
    }
  }
  return [enIyi, kenar];
}

/** İki çokgenin temas çeşidi: normal A'dan B'ye, en çok iki nokta (dünya), ayrılma, özellik kimliği. */
export function carpis(A, B) {
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  if (dx * dx + dy * dy > (A.yaricap + B.yaricap + AYAR.sezgi) ** 2) return null;
  const vA = koseler(A);
  const vB = koseler(B);
  const nA = dunyaNormalleri(A);
  const nB = dunyaNormalleri(B);
  const [sA, eA] = enBuyukAyrilma(vA, nA, vB);
  if (sA > AYAR.sezgi) return null;
  const [sB, eB] = enBuyukAyrilma(vB, nB, vA);
  if (sB > AYAR.sezgi) return null;

  let ref;
  let refN;
  let inc;
  let incN;
  let kenar;
  let cevir;
  if (sB > sA + 0.1 * AYAR.pay) {
    [ref, refN, inc, incN, kenar, cevir] = [vB, nB, vA, nA, eB, true];
  } else {
    [ref, refN, inc, incN, kenar, cevir] = [vA, nA, vB, nB, eA, false];
  }
  const [nx, ny] = refN[kenar];
  // karşı çokgenin, normali en ters bakan kenarı
  let ik = 0;
  let enAz = Infinity;
  for (let i = 0; i < incN.length; i++) {
    const d = nx * incN[i][0] + ny * incN[i][1];
    if (d < enAz) {
      enAz = d;
      ik = i;
    }
  }
  const i1 = ik;
  const i2 = (ik + 1) % inc.length;
  let parca = [
    { p: inc[i1], id: i1 },
    { p: inc[i2], id: i2 },
  ];
  const r1 = ref[kenar];
  const r2 = ref[(kenar + 1) % ref.length];
  const tx = r2[0] - r1[0];
  const ty = r2[1] - r1[1];
  const tl = Math.hypot(tx, ty);
  const ux = tx / tl;
  const uy = ty / tl;
  parca = kirp(parca, -ux, -uy, -(ux * r1[0] + uy * r1[1]));
  if (parca.length < 2) return null;
  parca = kirp(parca, ux, uy, ux * r2[0] + uy * r2[1]);
  if (parca.length < 2) return null;

  const noktalar = [];
  for (const { p, id } of parca) {
    const s = nx * (p[0] - r1[0]) + ny * (p[1] - r1[1]);
    if (s <= AYAR.sezgi) {
      // nokta iki yüzeyin ortasında
      noktalar.push({ x: p[0] - 0.5 * s * nx, y: p[1] - 0.5 * s * ny, s, id: (cevir ? 1000 : 0) + kenar * 32 + id });
    }
  }
  if (!noktalar.length) return null;
  return { nx: cevir ? -nx : nx, ny: cevir ? -ny : ny, noktalar };
}

/** Parçanın `n·p <= d` tarafını tut. */
function kirp(parca, nx, ny, d) {
  const [a, b] = parca;
  const da = nx * a.p[0] + ny * a.p[1] - d;
  const db = nx * b.p[0] + ny * b.p[1] - d;
  const out = [];
  if (da <= 0) out.push(a);
  if (db <= 0) out.push(b);
  if (da * db < 0) {
    const t = da / (da - db);
    out.push({ p: [a.p[0] + t * (b.p[0] - a.p[0]), a.p[1] + t * (b.p[1] - a.p[1])], id: da > 0 ? a.id : b.id });
  }
  return out;
}

// ---------------------------------------------------------------- dünya

export function dunya() {
  return { govdeler: [], temaslar: new Map(), zaman: 0 };
}

function yumusak(hz, zeta, h) {
  if (hz === 0) return { bias: 0, kutle: 1, itki: 0 };
  const omega = 2 * Math.PI * hz;
  const a1 = 2 * zeta + h * omega;
  const a2 = h * omega * a1;
  const a3 = 1 / (1 + a2);
  return { bias: omega / a1, kutle: a2 * a3, itki: a3 };
}

/** Bir zaman adımı (dt saniye). */
export function adim(D, dt) {
  const n = AYAR.altAdim;
  const h = dt / n;
  const g = AYAR.yercekimi;
  const G = D.govdeler;
  for (const b of G) {
    b.dx = 0;
    b.dy = 0;
    b.da = 0;
  }

  // 1) çarpışma: temas çeşitleri, eski itkilerle eşleşerek
  const yeni = new Map();
  for (let i = 0; i < G.length; i++) {
    const A = G[i];
    for (let j = i + 1; j < G.length; j++) {
      const B = G[j];
      if (A.tur !== 'dinamik' && B.tur !== 'dinamik') continue;
      const c = carpis(A, B);
      if (!c) continue;
      const anahtar = A.id * 100000 + B.id;
      const eski = D.temaslar.get(anahtar);
      const mu = Math.sqrt(A.surtunme * B.surtunme);
      const tx = -c.ny;
      const ty = c.nx;
      const noktalar = c.noktalar.map((p) => {
        const onceki = eski?.noktalar.find((q) => q.id === p.id);
        const rAx = p.x - A.x;
        const rAy = p.y - A.y;
        const rBx = p.x - B.x;
        const rBy = p.y - B.y;
        const rnA = rAx * c.ny - rAy * c.nx;
        const rnB = rBx * c.ny - rBy * c.nx;
        const rtA = rAx * ty - rAy * tx;
        const rtB = rBx * ty - rBy * tx;
        const kn = A.invM + B.invM + A.invI * rnA * rnA + B.invI * rnB * rnB;
        const kt = A.invM + B.invM + A.invI * rtA * rtA + B.invI * rtB * rtB;
        return {
          id: p.id,
          x: p.x,
          y: p.y,
          rAx,
          rAy,
          rBx,
          rBy,
          // ayrılma = n·(çapaB - çapaA) + düzeltme; alt adımlarda çapalar cisimle döner
          duzeltme: p.s - ((rBx - rAx) * c.nx + (rBy - rAy) * c.ny),
          nKutle: kn > 0 ? 1 / kn : 0,
          tKutle: kt > 0 ? 1 / kt : 0,
          ni: onceki ? onceki.ni : 0,
          ti: onceki ? onceki.ti : 0,
        };
      });
      yeni.set(anahtar, { A, B, nx: c.nx, ny: c.ny, mu, noktalar });
    }
  }
  D.temaslar = yeni;
  const temaslar = [...yeni.values()];
  const yum = yumusak(Math.min(AYAR.temasHz, 0.25 * (n / dt)), AYAR.temasSonum, h);
  const sert = { bias: 0, kutle: 1, itki: 0 };

  for (let k = 0; k < n; k++) {
    // hız tümleme
    for (const b of G) {
      if (b.tur !== 'dinamik') continue;
      b.vy -= g * h;
      b.w *= 1 / (1 + h * AYAR.acisalSonum);
    }
    // sıcak başlangıç
    for (const t of temaslar) {
      const { A, B, nx, ny } = t;
      for (const p of t.noktalar) {
        const Px = p.ni * nx - p.ti * ny;
        const Py = p.ni * ny + p.ti * nx;
        uygula(A, B, p, Px, Py);
      }
    }
    coz(temaslar, h, yum, true);
    // konum tümleme
    for (const b of G) {
      if (b.tur === 'duragan') continue;
      b.x += h * b.vx;
      b.y += h * b.vy;
      b.a += h * b.w;
      b.dx += h * b.vx;
      b.dy += h * b.vy;
      b.da += h * b.w;
    }
    coz(temaslar, h, sert, false);
  }
  D.zaman += dt;
}

function uygula(A, B, p, Px, Py) {
  A.vx -= A.invM * Px;
  A.vy -= A.invM * Py;
  A.w -= A.invI * (p.rAx * Py - p.rAy * Px);
  B.vx += B.invM * Px;
  B.vy += B.invM * Py;
  B.w += B.invI * (p.rBx * Py - p.rBy * Px);
}

function coz(temaslar, h, yum, sapma) {
  const hiz = AYAR.itmeHizi;
  for (const t of temaslar) {
    const { A, B, nx, ny, mu } = t;
    const cA = Math.cos(A.da);
    const sA = Math.sin(A.da);
    const cB = Math.cos(B.da);
    const sB = Math.sin(B.da);
    let toplam = 0;
    for (const p of t.noktalar) {
      // güncel ayrılma
      const [qAx, qAy] = dondur(cA, sA, p.rAx, p.rAy);
      const [qBx, qBy] = dondur(cB, sB, p.rBx, p.rBy);
      const ddx = B.dx - A.dx + qBx - qAx;
      const ddy = B.dy - A.dy + qBy - qAy;
      const s = ddx * nx + ddy * ny + p.duzeltme;
      let bias = 0;
      let kutleOlcek = 1;
      let itkiOlcek = 0;
      if (s > 0) {
        bias = s / h; // öngörülü: aradaki boşluğu bu adımda kapatacak kadar yaklaşmaya izin ver
      } else if (sapma) {
        bias = Math.max(yum.bias * s, -hiz);
        kutleOlcek = yum.kutle;
        itkiOlcek = yum.itki;
      }
      const dvx = B.vx - B.w * p.rBy - (A.vx - A.w * p.rAy);
      const dvy = B.vy + B.w * p.rBx - (A.vy + A.w * p.rAx);
      const vn = dvx * nx + dvy * ny;
      let di = -p.nKutle * kutleOlcek * (vn + bias) - itkiOlcek * p.ni;
      const yeniI = Math.max(p.ni + di, 0);
      di = yeniI - p.ni;
      p.ni = yeniI;
      toplam += yeniI;
      uygula(A, B, p, di * nx, di * ny);
    }
    // sürtünme
    const tx = -ny;
    const ty = nx;
    for (const p of t.noktalar) {
      const dvx = B.vx - B.w * p.rBy - (A.vx - A.w * p.rAy);
      const dvy = B.vy + B.w * p.rBx - (A.vy + A.w * p.rAx);
      const vt = dvx * tx + dvy * ty;
      let di = -p.tKutle * vt;
      const sinir = mu * p.ni;
      const yeniI = Math.max(-sinir, Math.min(sinir, p.ti + di));
      di = yeniI - p.ti;
      p.ti = yeniI;
      uygula(A, B, p, di * tx, di * ty);
    }
    t.toplam = toplam;
  }
}

/** Dinamik cisimlerin en büyük hızı (uyku denetimi için). */
export function enBuyukHiz(D) {
  let v = 0;
  for (const b of D.govdeler) {
    if (b.tur !== 'dinamik') continue;
    v = Math.max(v, Math.hypot(b.vx, b.vy), Math.abs(b.w) * b.yaricap);
  }
  return v;
}
