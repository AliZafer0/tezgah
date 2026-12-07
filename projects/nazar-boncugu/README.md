# Nazar Boncuğu

![Nazar Boncuğu](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/nazar-boncugu/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/nazar-boncugu) · [← Tezgâh](../../README.md)

> Cam atölyesi: maşadaki eriyik camı ateşte tut, çevir, bastır, üstüne renkli cam damlat; soğuyunca renkler ortaya çıksın. Çevirmezsen sarkar, hızlı soğutursan çatlar.

## Ne yapar?

Çelik maşanın ucunda potadan yeni alınmış, akkor bir cam topu var. Cam sıcakken rengi görünmez, yalnız kendi ışığıyla parlar. Maşa dönmeyi bırakırsa cam yerçekimiyle aşağı sarkar. Ateşe tutarsan yeniden akışkanlaşır. Bastırırsan sana bakan yüzü yassılaşır, nazar boncuğunun basık biçimi böyle çıkar. Sıcak cama tıklayınca seçili renkte bir damla düşer: önce beyaz, üstüne açık mavi, ortasına siyah. Damlalar sıcakta yayılıp gövdeye gömülür ve iç içe halkalar olur.

Ateşten çekince cam soğur. Yaklaşık 600 °C'nin altında renkler ortaya çıkar, cam katılaşır. Asıl tehlike de burada başlar. Gerinim aralığında çok hızlı soğuyan cam içten gerilir ve çatlar: suya atılan boncuk hemen, büyük boncuk havada da çatlayabilir. Küle gömülen boncuk yavaş soğur ve sağlam çıkar. Çatlamış boncuğu yeniden ateşe tutarsan çatlak kaynar.

## Nasıl çalışır?

- **Akmazlık:** Soda-kireç camı için Vogel–Fulcher–Tammann bağıntısı: `log₁₀ η = −2,6 + 4500 / (T − 270)`. Bundan bir akış katsayısı çıkar (`10^(3,5 − log η)`): 1000 °C'de yaklaşık 1, 900 °C'de 0,1, 700 °C'de binde birin altında. Bütün biçim değişimleri bu katsayıyla ölçeklenir. Cam bu yüzden sıcakken hemen, ılıkken hiç değişmez.
- **Isı:** Ateşte 1240 °C'ye üstel yaklaşım. Dışarıda taşınım (`T − T_oda`) ile ışınım (`T⁴`) birlikte. Havada, külde ve suda katsayılar farklı. Küçük boncuk daha çabuk ısınır ve soğur (yüzey / hacim).
- **Biçim:** Boncuk, bir 3×3 matrisle gerilmiş küredir (`det B = 1`, hacim yarıçapta). Yüzey gerilimi matrisi her adımda birime doğru çeker. Bastırma, bakış yönünde `I + (f − 1)·d·dᵀ` ile inceltir. Cam sarma hacmi artırır.
- **Sarkma:** Yerçekimi boncuğun kendi çerçevesine çevrilip bir yer değiştirme vektörüne eklenir. Maşa döndükçe bu yön döner ve ortalaması sıfıra yaklaşır; cam ustalarının maşayı hiç durdurmamasının nedeni budur.
- **Damlalar:** Küre uzayında bir yön ve açısal yarıçaptır. Sıcakta yarıçap hedefe doğru yayılır, kabarıklık iner. Gölgelendirici renkleri sırayla üst üste koyar; sonraki damla öncekinin üstündedir.
- **Isıl gerilim:** 300–560 °C arasında soğuma hızı boncuğun boyuna bağlı bir sınırı aşarsa gerilim birikir. 560 °C'nin üstünde cam gerilimi kendiliğinden boşaltır (tavlama). Gerilim 1'e varınca çatlar.
- **Çizim:** WebGL2 parça gölgelendiricide ışın yürütme. Boncuk bir uzaklık alanıdır; gerilmiş küre, sarkma ve damla tümsekleri. Matrisin en büyük tekil değeri (kuvvet yinelemesiyle) uzaklığı güvenli adıma indirir.
- **Cam görünümü:** Schlick Fresnel ile atölye yansıması. Kırılan ışının gerilmiş küreden çıkışına kadarki yol analitik bulunur, renk bu kalınlıkla Beer–Lambert yasasına göre soğurulur. Opak damlalar (beyaz, siyah) mat gölgelenir. Sıcakken kara cisim ışıması rengi bastırır. Çatlaklar, küre uzayında Voronoi hücrelerinin kenarlarıdır.
- **Alev:** Pürmüz memesinden boncuğa uzanan bir doğru parçası; ışının ona en yakın noktası mavi çekirdekten turuncu uca doğru renklenir.

## Kontroller

- **Sürükle:** yukarı-aşağı boncuğu maşada döndürür, sağa-sola çevresinde dolaşır. **Tekerlek:** yaklaş/uzaklaş.
- **Tıkla** (sıcak cama): seçili renkte damla.
- `F` ateş, `Boşluk` çevir, `M` bastır (basılı tut), `A` cam sar (basılı tut), `D` ortaya damla, `1`–`6` damla rengi.
- `K` küle göm, `H` zamanı 8 kat hızlandır, `N` yeni boncuk, `G` hazır göz, `S` PNG.
- Oklar: yukarı-aşağı maşayı çevirir, sağa-sola bakış açısını.
- Hareket azaltma tercihinde maşa kendiliğinden dönmez.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `cam.js` | akmazlık, ısı, biçim matrisi, sarkma, damlalar, ısıl gerilim, hazır göz (DOM'suz) |
| `golge.js` | ışın yürütme, cam gölgelendirme, kara cisim, çatlak, alev |
| `app.js` | WebGL2 kurulumu, kamera, döngü, işaretçi ve klavye, panel |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
