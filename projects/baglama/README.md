# Bağlama

![Bağlama](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/baglama/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/baglama) · [← Tezgâh](../../README.md)

> Saz sapında perdeye bas, teli tezeneyle çek. Bir oktavda on yedi perde.

## Ne yapar?

Bağlamanın sapı gitarınkine benzemez. Gitarda bir oktav 12 eşit perdeye bölünür. Bağlamada ise aynı oktavda 17 perde vardır ve aralarındaki uzaklık eşit değildir. Sazcıların "yarım perde" dediği ara sesler, Uşşak'ın Si½♭'si ya da Hicaz'ın Do½#'si, ancak bu perdelerle çalınabilir.

Sayfada uzun saplı bir bağlama var. Perdeleri gerçek oranlarıyla yerleştirildi. Ne yapabilirsin:

- **Perdeye bas, teli çek.** Sapta bir yere dokununca o teldeki perdeye basılır ve tel çalınır. Basılı perde parmak işaretiyle kalır.
- **Kaydır.** Parmağını sapta kaydırırsan tel yeniden çekilmez, ses yeni perdeye geçer (çekiç ve çekme).
- **Tezene vur.** Gövdede parmağını tellerin üstünden geçir. Geçtiğin her tel basılı perdesiyle çalar, hızlı vuruş daha güçlü çıkar.
- **Boş tel çal.** Sapın başındaki burgu kutusuna dokun.
- **Dizi seç.** Hicaz, Uşşak, Hüseynî, Karcığar, Kürdî ya da Bûselik'i seçince dizinin sesleri üç telin hepsinde işaretlenir. Karar sesi La kırmızıdır. "Diziyi çal" alt telde diziyi çıkıp iner.
- **12 eşit perde.** Gitarın perdelerini kesik çizgiyle sapın üstüne koyar. Bağlamanın hangi perdelerinin bu çizgilerin arasına düştüğü görünür.
- **Ayarlar.** Tını süresi, parlaklık, tezenenin vurduğu yer (köprü dibinden sapa yakına) ve oda yankısı değiştirilebilir.

Her çalışta alttaki satır teli, perdeyi, sesin adını, boş tele göre sent ve koma değerini, frekansı ve en yakın eşit perdeden farkı gösterir.

Klavye de kullanılabilir. Önce saza odaklan:

| Tuş | İş |
| --- | --- |
| ← → | perde seç |
| ↑ ↓ | tel seç |
| Boşluk ya da Enter | çal (Shift ile: teli çekmeden geç) |
| T | tezene vur (Shift ile: yukarı vuruş) |
| Escape | sustur, perdeleri bırak |

## Nasıl çalışır?

### Perde düzeni ([`perde.js`](perde.js))

Türk müziği oktavı 53 komaya böler. Bir koma yaklaşık 22,64 sent eder. Bağlamada her tam ses (9 koma) üç noktadan perdelenir:

- 4 koma: bakiye, Si♭ gibi;
- 8 koma: yarım bemol, Si½♭ gibi;
- 9 koma: tam ses, Si gibi.

Yarım sesler (Si–Do, Mi–Fa) bölünmez. Böylece La'dan La'ya şu 17 perde çıkar:

```text
koma: 4  8  9  13 17 18 22 26 30 31 35 39 40 44 48 49 53
sent: 91 181 204 294 385 408 498 589 679 702 792 883 906 996 1087 1109 1200
```

Perdenin eşikten uzaklığı `L · (1 − 2^(−sent/1200))` ile bulunur; tel boyu yarıya inince ses bir oktav incelir. Uzun sapta 24 perde var, ikinci oktavda Re'ye kadar.

Sazın düzeni bağlama düzenidir (kara düzen): alt tel La, orta tel Sol, üst tel Re. Her tel çifttir. Üst telin yanında bir oktav pes bir bam teli de vardır. Alt telin La'sı 220 Hz'e akort edildi. Gerçekte her sazcı sazını kendi sesine göre akort eder.

Dizilerin sesleri La'dan koma olarak yazıldı. Her teldeki işaretler sesin koma sınıfından (mod 53) bulunur. Böylece aynı Si½♭ orta ve üst telde de bulunur.

### Ses: Karplus–Strong ([`ks.js`](ks.js))

Tel, bir periyot uzunluğunda bir gecikme hattıyla temsil edilir:

1. Hattın içine bir periyotluk gürültü konur. Bu tezenenin vuruşudur.
2. Her turda gürültü bir kayıp süzgecinden geçer: `(1 − s)·x[n] + s·x[n−1]`. Yüksek harmonikler daha çabuk söner, ses tel gibi parlak başlar ve yumuşayarak biter. `s` parlaklık ayarıdır.
3. Frekansın tam sayı olmayan gecikme payı birinci dereceden bir tüm-geçiren süzgeçle verilir. Toplam gecikme `N + s + d = örnekleme hızı / f` olur. Ölçülen perdeler hedeften 1 sentten az sapar.
4. Tur başına kazanç `10^(−3 / (T60 · f))` olur. Böylece ses, seçilen tını süresinde 60 dB söner. Pes teller daha uzun çınlar.
5. Tezenenin vurduğu yer, uyarımı `e[n] − e[n − βN]` tarağından geçirir. Köprünün dibinde vurulan tel ince ve parlak çıkar, ortaya doğru yuvarlaklaşır.
6. Vuruş gücü uyarımı süzer. Yumuşak vuruş daha karanlık çıkar.

Bağlamanın her teli çift olduğundan iki tel 1,6 sent ayrık akort edilip karıştırılır; bu hafif bir koro etkisi verir. Üst telde ikinci tel bir oktav pes bamdır.

Ses önceden üretilir (4 saniyelik bir çift tel birkaç milisaniye sürer) ve bir `AudioBufferSource` ile çalınır. Aynı telde yeni bir ses başlayınca eskisi 10 ms içinde söner, tıpkı yeniden çekilen ya da perdesi değişen tel gibi. Kaydırarak perde değiştirince uyarım yumuşak ve karanlık olur, giriş 6 ms'de açılır; bu, teli yeniden çekmeden basılan perdenin sesine benzer. Gövdenin tınısı iki tepe süzgeciyle (190 ve 440 Hz) verilir. Oda yankısı, üstel sönen gürültüden yapılmış kısa bir evrişimdir.

### Çizim

Sap, gövde, perdeler ve yazılar bir kez önbellek tuvaline çizilir. Her karede yalnız teller, parmaklar ve dizi işaretleri yeniden çizilir. Teller yalnız titreşirken çizilir; ses sönünce animasyon durur. Hareketi azaltma tercihi açıksa teller titremez.

Ekran dar ve uzunsa sap dikey çizilir. Bütün geometri sap koordinatlarında (boyuna `u`, enine `v`) tutulur, ekrana tek bir dönüşümle geçer.

## Bilinen sınırlar

- Perdeler 53 koma ızgarasına oturtuldu. Gerçek sazlarda perdeler elle bağlanır ve sazdan saza birkaç sent oynar.
- Yalnız bağlama düzeni var. Bozuk düzen, misket düzeni gibi öteki düzenler eklenmedi.
- Sentez tek boyutlu bir teldir. Gövdenin tel sesini beslemesi ve telin öteki tellerle titreşmesi (sempatik titreşim) yaklaşık olarak bile modellenmedi.
