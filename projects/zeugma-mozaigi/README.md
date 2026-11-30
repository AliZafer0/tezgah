# Zeugma Mozaiği

![Zeugma Mozaiği](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/zeugma-mozaigi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/zeugma-mozaigi) · [← Tezgâh](../../README.md)

> Bir fotoğrafı ya da çizimi taş taş Roma mozaiğine çevir: taşlar konturlara hizalanır, taş boyu, düzen ve derz rengi ayarlanır.

## Ne yapar?

Bir görsel seçersin (portre, balıklar, dalda keklik ya da kendi fotoğrafın) ve bir saniyede binlerce taştan bir mozaik dizilir. Mozaikçiler taşları rastgele değil, şeklin çizgisini izleyen sıralar halinde koyardı: yüzün çevresinde taşlar yüzü dolaşır, gözün etrafında küçük halkalar oluşur. Bu proje de öyle yapar. Taş boyunu, taşların ne kadar düzenli duracağını ve derzin (harcın) rengini değiştirebilir, doğal taş paletini açıp kapatabilirsin. **Karşılaştır** sürgüsü özgün görseli soldan açar. Yüklediğin fotoğraf tarayıcından hiçbir yere gönderilmez.

## Nasıl çalışır?

- **Kenar yönü:** Görselin parlaklığından Sobel türevleri alınır. Yapı tensörü (`gx², gy², gx·gy`) taş boyuna göre bulanıklaştırılır; baskın özvektöre dik açı, her noktadaki kontur yönünü (teğeti) verir, iki özdeğerin farkı da kenarın gücünü.
- **Taşların yeri:** Tohumlar kaydırılmış bir ızgaraya titreşimle serpilir, sonra Lloyd adımlarıyla gevşetilir (merkezi Voronoi döşemesi). En yakın tohum aranırken uzaklık, tohumun bulunduğu yerin kontur yönünde kısaltılır. Bu yüzden kenar boyunca taşlar sıra olur (*opus vermiculatum*), düz alanlarda eşit aralıklı dağılır (*opus tessellatum*). Komşu arama ızgara kovalarıyla yapılır.
- **Taşın rengi:** Her taş kendi Voronoi hücresinin ortalama rengini alır. Doğal taş paleti açıksa renk, Zeugma döşemelerindeki gibi 16 taş renginden algıya göre en yakın olanına (yeşile duyarlı ağırlıklarla) yuvarlanır. Her taşın rengi ve boyu biraz oynar.
- **Çizim:** Taş kontur yönünde döndürülür; kenarda konturu izleyen dikdörtgen, düzlükte kareye yakın olur. Üst kenarda açık, alt kenarda koyu bir şerit eğim ışığı verir. Aradaki boşluklar derz rengidir.
- **Adres:** Görsel, taş boyu, düzen, palet ve derz rengi adreste taşınır (`#yuz.9.4.1.d9cdb4`).

## Kontroller

- **Görsel:** hazır örnekler ya da **Kendi görselin…**
- **Taş boyu** (6–22), **Düzen** (0–8 Lloyd adımı), **Derz** rengi (kireç, kum, kömür ya da serbest).
- **Doğal taş paleti**, **Karşılaştır**, **Yeniden diz**, **PNG indir**.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `mosaic.js` | Sobel ve yapı tensörü, kontur yönü, tohumlar, yöne duyarlı Lloyd gevşetmesi, taş rengi ve paleti (DOM'suz) |
| `app.js` | örnek görsellerin çizimi, dosya yükleme, taşların çizimi, karşılaştırma, denetimler |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
