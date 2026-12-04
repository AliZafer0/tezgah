# Ney Nefesi

![Ney Nefesi](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/ney-nefesi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/ney-nefesi) · [← Tezgâh](../../README.md)

> Üfle, ney çalsın; delikleri kapatıp açarak Rast'tan Gerdaniye'ye perde değiştir. Ses kayıt değil: kamışın içindeki havanın fiziksel modeli, nefesinle canlanıyor.

## Ne yapar?

Dokuz boğumlu bir ney, başparesi solda. Düğmeyi basılı tuttuğun sürece (ya da Boşluk tuşuyla) neye nefes gider. Nefes zayıfken önce bir hışırtı duyulur, sonra hava sütunu kendini toplar ve ses oturur. Basılıyken yukarı sürüklersen nefes güçlenir, aşağı sürüklersen yumuşar. Sesin rengi nefesle değişir.

Altı ön delik ve arkadaki başparmak deliği tıklanınca kapanır ya da açılır. Parmaklar alttan yukarı kalktıkça perde yükselir: Rast, Dügâh, Segâh, Çârgâh, Nevâ, Hüseynî, Eviç, Gerdaniye. Neyin içinde titreşen hava sütunu başpareden en üstteki açık deliğe kadar bir dalga olarak çizilir. Uzun, orta ve kısa boy neyler aynı perdeleri pesten tize kaydırır.

## Nasıl çalışır?

- **Örnek yok, fizik var:** Ses, Perry Cook'un STK kitaplığındaki *Flute* modelinin sade bir uyarlamasıyla üretilir. Boru bir gecikme hattıdır. Üflenen hava jeti kısa ikinci bir gecikme hattından ve doğrusal olmayan bir *jet tablosundan* (`x(x²−1)`) geçer. Borunun ucundan dönen dalga alçak geçiren bir süzgeçten geçip işareti çevrilerek yansır ve jetin önünde nefesle karışır. Döngü, borunun boyuna göre bir perdede kendini sürdürür. Nefese gürültü ve 5,2 Hz'lik hafif bir titreşim (vibrato) karışır. Yanına süzülmüş bir hışırtı eklenir: neyin kendine has nefes sesi.
- **Konuşma eşiği:** Model, belirli bir basıncın altında perdeye oturmaz, cızırtı çıkarır. Bu yüzden kullanıcının nefesi (0–1) modelin konuşma bölgesine (0,92–1,28) taşınır. Basınç yumuşakça izlendiği için her nefesin başında kısa, doğal bir oturma anı duyulur.
- **Perdeler:** Arel–Ezgi–Uzdilek'in 53 komalı oktavından: `f = boy · 2^(koma/53)`. Modelin boru boyu ölçülerek düzeltildi; perdeler ±10 sent içinde çıkar.
- **Delikler:** Borunun titreşen boyunu ağza en yakın açık delik belirler. En üstteki açık delik `j` ise perde `j + 1`; hepsi kapalıysa Rast. Gerçek neydeki yarım delikler ve üst oktav kalınlığı bu sade modelde yok.
- **AudioWorklet:** Model ses iş parçacığında çalışır (`ney-worklet.js`). Ana iş parçacığı yalnız `{f, nefes}` gönderir; tarayıcı AudioWorklet vermezse aynı model `ScriptProcessor` ile çalışır. Çıkış, üretilmiş kısa bir oda yankısından geçer.
- **Mikrofon:** Açılabilirse sesi 150 Hz alçak geçirenden geçirilir. Üflemenin rüzgâr gürültüsü bu bantta güçlüdür, neyin kendi sesi (≥196 Hz) büyük ölçüde süzülür; kalan sinyalin gücü nefes olur. Tezgâh projeleri güvenlik için opak kökenli (sandbox) bir sayfada açılır ve Chrome bu kökende mikrofon vermez. Böyle bir tarayıcıda düğme kapanır, düğmeyle üfleme kalır.
- **Adres:** Boy ve delik deseni adreste (`#boy=orta&d=1111000`): bağlantıyı açan aynı perdeyi bulur.

## Kontroller

- **Basılı tut, üfle** ya da `Boşluk`; basılıyken yukarı-aşağı sürükle: nefes gücü.
- Deliklere dokun ya da `1`–`7` (alttan yukarı; 7 arka delik). Mobilde ayrıca büyük parmak düğmeleri.
- Perdeyi doğrudan seç: düğmeler ya da `A S D F G H J K`.
- **Uzun / Orta / Kısa** boy, **Nefes gücü** kaydırıcısı, `M` mikrofon (tarayıcı izin verirse).
- Hareket azaltma tercihinde dalga titremez, durgun çizilir.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `ney-dsp.js` | perde tablosu, delik → perde eşlemesi, dalga kılavuzu ney modeli (DOM'suz, Node'da da çalışır) |
| `ney-worklet.js` | modeli ses iş parçacığında çalıştıran AudioWorklet işlemcisi |
| `app.js` | ney çizimi, delikler, nefes (düğme, klavye, mikrofon), ses zinciri ve yankı, duran dalga, adres |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
