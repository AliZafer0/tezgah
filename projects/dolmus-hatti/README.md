# Dolmuş Hattı

![Dolmuş Hattı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/dolmus-hatti/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/dolmus-hatti) · [← Tezgâh](../../README.md)

> Eşit aralıkla yola çıkan dolmuşlar bir süre sonra ikişer üçer gelir. Neden?

## Ne yapar?

On iki duraklı halka bir hatta yedi dolmuş döner. Yolcular duraklara rastgele gelir, dolmuş durunca biner, gidecekleri yerde "inecek var!" der. Sabah 07:00'de araçlar eşit aralıkla çıkar, ama bir saat sonra çoğu ikili üçlü kümeler hâlinde gider ve durakta bekleyen biri 20 dakika boyunca hiç dolmuş görmez.

Sebep basit bir geri besleme: biraz geciken dolmuşun önündeki durakta daha çok yolcu birikir. Daha çok yolcu daha uzun biniş demektir, araç daha da gecikir. Arkasındaki dolmuş ise boşalmış duraklardan hızlı geçer ve öndekine yetişir. Küçük bir sapma kendi kendini büyütür.

Ekranda üç şey görünür:

- **Halka.** Dolmuşlar, doluluk çubukları ve duraklarda bekleyen yolcular. Ortadaki şerit araçlar arası uzaklıkları gösterir: aralıklar eşitse her parça iki çentik arasını tam doldurur.
- **Zaman–uzay çizelgesi.** Her çizgi bir dolmuştur. Çizgiler birbirine yaklaşıp tek demet olursa araçlar kümelenmiştir; demetler arasındaki boşluk durakta beklenen süredir.
- **Ölçümler.** Son bir saatin ortalama aralığı, aralık değişkenliği (standart sapma ÷ ortalama), kümelenme oranı ve gerçekten ölçülen bekleme süresi.

## Bekleme formülü

Rastgele zamanda durağa gelen yolcunun ortalama beklemesi:

```
bekleme = aralık ÷ 2 × (1 + değişkenlik²)
```

Aralıklar eşitse (değişkenlik 0) bekleme aralığın yarısıdır. Kümelenmiş hatta değişkenlik 1'i geçer ve aynı sayıda araçla bekleme iki-üç katına çıkar. Bunun nedeni şudur: uzun boşluklar daha uzun sürdüğü için yolcuların çoğu tam da o boşluklarda durağa gelir. Uygulama formülün sonucunu ölçülen bekleme süresiyle yan yana gösterir.

## Denetimler

| Ne | Nasıl |
|---|---|
| Duraklat / sürdür | Düğme ya da <kbd>Boşluk</kbd> |
| Hız | 5×, 20×, 60×, 180× |
| Bir dolmuşu 1 dk geciktir | Düğme ya da <kbd>G</kbd> (seçili araç yoksa rastgele biri) |
| Araç seç | Halkada dolmuşa tıkla: çizelgede izi vurgulanır |
| Önlem | Önlem yok · Aralık tut · Dolmadan kalkmaz |
| Hat | Araç sayısı, yolcu yoğunluğu, biniş süresi, trafik dalgalanması, sollama, durak dışı iniş |

Önlemler:

- **Aralık tut.** Garaj, Lise ve Üniversite duraklarında dolmuş, öndeki araçla arası hedef aralığın %85'ine açılana dek bekler (en çok 2 dakika). Yola baştan bu önlemle çıkan hatta değişkenlik yaklaşık 0,5'te kalır. Kümeler oluştuktan sonra açılırsa iki dakikalık bekleme onları ancak yavaş yavaş dağıtır; "Eşit aralıkla diz" ile yeniden başlatmak daha hızlıdır.
- **Dolmadan kalkmaz.** Garajda 14 koltuk dolana dek beklenir (en çok 4 dakika). Bu kural kümelenmeyi azaltmaz: garajdan çıkış aralıkları yolcu gelişine bağlanır ve yine dalgalanır.

## Nasıl çalışır?

- **Hat.** 12 km'lik halka, 12 durak, her durağın kendi yolcu ağırlığı. Dolmuşlar 14 kişiliktir ve trafikte yaklaşık 30 km/sa gider. Hız birkaç saniyede bir ±%15 dalgalanır.
- **Yolcu.** Her durağa Poisson süreciyle gelir, gideceği yer rastgele seçilir. Durakta kapı payı 7 s, binen başına 3,5 s, inen başına 1,5 s.
- **Adım.** Simülasyon yarım saniyelik sabit adımlarla ilerler. Üç saatlik bir gün tarayıcıda yaklaşık 0,1 saniyede hesaplanır.
- **Ölçüm.** Aralıklar her durakta dolmuşun kalkış anında kaydedilir. Bekleme, son bir saatte binen yolcuların gerçek beklemelerinin ortalamasıdır.
- **Tasarruf.** Ekran saniyede en çok 30 kez çizilir, sekme gizlenince ya da duraklatınca döngü durur. Hareketi azalt tercihi açıksa simülasyon duraklatılmış başlar.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `hat.js` | Simülasyon: duraklar, yolcu gelişi, biniş, trafik, önlemler, ölçümler (DOM yok) |
| `cizim.js` | Halka, aralık şeridi ve zaman–uzay çizelgesi |
| `app.js` | Denetimler, döngü, ölçüm ve durum metinleri |

Tarayıcıda `globalThis.dolmus` üzerinden simülasyon ileri sarılabilir (`dolmus.ilerle(saniye)`).
