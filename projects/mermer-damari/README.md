# Mermer Damarı

![Mermer Damarı](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/mermer-damari/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/mermer-damari) · [← Tezgâh](../../README.md)

> Kendi kendine büyüyen mermer damarları, kaplan postu, mercan ve benekler: Gray–Scott tepkime–yayınım modeli GPU'da çalışıyor. Üstüne sürükleyerek tohum ek, F ve k ile deseni başka bir taşa dönüştür.

## Ne yapar?

Ekran bir taş levhası. Birkaç tohumdan başlayan desen kendi kendine yayılır: yeşil mermerde dallanan açık damarlar, beyaz mermerde zemine karışan gri çizgiler, kaplan postunda akış yönüne dizilen kara şeritler, mercanda kıvrılarak büyüyen kollar, benekte bölünerek çoğalan noktalar. Hepsini aynı iki satırlık kural üretir. Desenler yalnızca iki sayıyla (F ve k) ve damarların akış yönüyle birbirinden ayrılır.

Taşın üstünde sürükleyerek yeni tohum ekersin; desen oradan yeniden büyür. Silgiyle bir yeri temizlersin; çevredeki desen o boşluğu yavaşça yeniden doldurur.

## Nasıl çalışır?

- **Gray–Scott modeli:** Izgaranın her hücresinde iki madde var: A (besin) ve B. B, A'yı tüketerek kendini çoğaltır (`A·B²`). A dışarıdan `F` hızıyla beslenir, B `k + F` hızıyla tükenir. İkisi de yayılır, A daha hızlı (Pearson'ın katsayıları: hücre başına `Da = 0,21`, `Db = 0,105`). Bu yarış belirli (F, k) bölgelerinde kendiliğinden desen üretir: Turing desenleri.
- **GPU'da ping-pong:** Durum iki `RGBA16F` dokuda tutulur. Her adımda gölgelendirici birinden okur, ötekine yazar, sonra roller değişir. Kare başına 14 adım (Hız). Izgara ekranın üçte biri çözünürlüktedir: bir hücre ≈ 3 CSS pikseli, desen ölçeği cihazdan bağımsız.
- **Akan damarlar:** Mermer ve kaplan desenlerinde yayınım her yönde eşit değildir. Akış yönünde 1,8 katına çıkar, ona dik yönde 0,4'e iner, bu yüzden damarlar o yöne uzar. Yön, tohumlu bir gürültüyle yavaşça kıvrılan bir **akış alanından** okunur. Açık Euler adımı kararlı kalsın diye katsayılar `Da·2·(1,8 + 0,4) < 1` sınırında tutulur.
- **Taş görüntüsü:** Mermerde B'nin kendisi değil `B ≈ 0,2` kıyısı ince bir çizgi olarak çizilir. Bu çizginin şiddeti taşın ikinci gürültüsüne göre değişir: bazı damarlar belirgin, çoğu zemine karışır. Zemin, kendini büken iki katmanlı gürültüden bulutlu bir taştır. B'nin eğiminden hafif bir kabartma ve cilalı yüzey parıltısı gelir. Post, mercan ve benekte B dolgu olarak boyanır.
- **İşi bir kez yap:** Akış alanı ve taş zemini JS'te bir kez hesaplanıp dokuya yüklenir. Her adımda gürültü üretilmez, durgun karelerde yeniden çizim yapılmaz.
- **Adres:** Desen, F, k, akış, yön ve tohum adreste (`#d=yesil&f=0.0240&k=0.0530&a=90&y=-35&t=2026`). Aynı bağlantı aynı başlangıçtan aynı taşı büyütür.

## Kontroller

- **Desen:** Beyaz mermer, Yeşil mermer, Kaplan postu, Mercan, Benek (`1`–`5`).
- **Besleme F**, **Tükenme k**, **Akış**, **Akış yönü** (bırakınca alan yeniden hesaplanır), **Hız**.
- Taşın üstünde sürükle: **Tohum ek** ya da **Sil** (`E` değiştirir).
- **Duraklat** (`Boşluk`), **Yeniden** tohumla (`R`), **PNG indir** (`S`).
- Hareket azaltma tercihinde desen görünmeden bir kerede büyütülüp durgun gösterilir; fırça izi bırakınca yerleşir.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `gs.js` | model katsayıları, hazır desenler, tohumlu başlangıç, akış alanı, taş zemini, adres (DOM'suz) |
| `shaders.js` | benzetim adımı (yönlü Laplace + tepkime + fırça) ve taş görüntüsü gölgelendiricileri |
| `app.js` | WebGL2 kurulumu, ping-pong dokular, döngü, fırça, klavye, PNG indirme |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
