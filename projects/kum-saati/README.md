# Kum Saati

![Kum Saati](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/kum-saati/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/kum-saati) · [← Tezgâh](../../README.md)

> Kum saatini çevir: taneler boğazdan akar, yığılır, eğince kayar; süre gerçekten ölçülür.

## Ne yapar?

Ahşap çerçeveli, cam bir kum saati. Üst haznede krater açılır, ince bir kum akışı boğazdan süzülür, alttaki yığın koni olup büyür. Kum saatini sürükleyerek döndürebilirsin: eğik tutunca akış yavaşlar ve kum yığını camın üstünde kayar, yan yatırınca akış durur. **Çevir** ile ters çevirdiğinde kum dönme sırasında da yerinden oynar ve yeniden akmaya başlar.

Saat gerçekten ölçer. Boğaz seçilen süreye (30 saniye–5 dakika) göre ayarlanır. Panel geçen süreyi, akış hızından kestirilen kalan süreyi, saniyede geçen tane sayısını ve son tane geçtiğinde saatin ölçtüğü süreyi gösterir.

## Nasıl çalışır?

- **Izgara:** 101 × 181 hücrelik bir ızgara, her hücrede en çok bir tane. Cam bu ızgaraya maske olarak çizilir. Boğazdan dik bir huni açılır (satır başına 0,72 hücre, düşeyden yaklaşık 36°), haznenin uzak yarısı elips bir kapakla kapanır. Huni dik olmazsa kum camın üstünde kalır ve akış durur; gerçek kum saatleri de bu yüzden böyle biçimlenir.
- **Yerçekimi yönü:** Izgara kum saatinin kendi çerçevesindedir. Saat dönünce dünya yerçekimi saatin açısı kadar ters döndürülerek ızgaraya taşınır. Her tane yerçekimi açısını sekiz yönden ikisinin arasına olasılıkla yuvarlar: 20° eğim, tanelerin beşte birinin yana düşmesi demektir. Böylece küçük eğimler de etkili olur.
- **Kural:** Tane önce yerçekimi yönüne, olmazsa iki köşegenine (rastgele sırayla) gider. O da olmazsa ve yandaki hücrenin altı boşsa yana kayar. Bu son kural, yığının 45°'den daha yatık durmasını sağlar. Köşegen hareket camın köşesinden sızamaz.
- **Tarama sırası:** Izgara, yerçekiminin gösterdiği uçtan başlayarak taranır. Böylece önce alttaki tane yer açar. Sütun yönü her satırda ve her adımda değişir, kum bir yana yığılmaz. Her tane bir adımda en çok bir kez yer değiştirir.
- **Boğaz ve zaman:** Tanelerin boğazda kemerlenip takılması, bir kapı olasılığıyla temsil edilir. Ölçümle 2 hücrelik boğazdan adım başına `3,0 × kapı` tane geçer ve bu oran üstteki kumun yüksekliğinden bağımsızdır (Beverloo yasasının söylediği gibi). Kapı, `tane / (süre × 120 adım × 3,0)` olarak seçilir. Saniyede 120 adım işlenir. Node'daki ölçümler: 30, 60 ve 120 saniyelik ayarlar 30,4, 60,5 ve 121,2 saniye ölçtü.
- **Çizim:** Taneler altı kum tonundan biriyle bir `ImageData`'ya yazılır ve kum saatinin dönüşüyle, yumuşatmasız büyütülür. Cam, kenar parıltısı ve tornada çekilmiş direkler vektör olarak çizilir.

## Kontroller

- **Sürükle:** kum saatini döndürür. **Çift tıkla** ya da `F` / boşluk: çevir.
- Oklar 5° eğer; `D` ya da **Dik tut** en yakın dik konuma getirir.
- **Ölçeceği süre** (30 sn, 1, 2, 3, 5 dk), **Baştan** (kum üst haznede, saat dik).
- **Telefonu eğerek oynat:** telefonun eğimi yerçekimini döndürür (iOS'ta izin ister).
- Süre ve eğim adreste taşınır (`#60.0`).

Not: Tarayıcı geri kalırsa bir karede en çok 12 adım işlenir. Böyle bir durumda geçen süre de kumun kendi zamanıyla sayılır, gerçek saatten geri kalabilir.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `sim.js` | cam profili, kum doldurma, yerçekimi yönü değişen düşen kum otomatı, boğaz kapısı (DOM'suz) |
| `app.js` | çizim, döndürme ve çevirme, süre ölçümü, panel, telefon eğimi |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
