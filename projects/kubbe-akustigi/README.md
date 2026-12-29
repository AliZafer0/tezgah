# Kubbe Akustiği

![Kubbe Akustiği](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/kubbe-akustigi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/kubbe-akustigi) · [← Tezgâh](../../README.md)

> Taş kubbenin altında bir ses: ne kadar sürer, nereye toplanır, söz anlaşılır mı?

## Ne yapar?

Kasnaklı (silindir duvarlı) bir kubbenin içinde bir kaynak ve bir dinleyici var. Uygulama kaynaktan on iki bin ışın gönderir, ışınlar duvarda, kubbede ve döşemede yansıyıp sönümlenir; dinleyicinin çevresindeki küreden geçenler milisaniye milisaniye toplanır. Bu ekogramdan iki şey çıkar:

- **Ölçümler.** Yankı süresi (T30), erken sönüm (EDT), söz netliği (C50), müzik netliği (C80), anlaşılırlık (D50) ve belirgin yankılar.
- **Oda yanıtı.** Ekogram iki kulak için ayrı bir dürtü yanıtına çevrilir ve Web Audio'nun evrişim düğümüne verilir. El çırpma, tık, insan sesi, ezgi, darbuka ya da yüklediğin bir dosya bu yanıtla çalınır: kubbenin altındaymış gibi duyulur. "Kuru" seçeneği aynı sesi yankısız çalar.

Yapıyı değiştirmek her şeyi yeniden hesaplar. Boş bir taş kubbede yankı 10 saniyeyi geçer ve heceler birbirine karışır. Halı serip içini insanla doldurunca yankı süresi üç-dört saniyeye iner.

## Kubbe neden yankı yapar?

Düz duvarlar sesi dağıtır, eğri yüzeyler toplar. Yarım kürenin merkezinde duran kaynağın sesi kubbeye çarpar ve aynı noktaya geri döner. Kaynak eksene yakınsa bu odaklanma belirgin, ayrık yankılar üretir ("Kasnaksız yarım küre" hazır yapısında 60, 200 ve 270 ms). "Işınları göster" kesit düzlemindeki ilk 350 ms'yi yavaşlatıp oynatır: yansıyan dalga cephesinin kubbede nasıl büküldüğü ve kaynağın üstünde sivri bir odak (kostik) oluşturduğu görülür.

Kasnak yükseldikçe ya da kaynak eksenden uzaklaştıkça odak dağılır, yankılar yerini düzgün bir sönüme bırakır.

## Ölçümler

| Ölçüm | Anlamı |
|---|---|
| Yankı süresi (T30) | Sesin 60 dB azalması için geçen süre; −5 ile −35 dB arasındaki eğimden. Yanında Sabine formülüyle bulunan değer |
| Erken sönüm (EDT) | İlk 10 dB'lik düşüşten hesaplanan yankı süresi; kulağın "ne kadar yankılı" algısına daha yakın |
| C50 | İlk 50 ms'de gelen enerjinin sonrakine oranı (dB). 0 dB üstü söz için iyi |
| C80 | İlk 80 ms için aynı oran; müzik için |
| D50 | Toplam enerjinin ilk 50 ms'de gelen payı |
| Yankılar | İlk saniyede, çevresinden en az 10 dB güçlü ve çok sayıda ışınla gelen ayrık varışlar |

Ekogramda turuncu çubuklar varışlar (500 Hz–1 kHz, doğrudan sese göre dB), beyaz çizgi Schroeder sönüm eğrisi, kırmızı oklar bulunan yankılardır. Çubuk grafik altı oktav bandında Sabine (çerçeve) ile ışınlardan ölçülen (dolu) yankı süresini karşılaştırır.

## Denetimler

| Ne | Nasıl |
|---|---|
| Ses çal | Ses düğmeleri ya da <kbd>Boşluk</kbd> (el çırpma) |
| Kendi sesin | Bir ses dosyası seç (en çok 20 MB, ilk 30 saniye çalınır) |
| Mikrofon | Kulaklıkla kullan. Tarayıcı korumalı sayfada mikrofon vermiyorsa düğme kapanır ve dosya yüklemek önerilir |
| Kaynak ve dinleyici | Kesitte sürükle ya da konum düğmesine odaklanıp ok tuşları (<kbd>Shift</kbd> ile 2 m) |
| Yapı | Kubbe çapı, kasnak yüksekliği, kubbe yüksekliği (basıklık), kasnaktaki pencere oranı |
| Malzeme | Duvar ve kubbe (kesme taş, kireç sıva, ahşap), döşeme (mermer, halı, ahşap), insan sayısı |
| Hazır yapılar | Boş taş kubbe, halı ve cemaat, küçük basık kubbe, kasnaksız yarım küre |

## Nasıl çalışır?

- **Geometri.** Döşeme, silindir kasnak ve elipsoit kubbe. Işın–yüzey kesişimi kapalı biçimde çözülür; normaller içe dönüktür.
- **Işınlar.** 12 000 ışın, altı oktav bandında (125 Hz–4 kHz) ayrı enerji taşır. Her çarpmada malzemenin sönüm katsayısı kadar enerji kaybolur; malzemenin saçılma payı kadar yansıma Lambert dağılımıyla rastgele yöne gider, kalanı ayna gibi yansır. Havanın sönümü bant başına uzaklıkla uygulanır.
- **Dinleyici.** Yarıçapı hacimle ölçeklenen bir küre. Bir ışının küre içinden geçen yol uzunluğu, ışının taşıdığı enerjiyle orantılı katkı verir. Doğrudan ses ayrıca 1/(4πr²) ile eklenir.
- **Dürtü yanıtı.** Erken bölümde ekogramın her dolu kutusuna bir darbe konur; sonrasında yoğunluğu t² ile artan rastgele işaretli darbe dizisi gelir. Dizi bantlara süzülür, her kutunun enerjisi ekograma eşitlenir. İki kanal ayrı tohumla üretilir.
- **Sesler.** Bütün örnek sesler tarayıcıda sentezlenir; dışarıdan dosya yüklenmez.
- **Tasarruf.** Hesap yalnız yapı değişince çalışır (350 ms bekleyerek), arayüzü dondurmamak için 25 ms'lik parçalara bölünür ve yeni bir değişiklik gelince eskisi iptal edilir. Ses bitince ses motoru askıya alınır. Işın animasyonu yalnız istenince yedi saniye oynar; hareketi azalt tercihi açıksa tek bir kare gösterilir.

Model geometrik akustiktir: kırınım ve düşük frekanslardaki dalga davranışı yoktur, bu yüzden 125 Hz sonuçları kabadır. Malzeme katsayıları yayımlanmış tipik değerlere yakın seçilmiştir; belirli bir yapının ölçümü değildir.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `akustik.js` | Geometri, malzemeler, ışın izleme, sönüm eğrisi, ölçümler, yankı bulma, dürtü yanıtı (DOM yok) |
| `sesler.js` | Sentezlenen örnek sesler |
| `cizim.js` | Kesit, ışın animasyonu, ekogram ve bant grafiği |
| `app.js` | Denetimler, hesap sırası, Web Audio düzeni, ölçüm metinleri |

Tarayıcıda `globalThis.kubbe` üzerinden yapı ayarlanıp hesap elle başlatılabilir (`kubbe.ayarla({R: 10})`, `await kubbe.hesapla()`).
