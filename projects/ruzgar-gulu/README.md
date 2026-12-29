# Rüzgâr Gülü

![Rüzgâr Gülü](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/ruzgar-gulu/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/ruzgar-gulu) · [← Tezgâh](../../README.md)

> Poyraz nereden eser, lodos nereye götürür?

## Ne yapar?

Türkçede rüzgârlar geldikleri yönün adıyla anılır. Sekiz ana yönün her birinin bir adı vardır; bunlar denizcilerin rüzgâr gülünden gelir. Uygulama bu sekiz rüzgârı ve üç yerel rüzgârı (meltem, imbat, samyeli) bir gül üzerinde gösterir. Seçilen rüzgâr Türkiye haritası üzerinde binlerce parçacıkla akar.

| Rüzgâr | Geldiği yön | Kısaca |
|---|---|---|
| Yıldız | kuzey | Kutup Yıldızı'nın yönünden; Karadeniz'i aşıp soğuk getirir |
| Poyraz | kuzeydoğu | İstanbul'un en sık rüzgârı; yazın serinletir, kışın ayaz |
| Gündoğusu | doğu | Güneşin doğduğu yön; Anadolu'nun içinden, kuru |
| Keşişleme | güneydoğu | İstanbul'dan Keşiş Dağı'nın (Uludağ) yönü; ılık |
| Kıble | güney | İstanbul'dan kıblenin yönü; sıcak ve nemli |
| Lodos | güneybatı | Marmara'nın fırtınası; denizi kabartır, vapurları durdurur |
| Günbatısı | batı | Güneşin battığı yön; Ege'de serin ve nemli |
| Karayel | kuzeybatı | Balkanlardan; sert soğuk ve kar |

Kart her rüzgârın niteliklerini, kısa bir açıklamasını ve en çok nerede hissedildiğini yazar. Haritada bu yerler turuncu bir ışıkla gösterilir. Gülün ortasındaki ok akışın gittiği yönü gösterir. Ad geldiği yönü söyler: poyraz kuzeydoğudan gelir, güneybatıya akar.

## Denenecekler

- **Poyraz'ı seç**, Karadeniz kıyısına bak: kıyıya yaklaşan akış karaya girmeden önce kıyı boyunca kıvrılır, Sinop ve Samsun burunlarının çevresinden dolanır.
- **Lodos'u seç**: Ege'den gelen akış Anadolu'ya girince sürtünmeyle yavaşlar; izler denizde parlak, karada soluk ve kısadır.
- **İmbat'ı seç**: Ege kıyısına batıdan giren serin deniz rüzgârı; haritada İzmir Körfezi ışıklanır.
- **Etkili olduğu yerleri** kapatıp açarak her rüzgârın en çok nerede hissedildiğini karşılaştır.
- **Kuvveti değiştir**: Beaufort ölçeğinde 1'den 10'a (esintiden tam fırtınaya); her derecenin Meteoroloji'deki adı ve km/sa aralığı yazar.
- **Durdur**: akış durur, her noktada yönü gösteren oklar çizilir. Hareketi azaltma ayarı açıksa sayfa böyle açılır.

## Nasıl çalışır?

**Harita.** Türkiye'nin kıyıları geoBoundaries'in il sınırlarından (OpenStreetMap verisi) alınıp her il yaklaşık 2 km'ye sadeleştirildi (Douglas–Peucker, 90 halka, 4600 nokta). Noktalar 0,01° tamsayı ve fark olarak saklanır. İller aynı renkle dolduğu için aralarındaki sınırlar görünmez; kıyı, altta çizilen kalın açık bir çizgiyle belirginleşir. Komşu ülkelerin kıyıları ve Ege adaları elle çizilmiş kaba çokgenlerdir. Bu çokgenler yalnız denizi karadan ayırmaya yarar, sınır değildir. İzdüşüm eşdikdörtgendir; boylam 39. enlemde sıkıştırılır.

**Alan.** Bir hava tahmini değil, sade bir modeldir:

1. Seçilen yönde düzgün bir akış.
2. Kara maskesi haritadan 4 piksellik bir ızgaraya çizilir ve bulanıklaştırılır. Akış karada sürtünmeyle yavaşlar (en çok %50).
3. Deniz tarafında kıyıya doğru giden bileşen, hız korunarak kıyı boyunca döndürülür; dönüş kıyıya yaklaştıkça artar, karada kalkar. Ölçek kaba olduğu için İstanbul ve Çanakkale boğazları maskede kapalıdır; boğazlardaki kanal etkisi gösterilmez.
4. Zamanla değişen bir girdap eklenir. Bu, altı sinüs dalgasından kurulan bir akım fonksiyonunun rotasyonelidir. Diverjansı sıfır olduğu için parçacıklar bir yerde toplanmaz.

**Parçacıklar.** Ekran alanına göre 700–4200 parçacık her karede orta nokta yöntemiyle ilerler ve önceki karenin hafifçe silinmesiyle iz bırakır. Denizdeki izler açık, karadakiler soluk çizilir. Sekme gizlenince döngü durur.

## Erişilebilirlik

- Gül ve yerel rüzgârlar iki ayrı radio grubudur. <kbd>Tab</kbd> grubun içine girer, ok tuşları rüzgâr değiştirir; her seçim duyurulur.
- Hareketi azaltma ayarında akış başlamaz, durağan yön okları çizilir. "Durdur" düğmesi ve <kbd>Boşluk</kbd> akışı her zaman durdurur.
- Harita bir görseldir; bilgi kartı aynı şeyi metinle söyler.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `veri.js` | Kıyı halkaları, komşu kıyılar, şehirler, rüzgârlar, Beaufort ölçeği, yön adları ve Türkçe ekler |
| `alan.js` | İzdüşüm, kara maskesi ve gradyanı, girdap, rüzgâr alanı, parçacıklar |
| `app.js` | Gül, bilgi kartı, harita çizimi, döngü |

Dış bağımlılık yok.

## Kaynaklar ve lisans

- Kıyı çizgisi: [geoBoundaries](https://www.geoboundaries.org/) TUR ADM1, kaynak verisi © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları. `veri.js`'deki `TURKIYE` dizisi bu veriden türetilmiştir ve ODbL 1.0 ile lisanslıdır. Kodun geri kalanı Tezgâh'ın lisansındadır.
- Rüzgâr adları ve nitelikleri: Türk denizcilik ve halk geleneği; Beaufort adları Meteoroloji Genel Müdürlüğü'nün kullandığı biçimde.
