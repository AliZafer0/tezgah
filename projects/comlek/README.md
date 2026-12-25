# Çömlek

![Çömlek](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/comlek/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/comlek) · [← Tezgâh](../../README.md)

> Kızılırmak'ın kızıl kili, ayakla dönen çark, avuçta biçim.

## Ne yapar?

Avanos'ta çömlekçi çarkına atılmış bir topak kil. Dönen kili ellerinle biçimlendirirsin. Sonra kurutur, sırlar ve fırına verirsin. Her aşamada gerçek atölyede olan hatalar olur.

1. **Çark.** Topak çarka eksenden kaçık düşer ve her turda sallanır. Pedala bas (<kbd>+</kbd>), dış elle yanına bastır: ıslak kil hızlı dönerken eksene oturur. Sonra iç elle tepenin ortasından dibe in ve kili aç. Çek ile duvarı dipten ağza sık: incelen kil yukarı kaçar, parça yükselir. Dış el boyun daraltır, iç el gövdeyi şişirir, iğne dalgalı ağzı düz keser.
2. **Kurut.** Naylon altında yavaş ya da güneşte hızlı. Güneşte ince ağız gövdeden önce kurur ve çatlar. Duvara göre çok kalın bırakılan dip, S çatlağı yapar.
3. **Sır.** Parça tornette döner. Sırı seç, parçanın üstünde sürükleyerek bant bant sür ya da daldır. Ham sır tebeşir gibi soluk görünür.
4. **Fırın.** Isı 1040 °C'ye çıkar. Eğride 100, 573, 900 ve 980 °C'deki olaylar görünür. Sır cama döner, kil kiremit kızılı olur ve %10 küçülür. Sonunda karne gelir: yükseklik, çap, et kalınlığı, dip, kaç ml aldığı ve ağırlığı.

Neler ters gidebilir:

- **Az su:** el kile yapışır, kil yırtılır.
- **Çok su:** kil çamura döner ve çöker.
- **Fazla yükseklik ya da dışa açılma:** duvar üstündeki kilin ağırlığını taşıyamaz.
- **Yayvan biçimde hızlı çark:** merkezkaç ağzı savurur.
- **Ortalanmamış kil:** eğri yükselir, ağzı dalgalanır.
- **Kurumadan fırına giren parça:** 100 °C'de buharla patlar.
- **Ayağa kadar sürülen sır:** rafa yapışır.

Kısayollar: <kbd>1</kbd>–<kbd>4</kbd> el, <kbd>S</kbd> su, <kbd>+</kbd> <kbd>−</kbd> pedal, <kbd>Boşluk</kbd> çarkı durdur/başlat, <kbd>D</kbd> daldır. Tuval odaktayken oklar eli taşır, <kbd>Enter</kbd> bastırır ya da bırakır.

## Nasıl çalışır?

Fizik [`comlek.js`](comlek.js)'te, çizim [`cizim.js`](cizim.js)'te. Fizik DOM'a dokunmaz, node'da çalışır. Birimler santimetre ve saniye.

- **Kil profili:** eksen boyunca 96 düğüm. Her düğümün bir yüksekliği, bir dış yarıçapı ve bir iç yarıçapı var (iç yarıçap 0 ise kil dolu). Düğümler kille birlikte hareket eder. Tepe fazla seyrelince düğümler yeniden eşit dizilir.
- **Hacim korunur:** çömlekçi kil eklemez. Parmak duvarı incelttiğinde eksilen hacim elin üstündeki duvarı uzatır; parça bu yüzden yükselir.
- **Eller:** parmak ucu 1,1 cm yarıçaplı bir daire.
  - Dış el bu daireden içerdeki kili iter.
  - İç el açılmamış kili ortadan açar. Yalnız tepeden aşağı inerek açar; dipte en az 7 mm kalır.
  - Açılmış duvarı iki el kesitini koruyarak taşır: genişleyen duvar incelir, daralan kalınlaşır. Duvar 3 mm'ye inince o yükseklikte daha fazla genişlemez.
  - Çek duvarı sıkar. Bir çekiş duvarı, başladığı kalınlığın en çok %62'sine indirir.
- **Ortalama:** kil eksenden kaçık başlar (10–13 mm). Dış el kile değdikçe, çark 50 devirden hızlı ve kil ıslaksa kaçıklık azalır. Ortalanmamış kilde çekilen duvar eğrilir ve ağız dalgalanır; iğne dalgayı keser.
- **Duvar yükü:** her yükseklikte üstteki kilin ağırlığı o kesitin alanına bölünür. Üç şey yükü büyütür:
  - Üstteki kilin ağırlık merkezi duvardan dışarı kaydıkça kaldıraç payı.
  - 6 mm'den ince duvarda burkulma.
  - Dönen kilin merkezkaç kuvveti. Kapalı bir halkayı bükmez, yalnız dışa açılan duvarı devirir.

  Islak kil yumuşaktır. Yük 0,35 saniye boyunca sınırı aşarsa duvar o yükseklikten çöker. Yükün çökmeye ne kadar yakın olduğu panelde görünür.
- **Nem:** çalışan el kili kurutur. %20'nin altında sürtünme birikir ve kil yırtılır. %75'in üstünde çöken duvar "çamur" sayılır.
- **Çizim:** WebGL2.
  - Profil 72 dilimle döndürülür: dış yüz, iç yüz ve yuvarlak ağız. Kaçıklık ve eğrilik ağa işlenir; çarkın dönüşü tek bir açıyla gölgelendiricide yapılır.
  - Çark izleri, ıslak parlaklık, kurumuş kilin açık rengi, pişmiş kızıl, ham ve erimiş sır, kalın sırın akması ve çatlaklar gölgelendiricide çizilir.
  - Sır, düğüm başına renk ve kalınlık olarak 96×2'lik bir dokuyla gider.
  - Eller ayrı bir 2B katmanda çizilir.

## Bilim ve zanaat

- Avanos (Nevşehir) çömlekçiliği Kızılırmak'ın demirli kızıl kiliyle yapılır; ayakla döndürülen tekme çarkı bugün de kullanılır. Demir oksit pişince kili kiremit kızılına çevirir.
- Çarkta sıra hep aynıdır: ortalama, açma, çekme, biçimlendirme. Ortalanmamış kilden düzgün duvar çekilmez.
- Kil kururken %4–6, pişerken yine o kadar çeker; toplam küçülme %10–12 dolayındadır.
- Fırında 100 °C dolayında kalan su buharlaşır; yaş parça patlar. 573 °C'de kuvarsın α→β dönüşümü hacmi birden değiştirir, bu yüzden bu aralıkta yavaş ısıtılır. 900 °C dolayında kil bisküviye döner. Sırlar 1000 °C dolayında erir. Bakır oksit firuze, kobalt oksit lacivert, demir oksit bal rengi verir.
- Burada sır ham parçaya sürülüp tek pişirimde fırınlanır (tek pişirim). Atölyelerde çoğunlukla önce bisküvi pişirilir, sonra sırlanıp ikinci kez fırınlanır.

## Dosyalar

| Dosya | İş |
| --- | --- |
| `comlek.js` | Kil profili, eller, hacim korunumu, ortalama, nem, duvar yükü ve çökme, kurutma çatlakları, sır, fırın eğrisi, karne |
| `cizim.js` | WebGL2: döner yüzey ağı, çark, tekne, fırın rafı, kil ve sır gölgelendiricisi, kamera ve ekran-model dönüşümü |
| `app.js` | Döngü, aşamalar, eller ve klavye, uyarılar, fırın eğrisi, karne |
| `style.css` | Görünüm; telefonda tek sütun |

Konsolda `comlek.P` kilin durumunu, `comlek.C` fizik işlevlerini verir.
