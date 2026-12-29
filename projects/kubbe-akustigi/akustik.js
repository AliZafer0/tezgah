// Kubbe akustiği: geometri, malzemeler, ışın izleme, yankı süresi ve oda yanıtı sentezi. DOM yok.
//
// Yapı eksene göre simetriktir: z yukarı, döşeme z = 0, kasnak (silindir duvar) 0 < z < H yarıçap R,
// üstünde yarım elipsoit kubbe (taban yarıçapı R, yüksekliği D; D = R yarım küre).

export const C = 343; // ses hızı, m/s
export const BANTLAR = [125, 250, 500, 1000, 2000, 4000];
export const BANT_ADI = ['125', '250', '500', '1k', '2k', '4k'];
const NB = BANTLAR.length;

/** Havanın enerji sönümü (1/m), 20 °C, %50 nem. */
export const HAVA = [1.0e-4, 3.0e-4, 6.2e-4, 1.08e-3, 2.28e-3, 7.4e-3];

/** Sönüm katsayıları (oktav bantları) ve saçılma. */
export const MALZEME = {
  tas: { ad: 'Kesme taş', a: [0.03, 0.03, 0.04, 0.05, 0.06, 0.07], s: 0.15 },
  siva: { ad: 'Kireç sıva', a: [0.013, 0.015, 0.02, 0.03, 0.04, 0.05], s: 0.1 },
  ahsap: { ad: 'Ahşap kaplama', a: [0.28, 0.22, 0.17, 0.09, 0.1, 0.11], s: 0.1 },
  mermer: { ad: 'Mermer', a: [0.01, 0.01, 0.01, 0.01, 0.02, 0.02], s: 0.05 },
  hali: { ad: 'Kalın halı', a: [0.08, 0.24, 0.57, 0.69, 0.71, 0.73], s: 0.3 },
  doseme: { ad: 'Ahşap döşeme', a: [0.15, 0.11, 0.1, 0.07, 0.06, 0.07], s: 0.1 },
};
/** Kasnak pencereleri (cam); pay `pencere` ile kasnak alanının oranı. */
export const CAM = { a: [0.35, 0.25, 0.18, 0.12, 0.07, 0.04], s: 0.05 };
/** Yere oturmuş kalabalığın kapladığı alanın sönümü; kişi başına 0,6 m². */
export const INSANLAR = { a: [0.4, 0.55, 0.75, 0.85, 0.9, 0.9], s: 0.7, alan: 0.6 };

export const VARSAYILAN = {
  R: 15, // kubbe taban yarıçapı (m)
  H: 12, // kasnak yüksekliği (m)
  D: 15, // kubbe yüksekliği (m)
  duvar: 'tas',
  zemin: 'mermer',
  kisi: 0,
  pencere: 0.25, // kasnak alanının camlı payı
  kaynak: [0, 1.6], // [eksene uzaklık, yükseklik]
  dinleyici: [8, 1.2],
  isin: 12000,
  tohum: 7,
};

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

// ---------------------------------------------------------------- geometri

export function hacim({ R, H, D }) {
  return Math.PI * R * R * H + (2 / 3) * Math.PI * R * R * D;
}

/** Yüzey alanları: döşeme, kasnak, kubbe (elipsoit yarısı, Thomsen yaklaşımı). */
export function alanlar({ R, H, D }) {
  const p = 1.6075;
  const kubbe = 0.5 * 4 * Math.PI * (((R * R) ** p + 2 * (R * D) ** p) / 3) ** (1 / p);
  return { zemin: Math.PI * R * R, kasnak: 2 * Math.PI * R * H, kubbe };
}

/** Döşemenin etkin sönümü: kalabalığın kapladığı kısım ile zeminin ağırlıklı ortalaması. */
export function zeminSonumu(a) {
  const z = MALZEME[a.zemin];
  const f = Math.min(1, (a.kisi * INSANLAR.alan) / (Math.PI * a.R * a.R));
  return {
    a: z.a.map((x, i) => f * INSANLAR.a[i] + (1 - f) * x),
    s: f * INSANLAR.s + (1 - f) * z.s,
    doluluk: f,
  };
}

/** Kasnağın etkin sönümü: pencereler ile duvar malzemesinin ağırlıklı ortalaması. */
export function kasnakSonumu(a) {
  const d = MALZEME[a.duvar];
  const f = Math.max(0, Math.min(0.6, a.pencere ?? 0));
  return { a: d.a.map((x, i) => f * CAM.a[i] + (1 - f) * x), s: f * CAM.s + (1 - f) * d.s };
}

/** Sabine yankı süresi (s), bant başına; hava sönümü dahil. */
export function sabine(a) {
  const V = hacim(a);
  const S = alanlar(a);
  const duvar = MALZEME[a.duvar].a;
  const zemin = zeminSonumu(a).a;
  const kasnak = kasnakSonumu(a).a;
  return BANTLAR.map((_, b) => (0.161 * V) / (S.zemin * zemin[b] + S.kasnak * kasnak[b] + S.kubbe * duvar[b] + 4 * HAVA[b] * V));
}

/** Kesitteki bir noktanın yapının içinde olup olmadığı ([eksene uzaklık, yükseklik]). */
export function icerde(a, [r, z], pay = 0.3) {
  if (z < pay || Math.abs(r) > a.R - pay) return false;
  if (z <= a.H) return true;
  const u = r / (a.R - pay);
  const w = (z - a.H) / (a.D - pay);
  return u * u + w * w < 1;
}

/** Noktayı yapının içine çeker (sürüklenen kaynak ve dinleyici için). */
export function iceCek(a, [r, z], pay = 0.4) {
  r = Math.max(-(a.R - pay), Math.min(a.R - pay, r));
  z = Math.max(pay, z);
  if (z > a.H) {
    const u = r / (a.R - pay);
    const w = (z - a.H) / Math.max(0.1, a.D - pay);
    const k = Math.hypot(u, w);
    if (k >= 1) {
      r /= k * 1.001;
      z = a.H + (z - a.H) / (k * 1.001);
    }
  }
  return [r, z];
}

/**
 * Işının yapı yüzeyine çarptığı ilk nokta. Dönüş: [t, nx, ny, nz, yüzey] (normal içe dönük), yüzey 0 döşeme,
 * 1 kasnak, 2 kubbe. Bulunamazsa null (sayısal kaçak).
 */
export function carp(a, px, py, pz, dx, dy, dz) {
  const { R, H, D } = a;
  let t = Infinity;
  let yuzey = -1;
  const E = 1e-7;
  if (dz < 0) {
    const tz = -pz / dz;
    if (tz > E) {
      t = tz;
      yuzey = 0;
    }
  }
  // kasnak
  const aa = dx * dx + dy * dy;
  if (aa > 1e-12 && H > 0) {
    const bb = 2 * (px * dx + py * dy);
    const cc = px * px + py * py - R * R;
    const disk = bb * bb - 4 * aa * cc;
    if (disk >= 0) {
      const tc = (-bb + Math.sqrt(disk)) / (2 * aa);
      const zc = pz + tc * dz;
      if (tc > E && tc < t && zc >= 0 && zc <= H) {
        t = tc;
        yuzey = 1;
      }
    }
  }
  // kubbe (elipsoit), yalnız z ≥ H yarısı
  {
    const iR = 1 / (R * R);
    const iD = 1 / (D * D);
    const qz = pz - H;
    const A = (dx * dx + dy * dy) * iR + dz * dz * iD;
    const B = 2 * ((px * dx + py * dy) * iR + qz * dz * iD);
    const Cc = (px * px + py * py) * iR + qz * qz * iD - 1;
    const disk = B * B - 4 * A * Cc;
    if (disk >= 0) {
      const s = Math.sqrt(disk);
      for (const te of [(-B + s) / (2 * A), (-B - s) / (2 * A)]) {
        const ze = pz + te * dz;
        if (te > E && te < t && ze >= H - 1e-9) {
          t = te;
          yuzey = 2;
        }
      }
    }
  }
  if (yuzey < 0) return null;
  const x = px + t * dx;
  const y = py + t * dy;
  const z = pz + t * dz;
  if (yuzey === 0) return [t, 0, 0, 1, 0];
  if (yuzey === 1) {
    const k = 1 / Math.hypot(x, y);
    return [t, -x * k, -y * k, 0, 1];
  }
  let nx = -x / (R * R);
  let ny = -y / (R * R);
  let nz = -(z - H) / (D * D);
  const k = 1 / Math.hypot(nx, ny, nz);
  return [t, nx * k, ny * k, nz * k, 2];
}

/** Işın parçasının dinleyici küresinin içinden geçen uzunluğu ve kürenin girişine kadarki uzaklık. */
function kureKesisim(px, py, pz, dx, dy, dz, len, cx, cy, cz, r) {
  const ox = px - cx;
  const oy = py - cy;
  const oz = pz - cz;
  const b = ox * dx + oy * dy + oz * dz;
  const c = ox * ox + oy * oy + oz * oz - r * r;
  const disk = b * b - c;
  if (disk <= 0) return null;
  const s = Math.sqrt(disk);
  const t0 = Math.max(0, -b - s);
  const t1 = Math.min(len, -b + s);
  return t1 > t0 ? [t0, t1 - t0] : null;
}

// ---------------------------------------------------------------- ışın izleme

/**
 * Ekogram: dinleyiciye ulaşan enerji, 1 ms'lik kutularda ve bantlarda. Doğrudan ses ayrıca hesaplanır.
 * `parca` ışın kümeleri arasında çağrılır (arayüz donmasın diye); `iptal` true dönerse durur.
 *
 * Birim: her kutu zamanla toplanmış ses şiddetidir (doğrudan ses 1/(4πr²)); ışın enerjisi e, kürenin içinden
 * geçen yol L ve küre hacmi V için katkı e·L/V. Ortalama alınınca doğrudan sesle aynı ölçeğe düşer.
 */
export async function izle(a, { parca = null, iptal = () => false } = {}) {
  const V = hacim(a);
  const rt = sabine(a);
  const tMax = Math.min(9, Math.max(1.5, 1.2 * Math.max(...rt)));
  const dt = 0.001;
  const n = Math.ceil(tMax / dt);
  const E = BANTLAR.map(() => new Float64Array(n));
  const varis = new Uint32Array(n); // kutuya düşen ışın sayısı: tek ışının gürültüsünü yankı sanmamak için
  const N = a.isin;
  const rnd = rastgele(a.tohum);
  // dinleyici küresi: yapının içinde kalsın
  const rr = Math.max(0.3, Math.min(3, 0.6 * Math.cbrt(V / N), 0.95 * a.dinleyici[1], 0.95 * (a.R - Math.abs(a.dinleyici[0]))));
  const Vr = (4 / 3) * Math.PI * rr ** 3;
  const [sr, sz] = a.kaynak;
  const [lr, lz] = a.dinleyici;
  // dinleyici kesit düzleminde (y = 0); kaynak da
  const duvar = MALZEME[a.duvar];
  const zem = zeminSonumu(a);
  const kas = kasnakSonumu(a);
  const yans = [zem.a.map((x) => 1 - x), kas.a.map((x) => 1 - x), duvar.a.map((x) => 1 - x)];
  const sac = [zem.s, kas.s, duvar.s];
  const esik = 1e-7 / N;
  const e = new Float64Array(NB);
  const hava = HAVA.map((m) => m);
  let segment = 0;
  let kacak = 0;

  let son = performance.now();
  for (let i = 0; i < N; i++) {
    // arayüz donmasın: yaklaşık 25 ms'de bir denetimi bırak
    if (parca && (i & 31) === 0 && performance.now() - son > 25) {
      await parca(i / N);
      if (iptal()) return null;
      son = performance.now();
    }
    // düzgün dağılmış yön (küre üzerinde tabakalı: ışın sırası da düzgün kapsasın)
    const u = (i + rnd()) / N;
    const cz0 = 1 - 2 * u;
    const ph = 2 * Math.PI * rnd();
    const sn = Math.sqrt(Math.max(0, 1 - cz0 * cz0));
    let dx = sn * Math.cos(ph);
    let dy = sn * Math.sin(ph);
    let dz = cz0;
    let px = sr;
    let py = 0;
    let pz = sz;
    let t = 0;
    let yansima = 0;
    e.fill(1 / N);
    for (;;) {
      const h = carp(a, px, py, pz, dx, dy, dz);
      if (!h) {
        kacak++;
        break;
      }
      const len = h[0];
      segment++;
      // dinleyici: doğrudan ses (ilk parça) ışınlardan sayılmaz
      if (yansima > 0) {
        const k = kureKesisim(px, py, pz, dx, dy, dz, len, lr, 0, lz, rr);
        if (k) {
          const tk = t + (k[0] + k[1] / 2) / C;
          const j = Math.floor(tk / dt);
          if (j < n) {
            const d0 = k[0] + k[1] / 2;
            for (let b = 0; b < NB; b++) E[b][j] += (e[b] * Math.exp(-hava[b] * d0) * k[1]) / Vr;
            varis[j]++;
          }
        }
      }
      // yürü
      px += dx * len;
      py += dy * len;
      pz += dz * len;
      t += len / C;
      if (t > tMax) break;
      let enbuyuk = 0;
      for (let b = 0; b < NB; b++) {
        e[b] *= yans[h[4]][b] * Math.exp(-hava[b] * len);
        if (e[b] > enbuyuk) enbuyuk = e[b];
      }
      if (enbuyuk < esik) break;
      yansima++;
      const nx = h[1];
      const ny = h[2];
      const nz = h[3];
      if (rnd() < sac[h[4]]) {
        // Lambert saçılması: normal çevresinde kosinüs ağırlıklı
        const r1 = rnd();
        const r2 = 2 * Math.PI * rnd();
        const st = Math.sqrt(r1);
        const ct = Math.sqrt(1 - r1);
        // normale dik iki eksen
        let tx;
        let ty;
        let tz;
        if (Math.abs(nz) < 0.9) {
          tx = -ny;
          ty = nx;
          tz = 0;
        } else {
          tx = 0;
          ty = -nz;
          tz = ny;
        }
        const tk = 1 / Math.hypot(tx, ty, tz);
        tx *= tk;
        ty *= tk;
        tz *= tk;
        const bx = ny * tz - nz * ty;
        const by = nz * tx - nx * tz;
        const bz = nx * ty - ny * tx;
        dx = nx * ct + (tx * Math.cos(r2) + bx * Math.sin(r2)) * st;
        dy = ny * ct + (ty * Math.cos(r2) + by * Math.sin(r2)) * st;
        dz = nz * ct + (tz * Math.cos(r2) + bz * Math.sin(r2)) * st;
      } else {
        const dn = dx * nx + dy * ny + dz * nz;
        dx -= 2 * dn * nx;
        dy -= 2 * dn * ny;
        dz -= 2 * dn * nz;
      }
      const dk = 1 / Math.hypot(dx, dy, dz);
      dx *= dk;
      dy *= dk;
      dz *= dk;
      // yüzeyden azıcık içeri
      px += nx * 1e-6;
      py += ny * 1e-6;
      pz += nz * 1e-6;
    }
  }
  const r = Math.hypot(lr - sr, lz - sz);
  return {
    dt,
    E,
    varis,
    tMax,
    dogrudan: { t: r / C, I: 1 / (4 * Math.PI * Math.max(0.3, r) ** 2), r },
    rr,
    segment,
    kacak,
    V,
    rt,
  };
}

// ---------------------------------------------------------------- ölçümler

/** Schroeder geri tümlevi (dB), bant başına; doğrudan ses dahil. */
export function sonumEgrisi(eko, b) {
  const { E, dt, dogrudan } = eko;
  const n = E[b].length;
  const h = Float64Array.from(E[b]);
  const j = Math.min(n - 1, Math.floor(dogrudan.t / dt));
  h[j] += dogrudan.I;
  const kalan = new Float64Array(n);
  let s = 0;
  for (let i = n - 1; i >= 0; i--) {
    s += h[i];
    kalan[i] = s;
  }
  const top = kalan[0] || 1;
  return Array.from(kalan, (x) => 10 * Math.log10(Math.max(x / top, 1e-12)));
}

/** Sönüm eğrisinde iki düzey arasına doğru oturtup 60 dB'lik süreyi verir. */
function egim(edc, dt, ust, alt) {
  let i0 = edc.findIndex((x) => x <= ust);
  let i1 = edc.findIndex((x) => x <= alt);
  if (i0 < 0 || i1 < 0 || i1 - i0 < 5) return null;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  const m = i1 - i0 + 1;
  for (let i = i0; i <= i1; i++) {
    const x = i * dt;
    sx += x;
    sy += edc[i];
    sxx += x * x;
    sxy += x * edc[i];
  }
  const k = (m * sxy - sx * sy) / (m * sxx - sx * sx);
  return k < 0 ? -60 / k : null;
}

/** Bant başına EDT, T20, T30; 500–1000 Hz ortalamasıyla C50, C80, D50; en belirgin yankı (eko). */
export function olcumler(eko) {
  const { E, dt, dogrudan } = eko;
  const bant = BANTLAR.map((_, b) => {
    const edc = sonumEgrisi(eko, b);
    return { edt: egim(edc, dt, 0, -10), t20: egim(edc, dt, -5, -25), t30: egim(edc, dt, -5, -35) };
  });
  const t0 = dogrudan.t;
  const enerji = (t1, t2) => {
    let s = 0;
    for (const b of [2, 3]) {
      if (t1 <= t0 && t0 < t2) s += dogrudan.I;
      const i1 = Math.max(0, Math.floor(t1 / dt));
      const i2 = Math.min(E[b].length, Math.floor(t2 / dt));
      for (let i = i1; i < i2; i++) s += E[b][i];
    }
    return s;
  };
  const son = E[0].length * dt;
  const e50 = enerji(0, t0 + 0.05);
  const e80 = enerji(0, t0 + 0.08);
  const top = enerji(0, son + 1);
  const db = (x) => 10 * Math.log10(Math.max(x, 1e-12));
  const c50 = db(e50) - db(top - e50);
  const c80 = db(e80) - db(top - e80);
  const yankilar = yankiBul(eko);
  return { bant, c50, c80, d50: e50 / top, yanki: yankilar[0] ?? null, yankilar, dogrudanOran: db(dogrudan.I) - db(top - dogrudan.I) };
}

/**
 * Yankılar (eko): doğrudan sesten 50 ms sonra, 10 ms'lik pencerede çevresindeki sönümün ortancasını 10 dB'den
 * fazla aşan, doğrudan sese göre −25 dB'den güçlü ve çevresinin en az üç katı (en az 8) ışınla gelen varışlar. Kubbenin ve silindir duvarın
 * odakladığı yansımalar böyle görünür. Doğrudan sesten sonraki ilk saniyeye bakılır. En güçlü üçü, aralarında en az 30 ms olacak biçimde döner.
 *
 * @return {{t: number, fazla: number, duzey: number}[]}
 */
export function yankiBul(eko) {
  const { E, dt, dogrudan, varis } = eko;
  const n = E[0].length;
  const w = Math.round(0.01 / dt);
  const pencere = new Float64Array(n);
  const sayi = new Float64Array(n);
  let s = 0;
  let c = 0;
  for (let i = 0; i < n; i++) {
    s += E[2][i] + E[3][i] - (i >= w ? E[2][i - w] + E[3][i - w] : 0);
    c += (varis ? varis[i] : 4) - (i >= w ? (varis ? varis[i - w] : 4) : 0);
    pencere[i] = s;
    sayi[i] = c;
  }
  const ref = 2 * dogrudan.I;
  const bas = Math.floor((dogrudan.t + 0.05) / dt) + w;
  const cevre = Math.round(0.2 / dt);
  const adaylar = [];
  const bitis = Math.min(n, Math.floor((dogrudan.t + 1) / dt)); // belirgin yankı ilk saniyede aranır
  for (let i = bas; i < bitis; i += 2) {
    const v = pencere[i];
    if (v < ref * 10 ** -2.5 || sayi[i] < 8) continue;
    const komsu = [];
    let komsuVaris = 0;
    let m = 0;
    for (let k = Math.max(bas, i - cevre); k < Math.min(n, i + cevre); k += w) {
      komsu.push(pencere[k]);
      komsuVaris += sayi[k];
      m++;
    }
    // odaklanma: pencereye çevresinin ortalamasının en az üç katı ışın gelmeli (tesadüfi kümelenme değil)
    if (sayi[i] < 3 * (komsuVaris / Math.max(1, m))) continue;
    komsu.sort((x, y) => x - y);
    const orta = komsu[komsu.length >> 1] || 1e-30;
    const fazla = 10 * Math.log10(v / orta);
    if (fazla > 10) adaylar.push({ t: (i - w / 2) * dt - dogrudan.t, fazla, duzey: 10 * Math.log10(v / ref) });
  }
  adaylar.sort((x, y) => y.fazla - x.fazla);
  const secilen = [];
  for (const a of adaylar) {
    if (secilen.every((b) => Math.abs(b.t - a.t) > 0.03)) secilen.push(a);
    if (secilen.length === 3) break;
  }
  return secilen.sort((x, y) => x.t - y.t);
}

// ---------------------------------------------------------------- oda yanıtı (IR)

/** RBJ ikinci derece süzgeç katsayıları. */
export function biquad(tur, f, Q, fs) {
  const w = (2 * Math.PI * f) / fs;
  const cw = Math.cos(w);
  const al = Math.sin(w) / (2 * Q);
  let b0;
  let b1;
  let b2;
  if (tur === 'bp') [b0, b1, b2] = [al, 0, -al];
  else if (tur === 'lp') [b0, b1, b2] = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2];
  else [b0, b1, b2] = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2];
  const a0 = 1 + al;
  return [b0 / a0, b1 / a0, b2 / a0, -2 * cw / a0, (1 - al) / a0];
}
export function suz(x, k) {
  const [b0, b1, b2, a1, a2] = k;
  const y = new Float32Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
}

/**
 * Ekogramdan basınç yanıtı: erken bölümde (karışma süresinden önce) enerjili her kutuya bir darbe, sonra
 * yoğunluğu t² ile artan rastgele işaretli darbe dizisi (odadaki yansıma yoğunluğu 4πc³t²/V). Dizi bantlara
 * süzülür, her kutuda enerjisi ekograma eşitlenir, bantlar toplanır; doğrudan ses en başa eklenir.
 * Kanallar ayrı tohumla üretilir (iki kulak arasında ilintisiz yankı).
 */
export function yanit(eko, fs, kanal = 0) {
  const { E, dt, dogrudan, V } = eko;
  const n = Math.ceil(E[0].length * dt * fs);
  const kutu = Math.round(dt * fs);
  const rnd = rastgele(1000 + kanal * 7919);
  const tKarisma = Math.min(0.25, 0.001 * Math.sqrt(V));
  const x = new Float32Array(n);
  const nk = E[0].length;
  // erken: her dolu kutuda bir darbe
  for (let j = 0; j < Math.floor(tKarisma / dt) && j < nk; j++) {
    let dolu = false;
    for (let b = 0; b < NB; b++) if (E[b][j] > 0) dolu = true;
    if (dolu) x[Math.min(n - 1, j * kutu + Math.floor(rnd() * kutu))] = rnd() < 0.5 ? -1 : 1;
  }
  // geç: Poisson darbe dizisi
  let t = tKarisma;
  while (t < n / fs) {
    const mu = Math.min((4 * Math.PI * C ** 3 * t * t) / V, fs / 4);
    t += -Math.log(1 - rnd()) / mu;
    const i = Math.floor(t * fs);
    if (i < n) x[i] += rnd() < 0.5 ? -1 : 1;
  }
  const y = new Float32Array(n);
  for (let b = 0; b < NB; b++) {
    const f = BANTLAR[b];
    const k = b === 0 ? biquad('lp', f * Math.SQRT2, 0.707, fs) : b === NB - 1 ? biquad('hp', f / Math.SQRT2, 0.707, fs) : biquad('bp', f, Math.SQRT2, fs);
    const s = suz(suz(x, k), k);
    for (let j = 0; j < nk; j++) {
      const i0 = j * kutu;
      const i1 = Math.min(n, i0 + kutu);
      let e = 0;
      for (let i = i0; i < i1; i++) e += s[i] * s[i];
      if (e <= 0 || E[b][j] <= 0) continue;
      const g = Math.sqrt(E[b][j] / e);
      for (let i = i0; i < i1; i++) y[i] += s[i] * g;
    }
  }
  const id = Math.min(n - 1, Math.round(dogrudan.t * fs));
  y[id] += Math.sqrt(dogrudan.I);
  // ölçek: toplam enerji 1 (yüksek sesli odada patlamasın; doğrudan/yankı oranı korunur)
  let top = 0;
  for (let i = 0; i < n; i++) top += y[i] * y[i];
  const k = 1 / Math.sqrt(top || 1);
  for (let i = 0; i < n; i++) y[i] *= k;
  return y;
}
