// Kervan: harita üretimi, yol bulma ve menzil hesabı (DOM'a dokunmaz).
// Harita sürekli fonksiyonlardan (yükseklik, nem) üretilir: mantık ızgarası ve çizim dokusu aynı
// fonksiyonu farklı çözünürlükte örnekler, bu yüzden kıyı ve dağ ikisinde de aynı yerdedir.

export const IZ = { G: 200, Y: 125 };          // mantık ızgarası (hücre)
export const HUCRE_KM = 9;                     // bir hücre kaç km
export const GUN_SAAT = 9;                     // kervanın bir günde yürüdüğü saat
export const SU_GUN = 5;                       // develerin taşıdığı su (gün)

// Arazi türleri ve yürüyüş hızı (km/sa). Deve kervanı düzde saatte ~4 km yürür.
export const TUR = {
  deniz:  { ad: 'deniz', hiz: 0 },
  gol:    { ad: 'göl', hiz: 0 },
  ova:    { ad: 'ova', hiz: 4.0 },
  bozkir: { ad: 'bozkır', hiz: 3.8 },
  col:    { ad: 'çöl', hiz: 3.1 },
  dag:    { ad: 'dağ', hiz: 1.7 },
  kar:    { ad: 'karlı dağ', hiz: 0.9 },
};
export const IRMAK_GECIS = 2.5;                // ırmağı geçmek (sığ yer bulmak) saat

// ── Tohumlu rastgelelik ve gürültü ──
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

function karma(x, y, t) {
  let h = (x * 374761393 + y * 668265263 + t * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const yumusat = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function deger(x, y, t) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = yumusat(x - x0), fy = yumusat(y - y0);
  const a = karma(x0, y0, t), b = karma(x0 + 1, y0, t), c = karma(x0, y0 + 1, t), d = karma(x0 + 1, y0 + 1, t);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, t, kat = 5) {
  let s = 0, g = 1, top = 0, f = 1;
  for (let i = 0; i < kat; i++) { s += g * deger(x * f, y * f, t + i * 31); top += g; g *= 0.5; f *= 2.03; }
  return s / top;
}
const kayan = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Sürekli alanlar: nx, ny 0..1 (ny aşağı). Batıda deniz, ortada iç deniz, doğuya doğru kuraklaşan
// iç bölge ve kuzey-güney uzanan bir dağ sırtı; sırtta tohuma göre iki geçit.
export function alanlar(tohum) {
  const r = rastgele(tohum ^ 0x9e3779b9);
  const sirtX = 0.6 + r() * 0.1, sirtE = 0.035 + r() * 0.015;
  const gecit = [0.25 + r() * 0.2, 0.6 + r() * 0.25];
  const icX = 0.3 + r() * 0.12, icY = 0.25 + r() * 0.15, icR = 0.07 + r() * 0.04;
  const ikinciSirt = 0.82 + r() * 0.08;
  return {
    yukseklik(nx, ny) {
      let e = fbm(nx * 4.2, ny * 4.2, tohum) * 0.9 + fbm(nx * 11, ny * 11, tohum + 7, 3) * 0.12;
      e = e * 0.85 + 0.12;
      // batı kıyısı: kıyı çizgisi gürültüyle kıvrılır
      const kiyi = 0.09 + (fbm(ny * 5, 0.5, tohum + 3, 3) - 0.5) * 0.12;
      e -= kayan(kiyi + 0.07, kiyi - 0.03, nx) * 0.75;
      // iç deniz
      const di = Math.hypot((nx - icX) / 1.5, ny - icY) / icR;
      e -= kayan(1.6, 0.6, di + (fbm(nx * 9, ny * 9, tohum + 5, 2) - 0.5) * 0.8) * 0.45;
      // ana sırt ve geçitleri
      const sx = sirtX + Math.sin(ny * 7 + tohum % 5) * 0.025 + (fbm(ny * 6, 2.5, tohum + 11, 3) - 0.5) * 0.06;
      let sirt = Math.exp(-(((nx - sx) / sirtE) ** 2)) * (0.42 + fbm(nx * 14, ny * 14, tohum + 13, 3) * 0.3);
      for (const g of gecit) sirt *= 1 - 0.78 * Math.exp(-(((ny - g) / 0.035) ** 2));
      e += sirt;
      // doğuda ikinci, alçak sıra
      e += Math.exp(-(((nx - ikinciSirt - Math.sin(ny * 5) * 0.02) / 0.03) ** 2)) * 0.22 * fbm(nx * 8, ny * 8, tohum + 17, 2);
      // kenarlar alçalmasın diye kuzey ve güney biraz yükselir
      e += kayan(0.12, 0, ny) * 0.08 + kayan(0.88, 1, ny) * 0.08;
      return e;
    },
    nem(nx, ny) {
      // batı ve kuzey nemli; doğu-orta kurak (yağmur gölgesi sırtın doğusunda)
      let m = fbm(nx * 3.4, ny * 3.4, tohum + 23, 4);
      m += (0.55 - nx) * 0.55 + (0.5 - ny) * 0.25;
      m -= kayan(sirtX - 0.02, sirtX + 0.12, nx) * 0.18 * (1 - kayan(0.85, 1, nx));
      return m;
    },
    gecit,
  };
}

export const DENIZ_SEVIYE = 0.34;
export function turBul(e, m) {
  if (e < DENIZ_SEVIYE) return 'deniz';
  if (e > 0.9) return 'kar';
  if (e > 0.72) return 'dag';
  if (m < 0.2) return 'col';
  if (m < 0.42) return 'bozkir';
  return 'ova';
}

const SEHIR_ADLARI = ['Kıyıhisar', 'Akşehir', 'Ilgın', 'Karapınar', 'Sultanhanı', 'Ağzıkara', 'Taşköprü', 'Yeşilkent', 'Kumkale', 'Sarıçeşme', 'Geçitbaşı', 'Sırtyaka', 'Otlukbeli', 'Gökçeşme', 'Uzunyayla', 'Bakırdağ'];

// ── Harita ──
export function haritaUret(tohum) {
  const { G, Y } = IZ;
  const A = alanlar(tohum);
  const r = rastgele(tohum);
  const e = new Float32Array(G * Y), m = new Float32Array(G * Y), tur = new Array(G * Y);
  for (let y = 0; y < Y; y++) for (let x = 0; x < G; x++) {
    const nx = (x + 0.5) / G, ny = (y + 0.5) / Y, i = y * G + x;
    e[i] = A.yukseklik(nx, ny); m[i] = A.nem(nx, ny);
    tur[i] = turBul(e[i], m[i]);
  }
  // Kapalı çukurlar (denize bağlı olmayan su) göldür
  const denizeBagli = new Uint8Array(G * Y), kuyruk = [];
  for (let y = 0; y < Y; y++) { if (tur[y * G] === 'deniz') { denizeBagli[y * G] = 1; kuyruk.push(y * G); } }
  while (kuyruk.length) {
    const i = kuyruk.pop(), x = i % G, y = (i / G) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= G || ny >= Y) continue;
      const j = ny * G + nx; if (!denizeBagli[j] && tur[j] === 'deniz') { denizeBagli[j] = 1; kuyruk.push(j); }
    }
  }
  for (let i = 0; i < G * Y; i++) if (tur[i] === 'deniz' && !denizeBagli[i]) tur[i] = 'gol';

  // Irmaklar: yüksek yerlerden en dik inişi izler, suya ulaşınca biter
  const irmak = new Uint8Array(G * Y), irmaklar = [];
  const kaynaklar = [];
  for (let k = 0; k < 400 && kaynaklar.length < 11; k++) {
    const x = 2 + Math.floor(r() * (G - 4)), y = 2 + Math.floor(r() * (Y - 4)), i = y * G + x;
    if (e[i] > 0.66 && e[i] < 0.86 && m[i] > 0.3 && kaynaklar.every((q) => Math.hypot(q[0] - x, q[1] - y) > 16)) kaynaklar.push([x, y]);
  }
  for (const [sx, sy] of kaynaklar) {
    let x = sx, y = sy, duz = 0; const yol = [[x, y]]; const goruldu = new Set([y * G + x]);
    for (let adim = 0; adim < 400; adim++) {
      let en = null, enE = Infinity;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= G || ny >= Y) continue;
        const j = ny * G + nx; if (goruldu.has(j)) continue;
        const v = e[j] + (dx && dy ? 0.002 : 0) + karma(nx, ny, tohum) * 0.004;
        if (v < enE) { enE = v; en = [nx, ny]; }
      }
      if (!en) break;
      [x, y] = en; const j = y * G + x; goruldu.add(j); yol.push([x, y]);
      if (tur[j] === 'deniz' || tur[j] === 'gol' || irmak[j]) break;
      const onceki = e[yol[yol.length - 2][1] * G + yol[yol.length - 2][0]];
      duz = enE >= onceki - 0.0005 ? duz + 1 : 0;
      if (enE > onceki + 0.006 || duz > 5) { yol.pop(); break; } // çukur ya da uzun düzlük: ırmak biter
    }
    if (yol.length > 10) { irmaklar.push(yol); for (const [x2, y2] of yol) { const j = y2 * G + x2; if (tur[j] !== 'deniz' && tur[j] !== 'gol') irmak[j] = 1; } }
  }

  // Şehirler: batıdan doğuya bantlar; her bantta ırmak/ova yakınında en iyi yer
  const sehirler = [];
  const adlar = [...SEHIR_ADLARI].sort(() => r() - 0.5);
  const bant = 9, x0 = 0.1, x1 = 0.96;
  for (let b = 0; b < bant; b++) {
    let en = null, enP = -Infinity;
    for (let k = 0; k < 260; k++) {
      const nx = x0 + (x1 - x0) * (b + r()) / bant, ny = 0.1 + r() * 0.8;
      const x = Math.floor(nx * G), y = Math.floor(ny * Y), i = y * G + x;
      if (!['ova', 'bozkir', 'col'].includes(tur[i])) continue;
      let p = tur[i] === 'ova' ? 2 : tur[i] === 'bozkir' ? 1.2 : 0.2;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const j = (y + dy) * G + x + dx; if (j < 0 || j >= G * Y) continue;
        if (irmak[j]) p += 0.25; if (tur[j] === 'deniz' || tur[j] === 'gol') p += 0.12;
      }
      p -= Math.abs(ny - 0.5) * 1.2;
      for (const s of sehirler) if (Math.hypot(s.x - x, s.y - y) < 20) p -= 6;
      if (p > enP) { enP = p; en = { x, y }; }
    }
    if (en) sehirler.push({ ...en, ad: adlar[b], tur: 'sehir' });
  }

  // Vahalar: çölde, birbirinden uzak
  const vahalar = [];
  for (let k = 0; k < 3000 && vahalar.length < 6; k++) {
    const x = Math.floor(r() * G), y = Math.floor(r() * Y), i = y * G + x;
    if (tur[i] !== 'col') continue;
    if ([...vahalar, ...sehirler].some((v) => Math.hypot(v.x - x, v.y - y) < 18)) continue;
    vahalar.push({ x, y, tur: 'vaha' });
  }

  return { tohum, G, Y, e, m, tur, irmak, irmaklar, sehirler, vahalar, alan: A };
}

// ── Maliyet: bir hücreden komşusuna geçiş süresi (saat) ──
export function gecisSaat(h, i, j, capraz) {
  const a = TUR[h.tur[i]].hiz, b = TUR[h.tur[j]].hiz;
  if (!a || !b) return Infinity;
  const km = HUCRE_KM * (capraz ? Math.SQRT2 : 1);
  let s = km / ((a + b) / 2);
  // yokuş: yükselen her 0,1 birim yükseklik yarım saat ekler
  const tirmanis = Math.max(0, h.e[j] - h.e[i]);
  s += tirmanis * 5;
  if (!h.irmak[i] && h.irmak[j]) s += IRMAK_GECIS;
  return s;
}

// İkili yığın
class Yigin {
  constructor() { this.d = []; }
  get bos() { return !this.d.length; }
  ekle(i, p) {
    const d = this.d; d.push([p, i]); let k = d.length - 1;
    while (k > 0) { const u = (k - 1) >> 1; if (d[u][0] <= d[k][0]) break; [d[u], d[k]] = [d[k], d[u]]; k = u; }
  }
  al() {
    const d = this.d, ust = d[0], son = d.pop();
    if (d.length) {
      d[0] = son; let k = 0;
      for (;;) { const l = 2 * k + 1, r = l + 1; let e = k; if (l < d.length && d[l][0] < d[e][0]) e = l; if (r < d.length && d[r][0] < d[e][0]) e = r; if (e === k) break; [d[e], d[k]] = [d[k], d[e]]; k = e; }
    }
    return ust;
  }
}

const KOMSU = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [1, 1, 1], [1, -1, 1], [-1, 1, 1], [-1, -1, 1]];

// A*: en kısa süreli yol. Sezgisel: kuş uçuşu mesafe en yüksek hızla.
export function yolBul(h, a, b) {
  const { G, Y } = h, n = G * Y;
  const bas = a.y * G + a.x, son = b.y * G + b.x;
  const g = new Float64Array(n).fill(Infinity), once = new Int32Array(n).fill(-1), kapali = new Uint8Array(n);
  const sez = (i) => Math.hypot(i % G - b.x, ((i / G) | 0) - b.y) * HUCRE_KM / 4.0;
  const q = new Yigin(); g[bas] = 0; q.ekle(bas, sez(bas));
  while (!q.bos) {
    const [, i] = q.al(); if (kapali[i]) continue; kapali[i] = 1;
    if (i === son) break;
    const x = i % G, y = (i / G) | 0;
    for (const [dx, dy, c] of KOMSU) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= G || ny >= Y) continue;
      const j = ny * G + nx; if (kapali[j]) continue;
      const s = gecisSaat(h, i, j, c); if (s === Infinity) continue;
      const yeni = g[i] + s;
      if (yeni < g[j]) { g[j] = yeni; once[j] = i; q.ekle(j, yeni + sez(j)); }
    }
  }
  if (g[son] === Infinity) return null;
  const hucreler = []; for (let i = son; i !== -1; i = once[i]) hucreler.push(i);
  hucreler.reverse();
  // her noktaya varış saati ve km
  const nokta = [];
  let saat = 0, km = 0;
  for (let k = 0; k < hucreler.length; k++) {
    const i = hucreler[k];
    if (k) {
      const p = hucreler[k - 1], c = (p % G !== i % G) && (((p / G) | 0) !== ((i / G) | 0));
      saat += gecisSaat(h, p, i, c); km += HUCRE_KM * (c ? Math.SQRT2 : 1);
    }
    nokta.push({ i, x: i % G, y: (i / G) | 0, saat, km });
  }
  return { nokta, saat, km };
}

// Menzil: bir handan bir günlük yürüyüşle (GUN_SAAT) varılabilen hücreler ve varış saatleri
export function menzil(h, x, y, butce = GUN_SAAT) {
  const { G, Y } = h, n = G * Y;
  const g = new Float32Array(n).fill(Infinity), q = new Yigin();
  const bas = y * G + x; g[bas] = 0; q.ekle(bas, 0);
  while (!q.bos) {
    const [d, i] = q.al(); if (d > g[i]) continue;
    const cx = i % G, cy = (i / G) | 0;
    for (const [dx, dy, c] of KOMSU) {
      const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= G || ny >= Y) continue;
      const j = ny * G + nx; const s = d + gecisSaat(h, i, j, c);
      if (s <= butce && s < g[j]) { g[j] = s; q.ekle(j, s); }
    }
  }
  return g;
}

// Yol boyunca konaklanabilecek yerler: rotaya 1 hücre yakın han, şehir, vaha
export function duraklar(h, yol, hanlar) {
  const sonuc = [];
  for (const yer of [...h.sehirler, ...h.vahalar, ...hanlar]) {
    let en = null, enD = 2;
    for (let k = 0; k < yol.nokta.length; k++) {
      const p = yol.nokta[k], d = Math.max(Math.abs(yer.x - p.x), Math.abs(yer.y - p.y));
      if (d < enD) { enD = d; en = k; if (!d) break; }
    }
    if (en !== null) sonuc.push({ k: en, saat: yol.nokta[en].saat, yer });
  }
  return sonuc.sort((a, b) => a.saat - b.saat);
}

// Yolculuk planı: her gün en fazla GUN_SAAT yürünür. O gün varılabilecek en uzak durak günün
// en az %45'ini dolduruyorsa orada konaklanır; yoksa tam gün yürünüp açıkta kalınır.
// Su: her gece bir gün (çölde bir buçuk) eksilir; han, şehir, vaha ya da ırmak başında dolar.
export function yolculuk(h, yol, hanlar) {
  const dur = duraklar(h, yol, hanlar);
  const geceler = [];
  let saat = 0, su = SU_GUN, susuz = 0;
  const sonSaat = yol.saat;
  for (let gun = 1; gun < 400 && saat < sonSaat - 1e-6; gun++) {
    const sinir = saat + GUN_SAAT;
    let hedef = null;
    if (sinir >= sonSaat) hedef = { saat: sonSaat, yer: dur.find((d) => d.k === yol.nokta.length - 1)?.yer ?? null, varis: true };
    else {
      const aday = dur.filter((d) => d.saat > saat + 1e-6 && d.saat <= sinir);
      const en = aday[aday.length - 1];
      if (en && en.saat - saat >= GUN_SAAT * 0.45) hedef = { saat: en.saat, yer: en.yer };
      else hedef = { saat: sinir, yer: null };
    }
    // günün geçtiği araziler: çöl ve ırmak
    let colSaat = 0, irmakGecti = false;
    for (let k = 1; k < yol.nokta.length; k++) {
      const p = yol.nokta[k]; if (p.saat <= saat || p.saat > hedef.saat) continue;
      const dt = p.saat - yol.nokta[k - 1].saat;
      if (h.tur[p.i] === 'col') colSaat += dt;
      if (h.irmak[p.i]) irmakGecti = true;
    }
    su -= colSaat > GUN_SAAT * 0.5 ? 1.5 : 1;
    const nokta = noktaSaatte(yol, hedef.saat);
    const yerSu = !!hedef.yer || h.irmak[nokta.i] || irmakGecti;
    let susadi = false;
    if (su < 0) { susadi = true; susuz++; su = 0; }
    if (yerSu) su = SU_GUN;
    geceler.push({ gun, bas: saat, son: hedef.saat, yer: hedef.yer, varis: !!hedef.varis, su, susadi, x: nokta.x, y: nokta.y });
    saat = hedef.saat;
  }
  return { geceler, susuz, gun: geceler.length, km: yol.km };
}

// Yolda verilen saatteki konum (hücre aralığında doğrusal)
export function noktaSaatte(yol, saat) {
  const N = yol.nokta;
  if (saat <= 0) return { ...N[0] };
  for (let k = 1; k < N.length; k++) {
    if (N[k].saat >= saat) {
      const a = N[k - 1], b = N[k], t = (saat - a.saat) / Math.max(1e-9, b.saat - a.saat);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, i: t < 0.5 ? a.i : b.i, k };
    }
  }
  return { ...N[N.length - 1], k: N.length - 1 };
}

// Hanları otomatik diz: yolu baştan yürü, her gün bitiminde (durak yoksa) han kur
export function hanlariDiz(h, yol, hanlar) {
  const yeni = [...hanlar];
  for (let tur = 0; tur < 160; tur++) {
    const y = yolculuk(h, yol, yeni);
    const acik = y.geceler.find((g) => !g.yer && !g.varis);
    if (!acik) break;
    // günün sonuna en yakın kara hücresi (yolun üstünde)
    const p = noktaSaatte(yol, acik.son);
    const n = yol.nokta[Math.max(0, p.k - 1)];
    if (yeni.some((q) => q.x === n.x && q.y === n.y)) break;   // bir hücreyi bir günde geçemeyen yer (karlı dağ)
    yeni.push({ x: n.x, y: n.y, tur: 'han', oto: true });
  }
  return yeni;
}

export function karaMi(h, x, y) {
  if (x < 0 || y < 0 || x >= h.G || y >= h.Y) return false;
  const t = h.tur[y * h.G + x];
  return t !== 'deniz' && t !== 'gol';
}
