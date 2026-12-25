# Mühür

![Mühür](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/muhur/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/muhur) · [← Tezgâh](../../README.md)

> Baş harfler pirince ters kazınır, kırmızı mumda düz kabarır.

## Ne yapar?

Baş harflerinden bir mühür kazırsın. Sonra kırmızı mumu bir zarfın kapağına damlatır ve mühürü doğru anda bastırırsın. Mum ısıya göre akar, soğur ve katılaşır. Mühür bastırılınca altındaki mum harflerin oyuklarına dolar, artanı kenara itilip orada kabarır.

1. **Kazı.** Bir, iki ya da üç harf yaz. Düzeni seç: klasik (üç harfte soyadı ortada büyük), bağlı (iç içe geçmiş italik) ya da yan yana. Çerçeveyi seç: boncuklu halka, sekizgen, defne dalı ya da yalın. İstersen kenara bir yazı ekle. Solda pirinç mühürün yüzü aynalı görünür, sağda mumda bırakacağı iz düz görünür.
2. **Mum.** Kâğıda basılı tuttuğun yerde mum çubuğu alevde erir ve damlar. Mühürün oturacağı yere küçük daireler çizerek bir gölet yap; 26 mm'lik mühür için 0,7–1,3 g yeter.
3. **Bas.** Mum ıslak parlaklığını kaybedip saten görünmeye başlayınca mühürü göletin ortasına bastır ve basılı tut. Pirinç, mumun ısısını çeker. Mum tutunca bırak.
4. **Karne.** Mühürün altı 45 °C'nin altına inince ölçülür: netlik, harf derinliği, doluluk, kenar taşması, kabarma sırtının yüksekliği, mühürün altında kalan mum, değdiği ve kalktığı andaki ısı.

Neler ters gidebilir:

- **Çok sıcak basmak:** akışkan mum mühürün altından fışkırır, geriye ince bir pul kalır ve gölet taşar.
- **Geç basmak:** mum harflere dolamadan katılaşır, iz sığ ve eksik kalır.
- **Katılaşmış muma basmak:** mum çatlar.
- **Erken kaldırmak:** sıcak mum mühüre yapışır, yüzey kopar. Yağlanmış mühürde bu çok daha az olur.
- **Az mum:** mühürün bir bölümü boş kalır, çerçeve kesik çıkar.
- **Çubuğu alevde uzun tutmak:** çubuk 6 saniyede tutuşur ve mumun içine is karışır.

## Denetimler

| Ne | Nasıl |
|---|---|
| Damlat / bastır | Kâğıda basılı tut ya da <kbd>Boşluk</kbd> |
| Çubuğu ya da nişanı taşı | Fare, dokunma ya da ok tuşları (<kbd>Shift</kbd> ile 4 mm) |
| Isı haritası | Yan paneldeki anahtar: mumu sıcaklığına göre boyar |
| Resmi indir | Karnede, PNG |

## Nasıl çalışır?

- **Izgara.** Kâğıt 48 × 48 mm, 224 × 224 hücre (0,21 mm). Her hücrede mum kalınlığı, sıcaklık, is payı, çatlak ve yapışma tutulur.
- **Akış.** Erimiş mum ince bir film gibi yayılır: komşu hücreler arasındaki akı kalınlık farkıyla, hareketliliği ise akışkanlık(T) · h² ile orantılıdır. Bu yüzden göletin kenarı keskin kalır ve yayılma sonlu hızla ilerler. Akışkanlık 52 °C'de sıfırdır, 100 °C'de tamdır. Akan mum ısısını da taşır.
- **Soğuma.** Her hücre kâğıda ve havaya ısı verir. İnce mum hızlı soğur, 0,25 mm'den incesi neredeyse hemen donar. Pirinç mühür değdiği yerden ek ısı çeker.
- **Kazıma.** Harf maskesinden bir uzaklık dönüşümüyle (chamfer 3-4) V kesimli derinlik hesaplanır, en çok 0,55 mm. Mumda harflerin yanları eğimli olur ve ışığı yakalar.
- **Basma.** Mühür düz bir pirinç silindirdir. Değdiği mum yüzeyini kendi yüzeyine indirir ve fazlası bir havuzda toplanır. Havuzdaki mum önce mühürün altını merkezden dışa doldurur; kuru hücreye ancak ıslak komşusundan mum geçer. Sonra kazınmış oyuklara dolar; dolma hızı akışkanlıkla orantılıdır. Artan mum kenarın dışına itilir: akışkan mum uzağa yayılır, soğuyan mum dik bir kabarma sırtı yapar. İniş hızı akışkanlık ve sıkışan filmin incelmesiyle yavaşlar. Temas anında mum 62 °C'nin altındaysa topak ezilir ve çatlar.
- **Kaldırma.** Kalkış anında 70 °C'nin üstündeki mum mühüre yapışır ve kabartmanın tepesi kopar. Yağlı mühürde yapışma yaklaşık beşte bire iner.
- **Işık.** Her hücrenin normali kalınlık farklarından hesaplanır. Işık sol üstten gelir. Sıcak mum ıslak ve parlak, soğuyan mum saten görünür. Çukurlar gölgede kalır, mumun gölgesi kâğıda düşer.
- **Karne.** Netlik, iz kabartması ile kazıma derinliği arasındaki korelasyondur. Harf derinliği, en derin oyukların ne kadar dolduğunu gösterir. Kenar taşması 72 yönde ölçülür.

Döngü yalnız mum sıcakken, damlatırken ya da basarken çalışır; her şey durunca kendini kapatır.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `muhur.js` | Fizik: akış, soğuma, basma, kaldırma, karne, kazıma derinliği (DOM yok) |
| `cizim.js` | Kâğıt, mum ışıklandırması, mühür ve çubuk, harf deseni, önizlemeler |
| `app.js` | Aşamalar, girdi, döngü, ölçer ve karne |

Tarayıcıda `globalThis.muhur` üzerinden simülasyon ileri sarılabilir (`muhur.ilerle(saniye)`).
