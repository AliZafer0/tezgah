// Çömlek: çarktaki kilin fiziği. DOM'a dokunmaz, node'da çalışır.
// Birimler: santimetre, saniye, gram. Kil, eksen boyunca sıralı K düğümle tutulur:
// her düğümün yüksekliği y, dış yarıçapı R, iç yarıçapı I (0 = dolu). Düğümler kille birlikte
// hareket eder (Lagrange); el kili incelttiğinde eksilen hacim elin üstündeki duvarı uzatır.

export const K = 96;              // profil düğümü
export const T_MIN = 0.3;         // en ince duvar (cm)
export const TABAN_MIN = 0.7;     // en ince dip (cm)
export const PARMAK = 1.1;        // parmak ucunun yarıçapı (cm)
export const YOGUNLUK = 1.85;     // yaş kil, g/cm³
export const KURUMA = 0.95;       // kuruyunca doğrusal boyut
export const PISME = 0.9;         // pişince doğrusal boyut (toplam %10 küçülme)
const G = 981;                    // cm/s²

export const SIRLAR = {
  firuze: { ad: 'Firuze', not: 'bakır oksit', renk: [0.12, 0.62, 0.62] },
  kobalt: { ad: 'Kobalt', not: 'kobalt oksit', renk: [0.1, 0.2, 0.62] },
  bal: { ad: 'Bal', not: 'demir oksit', renk: [0.72, 0.42, 0.08] },
  astar: { ad: 'Beyaz astar', not: 'kaolen', renk: [0.93, 0.9, 0.82] },
  seffaf: { ad: 'Şeffaf', not: 'yalnız cam', renk: [0.86, 0.6, 0.45] },
};

function rastgele(tohum) {
  let s = tohum >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Çarka atılmış, ortalanmamış bir topak. */
export function topak(tohum = 1) {
  const rnd = rastgele(tohum);
  const H = 7.2;
  const P = {
    y: new Float32Array(K), R: new Float32Array(K), I: new Float32Array(K), a: new Float32Array(K),
    dis: new Float32Array(K * 4), ic: new Float32Array(K * 4),
    e: 1.0 + rnd() * 0.3,          // merkezden kaçıklık (cm)
    faz: rnd() * Math.PI * 2,
    u: 0,                           // ağız eğriliği (cm)
    W: 0.55,                        // nem 0..1
    rpm: 0,
    sur: 0,                         // kuru sürtünme birikimi
    asiri: 0,                       // aşırı yük süresi
    yuk: 0, yukK: 0,
    cokme: null,
    catlak: [],
    asama: 'cark',
    kuru: 0,                        // 0 yaş, 1 kemik kuru (görünüş)
    pis: 0,                         // 0 ham, 1 pişmiş
    T: 20,                          // fırın sıcaklığı
    olcek: 1,
    olaylar: [],
    surum: 0,
  };
  for (let k = 0; k < K; k++) {
    const s = k / (K - 1);
    P.y[k] = s * H;
    P.R[k] = 5.4 * Math.sqrt(Math.max(0.02, 1 - 0.75 * s ** 5)) * (1 + 0.04 * Math.sin(s * 3));
  }
  P.V = hacim(P);
  return P;
}

const dy = (P, k) => (k === 0 ? (P.y[1] - P.y[0]) / 2 : k === K - 1 ? (P.y[K - 1] - P.y[K - 2]) / 2 : (P.y[k + 1] - P.y[k - 1]) / 2);
const dilim = (P, k) => Math.PI * (P.R[k] ** 2 - P.I[k] ** 2) * dy(P, k);
export const yukseklik = (P) => P.y[K - 1];

export function hacim(P) {
  let v = 0;
  for (let k = 0; k < K; k++) v += dilim(P, k);
  return v;
}

/** İç boşluğun tepeden kesintisiz açık olduğu en alt düğüm (açılmamışsa K). */
export function acikAlt(P) {
  let k = K;
  while (k > 0 && P.I[k - 1] > 0.05) k--;
  return k;
}

/** Düğümleri [0, H] boyunca eşit aralıkla yeniden diz (iğne kesişi ve aşırı uzamış tepe için). */
function yenidenOrnekle(P, H) {
  const eskiY = Array.from(P.y), eskiR = Array.from(P.R), eskiI = Array.from(P.I), eskiA = Array.from(P.a);
  const ara = (dizi, y) => {
    let j = 0;
    while (j < K - 2 && eskiY[j + 1] < y) j++;
    const t = Math.min(1, Math.max(0, (y - eskiY[j]) / (eskiY[j + 1] - eskiY[j] || 1)));
    return dizi[j] + (dizi[j + 1] - dizi[j]) * t;
  };
  for (let k = 0; k < K; k++) {
    const y = (k / (K - 1)) * H;
    P.y[k] = y; P.R[k] = ara(eskiR, y); P.I[k] = ara(eskiI, y); P.a[k] = ara(eskiA, y);
  }
}

/** Elin üstündeki kili hacim korunacak kadar uzat (ya da kısalt). */
function hacmiKoru(P, yEl) {
  for (let tur = 0; tur < 3; tur++) {
    const v = hacim(P);
    const fark = P.V - v;
    if (Math.abs(fark) < P.V * 1e-4) return;
    let pivot = Math.max(0, yEl - PARMAK);
    let ust = 0;
    for (let k = 0; k < K; k++) if (P.y[k] > pivot) ust += dilim(P, k);
    if (ust < P.V * 0.08) { pivot = 0; ust = v; }
    const f = Math.min(1.25, Math.max(0.8, 1 + fark / ust));
    for (let k = 0; k < K; k++) if (P.y[k] > pivot) P.y[k] = pivot + (P.y[k] - pivot) * f;
  }
  // tepe çok seyreldiyse düğümleri eşit diz; kalan küçük hacim farkını yeni aralık düzeltir
  const esit = yukseklik(P) / (K - 1);
  let enAralik = 0;
  for (let k = 1; k < K; k++) enAralik = Math.max(enAralik, P.y[k] - P.y[k - 1]);
  if (enAralik > esit * 2.2) {
    yenidenOrnekle(P, yukseklik(P));
    P.cekT = null;
    const f = P.V / hacim(P);
    for (let k = 0; k < K; k++) P.y[k] *= f;
  }
}

/**
 * Eli uygula. el = { arac: 'dis'|'ic'|'cek'|'igne', r, y } (r: eksenden uzaklık, cm).
 * Dönen nesne: { degdi, not }.
 */
export function isle(P, el, dt) {
  if (P.asama !== 'cark' || P.cokme) return { degdi: 0 };
  if (el.arac === 'igne') return igne(P, el.y);
  if (P.rpm < 15) return { degdi: 0, not: 'durgun' };
  const hiz = Math.min(1.5, Math.max(0.25, P.rpm / 110));
  const adimMax = 3.5 * dt * hiz;          // cm/s
  const acik = acikAlt(P);
  const H = yukseklik(P);
  let degdi = 0;
  let incelme = 0;
  let temas = 0;
  let sinirda = 0;
  for (let k = 0; k < K; k++) {
    const d = P.y[k] - el.y;
    if (Math.abs(d) >= PARMAK) continue;
    const yay = PARMAK - Math.sqrt(PARMAK * PARMAK - d * d);
    if (el.arac === 'dis') {
      if (el.r + yay < P.R[k] + 0.08) temas = 1;
      if (P.I[k] > 0.05) {
        // açılmış duvar: dış el duvarı içeri taşır, kesit korunur (daralan duvar kalınlaşır)
        const A = P.R[k] ** 2 - P.I[k] ** 2;
        const hedef = Math.max(el.r + yay, Math.sqrt(A + 0.16));
        if (hedef < P.R[k]) {
          const once = P.R[k];
          P.R[k] = Math.max(hedef, P.R[k] - adimMax);
          P.I[k] = Math.sqrt(Math.max(0.0036, P.R[k] ** 2 - A));
          degdi += once - P.R[k];
        }
      } else {
        // dolu topak: sıkılan kil yukarı kaçar (koni yükseltme)
        const hedef = Math.max(el.r + yay, 0.6);
        if (hedef < P.R[k]) {
          const once = P.R[k];
          P.R[k] = Math.max(hedef, P.R[k] - adimMax);
          degdi += once - P.R[k];
        }
      }
    } else if (el.arac === 'ic') {
      if (k < acik - 1 || P.y[k] < TABAN_MIN) continue;
      if (k === acik - 1 && P.I[k] <= 0.05 && el.y > P.y[k] + PARMAK * 0.9) continue;
      const hedef = el.r - yay;
      if (hedef <= P.I[k] + 0.01) continue;
      const once = P.I[k];
      if (P.I[k] > 0.05) {
        // açılmış duvar: iç el duvarı dışa taşır, kesit korunur; duvar en ince hâline gelince daha açılmaz
        const A = P.R[k] ** 2 - P.I[k] ** 2;
        const sinir = (A / T_MIN - T_MIN) / 2;
        P.I[k] = Math.min(hedef, P.I[k] + adimMax, Math.max(P.I[k], sinir));
        P.R[k] = Math.sqrt(P.I[k] ** 2 + A);
        if (P.I[k] >= sinir - 0.01) sinirda = 1;
      } else {
        // açma: başparmaklar ortadan bastırır, kil yanlara ve yukarı kaçar
        P.I[k] = Math.min(hedef, P.I[k] + adimMax);
        if (P.R[k] < P.I[k] + T_MIN) P.R[k] = P.I[k] + T_MIN;
      }
      degdi += P.I[k] - once;
    } else if (el.arac === 'cek') {
      const w = 1 - (d / PARMAK) ** 2;
      temas = 1;
      if (P.I[k] > 0.05) {
        const t = P.R[k] - P.I[k];
        if (!P.cekT) cekBasla(P);
        const yeniT = Math.max(P.cekT[k], T_MIN, t - 0.9 * dt * hiz * w);
        const orta = (P.R[k] + P.I[k]) / 2;
        // parmaklar duvarı sıkarken eli izler: orta çizgi yavaşça ele yaklaşır
        const kay = Math.abs(el.r - orta) < 3 ? (el.r - orta) * Math.min(1, 1.5 * dt * w) : 0;
        P.R[k] = orta + kay + yeniT / 2;
        P.I[k] = Math.max(0.06, orta + kay - yeniT / 2);
        degdi += t - yeniT + Math.abs(kay);
        incelme += t - yeniT;
      } else {
        // açılmamış topakta çekmek koni yükseltir (merkezlemenin ilk hareketi)
        const once = P.R[k];
        P.R[k] = Math.max(1.2, P.R[k] - 1.4 * dt * hiz * w);
        degdi += once - P.R[k];
      }
    }
  }
  // Merkezleme: ıslak kil hızlı dönerken dıştan bastırılınca eksene oturur (biçim değişmese de)
  if (temas && P.W > 0.22 && P.rpm > 50 && el.arac !== 'ic') {
    P.e = Math.max(0, P.e - dt * 0.5 * hiz * (0.25 + P.e));
    P.surum++;
  }
  if (degdi <= 0) return { degdi: 0, temas, not: sinirda ? 'ince' : '' };
  hacmiKoru(P, el.y);

  const dokunus = Math.min(1, degdi * 20 + temas * 0.3);
  // Ortalanmamış kilde incelen duvar eğrilir, ağız dalgalanır
  if (P.e > 0.12 && incelme > 0) {
    for (let k = 0; k < K; k++) {
      const d = P.y[k] - el.y;
      if (d > -PARMAK) P.a[k] += P.e * incelme * 0.8 * Math.exp(-Math.max(0, -d) / 2);
    }
    P.u += P.e * incelme * 1.2;
  }
  // Nem: çalışan el kili kurutur; kuru kil ele yapışır ve yırtılır
  P.W = Math.max(0, P.W - dt * 0.009 * dokunus * hiz);
  if (P.W < 0.2) {
    P.sur += dt * (0.2 - P.W) * 12 * dokunus;
    if (P.sur > 1) {
      let kEl = 0;
      for (let k = 0; k < K; k++) if (Math.abs(P.y[k] - el.y) < Math.abs(P.y[kEl] - el.y)) kEl = k;
      cokmeBaslat(P, kEl, 'yirtik');
    }
  }
  P.surum++;
  return { degdi, temas, not: sinirda ? 'ince' : H < yukseklik(P) - 0.01 ? 'yukseldi' : '' };
}

/** Yeni çekiş: parmaklar bir geçişte duvarı başladığı kalınlığın en çok %62'sine indirir. */
export function cekBasla(P) {
  P.cekT = new Float32Array(K);
  for (let k = 0; k < K; k++) P.cekT[k] = Math.max(T_MIN, (P.R[k] - P.I[k]) * 0.62);
}

/** İğne: ağzı verilen yükseklikten keser, dalgalı ağız düzelir. */
function igne(P, yKes) {
  const H = yukseklik(P);
  if (P.rpm < 15) return { degdi: 0, not: 'durgun' };
  if (yKes >= H - 0.05 || yKes < 1.5) return { degdi: 0 };
  yenidenOrnekle(P, yKes);
  P.cekT = null;
  P.I[K - 1] = Math.max(P.I[K - 1], P.I[K - 2]);
  const once = P.V;
  P.V = hacim(P);
  P.u = 0;
  P.surum++;
  return { degdi: once - P.V, not: 'kesildi', kesilen: once - P.V };
}

export function su(P) {
  if (P.asama !== 'cark') return;
  P.W = Math.min(1, P.W + 0.12);
  P.sur = Math.max(0, P.sur - 0.5);
  P.surum++;
}

const sertlik = (W) => 1.3 * Math.min(1, Math.max(0.06, 1.25 - W * 1.4));

/** Duvar yükü: 1'i geçen düğüm çöker. Yerçekimi kaldıraçla, merkezkaç ağzı açar. */
export function yukHesapla(P) {
  const w2 = (P.rpm * Math.PI / 30) ** 2;
  const s = sertlik(P.W);
  let M = 0, Mx = 0, Mc = 0, en = 0, enK = 0;
  for (let k = K - 1; k >= 1; k--) {
    const v = dilim(P, k);
    const orta = P.I[k] > 0.05 ? (P.R[k] + P.I[k]) / 2 : P.R[k] / 2;
    if (M > 0) {
      const t = Math.max(0.05, P.R[k] - P.I[k]);
      const A = Math.PI * (P.R[k] ** 2 - P.I[k] ** 2);
      const kol = Math.abs(Mx / M - orta);
      const burkul = Math.sqrt(0.6 / Math.min(0.6, t));
      const yercekim = M * (1 + 1.0 * kol / t) * burkul;
      // dönen halka çekmeye çalışır, bükülmez; merkezkaç ancak dışa açılan duvarı devirir
      const merkezkac = Mc * 0.6 * (0.1 + 1.6 * kol / t);
      const z = (yercekim + merkezkac) / (A * s * 72);
      if (z > en) { en = z; enK = k; }
    }
    M += v; Mx += v * orta; Mc += v * w2 * P.R[k] / G;
  }
  P.yuk = en; P.yukK = enK;
  return en;
}

function cokmeBaslat(P, k, tur) {
  P.cokme = { k, tur, t: 0, y0: P.y[k], tohum: (P.surum * 7919) % 1000 };
  P.surum++;
}

/** Zamanla ilerleyen şeyler: buharlaşma, aşırı yük, çökme canlandırması. */
export function adim(P, dt) {
  if (P.asama !== 'cark') return;
  if (P.cokme) {
    const c = P.cokme;
    if (c.t >= 1) return;
    const once = c.t;
    c.t = Math.min(1, c.t + dt / 1.1);
    const f = (x) => 1 - (1 - x) ** 3;
    const adimF = f(c.t) - f(once);
    for (let j = c.k + 1; j < K; j++) {
      const yuk = (j - c.k) / (K - c.k);
      P.y[j] -= (P.y[j] - c.y0) * 0.62 * adimF;
      P.R[j] += (1.5 + 3 * yuk) * adimF * (c.tur === 'yirtik' ? 0.4 : 1);
      P.I[j] = Math.min(P.I[j] + (1.2 + 3 * yuk) * adimF, P.R[j] - T_MIN);
      P.a[j] += 2.4 * yuk * adimF;
    }
    P.u += 1.5 * adimF;
    P.surum++;
    return;
  }
  P.W = Math.max(0, P.W - dt * 0.0015);
  if (P.sur > 0 && P.W >= 0.2) P.sur = Math.max(0, P.sur - dt * 0.3);
  const z = yukHesapla(P);
  if (z > 1) {
    P.asiri += dt;
    if (P.asiri > 0.35) cokmeBaslat(P, P.yukK, P.W > 0.75 ? 'camur' : P.rpm > 150 ? 'savruldu' : 'agir');
  } else P.asiri = Math.max(0, P.asiri - dt);
}

/** Ölçüler (yaş hâlde ya da küçülmeyle). */
export function olculer(P) {
  const o = P.olcek;
  const H = yukseklik(P);
  const acik = acikAlt(P);
  let Rmax = 0, et = 0, etN = 0, etKare = 0, ic = 0;
  for (let k = 0; k < K; k++) {
    Rmax = Math.max(Rmax, P.R[k]);
    if (k >= acik && P.I[k] > 0.05) {
      const t = P.R[k] - P.I[k];
      et += t; etKare += t * t; etN++;
      ic += Math.PI * P.I[k] ** 2 * dy(P, k);
    }
  }
  const dip = acik < K ? P.y[acik] : H;
  const ort = etN ? et / etN : 0;
  const sapma = etN ? Math.sqrt(Math.max(0, etKare / etN - ort * ort)) : 0;
  let egri = 0;
  for (let k = 0; k < K; k++) egri = Math.max(egri, P.a[k]);
  const pismisKutle = P.V * YOGUNLUK * (P.asama === 'bitti' ? 0.78 : P.kuru > 0.5 ? 0.82 : 1);
  return {
    acik: acik < K - 1,
    yukseklik: H * o,
    cap: 2 * Rmax * o,
    agiz: 2 * P.R[K - 1] * o,
    agizIc: 2 * P.I[K - 1] * o,
    et: ort * o,
    etSapma: sapma * o,
    dip: dip * o,
    ic: ic * o ** 3,
    kutle: pismisKutle,
    merkez: P.e + egri,
    form: formAdi(H, Rmax, P, acik),
  };
}

function formAdi(H, Rmax, P, acik) {
  if (acik >= K - 1) return P.e > 0.25 ? 'Topak' : 'Ortalanmış topak';
  const d = 2 * Rmax;
  const boyun = P.R[K - 1] / Rmax;
  const oran = H / d;
  if (oran < 0.22) return 'Tabak';
  if (oran < 0.6) return boyun < 0.8 ? 'Çanak' : 'Kâse';
  if (boyun < 0.55) return oran > 1.1 ? 'Testi' : 'Küp';
  if (boyun < 0.8) return 'Vazo';
  return H < 14 ? 'Bardak' : 'Silindir vazo';
}

// ---------- Kurutma ----------

/** Kurutmaya başla. hizli: güneşte; ince ağız ile kalın dip arasındaki fark çatlatır. */
export function kurutBasla(P, hizli) {
  P.asama = 'kuruyor';
  P.kurutHizli = hizli;
  P.kurutT = 0;
  P.W0kuru = P.W;
  P.rpm = 0;
  P.surum++;
}

export function kurutAdim(P, dt) {
  if (P.asama !== 'kuruyor') return false;
  const sure = 7;
  P.kurutT = Math.min(sure, P.kurutT + dt);
  const t = P.kurutT / sure;
  P.W = Math.max(0.02, P.W0kuru * (1 - t) + 0.02 * t);
  P.kuru = t;
  P.olcek = 1 - (1 - KURUMA) * t;
  if (t > 0.55 && !P.kuruDenetim) {
    P.kuruDenetim = true;
    kurumaCatlaklari(P);
  }
  if (t >= 1) {
    P.asama = 'sir';
    P.W = 0.02;
    P.surum++;
    return true;
  }
  P.surum++;
  return false;
}

function kurumaCatlaklari(P) {
  const o = olculer(P);
  const rnd = rastgele(P.surum + 17);
  const hizli = P.kurutHizli;
  if (!o.acik) return;
  const ince = Math.max(0.2, P.R[K - 1] - P.I[K - 1]);
  // dip duvardan çok kalınsa ve hızlı kurursa dipte S çatlağı
  if (o.dip / Math.max(0.3, o.et) > (hizli ? 2.4 : 4.5)) {
    P.catlak.push({ tur: 'dip', y: o.dip, teta: rnd() * 6.28, boy: 1.2 + rnd() * 1.5 });
    P.olaylar.push('Dip duvardan çok kalın: dış duvar kururken dip hâlâ yaştı, dipte S çatlağı açıldı.');
  }
  // ince ağız hızlı kurur, gövdeye göre çeker
  if (hizli && ince < 0.45) {
    for (let i = 0; i < 2; i++) P.catlak.push({ tur: 'agiz', y: yukseklik(P), teta: rnd() * 6.28, boy: 0.8 + rnd() * 1.6 });
    P.olaylar.push('Güneşte ince ağız gövdeden önce kurudu ve çekti: ağızda çatlak.');
  }
  // eğri, sürtünmeyle yorulmuş duvar
  if (P.sur > 0.6 || (hizli && o.etSapma > 0.35)) {
    P.catlak.push({ tur: 'duvar', y: yukseklik(P) * (0.3 + rnd() * 0.4), teta: rnd() * 6.28, boy: 1 + rnd() * 2 });
    P.olaylar.push(P.sur > 0.6 ? 'Kuru elle zorlanmış duvar kururken çatladı.' : 'Et kalınlığı eşit değil: kalın ve ince yerler farklı çekti, duvar çatladı.');
  }
}

// ---------- Sır ----------

/** Sırı dönen parçaya bant olarak sür. */
export function sirSur(P, y, renk, ic, dt) {
  if (P.asama !== 'sir') return 0;
  const hedef = ic ? P.ic : P.dis;
  const c = SIRLAR[renk].renk;
  const acik = acikAlt(P);
  let eklendi = 0;
  for (let k = 0; k < K; k++) {
    if (ic && (k < acik - 1 || P.I[k] < 0.05)) continue;
    const d = (P.y[k] * P.olcek - y) / 0.75;
    const w = Math.exp(-d * d);
    if (w < 0.02) continue;
    const ek = Math.min(4 - hedef[k * 4 + 3], 1.6 * dt * w);
    if (ek <= 0) continue;
    const t = hedef[k * 4 + 3];
    for (let i = 0; i < 3; i++) hedef[k * 4 + i] = (hedef[k * 4 + i] * t + c[i] * ek) / (t + ek);
    hedef[k * 4 + 3] = t + ek;
    eklendi += ek;
  }
  if (eklendi) P.surum++;
  return eklendi;
}

/** Daldırma: ayaktan tutulur; dış yüz ağızdan ayağa yakın yere, iç yüz tümüyle bir kat. */
export function daldir(P, renk) {
  if (P.asama !== 'sir') return;
  const c = SIRLAR[renk].renk;
  const H = yukseklik(P);
  const acik = acikAlt(P);
  const kat = (dizi, k) => {
    const t = dizi[k * 4 + 3];
    for (let i = 0; i < 3; i++) dizi[k * 4 + i] = (dizi[k * 4 + i] * t + c[i]) / (t + 1);
    dizi[k * 4 + 3] = Math.min(4, t + 1);
  };
  for (let k = 0; k < K; k++) {
    if (P.y[k] > Math.min(1.2, H * 0.15)) kat(P.dis, k);
    if (k >= acik && P.I[k] > 0.05) kat(P.ic, k);
  }
  P.surum++;
}

export function sirSil(P) {
  if (P.asama !== 'sir') return;
  P.dis.fill(0); P.ic.fill(0);
  P.surum++;
}

// ---------- Fırın ----------

export const FIRIN_TEPE = 1040;

export function firinBasla(P) {
  P.asama = 'firin';
  P.firinT = 0;
  P.T = 20;
  P.olaylar = P.olaylar || [];
  P.firinOlay = new Set();
  P.surum++;
}

/**
 * Isıtma eğrisi (canlandırma süresi 12 s): 100 °C'de kalan su buhar olur, 573 °C kuvars dönüşümü,
 * 900 °C bisküvi, 980 °C sonrası sır erir. Dönen değer: yeni olay metni ya da null.
 */
export function firinAdim(P, dt) {
  if (P.asama !== 'firin') return null;
  const sure = 12;
  P.firinT = Math.min(sure, P.firinT + dt);
  const t = P.firinT / sure;
  P.T = t < 0.7 ? 20 + (FIRIN_TEPE - 20) * (t / 0.7) ** 1.3 : FIRIN_TEPE - (FIRIN_TEPE - 120) * ((t - 0.7) / 0.3) ** 0.8;
  const isinma = t < 0.7;
  const olay = (ad, metin) => {
    if (P.firinOlay.has(ad)) return null;
    P.firinOlay.add(ad);
    P.olaylar.push(metin);
    return metin;
  };
  let yeni = null;
  if (isinma && P.T > 100 && !P.firinOlay.has('su')) {
    if (P.W > 0.06) {
      patlat(P);
      return olay('su', `${Math.round(P.T)} °C: kilin içinde kalan su buhara döndü ve parça patladı. Fırından önce kurumalıydı.`);
    }
    yeni = olay('su', '100 °C: kemik kuru kilden son nem buhar olarak çıkıyor.');
  }
  if (isinma && P.T > 573) yeni = olay('kuvars', '573 °C: kildeki kuvars kristali biçim değiştirir, hacmi birden artar. Bu yüzden fırın yavaş ısıtılır.') || yeni;
  if (isinma && P.T > 900) yeni = olay('biskuvi', '900 °C: kil taşa döndü (bisküvi). Artık suyla yeniden çamur olmaz.') || yeni;
  if (isinma && P.T > 980) {
    const yazi = sirOzet(P);
    yeni = olay('sir', yazi.var ? '980 °C: sır eriyip cama dönüyor; tebeşir gibi görünen toz parlak renge çıkıyor.' : '980 °C: sırsız parça kızıl toprak rengini alıyor.') || yeni;
  }
  if (!isinma && P.T < 600 && sirOzet(P).akti) yeni = olay('akma', 'Çok kalın sürülen sır eriyince aşağı aktı.') || yeni;
  P.pis = Math.min(1, Math.max(P.pis, (P.T - 650) / 330));
  P.olcek = KURUMA - (KURUMA - PISME) * P.pis;
  if (t >= 1) {
    P.asama = 'bitti';
    const s = sirOzet(P);
    if (s.yapisti) P.olaylar.push('Ayağa kadar inen sır fırın rafına yapıştı: ayağın alt santimi sırsız bırakılmalıydı.');
  }
  P.surum++;
  return yeni;
}

/** Buhar patlaması: üst yarı kopar, ağız kırık kalır, gövde çatlar. */
function patlat(P) {
  const rnd = rastgele(P.surum + 101);
  yenidenOrnekle(P, yukseklik(P) * (0.45 + rnd() * 0.15));
  P.V = hacim(P);
  P.u = 0.9;
  for (let i = 0; i < 7; i++) {
    P.catlak.push({ tur: i % 3 ? 'duvar' : 'agiz', y: yukseklik(P) * (i % 3 ? rnd() * 0.5 : 1), teta: rnd() * 6.28, boy: 1.5 + rnd() * 3 });
  }
  P.patladi = true;
  P.asama = 'bitti';
  P.surum++;
}

export function sirOzet(P) {
  let varMi = false, akti = false, yapisti = false;
  for (let k = 0; k < K; k++) {
    const t = Math.max(P.dis[k * 4 + 3], P.ic[k * 4 + 3]);
    if (t > 0.3) varMi = true;
    if (t > 2.6) akti = true;
    if (P.dis[k * 4 + 3] > 0.3 && P.y[k] < 0.5) yapisti = true;
  }
  return { var: varMi, akti, yapisti };
}

/** Bitmiş parçanın karnesi. */
export function karne(P) {
  const o = olculer(P);
  const s = sirOzet(P);
  const notlar = [];
  if (P.patladi) notlar.push('Parça fırında patladı.');
  else {
    if (o.merkez < 0.15) notlar.push('Çark ekseninde ortalanmış.');
    else notlar.push(`Eksenden ${(o.merkez * 10).toFixed(0)} mm kaçık: önce ortalamak gerekir.`);
    if (o.acik) {
      if (o.etSapma < 0.12) notlar.push('Et kalınlığı eşit.');
      if (o.dip > o.et * 3) notlar.push('Dip duvara göre kalın; parça ağır ve dipten çatlamaya yatkın.');
    }
    if (P.catlak.length) notlar.push(`${P.catlak.length} çatlak.`);
    if (s.akti) notlar.push('Sır kalın sürülmüş, aktı.');
    if (s.yapisti) notlar.push('Sır rafa yapıştı.');
  }
  return { ...o, sir: s, notlar };
}
