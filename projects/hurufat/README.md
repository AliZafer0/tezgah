# Hurufat

![Hurufat](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/hurufat/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/hurufat) · [← Tezgâh](../../README.md)

> Kurşun harflerle dizgi ve tipo baskı: kasadan harf seç, dizgi çubuğunda satırı ters diz, merdaneyle mürekkeple, prese ver. Mürekkep azsa harfler benek benek, fazlaysa kalın çıkar; kâğıt harfin altında çöker.

## Ne yapar?

Masada bir matbaa tezgâhı var. Üstte harf kasası, altında dizgi çubuğu ve kalıp, yanda baskı kâğıdı duruyor. Kasadan bir harfe dokun ya da klavyeyle yaz: harf gözünden kalkıp çubuğa iner. Kurşun harfin yüzü aynadaki gibi terstir, bu yüzden çubukta ve kalıpta her şey ters okunur. Satır da sağdan sola büyür. Enter satırı kalıba alır. Satırlar arasına ince ya da kalın kurşun ara konabilir, boş kalan yerler ahşap takozla dolar.

Sonra merdaneyi geçir. "Mürekkeple" düğmesine bas ya da kalıbın üstünde kendin sürükle: merdane altından geçtiği harflere mürekkep sürer. Son olarak prese ver. Kâğıt kalıbın üstüne kapanır, tabla iner, kâğıt kalkınca baskı düz okunur.

Her baskı harflerdeki mürekkebin yarısını alır. İkinci baskı daha soluk, üçüncüsü benekli çıkar. Merdaneyi üst üste geçirirsen fazla mürekkep harfleri kalınlaştırır, iç boşlukları doldurur. Hiç mürekkeplemeden basarsan kâğıtta yalnız kabartma kalır; buna kör baskı denir. "Aynı kâğıda bas" açıkken kalıbı değiştirip ikinci bir renk üst üste basılabilir.

Alt kasada küçük harfler ve noktalama, üst kasada büyük harfler ve rakamlar durur. İngilizcedeki *upper case* ve *lower case* adları da bu iki kasadan gelir. Gözlerin eni Türkçedeki harf sıklığına göre değişir, en geniş göz "a"nındır, çünkü dizgici en çok ona uzanır. Kasada q, w ve x yok; yalnız Türk alfabesinin harfleri ve iki süs harfi (lale, yıldız) var.

## Nasıl çalışır?

- **Ayna:** Kalıp, baskının ayna görüntüsüdür. Harfler okuma sırasıyla saklanır, ekranda satır `600 − x − en` noktasından ters çizilir ve her harf yüzü `scale(-1, 1)` ile çevrilir. Kâğıda basarken aynı kayıt düz çizilir.
- **Gövde:** Her harfin gövdesi punto × 1,2 yüksekliğindedir, eni harfin ilerleme eniyle iki yanındaki ince paydan oluşur. Bir satırda farklı puntolar olabilir; taban çizgileri hizalanır, küçük harflerin üstü ve altı kurşunla dolar.
- **Merdane:** Merdane x boyunca ilerlerken altından geçtiği her harfin mürekkebini `+0,44 × (1 − m × 0,3)` kadar artırır. İleri ve geri bir geçiş, kuru bir kalıbı iyi bir baskı kıvamına (~0,85) getirir.
- **Baskı:** Harf, kâğıt çözünürlüğünde bir maskeye çizilir. Her piksel için iki ölçekte değer gürültüsü (fbm) ve ince bir kum gürültüsü toplanır. Mürekkep ve basınçtan gelen eşiğin altında kalan yerlere mürekkep geçer, kenarda bu eşik yükselir. Bulanık maskeyle keskin maske arasındaki fark kenarı bulur; mürekkep orada ezilip koyulaşır. Fazla mürekkepte harf dört yöne bulanık kopyalarla kalınlaşır. Basınç arttıkça kâğıt çöker: harfin sol üstünde ince bir gölge, sağ altında parlak bir kabarma görünür.
- **Kâğıt:** Pamuklu kâğıt piksel piksel üretilir: krem zemin, iri bir dalgalanma, ince kum ve kısa lifler. Kenarlar hafifçe kararır. Elle beslenen kâğıt hiçbir zaman tam yerine oturmaz, her baskı birkaç piksel kayar. Her harfin taban çizgisi de kıl payı oynar.
- **Paylaşım:** Kalıptaki satırlar (metin, harf ailesi, punto, hiza) ve kurşun ara adrese `#k=` ile base64url olarak yazılır. Bağlantıyı açan aynı kalıbı görür.

## Kontroller

- **Yaz** ya da kasadan **dokun:** harf çubuğa dizilir. Büyük harf yazınca kasa kendiliğinden değişir.
- `Enter` satırı kalıba alır. `Backspace` son harfi kasaya geri yollar; çubuk boşsa son satır kalıptan çözülüp çubuğa döner.
- Kalıbın üstünde **sürükle:** merdaneyi kendin geçir. `Alt+M` merdaneyi otomatik geçirir, `Ctrl+Enter` basar.
- **Dağıt:** harfler kasaya döner (matbaacılıkta "harf dağıtmak").
- **Örnek:** tezgâh kendi kendine dizer, mürekkepler ve basar.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `kasa.js` | alt ve üst kasa, harf sıklığına göre göz düzeni, harf aileleri, süs harfleri, harf enleri |
| `baski.js` | mürekkepler, gürültü, kâğıt, kabartma ve mürekkep geçişi (DOM'a yalnız tuval için dokunur) |
| `app.js` | yerleşim, dizgi, ayna, kalıp, merdane, pres, uçan harfler, ses, klavye, paylaşım adresi |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
