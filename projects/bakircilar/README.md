# Bakırcılar Çarşısı

![Bakırcılar Çarşısı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/bakircilar/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/bakircilar) · [← Tezgâh](../../README.md)

> Bakır tepsiyi döv: her çekiç darbesi yüzeyde iz bırakır, tepsi biçimine göre farklı çınlar. Ses kayıt değil, modal sentez.

## Ne yapar?

Tezgâhta izsiz bir bakır kap var: yassı bir **sini**, derin bir **lenger** ya da uzunlamasına bir **oval tepsi**. Kaba dokununca çekiç iner, kap çınlar ve vurduğun yerde bir iz kalır. Basılı tutup sürüklersen çekiç yol boyunca iner, ustaların "dövme" dediği gibi.

Her iz kabın sesini biraz değiştirir. Aynı bölgeye vurdukça orada titreşen kipler tizleşir. Kusursuz yuvarlak bir kapta birbirinin eşi olan kipler ayrılır ve kap dalgalanarak çınlar; buna vuruş denir. Kabı her yerinden eşit döversen simetri korunur ve vuruş azalır. Bir yanını çok döversen belirginleşir. Her kap kendi izleriyle kendi sesini bulur.

Üç alet var. **Tokmak** ahşaptır: yumuşak, tok bir ses çıkarır ve iz bırakmaz. **Çekiç** yuvarlak başlıdır, düzeltme izi bırakır. **Murç** sivri uçludur: parlak çınlar, küçük ama derin bir iz açar. Çınlarken kabın üstünde titreşim deseni parlar: en çok titreşen yerler aydınlanır, düğüm çizgileri karanlıkta kalır. Altta, kabın kipleri genlikleriyle birlikte görünür.

"Usta dövsün" kabı ortadan kenara halka halka, iki hızlı bir soluk vuruşla döver. "Çarşı sesi" uzaktaki tezgâhları da çalıştırır: her birinin kendi kabı ve temposu var.

## Nasıl çalışır?

- **Kipler:** Kap birim diskte düşünülür. Sini ve oval tepsi serbest kenarlı ince bir levhadır. Kip biçimi `J_m(λr)·cos(mθ)`, frekans oranları serbest kenarlı dairesel levhanınkilerdir (Leissa). Lenger çan gibi ağzından titreşir. Kip biçimi `r^1.6·cos(mθ)`, frekansı Rayleigh'in halka formülüyle `m(m²−1)/√(m²+1)` orantılıdır; şarkı söyleyen kâselerin 1 : 2,7 : 5,4 oranları buradan gelir.
- **Kip çiftleri:** `m > 0` olan her kip iki üyelidir: `cos(mθ)` ve `sin(mθ)`. Kusursuz yuvarlak bir kapta ikisi aynı frekanstadır. Dökümden kalan binde birkaçlık kusur yüzünden baştan çok az ayrıktırlar. Ovalde uzun eksen boyunca titreşen üye daha pestir; çiftler iki ayrı nota gibi duyulur.
- **İz ve sertleşme:** Her iz, kipin o noktadaki biçim değerinin karesi oranında frekansını yükseltir: dövülen bakır sertleşir. Çiftin iki üyesi aynı izden farklı etkilenir (biri orada karında, öteki düğümde olabilir). Frekansları ayrılır ve kulak bunu vuruş olarak duyar. Kayma doyar; bir kip izlerle en çok %10 tizleşir.
- **Uyarım:** Darbenin her kipi ne kadar uyardığını vurulan noktadaki kip biçimi belirler. Düğüm çizgisine vurulan kip susar. Aletin değme süresi bir alçak geçiren gibi davranır: tokmak uzun değer, yüksek kipleri bastırır; murç kısa değer, parlak çınlar.
- **Sentez:** Her kip, sönümlü bir sinüstür ve ikinci derece özyinelemeli bir salınıcıyla üretilir (`y[n] = 2r·cos ω·y[n−1] − r²·y[n−2]`). Yüksek kipler daha çabuk söner. Başa aletin sertliğine göre süzülmüş kısa bir tıkırtı eklenir. Bir darbenin sesi birkaç milisaniyede bir kez hesaplanır ve çalınır. Ses, taş kemerli bir çarşının kısa ve koyu yankısından geçer.
- **Titreşim deseni:** Kip biçimleri bir kez ızgaraya dökülür. Her karede çizilen, genliklerin karesiyle ağırlıklı toplamdır, yani titreşim enerjisi. Bir çiftin iki üyesi aynı anda çınlıyorsa toplamda `2·a·b·ψc·ψs·cos(Δω·t)` terimi de vardır. Desen vuruş hızında döner ya da nefes alır: duyduğun dalgalanmayı kabın üstünde de görürsün.
- **Çarşı:** Uzak tezgâhların her biri başka boyda bir kap döver. Sesleri açılışta birkaç çeşit olarak bir kez üretilir, boğuk bir süzgeçten ve daha çok yankıdan geçer.

## Kontroller

- Kaba dokun ya da tıkla: vur. Basılı tutup sürükle: yol boyunca döv.
- `1` tokmak, `2` çekiç, `3` murç. **Darbe gücü** kaydırıcısı.
- `U` usta dövsün, `Boşluk` (ya da sağ tık, iki parmak) avuçla sustur, `Ç` çarşı sesi, `N` yeni kap.
- Klavyeyle: oklar hedefi taşır (`Shift` ile ince), `Enter` vurur.
- Adres biçimi ve aleti tutar: `#b=lenger&a=murc`.
- Hareket azaltma tercihinde dalga halkaları çizilmez, desen vuruşla dönmez.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `bakir-dsp.js` | Bessel işlevi, biçimler ve kip listeleri, iz ve sertleşme, darbe, vuruşlar, modal sentez (DOM'suz, Node'da da çalışır) |
| `app.js` | bakır yüzey ve iz çizimi, titreşim deseni, kip şeridi, ses zinciri ve yankı, usta ve çarşı, klavye ve işaretçi |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
