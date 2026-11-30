# Tezhip

![Tezhip](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/tezhip/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/tezhip) · [← Tezgâh](../../README.md)

> Rumi ve hatayi motifli tezhip üreteci: sarmal dallar simetriyle büyür, altın varak normal haritasıyla ışığa göre parlar.

## Ne yapar?

Her basışta yeni bir tezhip: lacivert, zümrüt ya da bordo zeminde kıvrılan altın dallar, uçlarında rumiler, hatayiler, yapraklar ve goncalar. Desen bir şemsenin (dilimli madalyonun) dört, altı, sekiz ya da on iki koluna, ya da dikdörtgen bir paftanın dört köşesine simetriyle dağılır. Köşelerde köşebentler, kenarda çift cetvel vardır. Altın düz bir renk değil, kabarık bir varaktır: imleci (telefonda cihazı) gezdirdikçe ışık varağın üstünde dolaşır, kenarlar parlar, kırışıklıklar ve varak tabakalarının ek yerleri belli belirsiz seçilir.

## Nasıl çalışır?

- **Sarmal dallar:** Desen tek bir simetri diliminde (şemsede `π/n` genişliğinde bir kama) büyütülür. Her dal bir helezondur: kısa adımlarla ilerler, eğriliği her adımda %2,8 artar, böylece kıvrılarak kapanır. Yolda ters kıvrımlı yan dallar verir; derinlik arttıkça dallar kısalır ve incelir.
- **Motifler:** Ana dalların ucunda hatayi ya da rumi, yan dallarda yaprak ve gonca açar. Rumi kıvrık uçlu, ortası yarık asimetrik bir yaprak; hatayi yandan görülen, katlı taç yapraklı bir çiçektir. Büyük boşluklara üç yapraklı küçük altın çiçekler serpilir.
- **Çakışmasızlık:** Dallar ve motifler kaba bir doluluk ızgarasına işlenir; dolu hücreye giren dal durur, sığmayan motif konmaz.
- **Simetri:** Dilim, şemsede `n` kez döndürülüp aynalanarak `2n` kopyaya, paftada iki eksende aynalanarak dört kopyaya çoğaltılır. Aynanın çevresinde küçük bir pay bırakılır; dallar eksende kendi aynalarıyla buluşur.
- **İki katman:** Biri boya (zemin, çiçek içleri, tahrir konturları), öteki altın maskesi.
- **Varak ışığı (WebGL2):** Maske bulanıklaştırılarak yükseklik sayılır, sonlu farklarla normal çıkarılır. Işık yönü imleçten (ya da `deviceorientation` ile telefon eğiminden) gelir. Altın rengi Lambert ışığı ve iki üslü Blinn parlaklığıyla gölgelenir. Normal, değer gürültüsüyle hafifçe bozulur (kırışıklık); ızgara biçimli ince karartma varak tabakalarının ek yerlerini verir. WebGL yoksa altın ışıksız gösterilir.
- **Adres:** Tohum, düzen, kol sayısı, sıklık ve zemin adreste taşınır (`#7.semse.8.60.lacivert`).

## Kontroller

- **Düzen** (şemse, pafta), **Kol** (4, 6, 8, 12), **Zemin**, **Sıklık**.
- **Yeni desen** (`N`), **Işık dolaşsın**.
- İmleç, dokunuş ya da telefon eğimi ışığı gezdirir; klavyede oklar.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `grow.js` | simetri dilimi, sarmal dal büyütme, yan dallar, motif yerleşimi, doluluk ızgarası (DOM'suz) |
| `app.js` | motif biçimleri, boya ve altın katmanlarının çizimi, varak shader'ı, ışık, denetimler |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
