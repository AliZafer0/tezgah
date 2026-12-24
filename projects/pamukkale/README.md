# Pamukkale

![Pamukkale](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/pamukkale/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/pamukkale) · [← Tezgâh](../../README.md)

> Akan kireçli su travertenleri biriktirir: havuzlar zamanla basamak basamak büyür.

## Ne yapar?

Yamacın tepesindeki kaynaklardan kireçli sıcak su çıkar ve aşağı akar. Su hızlandığı yerde kalsit bırakır. En hızlı aktığı yer, taşarken inceldiği kenarlardır; bu yüzden kenarlar yükselip set olur, setin ardında su durulup havuz kalır. Birkaç yüz yılda tepe beyazlar, birkaç bin yılda yamaç turkuaz havuz basamaklarıyla kaplanır.

Tepeye tıklayıp yeni kaynak açarsın; kaynağa yeniden tıklarsan kapanır. "Set ör" ile suyun yolunu kesersin, "Kanal kaz" ile yeni yol açarsın. Su da kireç de yeni yolu izler. Yamaca etekten, yandan ya da üstten bakabilirsin. Günün saati güneşin yerini değiştirir.

## Nasıl çalışır?

- **Su:** Yamaç 160×150 hücrelik bir yükseklik ızgarasıdır. Su "sanal boru" yöntemiyle akar (Mei, Decaudin ve Hu, 2007). Her hücre dört komşusuna bir akı tutar. Akı, su yüzeyleri arasındaki farkla hızlanır ve hafifçe söner; hücrede olandan fazla su gidemez. Kenarlar açıktır, su yamaçtan dışarı akabilir.
- **Kireç:** Suda çözünmüş kireç, giden suyla aynı oranda komşuya taşınır. Kaynak suyu doygundur.
- **Çökelme:** Su hızlandıkça CO₂ kaçar ve kalsit çöker. Çökelme kireç derişimiyle ve hızın karesiyle orantılıdır. Kenarda incelip hızlanan su çok, havuzdaki durgun su az bırakır. Bu olumlu geri besleme setleri kendiliğinden doğurur. Derin havuzda asılı kalsit dibe çöker; havuz zamanla sığlaşır, derinlik bir yerde dengelenir. Sığ su yavaşça buharlaşır.
- **Renk:** Taze traverten kar beyazıdır, yüzlerce yılda kreme döner. Altta binlerce yıllık eski, kirli traverten vardır. Havuzlar sığda açık camgöbeği, derinde koyu turkuazdır. Hızlı akan ince suda köpük görünür.
- **Görünüm:** Yamaç, etekten bakan bir "voksel uzayı" çizimiyle görünür. Her ekran sütunu için bir ışın araziyi geriye doğru tarar; yükseklik de renk de çift doğrusal örneklenir. Işın birden yükselen bir sete çarparsa aradaki pikseller setin dik yüzüdür. O pikseller suyun değil, gölgedeki traverten rengini alır; havuzların önündeki beyaz duvarlar böyle oluşur. Izgaranın dışı, yamacın kenarından ovaya inen tarlalar olarak çizilir ve uzak yerler pusa karışır.
- **Yük:** Simülasyon her karede yalnız belli bir süre çalışır ("Zaman hızı"). Çizim en çok saniyede 30 kez yapılır, çözünürlüğü de ekrandan bağımsızdır. "1000 yıl ileri" sayfayı dondurmadan kareler arasına bölünür.
- **Adres satırı:** Arazi tohumu, kaynaklar, ayarlar ve bakış adreste durur. Bağlantıyı paylaşınca aynı yamaçta aynı kaynaklarla baştan başlar. Tarayıcı belleğine bir şey yazılmaz.

Ölçek temsilidir. Gerçek Pamukkale travertenleri yüz binlerce yılda oluştu.

## Kontroller

- **Tıkla:** kaynak aç ya da kapat (en çok 12). **Set ör / Kanal kaz:** sürükleyerek yamacı yükselt ya da oy.
- **Bakış:** etekten, yandan, üstten. Etekten ve yandan bakışta, sahne odaktayken ← → kamerayı çevirir.
- **Kaynak debisi, kireç doygunluğu:** su ve kireç miktarı. Doygunluk düşükse beyazlama yavaşlar.
- **Zaman hızı:** her karede ne kadar simülasyon yapılacağı. **Günün saati:** güneşin yolu.
- **Klavye:** Boşluk duraklatır, B bakışı değiştirir.
- **PNG indir:** ekrandaki bakışı yüksek çözünürlükte kaydeder.

## Arka plan

Pamukkale'de Denizli'nin kuzeyindeki yamaçtan 35 °C dolayında kireçli su çıkar. Yeraltında basınç altında çözünen kalsiyum bikarbonat, su yüzeye çıkıp akarken CO₂ kaybedince kalsit olarak çöker. Böylece beyaz traverten setleri ve aralarında havuzlar oluşur. Antik Hierapolis kenti bu yamacın hemen üstündedir. Son yüzyılda otellerin suyu çekmesi havuzları kurutmuştu. Bugün su, havuzlara sırayla verilir.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `sim.js` | arazi, sanal boru akışı, kireç taşınımı, çökelme, kaynak ve kazı |
| `ciz.js` | renk haritası, etekten voksel uzayı çizimi, ekrandan hücreye ışın |
| `app.js` | döngü ve süre bütçesi, bakışlar, araçlar, panel, adres, PNG |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
