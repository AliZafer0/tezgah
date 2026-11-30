# Boğaz

![Boğaz](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/bogaz/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/bogaz) · [← Tezgâh](../../README.md)

> Gün batımında Boğaz: Gerstner dalgaları, gökyüzü yansıması, geçen vapurun köpük izi ve siluette kubbeler, minareler, kule ve köprü.

## Ne yapar?

Kıyıdaki bir yamaçtan, batan güneşe doğru Boğaz'a bakarsın. Su küçük dalgalarla kıpırdar, güneşin altın yolu dalgaların sırtında kırılır. Karşıda kubbeler, minareler, bir kule ve bir köprü siluet halinde durur ve suya yansır. Bir vapur bir yakadan ötekine geçer; arkasında V biçiminde açılan bir köpük izi bırakır. **Saat** sürgüsüyle güneşi batırırsın: gökyüzü mora döner, şehrin pencereleri, köprünün ışıkları ve vapurun camları yanar. Siluet geneldir; belirli yapıların kopyası değil, bir İstanbul akşamının izlenimidir.

## Nasıl çalışır?

- **Tek bir fragment shader:** Bütün sahne her pikselde çözülür, geometri yok. Kameradan çıkan ışın ya gökyüzüne gider ya da su düzlemiyle kesişir.
- **Gerstner dalgaları:** Altı dalga (1,6–18 m dalga boyu, farklı yönler). Hızları derin su bağıntısından gelir: `c = √(g/k)`. Su yüzü yer değiştirmez; dalgalar yalnız normali analitik türevlerle büker, böylece her piksel tek bir ışın–düzlem kesişimiyle çözülür. Uzaktaki kısa dalgalar yumuşatılarak söndürülür; ufuk titremez.
- **Yansıma:** Yansıyan ışın gökyüzü ve siluet fonksiyonuna sorulur; Schlick Fresnel'i dik bakışta suyun kendi rengini, yatık bakışta yansımayı öne çıkarır. Güneşin parıltısı yarım vektör (Blinn) tepesidir.
- **Gökyüzü ve siluet:** Ufuk renkleri güneşin yüksekliğine bağlı. Bulutlar fBm gürültüsünden bant halinde. Siluet, ufuk açısının bir fonksiyonudur: tepeler, kubbeler (yarım daire), şerefeli ve külahlı minareler, konik çatılı yuvarlak bir kule, kuleleri ve sarkan kablosu olan bir köprü.
- **Vapur ve iz:** Vapur, ufka dik bir düzlemde siluet olarak çizilir: koyu su hattı, beyaz gövde, iki kat kamara, kırmızı bantlı baca, direk ve pencereler. Köpük izi, gemi dalgalarının Kelvin açısıyla (yaklaşık 19,5°) iki kenara açılan çizgisi, ortada çalkantılı bir iz ve uzaklıkla sönüm olarak hesaplanır; gürültüyle köpüğe dönüşür.
- **Akıcılık:** Kare süresi uzarsa çözünürlük kendiliğinden düşer, cihaz yetişince geri çıkar.
- **Adres:** Saat, dalga ve vapur hızı adreste taşınır (`#60.45.40`).

## Kontroller

- **Sahneyi sürükle** ya da ← → ile etrafına bak.
- **Saat**, **Dalga**, **Vapur hızı**, **Vapur yaklaşsın**.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `shader.js` | gökyüzü, siluet, Gerstner normalleri, yansıma, vapur ve köpük izi (GLSL ES 3.0) |
| `app.js` | WebGL2 kurulumu, uyarlamalı çözünürlük, vapurun hareketi, denetimler |

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. WebGL2 gerekir. Tezgâh'ın bir ilmeği.</sub>
