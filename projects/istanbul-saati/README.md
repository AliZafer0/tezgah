# İstanbul Saati

![İstanbul Saati](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/istanbul-saati/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/istanbul-saati) · [← Tezgâh](../../README.md)

> Şu anki saate göre İstanbul silüeti: gökyüzü rengi, güneşin ve ayın gerçek konumu, ay evresi, dönen yıldızlar, saatine göre yanan pencereler ve sefer saatinde geçen vapurlar. Saati kaydır, günleri hızlandır.

## Ne yapar?

Sayfayı açtığın anın İstanbul'unu çizer. Öğlen gök mavidir, güneş güneyde yüksektedir ve kubbeler taş rengindedir. Gün batımında güneşin battığı yan kızarır, silüet koyulaşır. Mavi saatte şerefelerin kandilleri ve evlerin pencereleri tek tek yanmaya başlar. Gece yıldızlar doğudan yükselip batıya iner. Ay, o geceki evresiyle doğru yerdedir ve aydınlık kenarı güneşe bakar. Boğaz kıyıyı dalgalı bir ayna gibi yansıtır, güneşin ya da ayın ışık yolu suda titrer. Sabah yediden gece yarısına kadar vapurlar karşıya geçer, gündüz martılar uçar. Ramazan gecelerinde ortadaki caminin minareleri arasında mahya yanar.

Saati elle kaydırabilir, başka bir gün seçebilir ya da zamanı saniyede bir saate kadar hızlandırıp bir günün geçişini izleyebilirsin.

## Nasıl çalışır?

- **Güneş:** Astronomical Almanac'ın düşük duyarlıklı formülleri (ortalama boylam, ortalama anomali, iki terimli merkez denklemi). Ekliptik boylamından sağ açıklık ve dik açıklığa, yerel yıldız zamanıyla saat açısına, oradan Sultanahmet'in enleminde yükseklik ve azimuta geçilir. Hata derecenin yüzde biri civarında; gün doğumu ve batımı dakikasına kadar tutar (5 Aralık 2026: 08:13 · 17:35).
- **Ay:** Meeus'un kısaltılmış terimleri: boylamda altı, enlemde dört periyodik terim (evekşın, varyasyon, yıllık denklem…). Yatay paralaks (~57′) yükseklikten düşülür. Aydınlık oran, ayla güneş arasındaki açıdan `(1 − cos ψ) / 2` ile bulunur.
- **Ay evresi çizimi:** Ay diski, ekrandaki güneş yönüne döndürülür. Aydınlık yarım dairenin karşısına yarıçapı `r·|1 − 2k|` olan bir elips eklenir: `k < 0,5` ise hilal, değilse şişkin ay.
- **Gök rengi:** Güneş yüksekliğine göre dokuz durakta tepe ve ufuk rengi arasında geçiş yapılır. Duraklar alacakaranlık evrelerine göre seçildi: −18° astronomik, −12° denizci, −6° sivil. Güneş alçaktayken onun azimutunda ufka sıcak bir hale eklenir.
- **Yıldızlar:** Tohumlu 520 yıldız sağ açıklık ve dik açıklıkla tutulur ve her karede yerel yıldız zamanıyla ufka çevrilir. Böylece gök gerçekten döner. Ufka yakın yıldızlar sise karışır, ay ışığı sönükleri bastırır.
- **Pencereler:** İstanbul akşamına göre saatlik bir yanık pencere oranı var (gece yarısından sonra düşer, 20–22 arası en kalabalık). Her pencerenin sabit bir eşiği ve ±40 dakikalık kayması var; ışıklar bu yüzden hep birden değil, tek tek yanıp söner.
- **Silüet:** Tepe, camiler (orta kubbe, yarım kubbeler, şerefeli minareler), kule ve evler tohumlu rastgeleyle `Path2D` olarak bir kez üretilir. Her karede yalnız renkleri değişir. Uzaktaki katman ufkun rengine daha çok karışır (hava perspektifi).
- **Yansıma:** Kıyının üstündeki görüntü tuvalden ikişer piksellik şeritler halinde ters sırayla kopyalanır. Her şerit dalgayla yana kayar.
- **Saat:** Türkiye 2016'dan beri yıl boyu UTC+3. Zaman damgası tektir, bütün hesaplar ondan türer. Adres seçili anı ve hızı taşır (`#t=2026-12-05T18:30&h=600`). Adres boşsa sayfa şu anı gösterir.

Ramazan tarihleri yaklaşıktır, Diyanet takvimiyle bir gün oynayabilir. Silüet belirli bir manzaranın kopyası değil, tarihî yarımadanın havasını veren bir kurgudur.

## Kontroller

- **Saat** kaydırıcısı ve **Gün** seçici; tuvalde yatay sürükleme saati kaydırır (ekran genişliği 12 saat).
- **Gerçek**, **1 dk/sn**, **10 dk/sn**, **1 sa/sn** (`1`–`4`).
- **Şimdi** (`N`), **Duraklat** (`Boşluk`), **PNG indir** (`S`).
- `←` `→` 10 dakika, `Shift` ile 1 saat; `↑` `↓` bir gün.
- Hareket azaltma tercihinde su durgundur ve sahne yalnız zaman değişince yeniden çizilir.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `gok.js` | güneş, ay, evre, gün doğumu/batımı, yıldızlar, gök renkleri, pencere oranı, vapur seferleri, Ramazan, adres (DOM'suz) |
| `sehir.js` | tepe, camiler, kule, evler, pencereler ve mahya yeri; ekran boyutundan bir kez üretilir |
| `app.js` | çizim döngüsü, ay evresi, yansıma, ışık yolu, vapurlar, martılar, panel ve klavye |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
