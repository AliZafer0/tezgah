// Kar tanesi büyütme: Reiter'in altıgen hücresel modeli (C. A. Reiter, "A local cellular model for snow
// crystal growth", Chaos, Solitons & Fractals 23, 2005). DOM'suz; tarayıcıda ve Node'da çalışır.
//
// Her hücrenin tek bir değeri vardır: s (su miktarı). s ≥ 1 olan hücre donmuştur (buz). Donmuş hücre ya da
// donmuş komşusu olan hücre "alıcı"dır: buharı tutar. Her adımda:
//   alıcı hücrede        v = s + γ     (buz büyür; γ dışarıdan gelen buhar)
//   alıcı olmayan hücrede u = s         (buhar serbestçe yayınır)
//   u' = u + (α/2)·(komşuların u ortalaması − u)
//   s  = u' + v
// Alıcı hücrenin u'su 0 sayılır: buz komşusundan buhar emer, buz çevresinde bir "boşalma" halkası oluşur.
// Uç noktalar daha çok buhar görür; bu yüzden dallar sivrilir (Mullins–Sekerka kararsızlığı). Ölçüyü
// β (ortamdaki buhar), γ (buz yüzeyine eklenen buhar) ve α (yayınım) belirler.
//
// Izgara altıgendir ve eksenel koordinatlarla (q, r) kare bir diziye yazılır. Yarıçapı R olan altıgen
// bölgenin dışı hep β'dır (sonsuz buhar kaynağı).

export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];

/** Altıgen uzaklık. */
export const hexDist = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));

export function createCrystal(R = 160) {
  const N = 2 * R + 3;
  const c = R + 1;
  const size = N * N;
  const inside = new Uint8Array(size);
  const ring = new Uint16Array(size);            // merkezden altıgen uzaklık
  const cells = [];                              // bölge içindeki hücrelerin dizinleri
  for (let r = 0; r < N; r++) {
    for (let q = 0; q < N; q++) {
      const d = hexDist(q - c, r - c);
      const i = r * N + q;
      ring[i] = d;
      if (d <= R) {
        inside[i] = 1;
        cells.push(i);
      }
    }
  }
  const offs = DIRS.map(([dq, dr]) => dr * N + dq);
  return {
    R, N, c, size, inside, ring, offs,
    cells: Int32Array.from(cells),
    s: new Float64Array(size),
    u: new Float64Array(size),
    frozenAt: new Float32Array(size),  // donduğu adım (0: donmamış); çizimde büyüme halkaları için
    receptive: new Uint8Array(size),
    steps: 0,
    radius: 0,      // donmuş en uzak hücrenin halkası
    frozen: 0,
  };
}

/** Kristali sıfırlar: her yer β, merkez buz. */
export function reset(k, beta) {
  k.s.fill(beta);
  k.frozenAt.fill(0);
  k.receptive.fill(0);
  const ci = k.c * k.N + k.c;
  k.s[ci] = 1;
  k.frozenAt[ci] = 1;
  k.steps = 0;
  k.radius = 0;
  k.frozen = 1;
  markReceptive(k, ci);
}

function markReceptive(k, i) {
  k.receptive[i] = 1;
  for (const o of k.offs) k.receptive[i + o] = 1;
}

/**
 * Bir adım. `p` = { alpha, beta, gamma }; β yalnız sınırdaki kaynakta kullanılır (ortam değişirse dış
 * halka yeni β'ya çekilir). Yeni donan hücre sayısını döner.
 */
export function step(k, { alpha, beta, gamma }) {
  const { s, u, receptive, cells, offs, inside, N } = k;
  const [o0, o1, o2, o3, o4, o5] = offs;
  // u: alıcı olmayanların buharı; bölge dışı β
  for (let n = 0; n < cells.length; n++) {
    const i = cells[n];
    u[i] = receptive[i] ? 0 : s[i];
  }
  const half = alpha / 2;
  const sixth = 1 / 6;
  let grown = 0;
  const next = k.next ?? (k.next = new Float64Array(k.size));
  for (let n = 0; n < cells.length; n++) {
    const i = cells[n];
    const ui = u[i];
    const nb = (inside[i + o0] ? u[i + o0] : beta) + (inside[i + o1] ? u[i + o1] : beta)
      + (inside[i + o2] ? u[i + o2] : beta) + (inside[i + o3] ? u[i + o3] : beta)
      + (inside[i + o4] ? u[i + o4] : beta) + (inside[i + o5] ? u[i + o5] : beta);
    const uu = ui + half * (nb * sixth - ui);
    next[i] = receptive[i] ? uu + s[i] + gamma : uu;
  }
  k.steps++;
  const t = k.steps;
  for (let n = 0; n < cells.length; n++) {
    const i = cells[n];
    const v = next[i];
    s[i] = v;
    if (v >= 1 && k.frozenAt[i] === 0) {
      k.frozenAt[i] = t;
      grown++;
      if (k.ring[i] > k.radius) k.radius = k.ring[i];
    }
  }
  if (grown) {
    for (let n = 0; n < cells.length; n++) {
      const i = cells[n];
      if (k.frozenAt[i] === t) markReceptive(k, i);
    }
    k.frozen += grown;
  }
  return grown;
}

/** Kristal bölgenin kenarına yaklaştı mı (büyüme bitti)? */
export const done = (k, margin = 6) => k.radius >= k.R - margin;

/**
 * Biçim ölçüsü: dolgunluk = donmuş hücre / aynı yarıçaplı altıgenin hücre sayısı. Levha ≈ 1, dendrit ≪ 1.
 */
export function fullness(k) {
  const r = Math.max(1, k.radius);
  return k.frozen / (3 * r * (r + 1) + 1);
}
