# Petek

![Petek](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/petek/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/petek) · [← Tezgâh](../../README.md)

> Arı yuvarlak örer; altıgeni sıcak mum kendisi bulur.

## Ne yapar?

Petek ahşap çıtadan aşağı doğru örülür. Arılar her hücreyi yuvarlak örer; üç dairenin buluştuğu kavşaklarda kalın mum birikir. Arılar uçuş kaslarını titreterek mumu ısıtır. Mum 45 °C dolayında akmaya başlayınca yüzey gerilimi kavşaklardaki mumu duvarlara çeker, daireler köşeleri yuvarlak altıgenlere döner. Soğuyan mum katılaşır, biçim donar; arılar altıgen hücreleri balla doldurur.

- **Arılar karar versin:** arılar kendini düzenler. Yuvarlak kalmış hücreye konup ısıtır, 46 °C'yi geçen hücrede kanat çırpıp serinletir, işi bitince aşağıya yeni hücre örer. Petek bir buçuk dakikada tamamlanır, hiçbir hücre erimez.
- **Arıları ben yöneteyim:** arılar imlecin (dokunmatikte parmağın, klavyede okların) çevresinde küme olur ve frensiz ısıtır. Boş hücrenin üstünde durunca yeni hücre örerler. İmleç durdukça küme sıkışır; aynı yerde uzun kalırsan mum 62 °C'yi geçer, hücre çöker ve mum damlar. Soğuyunca arılar yeniden örer.
- **Isı haritası** (<kbd>H</kbd>) hücreleri sıcaklığa göre boyar: mavi 35 °C, sarı 45 °C (akar), kırmızı 62 °C (erir).
- Yan panel altıgen hücre sayısını, mum tasarrufunu, ortalama ve en yüksek sıcaklığı, eriyen ve balla dolan hücreleri gösterir.

Kısayollar: <kbd>Boşluk</kbd> duraklat, <kbd>H</kbd> ısı haritası, <kbd>R</kbd> yeni petek, elle kipte oklar.

## Nasıl çalışır?

Fizik [`petek.js`](petek.js)'te, arılar [`ari.js`](ari.js)'te; ikisi de DOM'a dokunmaz, node'da çalışır. Birim hücre merkezleri arası uzaklıktır.

- **Hücre:** merkezinden 48 yönde ölçülen yarıçaplarla tutulan bir halka. Merkezler altıgen ızgaraya küçük bir sapmayla yerleşir, çünkü arılar kusursuz ızgara örmez; bu yüzden altıgenler de gerçek peteklerdeki gibi biraz düzensizdir.
- **Duvar:** iki komşu arasındaki duvarın iç yüzü, iki merkezin ortasından yarım duvar kalınlığı içeridedir. Her yöndeki en büyük yarıçap bu düzlemlerle sınırlanır. Komşusu henüz örülmemiş yönde mum serbesttir ve kenar hücreleri yuvarlak kalır.
- **Akış:** akışkanlık 37 °C altında sıfır, 45 °C'de bir (yumuşak geçiş). Akan hücrede üç şey olur. Kavşaklardaki mum duvarlara akar, bu yüzden hücrenin hedef alanı duvarların izin verdiği alana yaklaşır. İç basınç halkayı bu alana doğru iter. Yüzey gerilimi (kutupsal Laplace) halkayı düzleştirir ve köşeleri yuvarlar. İki eşit basınçlı hücre arasındaki duvar düzdür, altıgen kendiliğinden çıkar; köşelerin yuvarlaklığı gerilimle basıncın dengesinden gelir.
- **Sıcaklık:** hücre başına arı ısısı, ortama kayıp ve komşuya zayıf yayılma (mum ısıyı kötü iletir). 62 °C'yi geçen hücre erir.
- **Altıgenlik:** hücrenin alanı, içine sığan en büyük daireden (0) duvarların çizdiği çokgene (1) ne kadar yaklaştı. 0,7 ve üstü altıgen sayılır; yalnız dört yanı örülmüş hücrelerde ölçülür.
- **Mum tasarrufu:** kapalı hücrelerde duvar ve kavşaklarda kalan mumun, aynı peteğin yuvarlak hücrelerle örülmüş hâline göre ne kadar azaldığı. Tamamlanan petekte yaklaşık %43.
- **Hız:** altıgenlik ve kapalılık önbellekte tutulur, yalnız akan ya da örülen hücrelerde ve komşuluk değişince yeniden hesaplanır. Bir kare 0,1 ms'nin altında sürer.

## Bilim

- Karihaloo, Zhang ve Wang (2013), *Honeybee combs: how the circular cells transform into rounded hexagons*, J. R. Soc. Interface 10: yeni örülmüş peteğin hücreleri yuvarlaktır; arıların ısıttığı mum yaklaşık 45 °C'de akar ve yüzey gerilimi hücreleri köşeleri yuvarlak altıgenlere çevirir.
- Hales (2001), *The Honeycomb Conjecture*: düzlemi eşit alanlı hücrelere en kısa toplam duvarla bölen biçim altıgen ızgaradır.
- Bauer ve Bienefeld (2013), aynı dergi: altıgeni arıların doğrudan biçimlendirdiğini savunur. Konu tartışmalıdır; bu simülasyon akış açıklamasını canlandırır.
- Balmumu 62–64 °C'de erir; kovan peteği 35 °C dolayında tutulur.

## Dosyalar

| Dosya | İş |
| --- | --- |
| `petek.js` | Izgara, hücre halkaları, sıcaklık, akış, erime, altıgenlik, mum oranı |
| `ari.js` | Arıların hedef seçimi, ısıtma, serinletme, örme; elle kipte küme |
| `app.js` | Tuval çizimi, denetimler, klavye ve dokunma |
| `style.css` | Görünüm; telefonda tek sütun |
