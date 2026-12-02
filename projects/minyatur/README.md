# Minyatür

![Minyatür](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/minyatur/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/minyatur) · [← Tezgâh](../../README.md)

> Perspektifsiz minyatür sahnesi kur: köşk, bahçe ve figürler katman katman; yukarıdaki uzaktadır. Tek düğmeyle aynı sahneyi Batı perspektifiyle karşılaştır.

## Ne yapar?

Altın bir gök, lila ve bej tepeler, çiçek serpili yeşil bir zemin. Üzerine köşk, otağ, servi, çiçekli ağaç, havuz ve kaftanlı figürler yerleştirirsin. Minyatürün derinlik kuralı tek cümledir: **sayfada yukarıdaki uzaktadır.** Bir figürü yukarı taşıdıkça uzaklaşır ve öndekilerin arkasına geçer, ama küçülmez; uzaktaki köşk de öndeki figür kadar okunaklı kalır.

**Perspektifle karşılaştır** düğmesi aynı sahneyi Batı resminin kuralıyla yeniden dizer: uzaklaşan her şey ufuk çizgisine doğru sıkışır ve küçülür, çizgiler tek bir kaçış noktasında buluşur. İki sistem aynı veriden çizildiği için fark yan yana görülür.

## Nasıl çalışır?

- **Derinlik = dikey konum:** Her öğe 0–100'lük bir ızgarada `x` ve `y` taşır; `y` küçüldükçe uzaklaşır. Çizim sırası `y`'ye göredir (uzaktaki önce), böylece öndeki arkadakinin önüne düşer. Ölçek sabittir.
- **Çok bakış açılı mimari:** Minyatürde olduğu gibi tek bir göz yoktur. Köşkün zemin platformu ve havuz yukarıdan (çini döşeme, zikzak dalgalı su), köşkün cephesi ise karşıdan çizilir.
- **Perspektif kipi:** Aynı `y`, ufuk çizgisinden alta doğru karesel bir eğriyle yerleşir; ölçek `0,22 + 0,78·t²`, yatay konum kaçış noktasına doğru daralır. Geçiş, her öğenin CSS `transform`'u değiştiği için yumuşaktır; hareket azaltma tercihinde anlıktır.
- **Katmanlı SVG:** Kâğıt, altın gök ve Çin bulutları, tepeler, zemin; üstünde kılavuz katmanı (yalnız perspektifte), öğeler ve cetvelli çerçeve. Çini ve su desenleri SVG `pattern` ile.
- **Adres:** Tohum ve bütün öğeler adreste taşınır (`#7~k3509.s0718.f30920…`: tür harfi, iki basamak x, iki basamak y, figürde renk). Bağlantıyı açan aynı sahneyi görür.
- **SVG indir:** Sahne, konumları öznitelik olarak yazılmış bağımsız bir SVG dosyası olarak indirilir.

## Kontroller

- **Tür seç** (Köşk, Çadır, Servi, Ağaç, Havuz, Figür) ve zemine dokun: öğe oraya eklenir. Öğeleri sürükle.
- **Perspektifle karşılaştır** (`P`), **Yeni sahne** (`N`), **Boşalt**, **SVG indir**.
- Klavye: `Tab` ile öğeye gel, oklarla taşı (`Shift` ile hızlı), `Delete` ile sil; `K Ç S A H F` tür seçer.
- En çok 40 öğe.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `scene.js` | sayfa ölçüleri, tohumlu sahne üreteci, derinlik sırası, minyatür ve perspektif yerleşimi, adres (DOM'suz) |
| `app.js` | öğe çizimleri, zemin katmanları, yerleştirme, sürükleme, klavye, kip geçişi, SVG dışa aktarma |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
