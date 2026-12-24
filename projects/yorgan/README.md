# Yorgan

![Yorgan](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/yorgan/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/yorgan) · [← Tezgâh](../../README.md)

> Yorgancı iğnesiyle atlas kumaşa dikiş deseni çiz; dikişler arasında dolgu kabarsın, ışık kabartmayı göstersin.

## Ne yapar?

Kumaşın üstüne sürükleyerek dikiş çizersin. Bırakınca dikiş kumaşı aşağı çeker, aradaki pamuk yavaşça kabarır. Geniş alanlar dolgu kalınlığına kadar şişer, dar şeritler az kabarır. Işığın yönünü ve yüksekliğini değiştirince kabartma başka türlü okunur. Göbek, baklava ve dalga desenleri hazır gelir; üstüne kendi dikişini eklersin. Ayna ve dört simetri yorgancıların çift, dörtlü desenlerini kolaylaştırır.

## Nasıl çalışır?

- **Uzaklık dönüşümü:** Dikişler küçük bir maskeye çizilir. Her noktanın en yakın dikişe uzaklığı, Felzenszwalb–Huttenlocher yöntemiyle önce sütunlarda, sonra satırlarda tam olarak hesaplanır.
- **Yastık profili:** Yükseklik `R·(1 − (1 − d/R)²)`'dir. Dikişte sıfırdır, `R` uzaklığında dolgu kalınlığına ulaşır ve düzleşir. Bu yüzden iki dikiş arası dar ise orta çizgide bir sırt oluşur; baklava desenindeki piramitler buradan gelir. Dikişe yakın yerlere hafif bir büzgü gürültüsü eklenir.
- **Işık:** Yüksekliğin eğiminden yüzey normali çıkar. Lambert yayılması, saten için Blinn–Phong parlaklığı ve dikiş diplerini koyulaştıran ortam kapatması birlikte hesaplanır. Atlas dokusu ince çözgü-atkı çizgileriyle verilir.
- **Kabarma:** Yeni dikişten sonra yükseklik eski hâlinden yenisine her karede biraz yaklaşır. Hareketi azalt tercihinde hemen yerine oturur.
- **Adres satırı:** Kumaş, desen, ışık ve el dikişleri adreste durur. Her koordinat 12 bitle iki karaktere sığar; bağlantıyı paylaşınca aynı yorgan açılır. Tarayıcı belleğine bir şey yazılmaz.

## Kontroller

- **Sürükle:** dikiş çiz. **Z** ya da "Geri al": son dikişi sök.
- **Klavye:** kumaşa odaklan; oklar iğneyi gezdirir (Shift ile hızlı), Boşluk dikişi başlatır ve bitirir, Esc vazgeçer.
- **Dolgu:** pamuk kalınlığı. **Işık yönü / yüksekliği:** kabartmayı başka açıdan gör. "Işığı gezdir" ışığı döndürür.
- **PNG indir:** kumaşı iki kat çözünürlükle kaydeder.

## Arka plan

Yorgancılar yorganın yüzünü (çoğu zaman atlas ya da saten) pamuk katının üstüne serip uzun iğneyle diker. Ortada göbek, köşelerde köşebent, aralarda baklava ya da dalga desenleri olur. Dikiş hem pamuğu yerinde tutar hem de deseni kabartır.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `desen.js` | düzleştirme, simetri, hazır desenler, adres kodlaması |
| `dolgu.js` | uzaklık dönüşümü, yastık profili, doku, gölgeleme |
| `app.js` | yerleşim, çizim, klavye, panel, dışa aktarma |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
