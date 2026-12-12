# Okey

![Okey](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/okey/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/okey) · [← Tezgâh](../../README.md)

> 106 taşlık okey: ıstakanı diz, per ve seri ara. Eli bitiren dizilimi kendisi bulan bir çözücü, ve aynı çözücüyle oynayan üç rakip.

## Ne yapar?

Yeşil çuhalı bir masada dört kişilik bir okey eli: sen ve üç rakip (Sağ, Karşı, Sol). Önünde iki sıralı ahşap bir ıstaka var. Taşları sürükleyerek ya da dokunup yer değiştirerek dizersin. Bir sıradaki yan yana taşlar geçerli bir per ya da seri oluşturuyorsa altlarında yeşil bir çizgi belirir.

Sıran gelince ortadaki desteden ya da Sol'un attığı taştan birini alır, sonra bir taş atarsın. On beşinci taşı aldığında kalan on dört taş perlere ve serilere bölünüyorsa, ya da yedi çift oluyorsa, son taşı seçip **Bitir**'e basarsın.

Okeyin asıl konusu dizilimdir: aynı on dört taş çok farklı biçimlerde öbeklenebilir ve gözle en iyisini bulmak zordur. Üç dizme düğmesi var. **Seri** taşları renge ve sayıya göre sıralar. **Çift** eş taşları yan yana koyar. **Çözücü** ise en çok taşı per ve seriye sokan dizilimi arar ve ıstakaya öyle yerleştirir. Çözücü sayacı elin şu anki en iyi hâlini gösterir: kaç taş dizili, kaç çift var, kaç taş açıkta. **İpucu** hangi taşın atılacağını ya da yandaki taşın alınmaya değer olup olmadığını söyler.

Rakipler de aynı çözücüyle oynar. Yandaki taş dizilimlerini iyileştiriyorsa alırlar, yoksa desteden çekerler. Sonra eldeki en yalnız taşı atarlar. "Rakipleri açık oyna" seçilirse ellerini görürsün. "Bağlantı" bu eli paylaşır: aynı taşlar, aynı rakip hamleleri.

## Nasıl çalışır?

- **Taşlar:** 0–103 arası kimlikler dört renk × 13 sayı × iki takımdır, 104 ve 105 sahte okeydir. Gösterge açıldıktan sonra okey bulunur: aynı renk, bir üst sayı (13'ün üstü 1). Okey taşı jokerdir. Sahte okey okeyin değerini taşır.
- **Dağıtım:** Tohumlu bir karıştırma (mulberry32 ve Fisher–Yates). Sahte okey gösterge olamaz. Başlayan 15, ötekiler 14 taş alır.
- **Grup denetimi:** Per aynı sayıdan farklı renkte 3–4 taştır. Seri aynı renkte, farklı sayılarda en az 3 taştır ve 1-13 aralığında ya da 1'in 13'ten sonra geldiği 2–14 aralığında bir pencereye sığmalıdır (12-13-1 olur, 13-1-2 olmaz). Okeyler boşlukları doldurur.
- **Çözücü:** Bir el, 52 değerin sayısı ve okey sayısıyla anlatılır. En küçük değerli taş ya açıkta kalır, ya da onu içeren bir seriye veya pere girer. İkisi de denenir, en çok taşı dizen seçilir. Okeyler yalnız gerçek taşın bulunmadığı yerlere konur. Bu yeterlidir: okeyin gerçek bir taşın yerini aldığı her çözüm, ikisi yer değiştirerek aynı kapsamla kurulabilir. Aynı durum bir kez çözülür (not defteri). 15 taşlık bir elin her atışını denemek birkaç milisaniye sürer. Artan okeyler bir seriyi uzatır ya da bir peri dörde tamamlar.
- **Yedi çift:** Eş taşlar sayılır. Okey açıkta kalan bir taşla ya da öteki okeyle çift olur.
- **Atış seçimi:** Her farklı taş atılıp kalan on dört taş çözülür. Önce bitiren atış (okey atarak bitirmek yeğlenir), sonra dizili taş sayısı, sonra çift sayısı. Eşitlikte atılan taşın "yalnızlığı" belirler: aynı sayıdan başka renkler ve aynı renkte ±2 yakınlık.
- **Doğrulama:** Çözücünün verdiği her öbek ayrıca grup denetiminden geçer. Küçük ellerde kaba kuvvetle karşılaştırılır. 200 ellik bir otomatik oyunda dört oyuncu da kazanır, el başına hamle ~3 ms sürer.

## Kontroller

- Taşa dokun: seçilir. Sonra boş bir yuvaya ya da başka bir taşa dokun: taşlar yer değiştirir. Sürükleyip bırakmak da olur; "Attığın" yerine bırakmak taşı atar.
- Desteye ya da yandaki taşa dokunarak çek.
- `N` yeni el, `A` at, `B` bitir, `İ` ipucu, `D` desteden çek, `Y` yandan al, `1` seri diz, `2` çift diz, `3` çözücü diz.
- Istakada oklar yuvalar arasında gezer, `Enter` seçili taşı alır ve bırakır.
- Adres eli tutar: `#el=3376`.

Puanlı oyun, çifte gitme ve işler taş gibi yöreden yöreye değişen kurallar yok; amaç eli bitirmek.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `okey-kural.js` | taşlar, dağıtım, per/seri denetimi ve sıralama, çözücü, yedi çift, atış seçimi, ıstaka dizme (DOM'suz, Node'da da çalışır) |
| `app.js` | ıstaka ve taş çizimi, seçme ve sürükle-bırak, çekme ve atma, rakiplerin sırası, bitiş ekranı, klavye ve adres |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
