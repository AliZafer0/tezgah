# Tavla Zarı

![Tavla Zarı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/tavla-zari/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/tavla-zari) · [← Tezgâh](../../README.md)

> Tavla tahtasına zar at: zarlar seker, döner, durur; üste gelen yüz okunur. Şeşbeş ya da düşeş gelirse tahta kutlar.

## Ne yapar?

Açık renk ahşap bir tavla tahtası: iki renkli üçgen haneler, ortada bar, ceviz çerçeve. Tahtaya tıklayınca ya da boşluğa basınca iki fildişi zar sol kenardan atılır. Zarlar tahtaya çarpar, kenarlardan seker, birbirine değer, yuvarlanır ve durur. Üste bakan yüz okunur ve tavladaki adıyla yazılır: şeş beş, dubara, düşeş… Bir zar kenara yaslanıp eğik kalırsa tavladaki gibi "kırık zar" sayılır ve atış yenilenir. Şeşbeş ya da düşeş gelince haneler ışır, kısa bir arpej çalar. Panel atış sayısını, çiftleri, ortalama toplamı ve yüzlerin dağılımını gösterir; kesik çizgi, her yüzün beklenen payıdır (1/6).

## Nasıl çalışır?

- **Katı cisim fiziği:** Her zar bir küp: konum, kuaterniyonla dönüş, doğrusal ve açısal hız. Küpün eylemsizliği her eksende aynıdır (m·s²/6); bu yüzden dünya ekseninde tek bir skalerle hesaplanır. Saniyede 240 sabit adım işlenir.
- **Köşe çarpışmaları:** Her adımda küpün sekiz köşesi tahtaya ve dört kenara karşı sınanır. İçeri giren köşeye çarpma noktasındaki hızdan bir sekme itmesi (yavaşken sıfıra inen bir sekme katsayısıyla) ve Coulomb sürtünmesi uygulanır; giren kısım dışarı itilir. Keçe yüzeyde yuvarlanırken hafif bir sönüm vardır.
- **Zar–zar:** Zarlar yaklaşık kürelerle birbirini iter; yalnız gerçek bir çarpışma (bağıl hız eşiğin üstünde) duran zarı uyandırır.
- **Durma:** Tahtaya değen bir zarın yatay hızı ve dönmesi 0,35 saniye boyunca eşiğin altında kalırsa uyutulur. Düşey hız sayılmaz; yerçekimi onu her adımda yeniden yaratır.
- **Sonuç:** Altı yüz normalinden yukarıya en çok bakanı okunur; en iyisi bile 0,96'nın altındaysa zar eğiktir, yani kırık.
- **Adalet:** Node'da 3 000 atışlık denemede yüzlerin dağılımı ki-kare 2,08 (5 serbestlik derecesi, %5 eşiği 11,07); bütün atışlar en geç 3 saniyede durdu, kırık zar oranı %0,8.
- **Çizim (WebGL2):** Tahta deseni, haneler, ahşap damarları ve zar noktaları gölgelendiricide üretilir; doku dosyası yoktur. Zar gölgesi, yükseldikçe büyüyüp silikleşen yumuşak bir elipstir. Dikey ekranda kamera 90° döner: tahtanın uzun kenarı dikey olur.
- **Ses:** Çarpmalar süzülmüş kısa gürültüdür (tahta, kenar ve zar–zar ayrı tınıda), şiddeti çarpma hızıyla artar. Kutlama, sönümlü üçgen dalgalarla bir arpejdir.
- **Tohum:** Adreste bir tohum verilirse (`#2.1.26`) ilk atış hep aynı biçimde tekrarlanır; fizik sabit adımlı olduğu için sonuç bilgisayardan bağımsızdır.

## Tavla adları

Yek (1), dü (2), se (3), cihar (4), beş (5), şeş (6). Büyük önce söylenir: 6 ve 5 "şeş beş". Çiftlerin kendi adları vardır: hep yek, dubara, dü se, dört cihar, dü beş, düşeş. Adlar yöreden yöreye küçük farklar gösterir.

## Kontroller

- **Tahtaya tıkla**, **boşluk** ya da **Enter**: zar at.
- **Zar** (bir ya da iki), **Ses**, **Sıfırla**.
- Hareket azaltma açıksa atış arka planda sonuna kadar hesaplanır, yalnız sonuç gösterilir.
- Adres: `#zarSayısı.ses[.tohum]`.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `physics.js` | katı cisim adımı, köşe çarpışmaları, sürtünme, durma, yüz okuma, tavla adları (DOM'suz) |
| `render.js` | WebGL2 gölgelendiricisi: tahta, haneler, çerçeve, zar noktaları, gölgeler, kamera |
| `audio.js` | örneksiz çarpma sesleri ve kutlama arpeji |
| `app.js` | atış akışı, kırık zar kuralı, istatistik ve dağılım grafiği, girdi |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
