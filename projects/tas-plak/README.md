# Taş Plak

![Taş Plak](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/tas-plak/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/tas-plak) · [← Tezgâh](../../README.md)

> Kollu gramofonda taş plak: elle çevir, yavaşlat, geri sar. Zemberek boşaldıkça devir ve perde düşer; cızırtı ve iğne sesi tarayıcıda üretilir.

## Ne yapar?

Üstten görülen bir kollu gramofon. İğneyi indirince 78 devirlik bir taş plak çalmaya başlar: telli bir çalgı, bas ve bendirle çalınan kısa bir hicaz havası. Plağı parmakla tutup çevirebilirsin. Yavaş çevirirsen ses kalınlaşır, geri çevirirsen kayıt tersine çalar, bırakınca motor plağı yeniden hızına çıkarır. Kurma kolu zembereği kurar; zemberek boşaldıkça devir ve perde düşer. Fren plağı durdurur, regülatörle devri 70–86 arasında ayarlarsın.

## Nasıl çalışır?

- **Kayıt tarayıcıda sentezlenir:** Ezgi bu proje için bestelendi (hicaz dizisi, düyek usulü). Telli ses Karplus–Strong yöntemiyle üretilir: kısa bir gürültü patlaması bir gecikme hattında ortalanarak söner, uzun notalarda mızrap tekrarlanır. Bendir alçak bir sinüs ve gürültüden oluşur. Bütün kayıt açılışta bir kez, 32 kHz tek kanal olarak üretilir.
- **Plağın hızı sesi yönetir:** Plağın konumu ve hızı bu projenin kendi modelinde tutulur. Ses kaynağı bu hıza göre `playbackRate` ile hızlanır, yavaşlar. Yön değişince kaydın ters çevrilmiş kopyası aynı noktadan başlatılır. Model ile ses arasındaki kayma 90 ms'yi aşarsa kaynak yeniden konumlanır.
- **Gramofon rengi:** Ses dar bir banttan geçer (220 Hz – 3,6 kHz, 1,4 kHz'de tepe) ve hafifçe doyar; akustik boru sesine benzer.
- **Cızırtı:** Sürekli hışırtı, seyrek çıtırtılar ve her devirde aynı yerde tekrarlayan bir çizik. Gürültünün hızı ve şiddeti plağın hızına bağlıdır; plak durunca susar.
- **Zemberek ve regülatör:** Motor, zemberek dörtte birin üstündeyken devri regülatörde tutar; altında devir zembereğin gücüyle orantılı düşer. Plak elle bırakılınca ağır bir tabla gibi yavaş yavaş hızına döner.
- **Çizim:** Plak dokusu (oluklar, etiket) bir kez çizilip döndürülür. Işık yansıması dönmez, yerinde kalır. Çalar kol, iğnenin plak merkezine uzaklığını kosinüs teoremiyle bulur; iğne kayıt ilerledikçe içe doğru yürür.
- **Adres:** Regülatör ve zemberek durumu adreste taşınır (`#78.85`).

## Kontroller

- **İğneyi indir / kaldır**, **Başa al**.
- **Kur** ve **Fren** (basılı tut).
- **Plağı sürükle:** elle çevir, ileri ya da geri.
- **Regülatör** (70–86 devir), **Regülatör ve motor açık**.
- Klavye: boşluk iğne, ← → plağı it, `K` kur, `F` fren.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `audio.js` | kaydın sentezi (telli ses, bas, bendir), cızırtı, iğne ve zemberek sesleri, plak hızına bağlı oynatıcı |
| `app.js` | plağın hareketi (motor, zemberek, fren, el), gramofonun çizimi, denetimler |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
