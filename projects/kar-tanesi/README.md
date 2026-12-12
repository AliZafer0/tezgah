# Kar Tanesi

![Kar Tanesi](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/kar-tanesi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/kar-tanesi) · [← Tezgâh](../../README.md)

> Bir buz çekirdeği buharlı bulutta altı kollu bir taneye büyür. Sıcaklık ve nem biçimi seçer. Her tane, düştüğü yolun kaydıdır.

## Ne yapar?

Ekranın ortasında, buharla dolu bir bulutta küçücük bir buz çekirdeği var. Çekirdek çevresindeki buharı kendine çekerek büyür ve altı kollu bir tane olur. Tanenin biçimini hava belirler. Ilık ve kuru havada düz, dolgun **altıgen levhalar** büyür. Biraz daha soğuk ve nemli havada kollar öne çıkar ve **sektörlü yıldızlar** oluşur. −15 °C dolaylarında, buharın bol olduğu yerde ise kollar dal salar ve **eğrelti dendritler** çıkar: kartpostallardaki o tanıdık kar tanesi.

Soldaki diyagram, Japon fizikçi Ukichiro Nakaya'nın kar kristali diyagramından esinlenir. Yatay eksen sıcaklık, dikey eksen nemdir. Diyagrama dokunup sürükleyerek koşulu tane büyürken de değiştirebilirsin. Değişiklik o andan sonra büyüyen kısma işler, dolayısıyla tanenin içinde geçmişi okunur.

**Yolculuk** kipinde her tane bulutun içinde düşerken farklı katmanlardan geçer. Önce levha gibi başlayıp sonra dal salan, ya da dendrit olarak başlayıp ucunda levhalanan taneler çıkar. Yolu diyagramda bir çizgi olarak görürsün. Bu yüzden iki tane neredeyse hiç aynı olmaz. Ama altı kol aynı koşullardan geçtiği için birbirine benzer.

Biten her tane koleksiyona eklenir; üstüne dokununca aynı yoldan yeniden büyür. "Kar yağsın" açıkken tane bitince birkaç saniye sonra yenisi başlar.

## Nasıl çalışır?

- **Model:** Clifford Reiter'in 2005 tarihli altıgen hücresel otomatı. Her altıgen hücrede bir `s` değeri var. `s ≥ 1` olan hücre buzdur. Buz olan ya da buza komşu olan hücreler **alıcıdır**: dışarıdan her adımda `γ` kadar su buharı eklenir. Alıcı olmayan hücrelerde buhar yayılır: her hücre komşularının ortalamasına doğru `α/2` oranında yaklaşır. Bölgenin dış kenarı sabit `β` buhar yoğunluğunda tutulur, bulutun geri kalanı gibi.
- **Neden dallanır?** Bir kolun ucu çevresindeki buhara daha açıktır; daha hızlı büyür ve daha da açığa çıkar. `γ` küçükken büyüme yayılmayla sınırlıdır ve bu dengesizlik dalları doğurur. `γ` büyükken her alıcı hücre kendi başına donar ve kristal dolgun bir altıgen olarak büyür.
- **Sıcaklık ve nem:** `iklim.js` (sıcaklık, nem) çiftini model parametrelerine çevirir. Nem `β`'yı, sıcaklık ve nem birlikte "dallanma" eğilimini belirler ve bu da `γ`'yı logaritmik olarak ayarlar. Eğilim −15 °C ve −2 °C'nin çevresinde tepe yapar. Bu eşleme Nakaya diyagramından esinlenmiş bir yakıştırmadır, ölçülmüş bir fizik bağıntısı değil. −4 ile −10 °C arasında gerçekte iğne ve sütun biçimli kristaller büyür. Onlar üç boyutludur ve bu düz modelde gösterilemez; o bölgede levha büyür.
- **Ölçek:** Bölgenin yarıçapı 2,5 milimetre kabul edilir (gerçek kar taneleri 1–5 mm); bir adım yaklaşık 1,2 saniyeye karşılık gelir. İkisi de yaklaşık değerlerdir.
- **Çizim:** Her ekran pikselinin hangi altıgen hücreye düştüğü bir kez hesaplanır. Buz kalınlığı (`s − 1`) parlaklığa çevrilir, üst-sol komşulara göre kabartma ışığı ve kenarlarda parıltı eklenir. Buz, donduğu ana göre çok hafif bantlanır; dalların "kaburgaları" böyle seçilir. "Buhar" görünümü buz çevresinde buharın nasıl boşaldığını gösterir.
- **Döngü:** Model her karede zaman bütçesi içinde birkaç adım ilerler (1×, 3×, 10×). Yolculukta parametreler her 8 adımda bir tanenin büyüklüğüne göre güncellenir. Burada `γ` 0,012 ile sınırlanır: modelde her alıcı hücre buhar alır, gerçekte dalların arası buhardan yoksun kalır. Sınır olmasa sonraki bir levha evresi baştaki dalların arasını doldurur ve tane düz bir altıgene döner.

## Kontroller

- **Hava:** Yolculuk, Dendrit, Sektörlü, Levha.
- Diyagrama dokun ya da sürükle; klavyede diyagram seçiliyken oklar (sağ-sol sıcaklık, yukarı-aşağı nem, `Shift` ile dört kat).
- **Sıcaklık** ve **Nem** kaydırıcıları.
- `N` yeni tane, `Boşluk` duraklat, `H` hız, `B` buharı göster, `S` PNG kaydet, `Y` kar yağsın.
- Adres taneyi tutar: `#y=424242` (yolculuk tohumu), `#h=dendrit`, `#t=-14&n=0.9`.
- Hareket azaltma tercihinde arka planda kar yağmaz.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `kar-model.js` | altıgen ızgara, Reiter adımı, bitiş ve doluluk ölçüsü (DOM'suz, Node'da da çalışır) |
| `iklim.js` | sıcaklık ve nemden parametrelere eşleme, biçim adları, tohumlu yolculuk üretimi |
| `app.js` | piksel→hücre haritası, buz çizimi, Nakaya diyagramı, büyüme döngüsü, koleksiyon, PNG ve adres |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
