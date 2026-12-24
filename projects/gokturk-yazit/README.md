# Göktürk Yazıtı

![Göktürk Yazıtı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/gokturk-yazit/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/gokturk-yazit) · [← Tezgâh](../../README.md)

> Orhun yazısıyla yaz: Türkçe metni Göktürk harflerine çevir, taşa kazınmış gibi gölgele. Işığı imleçle tutup yazıtı eğik ışıkta oku.

## Ne yapar?

Kutuya Türkçe yazarsın; metin Göktürk (Orhun) harflerine çevrilip bir taşa kazınır. Satırlar sağdan sola okunur, sözler iki noktayla ayrılır. İmleci taşın üstünde gezdirince ışık o yandan vurur, kenara yaklaştıkça yatar. Aşınmış yazıtları epigraflar da yanlamasına tutulmuş ışıkla okur. Bir harfin üstüne gelince adı ve sesi görünür. "Harf harf" listesinde her harfin hangi Latin harf(ler)den geldiği yazar; birine gelince taşta altınla belirir. Taş granit, kireçtaşı ya da bazalt olabilir; satırlar yatay ya da yazıtlardaki gibi dikey sütun dizilir. Göktürk harfleri Unicode olarak kopyalanır, taş PNG olarak indirilir.

## Nasıl çalışır?

- **Çeviri:** Göktürk ünsüzlerinin çoğunun kalın (a, ı, o, u) ve ince (e, i, ö, ü) ünlülerle kullanılan iki ayrı harfi vardır. Her ünsüz kendi hecesinin ünlüsüne göre seçilir: ardından ünlü geliyorsa o, gelmiyorsa önündeki. "kitap"ta k ince, t kalın yazılır. K sesinin beş harfi vardır: a ile, ı ile, o/u ile, e/i ile, ö/ü ile. nt/nd, nç, ny, lt/ld ve ñ (ng) tek harfle yazılır. Yazıt usulünde a/e yalnız söz sonunda yazılır; istersen hepsini yazdırırsın. Eski Türkçede olmayan sesler en yakınına çevrilir (c → ç, f → p, v → b, h → k).
- **Harfler:** Dış hatlar Noto Sans Old Turkic yazı tipinin `glyf` tablosundan küçük bir ayrıştırıcıyla çıkarılıp SVG yolu olarak `harfler.js`'e yazıldı. Taş bu yollarla çizildiği için ziyaretçinin cihazında yazı tipi gerekmez. Unicode çıktısı için aynı yazı tipi (8 KB) sayfaya eklenir.
- **Dizgi:** Sözler satırlara açgözlü dizilir; harf boyu, metin taşın iç alanına en büyük ölçekle sığana dek ikili aramayla bulunur. Dikey kipte her satır 90° sola yatırılıp sütun olur; sütunlar sağdan sola, yukarıdan aşağı okunur.
- **Oyma:** Yazı bir maskeye çizilir. Harfin içindeki her noktanın kenara uzaklığı Felzenszwalb–Huttenlocher uzaklık dönüşümüyle bulunur ve V kesitli bir oluğa çevrilir: kenarda kısa bir basamak, ortada en dip. Aşınma kenarları gürültüyle kemirir, dibi yumuşatır, yüzeyi pürüzlendirir. Taşın kenarı da pahlanır.
- **Taş:** Katmanlı değer gürültüsü damar ve lekeleri, tohumlu benekler granitin kara, ak ve pembe tanelerini verir. Kireçtaşı sıcak ve donuk, bazalt koyu ve ince tanelidir.
- **Işık:** Yükseklik alanının eğiminden normal çıkar; Lambert, hafif parlaklık ve oluk dibinde ortam kapatması uygulanır. Her nokta için ışığa doğru birkaç adım yürünür; yol üstünde ışık ışınından yüksek bir yer varsa nokta gölgede kalır. Eğik ışıkta oluğun bir duvarı aydınlanıp öbürü gölgeye düştüğü için harfler okunur hâle gelir.
- **Adres satırı:** Metin, yazım, taş, yön, ışık ve aşınma adreste durur; bağlantıyı paylaşınca aynı yazıt açılır. Tarayıcı belleğine bir şey yazılmaz.

## Kontroller

- **Metin kutusu:** yaz; Enter yeni satır açar. Örnekler: Kül Tigin yazıtının açılışı, Bilge Kağan'ın "Üze teñri basmasar…" sözü.
- **Ünlüler / Bitişik harfler / Taş / Satırlar:** yazım ve görünüm.
- **Işık yönü, yüksekliği:** imleçle tutma kapalıyken ışık. Taşa odaklanınca oklar ışığı çevirir (Shift ile hızlı).
- **Harf harf:** harfin üstüne gel ya da Tab ile odaklan; taşta belirir. **Abece:** bütün harfler ve sesleri.

## Arka plan

Göktürk yazısı, Orhun Vadisi'ndeki 8. yüzyıl anıt taşlarından (Kül Tigin, Bilge Kağan, Tonyukuk) tanınır. 1893'te Vilhelm Thomsen tarafından çözüldü. Yazı sağdan sola yazılır, sözler iki noktayla ayrılır. Anıtlarda satırlar dikey sütunlar hâlinde kazınmıştır.

Bu çevirici yazıt dilini değil bugünkü Türkçe yazımını Orhun harflerine aktarır. Kurallar sadeleştirilmiştir; gerçek yazıtlarda yazım yerden yere değişir, örneğin ünlülerin yazılıp yazılmaması ya da hangi K harfinin seçildiği.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `cevir.js` | Latin → Orhun: hece ünlüsü, kalın/ince seçimi, bitişik harfler, Unicode metin |
| `harfler.js` | harf dış hatları (SVG yolu), Unicode adları ve sesleri |
| `tas.js` | uzaklık dönüşümü, gürültü, taş yüzeyi, oyma, gölgeli ışık |
| `app.js` | dizgi, yerleşim, panel, imleçle ışık, dışa aktarma |
| `NotoSansOldTurkic-Regular.ttf`, `OFL.txt` | Unicode çıktısı için yazı tipi ve lisansı |

## Lisans notu

Harf dış hatları ve yazı tipi Noto Sans Old Turkic'ten gelir: Copyright 2022 The Noto Project Authors, [SIL Open Font License 1.1](OFL.txt). Projenin geri kalanı Tezgâh'ın MIT lisansıyla gelir.

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
