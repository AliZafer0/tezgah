# Saat Kulesi

![Saat Kulesi](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/saat-kulesi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/saat-kulesi) · [← Tezgâh](../../README.md)

> Kule saatinin içi: saniye sarkacı, Graham çapa eşapmanı ve dişli takımı. Ağırlık indikçe saat işler.

## Ne yapar?

Bir kule saatinin makine dairesini açar. Ağırlık tamburu döndürür, dişliler bu dönüşü kaçış çarkına iletir. Çapa her salınımda bir dişi bırakır ve sarkaca küçük bir itiş verir; saniyede bir "tik" duyulur. Kadrandaki akrep ve yelkovan doğrudan çarkların açısından okunur. Panel kadranı gerçek saatle karşılaştırır ve son altmış vuruştan günlük sapmayı ölçer.

Saati ayarlamak senin işin. Sarkacın altındaki somunu çevirince sarkaç uzar ya da kısalır; 1 mm günde yaklaşık 43 saniye eder. Ağırlık birkaç kilonun altına inerse dişlilerin sürtünmesini yenemez. Ağırlık yere inince saat durur, ancak kurunca yeniden işler. Duran bir sarkaç kendiliğinden başlamaz, yana çekilip bırakılması gerekir.

## Nasıl çalışır?

- **Sarkaç:** `φ'' = −(g/L)·sin φ − (ω₀/Q)·φ' + τ/I`. Merceği 12 kg, boyu `g/π²` (0,9936 m) olan bir saniye sarkacıdır; yarım periyodu küçük salınımda tam 1 saniyedir. Kayıpları kalite çarpanı `Q` (2600) temsil eder. Sayısal çözüm, uzun sürede enerjiyi koruyan yarı örtük Euler'dir ve 1 ms adımla ilerler.
- **Graham eşapmanı:** Diş, sarkaç ±1,1°'nin dışındayken paletin ölü (kilit) yüzündedir ve sarkaca dokunmaz. Sarkaç ortaya dönünce diş darbe yüzüne kayar. Sarkaç öbür yandaki ±1,1°'ye varana kadar hareket yönünde itilir. Sonra çark serbest kalır, sonraki diş öbür paletin kilit yüzüne düşer: tik. Ölü vuruşlu olduğu için çark hiç geri tepmez.
- **Enerji dengesi:** Darbe torku, çarkın darbe yayında yaptığı işin (verim payıyla) sarkacın ±1,1°'lik yayına bölünmesidir. Ağırlık ağırlaştıkça salınım büyür. Büyük salınım daire yayı hatası yüzünden yavaşlar (`T ≈ T₀(1 + θ²/16)`), bu yüzden ağırlığı değiştirmek de saatin hızını değiştirir.
- **Dişli takımı:** kaçış çarkı 30 diş → pinyon 12 / üçüncü çark 72 → pinyon 8 / merkez çark 80 → pinyon 8 / büyük çark 96. Kaçış çarkı dakikada, merkez çark (yelkovan) saatte, büyük çark ve tambur 12 saatte bir döner. Toplam oran 720'dir. Tambur yarıçapı 5 cm, 86 cm düşüş yaklaşık 33 saat işletir.
- **Kurma:** Kurarken tahrik sürer (dişli bekletme düzeni), saat durmaz.
- **Ölçüm:** Vuruş anı, sarkacın eşik açıyı geçtiği an adımın içinde aradeğerle bulunur. Bu yüzden ölçülen sapma adım boyuna bağlı değildir.

## Kontroller

- **Ağırlık:** 0–20 kg. **Ayar somunu:** ±3 mm (artı: sarkaç uzar, saat geri kalır).
- **Kur** (basılı tut ya da <kbd>K</kbd>): ağırlığı yukarı çeker.
- **Sarkacı it** (<kbd>İ</kbd>), **Sarkacı tut** (<kbd>Boşluk</kbd>), **Ses** (<kbd>S</kbd>): tik-tak sesi, yalnız 1× hızda.
- **Hız:** 1×, 10×, 60×. Benzetim her hızda aynı 1 ms adımla ilerler; yalnız karede daha çok adım atılır.
- Ağırlık ve somun ayarı adres satırında durur.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `mekanizma.js` | sarkaç, eşapman, dişli oranları, ağırlık, ölçüm |
| `app.js` | dişli çizimi (Path2D önbelleği), kadran, ses, denetimler |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
