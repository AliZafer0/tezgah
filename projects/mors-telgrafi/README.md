# Mors Telgrafı

![Mors Telgrafı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/mors-telgrafi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/mors-telgrafi) · [← Tezgâh](../../README.md)

> Telgraf maniplesiyle Türkçe mors: vur, harfler kâğıt şeride basılsın; yazdığını mors olarak dinle.

## Ne yapar?

Ceviz masada pirinç bir maniple, yanında bir makara kâğıt şerit. Masaya basılı tutunca (ya da boşluk tuşuna basınca) maniple iner, ton çalar, kontak kıvılcımlanır ve mürekkep tekerleği şeride bir çizgi düşer. Kısa vuruş nokta, uzun vuruş çizgi olur. Sessizlik harfin bittiğini söyler ve harf şeridin altına basılır. Sekiz nokta son sözü siler. Okunan metin panelde birikir; kopyalanabilir.

Tersine de çalışır: kutuya bir şey yaz, **Dinle**'ye bas. Metin mors olarak çalınır; maniple kendi kendine iner kalkar ve şerit aynı çözücüden geçip harfleri yeniden basar.

## Nasıl çalışır?

- **Alfabe:** ITU morsu ile Türkçe harfler: Ç `-.-..`, Ğ `--.-.`, I `..`, İ `.-..-`, Ö `---.`, Ş `.--..`, Ü `..--`. Rakamlar ve yaygın noktalama da var. Büyük harfe çevirme `tr` yerel ayarıyla yapılır; böylece `i` İ'ye, `ı` I'ya gider.
- **Zaman:** Bir birim `1200 / hız` milisaniyedir (PARIS ölçüsüyle dakikada söz). Nokta 1, çizgi 3, öğe arası 1, harf arası 3, söz arası 7 birim.
- **Vuruşu sınıflama:** Basış süreleri iki küme olarak izlenir: nokta ve çizgi. Bir vuruş, iki küme ortalamasının geometrik ortasından uzunsa çizgidir. "Hızıma uy" açıkken her vuruş kendi kümesini yavaşça kendine çeker; öteki küme 1:3 oranına doğru yönlendirilir. Böylece ayardan hızlı ya da yavaş vuran el, birkaç vuruşta tanınır. 12 ms'den kısa basışlar kontak sıçraması sayılıp atılır.
- **Harf ve söz sonu:** Sessizlik 2 birimi geçince harf, 5 birimi geçince söz biter. Bu eşikler 1/3 ve 3/7 aralıklarının ortasıdır. Denetim yalnız karede değil, her yeni basıştan hemen önce de yapılır; yavaş bir kare harfleri birbirine katamaz.
- **Ses:** Sürekli çalan bir sinüs osilatörünün kazancı 4 ms'lik yumuşak geçişlerle açılıp kapanır; tık sesi olmaz. Ayrıca kısa, süzülmüş bir gürültü patlaması manipleyi duyurur: inişte tiz, kalkışta daha pes.
- **Dinle:** Metin zaman çizelgesine çevrilir; ton ve tıkırtılar Web Audio saatine önceden yazılır. Görüntü aynı çizelgeyi `performance.now()` ile izler ve manipleyi o anlarda indirip kaldırır.
- **Şerit:** Şerit yalnız iş varken akar. Şerit zamanı, gerçek zamandan boşta geçen süre çıkarılarak bulunur; böylece izlerin uzunluğu kare hızından bağımsızdır.

## Kontroller

- **Masaya basılı tut** ya da **boşluk**: maniple. Masa odaktayken **Enter** da olur.
- **Yaz, mors olarak dinle**, **Dinle** / **Durdur** (`Esc`).
- **Hız** (5–30 söz/dk), **Ton** (400–1000 Hz), **Hızıma uy**.
- **Türkçe mors alfabesi** tablosu panelde açılır.
- Ayarlar adreste taşınır (`#12.640.1`).

Not: Hız bir anda yarıya inerse ilk birkaç nokta çizgi sayılabilir. Böyle bir durumda "Hızıma uy"u kapatıp hızı sürgüden ayarlamak işe yarar.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `morse.js` | Türkçe mors alfabesi, metni zaman çizelgesine çevirme, iki kümeli vuruş çözücü (DOM'suz) |
| `app.js` | ses, şerit ve maniple çizimi, çalma, girdi, panel |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
