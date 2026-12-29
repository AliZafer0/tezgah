# Kemer

![Kemer](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/kemer/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/kemer) · [← Tezgâh](../../README.md)

> Harçsız taş kemer neden durur, ne zaman çöker?

## Ne yapar?

İki ayağın arasına ahşap bir kalıp kurulmuş. Taşları kalıbın üstüne tek tek dizersin, en son tepeye kilit taşını koyarsın, sonra kalıbı sökersin. Kalıp indiğinde taşları tutan tek şey birbirlerine bastırmalarıdır: kemer ya ayakta kalır ya derzlerinden açılıp çöker.

Kemeri gerçekten ayakta tutan ya da yıkan, her taşı ayrı bir katı cisim olarak ele alan bir fizik benzetimidir; sonuç önceden yazılmış bir canlandırma değildir. Yanında statik hesapla bulunan **itki çizgisi** gösterilir. İkisi aynı şeyi söyler: çizgi her derzde taşın içinde kalıyorsa kemer durur, dışına taşıyorsa taşıdığı derzlerde mafsal açılır.

## Denenecekler

- **Kilit taşı olmadan kalıbı sök.** İki yarı birbirine dayanamaz, tepe çöker.
- **Taşı inceltin.** Yarım daire kemer kalınlığı açıklığın yaklaşık %5'ine inince (bu ölçüde 0,45 m) sınıra gelir. Daha incesi çöker.
- **Biçimi değiştir.** Aynı incelikte zincir eğrisi (katener) ayakta kalır, yarım daire çöker. Zincir eğrisi kendi ağırlığının itki çizgisidir. Sivri kemer tepeden yüke dayanıklıdır, basık kemer ayaklara daha büyük yatay itki verir.
- **Yük koy.** Kaydırıcıyla yükün yerini ve ağırlığını seçerken itki çizgisi yük konmuş gibi yeniden hesaplanır. "Yükü koy" benzetimde sınar. Tepeye konan yük kemeri genellikle sıkıştırır, yanlara (dörtte bir noktasına) konan yük ise çizgiyi bir yana iter ve yeterince ağırsa kemeri yıkar.

## Ölçümler

| Ölçüm | Anlamı |
|---|---|
| Geometrik güvenlik | Kalınlığın, itki çizgisinin sığması için gereken en küçük kalınlığa oranı (Heyman). 1'in altı: hiçbir itki çizgisi sığmaz |
| Ayaktaki yatay itki | Kemerin ayakları dışarı itme kuvveti (kN). Ayak ve payanda bu kuvveti taşımak zorunda |
| Derzde kayma oranı | Derze teğet kuvvetin dik kuvvete en büyük oranı. Taş–taş sürtünmesi (0,7) aşılırsa taşlar kayar |
| Kemerin ağırlığı | Taş yoğunluğu 2400 kg/m³, derinlik 1 m |

Çizimde kırmızı çizgi itki çizgisi, beyaz noktalar derzlerdeki geçiş noktaları, sarı halkalar çizginin derz kenarına değdiği yerler (olası mafsallar), oklar ayaklara inen tepkidir. Kırmızı halka çizginin taşın dışına taştığı derzi gösterir.

## Nasıl çalışır?

**Benzetim** (`fizik.js`). Taşlar dışbükey çokgenlerdir. Çarpışma ayırıcı eksen sınamasıyla bulunur, temas noktaları kenar kırpmasıyla çıkar ve kimlikleriyle adımdan adıma eşlenir. Çözücü yumuşak kısıtlı ardışık itki yöntemidir (Box2D v3'teki "soft step"): adım başına dört alt adım, temasta önceki itkiyle ısıtma, ardından sıçramasız gevşetme. Böylece on üç taşlık kemer titremeden dengede kalır. Kalıp kinematik cisimdir. Sökülünce yavaşça iner ve kaldırılır. Bir taş kalıp söküldükten sonra yerinden 15 cm oynarsa kemer yıkılmış sayılır.

**Statik** (`kemer.js`). Kemerin derzleri biçimden (yarım daire, sivri, basık, zincir eğrisi) ve taş sayısından üretilir. Simetrik kemerde tepedeki yatay itki H ile tepedeki derzin yüksekliği iki serbest değişkendir. Her seçim için itki çizgisinin her derzi kestiği nokta kapalı biçimde hesaplanır. Yük varsa simetri bozulur, tepkiler ayaklardan da hesaplanır. Bir ızgara taraması, derz ortasından en büyük sapması en küçük olan çizgiyi bulur. Bu oran 1'in altındaysa kemer güvenli bir denge durumu bulabilir (Heyman'ın alt sınır teoremi).

İki model ayrı yazıldı ve birbirine karşı sınandı. On sekiz durumda (biçimler, kalınlıklar, kilit taşı eksik, değişik yükler) statik tahmin ile benzetimin sonucu aynı çıktı.

## Denetimler

| Ne | Nasıl |
|---|---|
| Taş koy | "Taş koy" ya da `T`. Boş yuvaya tıklamak da o taşı koyar |
| Kilit taşı | "Kilit taşını koy" ya da `K` |
| Kalıbı sök | "Kalıbı sök" ya da `S` |
| Baştan | "Yeniden kur" ya da `R` |
| Yük | Yer ve ağırlık kaydırıcıları. "Yükü koy" ya da `Y` |

Biçim, taş kalınlığı ya da taş sayısı değişince kemer yeniden kurulur.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `fizik.js` | Dışbükey çokgen katı cisimler, çarpışma, yumuşak kısıtlı çözücü |
| `kemer.js` | Kemer geometrisi, kalıp ve ayaklar, itki çizgisi |
| `cizim.js` | Canvas 2D çizim: gökyüzü, ayaklar, kalıp, taşlar, yük, itki çizgisi |
| `app.js` | Durum, döngü (dinginlikte uyur), denetimler |

Dış bağımlılık yok. Sayfa durduğunda döngü uyur, sekme gizlenince durur.

## Kaynaklar

- Jacques Heyman, *The Stone Skeleton* (1995): kâgir yapılarda itki çizgisi ve güvenlik.
- Erin Catto, "Solver2D" ve Box2D v3 yumuşak adım yazıları (2024).
