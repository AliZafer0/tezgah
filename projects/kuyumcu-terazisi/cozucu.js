// Sahte altın bulmacasının mantığı: olasılıklar, terazinin sonucu ve çözücü. DOM'a dokunmaz.
//
// Bir olasılık "şu altın sahte ve şu yönde" demektir: { i, yon }, yon +1 ağır, -1 hafif.
// Bir tartı üç sonuçtan birini verir: 'sol' (sol kefe ağır basar), 'sag', 'denge'.

export const GRAM = 7.216;   // bir Cumhuriyet altınının kütlesi (g)
export const FARK = 0.35;    // sahtenin farkı (g): eritilip içine bakır katılmış ya da kurşun gömülmüş

export const SEVIYELER = [
  { ad: 'Çırak', adet: 9, yon: -1, tarti: 2, muhur: false, not: '9 altın, sahte olanı hafif. 2 tartı.' },
  { ad: 'Kalfa', adet: 12, yon: 0, tarti: 3, muhur: false, not: '12 altın, sahte ağır mı hafif mi bilinmiyor. 3 tartı.' },
  { ad: 'Usta', adet: 13, yon: 0, tarti: 3, muhur: true, not: '13 altın ve ayarı damgalı bir mühürlü altın. Sahte ağır mı hafif mi bilinmiyor. 3 tartı.' },
  { ad: 'Üstat', adet: 39, yon: 0, tarti: 4, muhur: false, not: '39 altın, sahte ağır mı hafif mi bilinmiyor. 4 tartı.' },
];

/** Başlangıç olasılıkları. yon 0: ağır da hafif de olabilir. */
export function olasiliklar(adet, yon) {
  const out = [];
  for (let i = 0; i < adet; i++) {
    if (yon >= 0) out.push({ i, yon: 1 });
    if (yon <= 0) out.push({ i, yon: -1 });
  }
  return out;
}

/** Kefelerdeki kütle farkı (sol − sağ, gram), sahte $o ise. Mühürlü altın (kimlik === adet) her zaman gerçektir. */
export function fark(sol, sag, o) {
  let d = (sol.length - sag.length) * GRAM;
  if (o) {
    if (sol.includes(o.i)) d += o.yon * FARK;
    if (sag.includes(o.i)) d -= o.yon * FARK;
  }
  return d;
}

export const sonucu = (d) => (d > 1e-9 ? 'sol' : d < -1e-9 ? 'sag' : 'denge');

/** Olasılıkları tartının üç sonucuna göre ayırır. */
export function ayir(liste, sol, sag) {
  const k = { sol: [], sag: [], denge: [] };
  for (const o of liste) k[sonucu(fark(sol, sag, o))].push(o);
  return k;
}

/**
 * Kurnaz terazi: sahteyi baştan seçmez, her tartıda en çok olasılığı açık bırakan sonucu verir
 * (eşitlikte rastgele). Böylece şansla değil, ancak her durumda işe yarayan bir yolla kazanılır.
 *
 * @returns {{ sonuc: 'sol'|'sag'|'denge', kalan: {i:number, yon:number}[] }}
 */
export function kurnazTart(liste, sol, sag, rnd = Math.random) {
  const k = ayir(liste, sol, sag);
  const en = Math.max(k.sol.length, k.sag.length, k.denge.length);
  const adaylar = ['denge', 'sol', 'sag'].filter((s) => k[s].length === en);
  const sonuc = adaylar[Math.floor(rnd() * adaylar.length)];
  return { sonuc, kalan: k[sonuc] };
}

/** Dürüst terazi: sahte baştan bellidir. */
export function durustTart(liste, sol, sag, sahte) {
  const sonuc = sonucu(fark(sol, sag, sahte));
  return { sonuc, kalan: ayir(liste, sol, sag)[sonuc] };
}

/**
 * Altınların sınıfı, kalan olasılıklara göre: 'b' ağır da hafif de olabilir, 'a' yalnız ağır, 'h' yalnız hafif,
 * 'g' gerçek (olasılık dışı).
 */
export function siniflar(liste, adet) {
  const ag = new Array(adet).fill(false);
  const ha = new Array(adet).fill(false);
  for (const o of liste) (o.yon > 0 ? ag : ha)[o.i] = true;
  return Array.from({ length: adet }, (_, i) => (ag[i] && ha[i] ? 'b' : ag[i] ? 'a' : ha[i] ? 'h' : 'g'));
}

// ---------- çözücü ----------
// Durum yalnız sınıf sayılarıdır: B (ağır ya da hafif), A (ağır), H (hafif), G (gerçek, kefeyi denkleştirmek için).
// Bir tartı her sınıftan kaç altının sola ve sağa konduğudur; eksik kalan taraf gerçek altınla doldurulur.

const memo = new Map();
const ust = (r) => 3 ** r;

/** Bu durum r tartıyla her durumda çözülür mü? */
export function cozulur(B, A, H, G, r) {
  return tartiBul(B, A, H, G, r) !== null;
}

/**
 * Durumu r tartıda çözen bir ilk tartı (sınıf sayılarıyla) ya da null.
 * Olasılık sayısı en çok 1 ise boş tartı ({}) döner: çözülmüş.
 */
export function tartiBul(B, A, H, G, r) {
  const n = 2 * B + A + H;
  if (n <= 1) return {};
  if (r <= 0 || n > ust(r)) return null;
  const anahtar = `${B},${A},${H},${Math.min(G, 99)},${r}`;
  if (memo.has(anahtar)) return memo.get(anahtar);
  const toplam = B + A + H + G;
  const sinir = ust(r - 1);
  let bulunan = null;
  dongu:
  for (let b1 = 0; b1 <= B; b1++) {
    for (let b2 = 0; b2 <= B - b1; b2++) {
      for (let a1 = 0; a1 <= A; a1++) {
        for (let a2 = 0; a2 <= A - a1; a2++) {
          for (let h1 = 0; h1 <= H; h1++) {
            for (let h2 = 0; h2 <= H - h1; h2++) {
              const s1 = b1 + a1 + h1;
              const s2 = b2 + a2 + h2;
              if (s1 + s2 === 0) continue;
              const g1 = Math.max(0, s2 - s1);
              const g2 = Math.max(0, s1 - s2);
              if (g1 + g2 > G) continue;
              // simetri: sol tarafı sağdan "büyük ya da eşit" tut, aynı tartının aynası denenmesin
              if (s1 < s2 || (s1 === s2 && (b1 < b2 || (b1 === b2 && a1 + h2 < a2 + h1)))) continue;
              // sol ağır basarsa: solda ağır olabilenler + sağda hafif olabilenler
              const solA = b1 + a1;
              const solH = b2 + h2;
              const sagA = b2 + a2;
              const sagH = b1 + h1;
              const dB = B - b1 - b2;
              const dA = A - a1 - a2;
              const dH = H - h1 - h2;
              if (solA + solH > sinir || sagA + sagH > sinir || 2 * dB + dA + dH > sinir) continue;
              if (
                tartiBul(0, solA, solH, toplam - solA - solH, r - 1) !== null &&
                tartiBul(0, sagA, sagH, toplam - sagA - sagH, r - 1) !== null &&
                tartiBul(dB, dA, dH, toplam - dB - dA - dH, r - 1) !== null
              ) {
                bulunan = { b1, b2, a1, a2, h1, h2, g1, g2 };
                break dongu;
              }
            }
          }
        }
      }
    }
  }
  memo.set(anahtar, bulunan);
  return bulunan;
}

/**
 * Önerilen tartı: kalan olasılıklara ve tartı hakkına göre, gerçek altın numaralarıyla.
 * Çözüm yoksa null (bu tartılarla her durumda bulunamaz).
 *
 * @param {{i:number, yon:number}[]} liste kalan olasılıklar
 * @param {number} adet altın sayısı (mühürlü hariç)
 * @param {boolean} muhur mühürlü gerçek altın var mı (kimliği adet)
 * @param {number} r kalan tartı
 */
export function oneri(liste, adet, muhur, r) {
  const sinif = siniflar(liste, adet);
  const say = (s) => sinif.filter((x) => x === s).length;
  const G = say('g') + (muhur ? 1 : 0);
  const t = tartiBul(say('b'), say('a'), say('h'), G, r);
  if (t === null) return null;
  if (!('b1' in t)) return { sol: [], sag: [] };
  const havuz = { b: [], a: [], h: [], g: [] };
  sinif.forEach((s, i) => havuz[s].push(i));
  if (muhur) havuz.g.unshift(adet); // önce mühürlü altın
  const al = (s, n) => havuz[s].splice(0, n);
  return {
    sol: [...al('b', t.b1), ...al('a', t.a1), ...al('h', t.h1), ...al('g', t.g1)],
    sag: [...al('b', t.b2), ...al('a', t.a2), ...al('h', t.h2), ...al('g', t.g2)],
  };
}

/** Bilgi sınırı: n olasılığı ayırmak için en az kaç tartı gerekir (her tartı üç sonuç). */
export function enAzTarti(n) {
  let r = 0;
  while (ust(r) < n) r++;
  return r;
}
