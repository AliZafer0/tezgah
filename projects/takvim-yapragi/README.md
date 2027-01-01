# Takvim Yaprağı

![Takvim Yaprağı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/takvim-yapragi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/takvim-yapragi) · [← Tezgâh](../../README.md)

> 2 Ocak 2027 Cumartesi · Hicri 23 Recep 1448 · Rumi 20 Kânunuevvel 1442 · Kasım 56

## Ne yapar?

Duvardaki günlük takvimin yaprağı. Her yaprakta:

- büyük gün sayısı ve haftanın günü (pazar kırmızı),
- hicri ve rumi tarih, halk takviminde Hızır ya da Kasım'ın kaçıncı günü olduğu,
- seçilen şehirde gün doğumu, güneşin tepe noktası (öğle) ve gün batımı, gündüzün uzunluğu,
- ay evresi ve ayın ne kadarının aydınlık olduğu,
- günün atasözü, yılın kaçıncı günü olduğu ve kaç gün kaldığı.

Yaprağın köşesindeki kulakçığı aşağı çekersen yaprak eğilir. Yeterince çekince zımba çizgisinden yırtılıp düşer ve alttan ertesi gün çıkar. Destenin kalınlığı yılda kalan günlerle incelir.

## Denenecekler

- **Bir pazar gününe git:** sayı ve gün adı kırmızıya döner.
- **Şehri değiştir:** aynı gün Edirne'de güneş Kars'tan bir saatten fazla geç doğar (2 Ocak'ta 70, 21 Haziran'da 63 dakika). Türkiye'nin tamamı tek saat dilimindedir (UTC+3).
- **6 Mayıs'a ve 8 Kasım'a git:** Hızır ve Kasım günleri o günlerde yeniden 1'den başlar.
- **1 Mart'a git:** rumi yıl o gün bir artar; Ocak ve Şubat bir önceki rumi yıla sayılır.
- **Ocak başına bak:** yılın ilk günleri bazen önceki yılın 53. haftasıdır (ISO 8601).
- **Klavye:** <kbd>→</kbd> ya da <kbd>Boşluk</kbd> yaprağı koparır, <kbd>←</kbd> önceki güne döner, <kbd>T</kbd> bugünü açar.

## Nasıl çalışır?

**Tek sayı, üç takvim.** Her tarih önce Jülyen gün sayısına (JGS) çevrilir. JGS, MÖ 4713'ten beri geçen günlerin sayısıdır (Fliegel ve Van Flandern, 1968). Haftanın günü bu sayının 7'ye bölümünden kalandır. Miladiden Jülyen takvimine, oradan rumiye ve hicriye dönüşümler aynı sayı üzerinden yapılır. Tarih yalnız tamsayı bölmeyle hesaplanır, saat dilimi ya da `Date` kullanılmaz.

**Rumi.** Osmanlı mali takvimi Jülyen takviminin günlerini ve aylarını kullanır; yıl 1 Mart'ta başlar. Yıl, Jülyen yılından Mart–Aralık'ta 584, Ocak–Şubat'ta 585 çıkarılarak bulunur. 1900 ile 2100 arasında Jülyen takvimi miladiden 13 gün geridir.

**Hicri.** Aritmetik (tablo) hicri takvim kullanılır. 30 yıllık döngüde 11 artık yıl vardır (2, 5, 7, 10, 13, 16, 18, 21, 24, 26 ve 29. yıllar). Aylar sırayla 30 ve 29 gün çeker, artık yılda Zilhicce 30 gündür. Başlangıç 16 Temmuz 622'dir (Jülyen). Sonuç, tarayıcının `islamic-civil` takvimiyle 1900–2099 arasındaki 72.990 günün hepsinde aynı çıkar. Diyanet'in ilan ettiği tarih hilalin gözlemine ve gökyüzü hesabına dayandığı için bu sonuçtan bir gün sapabilir.

**Hızır ve Kasım.** Halk takvimi yılı iki mevsime böler: Hızır günleri 6 Mayıs'ta, Kasım günleri 8 Kasım'da başlar.

**Güneş.** NOAA'nın güneş hesabı (Meeus'tan sadeleştirilmiş) kullanılır. Yüzyıl cinsinden zamandan güneşin ortalama boylamı ve ortalama anomalisi bulunur. Bunlardan merkez denklemi, gerçek boylam, ekliptiğin eğikliği, dik açıklık ve zaman denklemi hesaplanır. Öğle, 720 − 4·boylam − zaman denklemi + 180 dakikadır. Doğum ve batım için güneş diskinin üst kenarının ufku geçtiği saat açısı bulunur (kırılmayla −0,833°). Hesap, o anın güneş konumuyla iki kez yinelenir. İstanbul'da 21 Haziran için 05:32 ve 20:40 çıkar. Rakım ve çevredeki dağlar hesaba girmez.

**Ay.** 6 Ocak 2000 18:14'teki (UT) yeni aydan bu yana geçen gün, ortalama ay uzunluğuna (29,530588853 gün) bölünür. Kalan, ayın yaşıdır; aydınlık oran (1 − cos θ)/2'dir. Evrenin adı bu orana göre verilir: yarı yarıya aydınlıksa dördün, daha azsa hilal, daha çoksa şişkin ay. Gerçek ay yörüngesi eliptik olduğu için gerçek yeni ay ortalamadan yarım güne kadar sapabilir. Çizimde aydınlık yarım daire ile yarı ekseni r·|cos θ| olan bir elipsin arası boyanır; ay büyürken sağı, küçülürken solu aydınlıktır.

## Sınırlar

- Tarih aralığı 1 Mart 1900 – 31 Aralık 2099'dur. Rumi tarih, Jülyen–miladi farkının 13 gün olduğu aralıkta doğrudur.
- Namaz vakitleri verilmez. Diyanet'in yöntemi (imsak ve yatsı açıları, temkin süreleri) burada yeniden üretilmedi.
- Resmî ve dinî bayramlar işaretlenmez.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `takvim.js` | JGS dönüşümleri, rumi, hicri, Hızır/Kasım, ISO hafta, güneş ve ay hesapları |
| `sozler.js` | 83 atasözü |
| `app.js` | Yaprak, koparma, şehirler, adres çubuğundaki durum, `window.takvim` test kancası |
| `index.html`, `style.css` | Duvar, blok ve panel |

Adres çubuğu tarihi ve şehri taşır (`#t=2027-01-02&s=kars`). Geçersiz tarih (31 Şubat gibi), aralık dışı tarih ve listede olmayan şehir yok sayılır. Tarayıcı deposu kullanılmaz, ağ isteği yapılmaz.
