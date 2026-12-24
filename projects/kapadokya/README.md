# Kapadokya Balonları

![Kapadokya Balonları](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/kapadokya/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/kapadokya) · [← Tezgâh](../../README.md)

> Peri bacaları üstünde sıcak hava balonu: yakıcıyla yüksel, katman katman değişen rüzgârla yön bul, hedef haçına in. Dümen yok; yön, doğru irtifayı seçmekten gelir.

## Ne yapar?

Gün doğuyor. Sepette yolcular, tarlada şişmiş bir balon var. Yakıcıyı yakınca zarfın içindeki hava ısınıyor, balon birkaç saniye gecikmeyle yerden kesiliyor. Balonun dümeni yok: hep rüzgârla gidiyor. Ama rüzgâr her yükseklikte başka yöne esiyor. Vadinin dibinde soğuk hava yokuş aşağı akıyor, 300 metrede kuzeydoğuya, 1000 metrede doğuya giden bir katman olabiliyor. Pilot yönü irtifayı seçerek buluyor.

Panelde bir rüzgâr profili var. Her yükseklikte rüzgârın yönü ve hızı ok olarak çiziliyor. Hedefe doğru esen katmanlar altın renginde. Bir kata dokununca otomatik pilot oraya çıkıyor ya da iniyor. Haritadaki kırmızı haç hedef. Hedefe yaklaşınca alçalıp haçın üstüne inmeye çalışıyorsun. İniş yumuşaksa mesafe, sayfa açık kaldıkça sabahın en iyisi olarak gösteriliyor.

Havada 30 balon daha var. Her biri aynı fizikle ve aynı rüzgârda uçuyor. Farklı yüksekliklerdeki balonların farklı yönlere gittiğini görünce katmanlar gözle de okunuyor. Saat ilerledikçe güneş yükseliyor, vadilerdeki sis kalkıyor. Dokuzu geçince termikler başlıyor; ticari uçuşların sabah erken yapılmasının nedeni de bu.

## Nasıl çalışır?

- **Kaldırma:** Arşimet. Zarfın içi ve dışı aynı basınçta, yalnız sıcaklık farklı: `F = (ρ_dış − ρ_iç)·V·g − m·g`, `ρ = P / (R·T)`. 8500 m³'lük bir yolcu balonu 12 yolcuyla, 1150 m'de ve 2 °C'de yaklaşık 80 °C iç sıcaklıkta asılı kalıyor.
- **Zarfın ısısı:** Ağzı açık zarf sabit basınç ve hacimde çalışıyor. Isınan hava genleşip ağızdan taşıyor; içerideki ısıl enerji (`P·V·c_p / R`) değişmiyor. Bu yüzden sıcaklık `dT/dt = Q·R·T / (P·V·c_p)` ile değişiyor. Q'nun parçaları: 8 MW'lık çift yakıcı (%78 verim), zarf yüzeyinden taşınım (hızla artıyor), paraşüt valfinden kaçan hava ve sabah güneşi.
- **Paraşüt valfi:** Tepedeki iç basınç farkı `Δp = (ρ_dış − ρ_iç)·g·h`. Valften çıkan sıcak havanın debisi `ρ·A·C_d·√(2Δp/ρ)`; götürdüğü ısı `ṁ·c_p·ΔT`.
- **Hareket:** Zarfın içindeki hava ve çevresinde sürüklenen "eklenmiş kütle" (`½·ρ·V`) da ivmeleniyor. 2 tonluk balon 14 ton gibi davranıyor; bu yüzden tepkiler yavaş, rüzgâra uyum yaklaşık bir dakika. Dikeyde ve yatayda karesel sürükleme var.
- **Sabah havası:** Gün doğumunda vadi dibinde soğuk hava birikiyor. İlk 250 m'de sıcaklık yükseliyor (terslenme), üstünde 6,5 K/km düşüyor. Profildeki kırmızı çizgi bunu gösteriyor. Güneş yükseldikçe terslenme çözülüyor.
- **Rüzgâr:** Yedi katman. Her sabahın tohumu katmanlar arasında 30°–120° dönüş ve hız belirliyor. Aradaki yüksekliklerde vektörel karışım uygulanıyor. Yer yakınında logaritmik zayıflama var. Vadide arazinin eğimine göre yokuş aşağı soğuk hava akıntısı esiyor. Saat ilerledikçe esinti artıyor, dokuzdan sonra güneşli yamaçlarda termikler yükseliyor.
- **Pilot:** Otomatik pilot ve diğer balonlar aynı yolu izliyor. Hedef irtifadan istenen dikey hızı, ondan denge sıcaklığına eklenecek payı buluyor. Yakıcıyı gerçek pilotlar gibi kesik kesik yakıyor (histerezis); çok sıcaksa paraşütü aralıyor.
- **Hedef:** Rastgele seçilmiyor. Hayalet bir balon rastgele katman değiştirerek 30–50 dakika uçuruluyor; vardığı yerin yakınındaki düz bir tarla hedef oluyor. Bu yüzden hedefe hep ulaşılabiliyor.
- **Arazi:** Tüf platosunu, eş-yükselti çizgileri boyunca oyulmuş ana vadiler ve ince yan kollar bölüyor. Yamaçlarda katmanlar basamak basamak aşınıyor. Renkler yükseklikle değişen tüf bantlarından (krem, pembe, aşı boyası), platodaki tarla parsellerinden ve vadi dibindeki bahçelerden geliyor. Peri bacaları yamaçlara serpiştirilmiş; çoğunun koyu bazalt başlığı var. Sepet bir bacaya çarparsa geri itiliyor.
- **Çizim:** WebGL2. Arazi iki halkadan oluşuyor: yakında 24 m'lik, uzakta 200 m'lik ızgara. Balon ilerledikçe halkalar arka planda, kareler arasında bölünerek yeniden üretiliyor. Peri bacaları ve balonlar örneklemeyle (instancing) tek çağrıda çiziliyor. Zarf rengi gölgelendiricide kumaş dilimlerinden ve desenden üretiliyor. Balonların arazideki gölgesi, güneş yönünde küre kesişimiyle hesaplanıyor. Ufukta Erciyes ve Hasan Dağı var. Uzaklık sisi gökyüzü rengine karışıyor, vadilerde sabah sisi duruyor.

## Kontroller

- **Yakıcı** (basılı tut) ya da `Boşluk`: yükselmek için. **Paraşüt valfi** (basılı tut) ya da `V`: hızlı alçalmak için.
- **Otomatik pilot** ya da `O`: kaydırıcıdaki ya da profilde dokunduğun irtifaya çıkar ve orada kalır. `↑` `↓` hedefi 50 m değiştirir. Hedefi yerin altına indirirsen pilot yere yaklaştıkça yavaşlayarak iner.
- **Sürükle:** kamerayı balonun çevresinde döndür. **Tekerlek**, iki parmak ya da `+` `−`: yaklaş, uzaklaş. `←` `→` da kamerayı çevirir.
- `C` takip ya da sepet kamerası, `H` zamanı 8 kat hızlandır, `R` aynı sabahı baştan al, `N` yeni sabah, `S` PNG.
- Yolcu sayısı kalkıştan önce seçilir; ağır sepet daha sıcak zarf ve daha çok yakıt ister.
- Adresteki `#gun=…` sabahın tohumu: aynı adres aynı rüzgârı ve hedefi verir.
- Hareket azaltma tercihinde diğer balonlar kendi çevrelerinde dönmez.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `dunya.js` | gürültü, vadiler, yükseklik, tüf ve tarla renkleri, peri bacaları, çarpışma, kalkış yeri (DOM'suz) |
| `hava.js` | sabah atmosferi ve terslenme, katmanlı rüzgâr, vadi akıntısı, termikler, güneş (DOM'suz) |
| `balon.js` | zarfın ısısı, kaldırma, sürükleme, paraşüt valfi, yakıt, pilot (DOM'suz) |
| `ciz.js` | WebGL2 gölgelendiricileri: gök ve dağlar, arazi halkaları, bacalar, zarflar, sepet, alev |
| `app.js` | döngü, arazi akışı, diğer balonlar, kamera, rüzgâr profili, harita, panel |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
