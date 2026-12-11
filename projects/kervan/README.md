# Kervan

![Kervan](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/kervan/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/kervan) · [← Tezgâh](../../README.md)

> İpek Yolu'nda prosedürel harita: kervansarayları bir günlük menzille diz, kervanı yola çıkar, günleri say.

## Ne yapar?

Her açılışta tohumdan bir harita üretilir. Batıda deniz, ortada bir iç deniz, kuzeyden güneye uzanan bir dağ sırtı ve onun iki geçidi, sırtın doğusunda kuraklaşan bozkır ve çöl var. Irmaklar dağlardan iner, şehirler ırmak ve ova kıyılarına kurulur, çölde birkaç vaha bulunur.

Bir çıkış ve bir varış şehri seç. Kervan araziye göre en kısa **süreli** yolu bulur: düz ovada hızlı, çölde daha yavaş, dağda çok yavaş yürür, ırmağı geçmek için sığ yer arar. Bu yüzden yol çoğu zaman düz bir çizgi değildir. Dağı geçitten aşar, iç denizin kıyısını dolanır.

Bir deve kervanı günde dokuz saat kadar yürür. Gün bitince ya bir kervansarayın avlusunda ya da açıkta geceler. Haritada boş toprağa dokununca o noktaya han kurulur ve hanın **bir günlük menzili** (bir günde varılabilen alan) haritada boyanır. "Hanları diz" düğmesi yolu baştan yürür ve gün nerede bitiyorsa oraya bir han koyar. Selçuklu hanlarının yol boyunca 30–40 km arayla dizilmesinin nedeni de budur.

Han dizilince kervan bazen daha çok gün yürür. Çünkü her gün tam dokuz saat yürümek yerine, varabildiği son handa durur. Buna karşılık hiçbir gece açıkta kalmaz ve suyu tükenmez. Develer beş günlük su taşır. Çölde geçen bir gün bir buçuk günlük su harcatır. Han, şehir, vaha ya da ırmak başında su dolar. "Eş süre" açıkken çıkış şehrinden her gün sonunda varılabilen sınırlar çizgi olarak görünür.

## Nasıl çalışır?

- **Harita:** Yükseklik ve nem, tohumlu değer gürültüsünün (fbm) üstüne kurulmuş sürekli fonksiyonlardır. Batı kıyısı gürültüyle kıvrılır, iç deniz bir elips çukurudur. Sırt, gürültülü bir Gauss tepesidir ve iki geçitte alçalır. Nem batıdan doğuya azalır, sırtın doğusunda bir yağmur gölgesi kalır. Mantık ızgarası (200 × 125 hücre, hücre başına 9 km) ve çizim dokusu (640 × 400) aynı fonksiyonları farklı sıklıkta örnekler. Bu yüzden kıyılar ve dağlar ikisinde de aynı yerdedir.
- **Su:** Batı kenarından taşma dolgusuyla denize bağlanan su deniz sayılır, kapalı çukurlar göl olur. Irmak, dağdaki bir kaynaktan en dik inişi izler. Bu iniş çukura ya da uzun bir düzlüğe takılınca ırmak biter.
- **Yol:** A* araması sekiz komşulu ızgarada çalışır. Maliyet, iki hücre arasındaki mesafenin ortalama yürüyüş hızına bölünmesidir. Bunun üstüne yokuş çıkmak için bir ek süre ve ırmağa girerken geçiş süresi eklenir. Sezgisel tahmin, kuş uçuşu mesafenin en yüksek hızla yürünmesidir. Bu tahmin hiçbir zaman gerçek süreyi aşmaz, bu yüzden bulunan yol en kısa süreli yoldur.
- **Menzil:** Her han için süre bütçesi dokuz saat olan bir Dijkstra çalışır. Bir günde varılan hücreler önbelleğe alınır ve bütün hanların en yakın olanına göre boyanır.
- **Gün planı:** Kervan her gün en fazla dokuz saat yürür. O gün varabileceği en uzak durak (han, şehir ya da vaha) günün en az %45'ini dolduruyorsa orada konaklar, yoksa tam gün yürüyüp açıkta kalır. "Hanları diz", bu planı tekrar tekrar çalıştırır ve ilk açık gecenin yerine han koyar.
- **Eş süre:** Çıkıştan bütün haritaya süre alanı hesaplanır, 3 × 3 ortalamayla yumuşatılır ve dört kat ince ızgarada çift doğrusal ara değerlenir. Gün sınırları, süre eğimine bölünmüş uzaklıkla eşit kalınlıkta çizilir.
- **Adres:** Tohum, rota ve hanlar adreste durur. Bağlantıyı paylaşan aynı haritayı ve aynı hanları görür.

## Kontroller

- **Boş toprağa dokun:** kervansaray kur. **Hana dokun:** yık.
- **Şehre dokun:** varış. `Shift` ile dokun: çıkış. Ya da paneldeki seçicileri kullan.
- `Boşluk`: yola çık ya da durdur. `H`: hanları diz. `F`: hız (1×, 3×, 8×). `N`: yeni harita.
- **Örnek:** sabit bir haritada iki şehir arasına hanları dizer ve kervanı hızlı yola çıkarır.
- Hareketi azaltma açıksa yolculuk canlandırılmaz, sonuç doğrudan yazılır.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `harita.js` | gürültü, yükseklik ve nem alanları, arazi türleri, göl ve ırmak, şehir ve vaha yerleşimi, A* yolu, menzil (Dijkstra), gün planı ve han dizme (DOM'a dokunmaz) |
| `app.js` | harita dokusu ve tepe gölgesi, mürekkep katmanı, menzil ve eş süre katmanları, kervan, gece ve kamp ateşi, girdi, adres |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
