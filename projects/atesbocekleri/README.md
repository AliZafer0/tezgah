# Ateşböcekleri

![Ateşböcekleri](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/atesbocekleri/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/atesbocekleri) · [← Tezgâh](../../README.md)

> Karanlık bir bahçede ateşböcekleri önce rastgele yanar, sonra kimse yönetmeden aynı anda yanıp sönmeye başlar. Kuramoto modeli.

## Ne yapar?

Gece, bir bahçe, yüz seksen ateşböceği. Başta her biri kendi ritminde yanıp söner; ışıklar dağınıktır. Her böcek yalnız yakınındakileri görür ve ritmini biraz onlara uydurur. Kimse yönetmediği halde yarım dakika içinde ışık kümeleri birlikte yanmaya başlar, sonra bütün bahçe tek bir nefesle yanıp söner. **Eşzaman** göstergesi ve son bir dakikanın grafiği bu dönüşümü izler. Bahçeye tıklarsan bir fener çakar: çevredeki böcekler o anda birlikte yanar, ritimleri sıfırlanır. Böyle ışıkların gerçek ateşböcekleri, örneğin Güneydoğu Asya'nın nehir kıyılarında ve Kuzey Amerika'nın bazı ormanlarında görülür.

## Nasıl çalışır?

- **Kuramoto modeli:** Her böceğin bir evresi `θ` ve doğal hızı `ω` vardır. Hızlar ortalama 1,6 saniyelik bir dönemin etrafında normal dağılır (**ritim farkı**). Her adımda:

  `dθᵢ/dt = ωᵢ + (K / nᵢ) · Σⱼ sin(θⱼ − θᵢ)`

  Toplam yalnız **görüş** uzaklığındaki komşular üzerindendir; `K` **bağ** gücüdür. Bağ, ritim farkını yenecek kadar güçlüyse eşzamanlama kendiliğinden başlar; zayıfsa herkes kendi ritminde kalır.
- **Eşzaman ölçüsü:** `r = |⟨e^{iθ}⟩|`. 0 dağınık, 1 hep birlikte demektir. Node'da yapılan denemede varsayılana yakın ayarla `r` 15 saniyede 0,14'e, 45 saniyede 0,70'e çıktı.
- **Yerel bağ:** Görüş kısalınca bahçe tek bir ritme kavuşamaz; birbirinden bağımsız ışık adaları ve yayılan dalgalar oluşur.
- **Işık:** Evre sıfırı geçince kısa, keskin bir parlama, sonra sönüm. Işık lekesi bir kez çizilir ve `lighter` birleştirmesiyle üst üste eklenir; yakın böceklerin ışığı birbirine karışır. Bahçe (gökyüzü, ay, dallanan ağaç siluetleri, çimen) yerleşim değişince bir kez çizilir.
- **Adres:** Bağ, görüş, ritim farkı ve sayı adreste taşınır (`#15.220.12.180`).

## Kontroller

- **Bahçeye tıkla:** fener çak. Klavyede `F`.
- **Bağ**, **Görüş**, **Ritim farkı**, **Sayı**.
- **Işıkları dağıt:** evreleri karıştır, eşzamanlanmayı baştan izle.
- **Duraklat** (boşluk).

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `swarm.js` | Kuramoto modeli (yerel bağ), süzülme, eşzaman ölçüsü, yanma eğrisi (DOM'suz) |
| `app.js` | bahçenin çizimi, ışık lekeleri, eşzaman grafiği, fener, denetimler |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
