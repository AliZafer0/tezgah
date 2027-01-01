# Bulmaca

![Bulmaca](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/bulmaca/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/bulmaca) · [← Tezgâh](../../README.md)

> Soldan sağa 4: Yağmurdan sonra görülen renkli yay (9).

## Ne yapar?

Gazetenin son sayfasındaki kare bulmacayı her seferinde yeniden kurar. 419 sözcüklük Türkçe bir sözlükten sözcükler seçilir ve birbirini kesecek biçimde kare ızgaraya yerleştirilir. Kalan kareler kara olur. Tanımlar "Soldan sağa" ve "Yukarıdan aşağıya" diye iki sütunda sıralanır.

| Boyut | Izgara | Ortalama sözcük |
|---|---|---|
| Küçük | 9×9 | 12 |
| Orta | 11×11 | 17 |
| Büyük | 13×13 | 23 |

Bir kareye dokun ve yaz. İmleç harf harf ilerler. Sözcük bitince tamamlanmamış sıradaki tanıma geçer. Tamamlanan tanımın üstü çizilir. Bulmaca çözülünce süren ve kaç harf açtırdığın yazılır.

## Denenecekler

- **Küçük harfle yaz:** `i` tuşu İ, `ı` tuşu I olur. Türkçe klavyen yoksa ızgaranın altındaki Ç Ğ I İ Ö Ş Ü düğmelerini kullan.
- **Aynı kareye iki kez dokun:** o karede kesişen iki sözcük arasında yön değişir. Klavyede bunu <kbd>Boşluk</kbd> yapar.
- **Takılınca** önce **Denetle**: yanlış harfler kırmızı çizgiyle işaretlenir. Yetmezse **Harf aç** ya da **Sözcüğü aç**. Açılan harf mavi yazılır, köşesine mavi bir üçgen konur. Bu harfler silinemez.
- **Bağlantıyı paylaş:** adres bulmacanın tohumunu, yazdığın harfleri ve süreyi taşır. Açan kişi aynı bulmacayı aynı yerden görür.

## Nasıl çalışır?

**Yerleştirme.** Tohumdan kurulan rastgele sayı üreteci (mulberry32) sözlüğü karıştırır. İlk sözcük, uzunca bir sözcük olarak ızgaranın ortasından geçen bir satıra ya da sütuna yazılır. Sonraki her turda 70 aday sözcük denenir. Her adayın her harfi, ızgarada aynı harfin bulunduğu her kareyle iki yönde çakıştırılır. Geçerli yerleşimler arasından en çok kesişeni seçilir; uzun sözcük biraz öne geçer, eşitliği küçük bir rastgele pay bozar. Üç tur boyunca yer bulunamazsa ya da sözcük hedefine (karelerin yaklaşık beşte biri) ulaşılırsa deneme biter.

Bir yerleşimin geçerli olması için dört koşul var:

1. Sözcüğün önü ve arkası boş ya da ızgaranın kenarı olmalı. Böylece sözcük uzatılmış olmaz.
2. Dolu karelerdeki harfler sözcükle aynı olmalı. Aynı yönde üst üste binen iki sözcük olmamalı.
3. Yeni yazılan her harfin iki yanı, dik doğrultuda, boş olmalı. Böylece istenmeden yeni bir sözcük oluşmaz.
4. Sözcük en az bir başka sözcüğü kesmeli. Böylece bulmaca tek parça kalır.

**En iyisini seçme.** Aynı tohumla 24 deneme yapılır. En yüksek puanlı deneme kalır; puan, dolu kare oranı ile sözcük başına kesişme sayısının toplamıdır. Boş kenar satır ve sütunları kırpılır. Başlangıç kareleri okuma sırasıyla numaralanır. Aynı tohum ve boyut her zaman aynı bulmacayı verir. 13×13'lük bir bulmaca ortalama 60 ms'de kurulur.

**Sınama.** 450 bulmacada (her boyutta 150 tohum) şunlar denetlendi:

- Izgaradaki her yatay ve dikey harf dizisi yerleştirilmiş bir sözcüktür; kendiliğinden oluşan sözcük yoktur.
- Bütün harfler tek bir parçadır.
- Hiçbir sözcük iki kez kullanılmamıştır.
- Aynı tohum aynı sonucu verir.

**Giriş.** Klavye girdisi, ızgaranın üstünde görünmez duran tek bir metin kutusundan alınır:

- Masaüstünde harfler `keydown` ile yakalanır ve Türkçe büyük harfe (`toLocaleUpperCase('tr')`) çevrilir. Şapkalı harfler düzlenir, Türk alfabesinde olmayan harfler yok sayılır.
- Telefon klavyeleri `keydown`'da harfi vermez. Orada harf, kutuya yazılan metinden okunur ve kutu hemen boşaltılır.

**Adres.** Adreste üç bilgi taşınır:

- Boyut ve tohum.
- Her harf karesi için tek bir ASCII karakter: 29 harfin her biri küçük harfle (kendin yazdın) ya da büyük harfle (açtırdın) kodlanır, boş kare `-` olur.
- Süre.

Adres, yazmayı bıraktıktan 0,4 saniye sonra ve sekme gizlenince güncellenir. Okurken her alan denetlenir:

- Boyut yalnız 9, 11 ya da 13 olabilir. Tohum en çok 12 küçük harf ya da rakamdır.
- Harf dizisinin uzunluğu ve karakterleri tutmazsa dizi bütünüyle yok sayılır.
- "Açtırıldı" işareti yalnız çözümle aynı olan harfte kalır.

## Erişilebilirlik

- Bütün işlemler klavyeyle yapılır. Oklar kareler arasında gezer; dik yöndeki ok önce yönü çevirir. <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> tanımlar arasında, <kbd>Home</kbd> / <kbd>End</kbd> sözcüğün başına ve sonuna gider. <kbd>⌫</kbd> siler, boş karede bir geri gidip siler.
- Girdi kutusunun adı her adımda güncellenir, ekran okuyucu bunu okur. Örnek: "4 soldan sağa: Tatlı, kristal besin, 5 harf. 2. harf, boş."
- Denetim sonucu ve bitiş bir canlı bölgeden duyurulur.
- Bitişteki dalga animasyonu, hareketi azaltma ayarında oynatılmaz. Zorunlu renk kipinde imleç ve etkin sözcük çerçeveyle gösterilir.
- Yazdırınca araçlar gizlenir; ızgara ve tanımlar kâğıda çıkar.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `sozluk.js` | 419 sözcük ve tanımı (3–9 harf), Türk alfabesi |
| `uretici.js` | Tohumlu üreteç, yerleşim kuralları, deneme ve puanlama, kırpma, numaralama, harf çevirme (saf işlevler) |
| `app.js` | Izgara ve tanım listeleri, seçim ve ilerleme, klavye ve dokunma, denetim, süre, adres |
| `style.css` | Kâğıt görünümü, ızgara ölçüsü, telefon düzeni, yazdırma |

Dış bağımlılık yok.

## Kaynaklar ve lisans

Sözcük seçimi ve tanımlar bu proje için yazıldı. Tanımlar TDK *Güncel Türkçe Sözlük*'ten kopyalanmadı. Kod Tezgâh'ın lisansındadır.
