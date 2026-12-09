# Çay Ocağı

![Çay Ocağı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/cay-ocagi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/cay-ocagi) · [← Tezgâh](../../README.md)

> İnce belli bardakta çay: demliği dök, sıcak suyla aç, şeker at, karıştır. Renk ışığın çayda aldığı yola göre koyulaşır, şeker dibe iner ve erir, kaşık cama vurur, buhar sıcaklıkla azalır.

## Ne yapar?

Tezgâhta ocak, ocağın üstünde çaydanlık, onun üstünde demlik var. Yanda tabağında ince belli bir bardak, en sağda şekerlik duruyor. Demliğe basılı tut: demlik kalkar, bardağın üstüne gelip eğilir ve döker. Bırakınca yerine döner. Sonra çaydanlığa basılı tut. Çaydanlık üstündeki demlikle birlikte eğilir, sıcak su demin üstüne gelir.

Ne kadar demlik koyduğun rengi belirler: açık, tavşan kanı, koyu. Sipariş düğmeleri bunu senin yerine ölçüp döker. Demliği yavaş dökersen dem altta, su üstte katman katman kalır. Sert dökülen su dibe kadar dalıp karıştırır. Bardağın üstünde sürüklersen kaşık girer, girdap açılır ve renk eşitlenir. Kaşık her turda cama vurur.

Şekerliğe dokununca kesme şeker havada süzülüp bardağa düşer. Dibe iner, kenarlarından yuvarlanarak erir. Erirken çevresinde şekerli suyun dalgalanması görünür ve gözeneklerinden kabarcıklar çıkar. Karıştırırsan daha çabuk erir.

Demlik zamanla demlenir. "Taze demle" sayacı sıfırlar. Çay 12–15 dakikada kıvamına gelir, 35 dakikayı geçince demi kaçar: kararır, bulanır. Ocağı kapatırsan demlenme durur. Bardaktaki çay soğudukça buhar azalır. 70 °C'nin altına inince içimlik olur. Koyu bir çay iyice soğursa bulanır, buna çay kreması denir. Limon rengi açar ve sarıya çeker. Süzgeci kaldırırsan yapraklar bardağa kaçar. İçlerinden biri dik yüzerse misafir gelecek demektir.

## Nasıl çalışır?

- **Bardak:** İç profil sekiz noktalı bir eğridir: altta şişkinlik, ortada bel, ağızda açılma. Bardak yüksekliği 96 dilime bölünür. Her dilimin hacmi o yükseklikteki yarıçaptan hesaplanır (π r² dh). Bardak dolarken yüzeyin yüksekliği bu hacim tablosundan bulunur. Bu yüzden bel kısmında yüzey daha hızlı yükselir.
- **Renk:** Her piksel için ışığın sıvıda aldığı yol, o yükseklikteki dairesel kesitte bir kiriştir: `2·√(r² − x²)`. Geçirgenlik Beer–Lambert yasasıyla bulunur: `T = e^(−k·c·d)`. Soğurma katsayıları mavide en yüksek, kırmızıda en düşüktür. Bu yüzden ince kenarlarda kehribar, kalın ortada kızıl renk görünür, bel kısmı da şişkin kısımlardan açık kalır. Kenarda kırılma ve yansıma ile koyulaşma eklenir. Sıvı ayrı bir tuvalde hesaplanır ve sahneye `multiply` ile basılır. Böylece arkadaki ışık, dibe çökmüş şeker ve kaşık çayın renginde görünür.
- **Karışım:** Her dilim kendi derişimini taşır. Dökülen sıvı üste eklenir. Akış, debisi ve düşüş yüksekliğiyle orantılı bir derinliğe dalar ve oraya kadar olan dilimleri hacim ağırlıklı ortalamaya çeker. Bu işlemde kütle korunur. Kaşığın açtığı girdap bütün sütunu eşitler ve zamanla söner. Ayrıca yavaş bir yayınım vardır.
- **Şeker:** Kesme şeker bir eğriyle uçar, suya düşünce yavaşlar ve dibe oturur. Çözünme hızı yüzeyle (m^⅔), sıcaklıkla ve girdapla orantılıdır. Eriyen şeker dipteki dilimlere geçer. Şekerli su ağır olduğu için aşağı süzülür. Şeker derişiminin değiştiği yerlerde ışık kırılır, bu da dalgalı çizgiler olarak görünür.
- **Ses:** Döküm sesi süzülmüş gürültüdür. Bandın ortası, bardakta kalan hava sütununun çeyrek dalga frekansıdır (`f = c / 4L`). Bardak doldukça hava sütunu kısalır, ses incelir. Kulakla doluluğu anlamak buradan gelir. Kaşığın şıngırtısında camın uyumsuz kısmi titreşimleri vardır, içindeki sıvı arttıkça bunlar kalınlaşır. Sıvı sütununun kendi kipi de eklenir. Sıvıdaki küçük bir hava oranı sesin hızını Wood denklemine göre çok düşürür. Şeker erirken çıkan kabarcıklar şıngırtıyı kalınlaştırır, köpük kaçtıkça ses yeniden incelir. Buna sıcak çikolata etkisi denir.
- **Isı:** Ocak çaydanlığı kaynatır, buharı demliği ısıtır. Demlenme `1 − e^(−t/6)` eğrisiyle ilerler. Bardaktaki çay Newton soğumasıyla oda sıcaklığına iner. Saat hızlandırılmıştır: demlikte bir saniye 0,6 dakikadır, bardak bir buçuk dakikada içimlik olur.
- **Kaplar:** Demlik ve çaydanlık kendi tabanlarına göre çizilir. Eğim açısı, kaptaki suyun azalmasıyla artar. Konum, eğik ağız ucu tam bardağın üstüne gelecek biçimde ters hesaplanır. Akış ağızdan çıkıp yerçekimiyle eğrilir.

## Kontroller

- **Demliğe** ya da **çaydanlığa basılı tut** (ya da `D` / `S` tuşlarını basılı tut): kalkar ve döker.
- **Bardağın üstünde sürükle:** kaşıkla karıştır. **Dokun** ya da `T`: kaşıkla tıngırdat.
- **Şekerliğe dokun** ya da `Ş`: kesme şeker at.
- `K` karıştır, `L` limon, `Y` yudumla, `N` yeni bardak.
- `1`, `2`, `3`: açık, tavşan kanı ve koyu ısmarlar.
- **Örnek:** tavşan kanı doldurur, iki şeker atar ve karıştırır.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `fizik.js` | bardak profili, dilimli sıvı sütunu, karışım, soğurma katsayıları, demlik, çaydanlık, şeker çözünmesi, Wood denklemi (DOM'a dokunmaz) |
| `ses.js` | döküm, şıngırtı, şeker, yudum sesleri (Web Audio, örnek dosya yok) |
| `app.js` | sahne, kap pozları, akış, piksel piksel sıvı rengi, kabarcık, buhar, yaprak, girdi, göstergeler |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
