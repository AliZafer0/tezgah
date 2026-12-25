# Sedef Kakma

![Sedef Kakma](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/sedef-kakma/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/sedef-kakma) · [← Tezgâh](../../README.md)

> Rengi boyadan değil, yarım mikronluk katmanlardan.

## Ne yapar?

Ceviz bir panoya sedef kakılmış. Sedefin rengi boya değildir: kabuğun iç yüzü, yarım mikron kalınlığındaki aragonit tabletlerinin ince zarlarla üst üste dizilmesinden oluşur. Her sınırda yansıyan ışık dalgaları bazı renklerde güçlenir, bazılarında söner. Bakış açısı değişince ışığın katmanlar içinde aldığı yol da değişir, renk kayar.

- **Panoyu eğ:** Sürükle (ya da ok tuşları). Telefonda **Telefonu eğ** cihazın eğimini kullanır.
- **Lambayı taşı:** Shift ile sürükle, **Lambayı taşı** düğmesini aç ya da Shift ile ok tuşlarını kullan.
- **Desen:** sekiz köşeli yıldız, altıgen petek, balık sırtı. Kakmacı her parçayı kabuğun başka yerinden keser. Parçaların her birinin kendi eğimi ve tablet kalınlığı vardır, bu yüzden pano eğildikçe teker teker parlarlar.
- **Sedef:** İnci sedefi daha beyaz ve pastel parlar. Deniz kulağının tabletleri daha ince ve daha düzensizdir, bu yüzden daha renkli parlar.
- **Tayf:** İmlecin altındaki parçanın 400–700 nm arasındaki yansıma tayfı, o anki geliş açısıyla canlı çizilir. Panoyu eğince tepelerin kısa dalgaya kaydığı görülür.

## Nasıl çalışır?

### Fizik ([`sedef.js`](sedef.js))

Sedef, kırılma indisi 1,68 olan aragonit tabletleriyle 1,43 olan organik zarın (25 nm) dönüşümlü yığınıdır. Yansıma, ince katman optiğinin aktarım matrisiyle hesaplanır (Born & Wolf). Her katman için şu adımlar izlenir:

1. Snell yasasıyla katmandaki açı bulunur.
2. Faz `δ = 2π·n·d·cos θ / λ` ve admitans (s kutuplanması için `n cos θ`, p için `n / cos θ`) hesaplanır.
3. Katmanın 2×2 matrisi kurulur ve matrisler çarpılır.
4. Yansıma katsayısı yığının matrisiyle havanın ve alttaki sedefin admitansından çıkar.

Kayıpsız katmanlarda matris `[[a, i·b], [i·c, d]]` biçimini korur, bu yüzden çarpım dört gerçel sayıyla yapılır. Işık kutuplanmamış sayılır: s ve p ortalaması alınır. Sekiz tablet–zar çifti kullanılır.

Denetim: kalınlık sıfırken sonuç çıplak yüzeyin Fresnel yansımasıdır (`((1 − 1,68)/(1 + 1,68))² ≈ 0,064`).

Tayf 31 dalga boyunda alınır, CIE 1931 renk eşleme işlevlerinin çok terimli Gauss yaklaşımıyla (Wyman, Sloan ve Shirley, 2013) XYZ'ye, sonra doğrusal sRGB'ye çevrilir.

### Arama tablosu ve gölgelendirici

Fizik GPU'da değil, açılışta bir kez hesaplanır. 80 × 80'lik bir doku tutulur; ekseni geliş açısının kosinüsü ile tablet kalınlığıdır (300–620 nm). WebGL gölgelendiricisi her piksel için şunları yapar:

- Maske dokusundan sedef mi, ceviz mi, abanoz fitil mi olduğunu ve parçanın numarasını okur.
- Parça tablosundan o parçanın eğimini ve kalınlık sapmasını alır. Tabletlerin dalgalı yüzeyini gürültüyle ekler.
- Lambadan gelen ışığı yüzeyciğe göre değerlendirir. Ayna yansımasında geliş açısı ışıkla yarı vektör arasındaki açıdır (`L·H`); tablo bu açıyla okunur.
- Odanın ışığını (üstte serin pencere, altta sıcak zemin) yansıma yönüyle ve bakış açısıyla tablodan alır.
- Tabletlerden geçip dağılan ışık sedefin sütlü beyazını verir. Kalınlık dağınıklığının rengi biraz beyaza çekmesi de katılır.

Ceviz damarları gürültüden, vernik parlaması dar bir yansıma lobundan gelir. Sonuçta ton eşleme ve gama uygulanır.

Desenler bir tuvale çizilir ([`desen.js`](desen.js)): kırmızı kanal sedef, yeşil kanal parça numarası, mavi kanal abanoz fitildir. Parça numaraları en yakın komşu süzgeciyle okunur, karışmaz. İmlecin altındaki parçayı bulmak için ekrandan panoya ışın atılır. Tayf, gölgelendiricinin kullandığı eğim ve kalınlıkla JavaScript'te yeniden hesaplanır.

Çizim yalnız bir şey değişince yapılır (eğim, lamba, ayar); boşta GPU çalışmaz.

## Bilinen sınırlar

- Sedefin parıltısında katman girişiminin yanında tablet kenarlarının kırınımı da rol oynar. Burada yalnız girişim modellendi.
- Kalınlık her parçada sabit bir değerin çevresinde gürültüyle değişir. Gerçek kabukta tabletler büyüme halkaları boyunca değişir.
- Lamba nokta ışıktır; oda ışığı iki tonlu basit bir gökten gelir.
