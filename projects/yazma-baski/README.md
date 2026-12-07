# Yazma Baskı

![Yazma Baskı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/yazma-baski/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/yazma-baski) · [← Tezgâh](../../README.md)

> Tahta kalıplarla tülbent baskısı: kalıbı kök boyaya bandır, kumaşa vur. Boya azaldıkça baskı açılır, her vuruş biraz farklı çıkar; hat ve renk kalıbı hiçbir zaman tam üst üste oturmaz.

## Ne yapar?

Masada ağartılmamış bir tülbent var. Bir kalıp seç (karanfil, lale, servi, çintemani, gül ya da kenar için su yolu), bir kök boya seç ve kumaşa vur. Kalıbı boyaya bandırınca ilk vuruş biraz taşar ve kenarları kumaşa yayılır. Sonraki vuruşlar gittikçe açılır, sonunda kalıp kuruyup benek benek basmaya başlar. O zaman yeniden bandırmak gerekir.

Yazmacılıkta her renk için ayrı bir kalıp oyulur: önce siyah hat, sonra renkler. "Hat + renk" vuruşu bunu tek seferde yapar ama iki kalıp elle vurulduğu için birkaç piksel kayar. Baskıya el işi havasını veren de bu kaymadır. Fareyi basılı tutarsan vuruş güçlenir. Sürüklersen kalıp sıra sıra basılır; kenar kalıbıyla tülbentin çevresi böyle döşenir. Izgara açıkken kalıplar şaşırtmalı sıraya oturur.

## Nasıl çalışır?

- **Kalıplar:** Her motifin iki yüzü var: dolgu ve hat. İkisi de birim kutuda `Path2D` çağrılarıyla çizilir. Oyulmuş ayrıntılar (gülün ortasındaki delikler gibi) `destination-out` ile maskeden kazınır. Maske, kalıbın ekrandaki boyunda bir kez üretilip saklanır.
- **Boya tutuşu:** Maskedeki her piksel için iki tohumlu değer gürültüsü (fbm) hesaplanır. Biri boyanın lekeli tutuşu, öteki kalıbın tahta damarıdır. Kapsama eşiği kalıptaki boyaya ve vuruş gücüne bağlıdır: `boya × 0,9 + güç × 0,32 − 0,22`. Gürültü bu eşiğin altında kalan yerlere boya geçer, `smoothstep` kenarları yumuşatır. Damar her baskıda aynıdır, çünkü kalıbın kendisine aittir.
- **Kumaşa geçiş:** Baskılar `multiply` ile basılır. Böylece alttaki örgü boyanın içinden görünür ve renkler üst üste binince koyulaşır. Fazla boyalı vuruşun önce bulanık ve soluk bir kopyası basılır; boya liflere böyle yayılır.
- **Tülbent:** Bez ayağı örgü piksel piksel üretilir. Çözgü ve atkı iplikleri dama düzeninde üstte kalır, her ipliğin kalınlığı biraz farklıdır, kumaşın tonu çok düşük frekanslı gürültüyle dalgalanır. Kenarda kesik bir teyel var.
- **Kayıt:** Her vuruş, kalıp, yüz, renk, konum, açı, boy, boya, güç ve tohum olarak saklanır. Aynı kayıt aynı baskıyı verir. Son 40 vuruş ayrı tutulur ve geri alınabilir, daha eskiler taban katmana işlenir. PNG indirirken bütün kayıtlar 2000 × 1400 piksellik yeni bir tuvale baştan basılır.

## Kontroller

- **Tıkla:** bas. Uzun tutarsan vuruş güçlenir; kalemde basınç kullanılır.
- **Sürükle:** sıra sıra bas. **Tekerlek:** 15° çevir.
- `B` boyaya bandır, `R` 45° çevir (`Shift` ile ters), `1`–`6` kalıp, `Y` vuruş türü, `C` renk, `G` ızgara, `+` `−` boy.
- `U` ya da `Ctrl+Z` geri al, `N` yeni tülbent, `S` PNG indir.
- Tuval odaktayken oklar kalıbı gezdirir (`Shift` ile 50 px), `Enter` basar.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `kaliplar.js` | altı kalıbın dolgu ve hat çizimleri, maske üretimi |
| `baski.js` | kök boyalar, gürültü, boya tutuşu, tülbent örgüsü (DOM'a yalnız tuval için dokunur) |
| `app.js` | yerleşim, vuruş kaydı, geri alma, örnek desen, işaretçi ve klavye, PNG |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
