# Yılbaşı Fişekleri

![Yılbaşı Fişekleri](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/fisek/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/fisek) · [← Tezgâh](../../README.md)

> Patlamayı gördün, saymaya başla: bir, iki… Gümleme ikinci saniyede geldiyse fişek yaklaşık 700 metre ötede.

## Ne yapar?

Gece göğüne havai fişek atarsın. Göğe tıklarsın, kabuk tıkladığın yerin altındaki havan borusundan çıkar. Hava direncine karşı yükselir, tepede patlar. Yıldızlar önce hızla saçılır, sonra yavaşlayıp süzülür ve söner. Işık sana hemen ulaşır, ses ise uzaklığın kadar gecikir. Ayar panelindeki çubuk, sesin yolda geçirdiği zamanı gösterir.

| Kalibre | Patlama yüksekliği | Çıkış hızı | Yükselme | Yıldız küresinin çapı |
|---|---|---|---|---|
| 3″ | ~100 m | ~63 m/s | ~4,1 s | ~90 m |
| 4″ | ~130 m | ~72 m/s | ~4,6 s | ~120 m |
| 6″ | ~200 m | ~93 m/s | ~5,7 s | ~180 m |
| 8″ | ~260 m | ~107 m/s | ~6,5 s | ~240 m |

Altı kabuk türü var: **şakayık** (izsiz küre), **krizantem** (kıvılcım izli küre), **halka** (eğik çember), **söğüt** (uzun süre sarkan kömür yıldızları), **palmiye** (birkaç iri kuyrukluyıldız) ve **çıtırtı** (sönerken çatırdayan yıldızlar). Renkler, yıldızda yanan metal tuzuna göre seçilir: stronsiyum kırmızı, kalsiyum turuncu, sodyum sarı, baryum yeşil, bakır mavi, stronsiyum ile bakır birlikte mor, magnezyum beyaz yanar.

## Denenecekler

- **Sesi aç ve uzaklığı değiştir:** 200 metrede patlamayla gümleme neredeyse aynı anda gelir. 3 kilometrede ses dokuz saniyeye yakın gecikir, kısılır ve tizlerini yitirir; geriye boğuk bir gürleme kalır.
- **8″ söğüt at:** yıldızlar ağır ve dirençlidir. Saçılmaları çabuk biter, sonra dört saniye boyunca yavaşça sarkarlar.
- **Halkayı birkaç kez at:** çember her seferinde başka bir eğimle patlar. Bu yüzden kimi zaman daire, kimi zaman ince bir elips görürsün.
- **Maviyi seç:** seçimin yanındaki not mavi yıldızın neden zor yapıldığını anlatır.
- **Gösteri:** kabuklar rastgele tür, kalibre ve renkle kendiliğinden atılır. Klavyede <kbd>A</kbd> açıp kapatır, <kbd>Boşluk</kbd> tek kabuk atar, <kbd>1</kbd>–<kbd>6</kbd> kabuk türünü seçer.

## Nasıl çalışır?

**Yükseliş.** Kabuk bir küre sayılır. Üstüne yerçekimi ve hızın karesiyle büyüyen hava direnci etki eder: *a = −g − k·|v|·v*, burada *k = ½·ρ·C<sub>d</sub>·A / m* (ρ = 1,2 kg/m³, C<sub>d</sub> = 0,47). Tepeye varmak için gereken çıkış hızı ikiye bölme yöntemiyle bulunur; dirençsiz havadaki √(2gh)'den yaklaşık 1,4 kat büyüktür. Fitil, kabuğun tepeye çıkma süresi kadar yanar. İtici barutun dağılımı için yükseklik ±%4 oynar; havan borusu da dikten birkaç derece sapar. Adım 1/120 saniyedir (yarı örtük Euler).

**Patlama.** Yıldız yönleri küre yüzeyinde düzgün dağılır. Bunun için Arşimet'in yolu kullanılır: *z* düzgün seçilir, açı düzgün seçilir. Sonra ekrana dik izdüşümü alınır. Bu yüzden şakayığın ortası, bakış doğrultusunda üst üste binen yıldızlarla dolu görünür. Halkada rastgele bir normal seçilir ve ona dik çemberde eşit aralıklı yönler alınır. Yıldızlar hafiftir, dirençleri büyüktür. Yalnız sürüklemeyle *x(t) = ln(1 + k·v₀·t) / k* olur. Buradan *v₀ = (e<sup>kR</sup> − 1) / (kT)* seçilir ki yıldızlar T saniyede R yarıçapına varsın. Sonra son hızları olan √(g/k)'ye inip süzülürler. Kıvılcım izleri yıldızdan belirli aralıklarla kopan, çok dirençli ve kısa ömürlü parçacıklardır.

**Ses.** Gözlemci yerdedir, fişeklerin düzleminden D metre uzaktadır. Her olayın (kalkış, patlama, çatırtı) uzaklığı √(dx² + h² + D²) ile hesaplanır. Ses bu yolu 343 m/s hızla alır ve benzetim zamanında o kadar gecikince çalınır. Böylece sekme arka plana geçip döngü durunca ses görüntüden kopmaz. Sesler Web Audio ile üretilir. Patlama, alçak geçiren süzgeçten geçmiş beyaz gürültüyle aşağı kayan bir sinüs gümlemesinden oluşur. Düzey 1/r ile azalır. Süzgecin kesim frekansı uzaklıkla üstel olarak düşer; bu, havanın tizleri yutmasının kaba bir karşılığıdır. Çıtırtı, yüksek geçiren süzgeçten geçmiş, rastgele aralıklı 4 ms'lik tıkırtılardır.

**Çizim.** Üç tuval kullanılır. Gök, yıldızlar, yükseklik cetveli ve kent silueti bir kez çizilir. Işık tuvalinde her karede eski görüntü `destination-out` ile biraz silinir, parçacıklar `lighter` ile üst üste toplanır; izler bu silinmeden doğar. Yıldızlar renk başına önceden çizilmiş ışıma görüntüleridir. Suya yansıma, ufkun hemen üstündeki gök şeridinin ters çevrilip basılmasıdır. Parçacık sayısı 2.600 ile sınırlıdır. Gök boşalınca döngü durur, işlemci boşta kalır.

## Sınırlar

- Rüzgâr yok. Yıldızlar yanarken kütle yitirmez, bu yüzden dirençleri sabit kalır.
- Kabuğun yükselişinde direnç katsayısı, pürüzsüz küre değeri olarak sabittir. Gerçek kabuklar döner ve pürüzlüdür.
- Ses tek kaynaklıdır ve yerden yansımaz. Gerçekte kent duvarlarından ve sudan yansıyan yankılar gümlemeyi uzatır.
- Renkler yaklaşıktır. Ekran, alev tayfının dar çizgilerini gösteremez.
- Yanıp sönen ışık içerir. Hareketi azalt ayarı açıksa gök parlaması kapanır, izler kısalır ve gösteri kendiliğinden başlamaz.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `fizik.js` | Sürükleme katsayısı, adım, tepe ve çıkış hızı, patlama hızı, uzaklık ve ses gecikmesi, küre ve halka yönleri, mulberry32 |
| `app.js` | Benzetim döngüsü, parçacıklar, tuvaller, Web Audio, arayüz, adres çubuğundaki durum, `window.fisek` test kancası |
| `index.html`, `style.css` | Sahne ve ayar paneli |

Adres çubuğu türü, rengi, kalibreyi, uzaklığı ve gösteriyi taşır (`#t=sogut&r=na&k=8&d=1500`). Listede olmayan değerler yok sayılır. Tarayıcı deposu kullanılmaz, ağ isteği yapılmaz.
