// Bağlama perde düzeni: tam sesler bakiye (4 koma), koma bemol/diyez ve tanini (9 koma) noktalarından,
// yarım sesler (Si–Do, Mi–Fa) bölünmeden bağlanır. Bir oktavda 17 perde, 53 komalık Holder ızgarasında.
// Değerler boş telden (La) koma sayısıdır; 1 koma = 1200/53 ≈ 22,64 sent.

export const KOMA = 1200 / 53;

// Bir oktavın 17 perdesi (boş tel hariç): koma, nota adı (La tabanlı yazımla), uzun ad. Koma bemol/diyez
// işaretleri (𝄬) çoğu yazı tipinde olmadığından bağlamacıların söylediği gibi "yarım" yazılır: Si½♭.
const OKTAV = [
  [4, 'Si♭', 'Si bemol'],
  [8, 'Si½♭', 'Si yarım bemol'],
  [9, 'Si', 'Si'],
  [13, 'Do', 'Do'],
  [17, 'Do½#', 'Do yarım diyez'],
  [18, 'Do#', 'Do diyez'],
  [22, 'Re', 'Re'],
  [26, 'Mi♭', 'Mi bemol'],
  [30, 'Mi½♭', 'Mi yarım bemol'],
  [31, 'Mi', 'Mi'],
  [35, 'Fa', 'Fa'],
  [39, 'Fa½#', 'Fa yarım diyez'],
  [40, 'Fa#', 'Fa diyez'],
  [44, 'Sol', 'Sol'],
  [48, 'Sol½#', 'Sol yarım diyez'],
  [49, 'Sol#', 'Sol diyez'],
  [53, 'La', 'La'],
];

/** Uzun sap: iki oktava yakın, 24 perde (ikinci oktavda Re'ye kadar). */
export const PERDE_SAYISI = 24;

/** Perdeler: indis 0 boş tel. Her biri { no, koma, sent, ad, uzun }. */
export const PERDELER = (() => {
  const p = [{ no: 0, koma: 0, sent: 0, ad: 'La', uzun: 'boş tel' }];
  for (let i = 1; i <= PERDE_SAYISI; i++) {
    const okt = Math.floor((i - 1) / 17);
    const [k, ad, uzun] = OKTAV[(i - 1) % 17];
    const koma = k + 53 * okt;
    p.push({ no: i, koma, sent: koma * KOMA, ad, uzun });
  }
  return p;
})();

/** Perdenin eşikten (sap başı) uzaklığı, tel boyunun kesri olarak: 1 − 2^(−sent/1200). */
export function konum(sent) {
  return 1 - 2 ** (-sent / 1200);
}

/** Batı'nın 12 eşit perdesinin konumları (karşılaştırma için), en çok `ust` sente kadar. */
export function esitPerdeler(ust) {
  const k = [];
  for (let s = 100; s <= ust + 1e-6; s += 100) k.push(konum(s));
  return k;
}

// Bağlama düzeni (kara düzen): alt tel La, orta tel Sol, üst tel Re. Her teldeki çift tel ve üstteki
// bam teli (bir oktav pes) tınıya katılır. Koma: alt telin La'sına göre.
export const TELLER = [
  { ad: 'Üst', nota: 'Re', koma: -31, cift: 'bam' },
  { ad: 'Orta', nota: 'Sol', koma: -9, cift: 'es' },
  { ad: 'Alt', nota: 'La', koma: 0, cift: 'es' },
];

/** Alt tel La'nın sesi (Hz). Yazımda La; uzun sap bağlamada çoğu sazcı bu yöreye akort eder. */
export const LA = 220;

export function frekans(tel, perde, la = LA) {
  return la * 2 ** ((TELLER[tel].koma + PERDELER[perde].koma) / 53);
}

/** Teldeki perdenin karar La'ya göre koma sınıfı (0–52). */
export function sinif(tel, perde) {
  return (((TELLER[tel].koma + PERDELER[perde].koma) % 53) + 53) % 53;
}

const KOMA_AD = new Map(OKTAV.map(([k, ad]) => [k % 53, ad]));
KOMA_AD.set(0, 'La');
// orta (Sol) ve üst (Re) tellerde çıkan, alt telde olmayan iki ses
KOMA_AD.set(52, 'La½♭');
KOMA_AD.set(21, 'Re½♭');
/** Koma sınıfının bağlama yazımındaki adı. */
export function sinifAdi(s) {
  return KOMA_AD.get(s) ?? `${s} koma`;
}

// Dizi: La kararlı, koma aralıklarıyla (AEÜ aralık adları: B=4 bakiye, S=5 küçük mücenneb,
// K=8 büyük mücenneb, T=9 tanini, A=12 artık ikili). Bağlamada perdeye en yakın olan basılır.
export const DIZILER = [
  { id: 'hicaz', ad: 'Hicaz', koma: [0, 4, 17, 22, 31, 35, 44, 53], not: 'Si♭ ile Do½# arasındaki geniş aralık (artık ikili) dizinin rengi.' },
  { id: 'ussak', ad: 'Uşşak', koma: [0, 8, 13, 22, 31, 35, 44, 53], not: 'İkinci derece Si½♭: ne Si bemol ne Si; bağlamanın "yarım perde"si.' },
  { id: 'huseyni', ad: 'Hüseynî', koma: [0, 8, 13, 22, 31, 39, 44, 53], not: 'Uşşak dörtlüsü, üstte Fa½# ile Hüseynî beşlisi.' },
  { id: 'karcigar', ad: 'Karcığar', koma: [0, 8, 13, 22, 26, 39, 44, 53], not: 'Uşşak dörtlüsü üstüne Re\'de Hicaz beşlisi.' },
  { id: 'kurdi', ad: 'Kürdî', koma: [0, 4, 13, 22, 31, 35, 44, 53], not: 'İkinci derece pes Si♭: Batı\'nın frig dizisine yakın.' },
  { id: 'buselik', ad: 'Bûselik', koma: [0, 9, 13, 22, 31, 35, 44, 53], not: 'Tam Si: Batı\'nın La minörüne en yakın dizi.' },
];

/** Dizinin alt teldeki perdeleri (yukarı doğru, karar La'dan oktavına). */
export function diziPerdeleri(dizi, tel = 2) {
  return dizi.koma.map((k) => {
    const hedef = k - TELLER[tel].koma;
    let en = 0;
    for (const p of PERDELER) if (Math.abs(p.koma - hedef) < Math.abs(PERDELER[en].koma - hedef)) en = p.no;
    return en;
  });
}
