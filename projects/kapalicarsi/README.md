# Kapalıçarşı

![Kapalıçarşı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/kapalicarsi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/kapalicarsi) · [← Tezgâh](../../README.md)

> Her girişte yeniden örülen çarşı labirenti: fenerin yağı bitmeden dükkânlardan ipucu topla, çıkış kapısını bul.

## Ne yapar?

Çarşının ortasında, elinde bir fenerle başlarsın. Yalnız fenerin aydınlattığı sokakları görürsün; geçtiğin yerler hafızanda loş kalır. Her adım fenerden yağ yakar. Çıkmaz sokakların sonundaki dükkânlar fenerine yağ koyar, kapının hangi yönde olduğunu söyler ve kapıya giden ilk dönemeçleri yere tebeşirle çizer. Yağ biterse fenerin söner ve kaybolursun. Her girişte çarşı yeniden örülür; çarşının numarası adreste durur, aynı çarşıyı bir arkadaşına gönderebilirsin.

## Nasıl çalışır?

- **Çarşıyı örmek:** Izgarada tek sayılı hücreler sokak, aradakiler duvar. Önce özyinelemeli geri izlemeyle tek yollu bir labirent örülür. Sonra iç duvarların yaklaşık %7'si delinir; böylece çarşıdaki gibi bir yere birden çok yoldan varılır. Tohumlu rastgelelik aynı numaradan hep aynı çarşıyı örer.
- **Dükkânlar ve kapı:** Çıkmaz sokak uçlarından en çok 12'si dükkân olur. Kapı, başlangıçtan yol uzunluğuyla en uzak kenarların beşte birinden rastgele seçilir. 200 tohumla yapılan denemede her çarşının çıkışı vardı.
- **Görüş alanı:** Fenerin yarıçapındaki her hücreye Bresenham ışını gönderilir; aradaki ilk duvar ışını keser. Yarıçap yağla birlikte küçülür (7 hücreden 3'e).
- **İpucu:** Dükkân, kapıya A* (Manhattan sezgisel) ile en kısa yolu bulur ve ilk 16 adımı yere ok olarak çizer. Pusula yönü ve kabaca uzaklık ekran okuyucuya da söylenir.
- **Yağ:** Bir adımın yağı, en kısa yolun yaklaşık 1,8 katı artı 40 adım yürünecek kadar ayarlanır; her dükkân %22 ekler. Dikkatli yürüyen kapıyı bulur, rastgele dolaşan kaybolur.
- **Dokunarak yürümek:** Görülmüş bir sokağa dokununca, yalnız bildiğin sokaklardan geçen A* yolu adım adım yürünür.

## Kontroller

- **Oklar** ya da **WASD**: bir adım. Telefonda yön düğmeleri.
- **Dokun/tıkla:** gördüğün bir sokağa yürü.
- **Haritam** (`M`): hafızandaki çarşının tamamı.
- **Yeni çarşı**, bitişte **Aynı çarşıda dene**.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `maze.js` | çarşının örülmesi, dükkân ve kapı seçimi, görüş alanı, A*, pusula (DOM'suz, Node'da da çalışır) |
| `app.js` | oyun durumu, fener ve yağ, ipuçları, çizim, denetimler |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
