# Fener

![Fener](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/fener/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/fener) · [← Tezgâh](../../README.md)

> Türkiye kıyılarının ışıkları gece haritasında, fener listelerindeki gerçek çakış düzenleriyle yanıp söner.

## Ne yapar?

Her fenerin kendine özgü bir ritmi vardır. Gece denizdeki gemici kıyıdaki ışığı bu ritimden tanır: Ahırkapı her 6 saniyede bir kez beyaz çakar, Yeşilköy 10 saniyede iki kez. Fener listelerinde bu ritim kısa bir gösterimle yazılır: `Fl(2) W 10s 23m 15M`, yani 10 saniyede iki beyaz çakış, deniz yüzeyinden 23 metre yükseklikte, 15 deniz mili menzil.

Haritada Türkiye karasularındaki 665 ışık var: 104'ü fener, ötekiler liman ağzı, mendirek ve şamandıra ışıkları. Hepsi kendi ritminde ve gerçek saniyelerle yanıp söner. Bir ışığa dokununca kartı açılır:
- fener listesi gösterimi ve Türkçe açıklaması;
- bir periyotluk ritim şeridi ve onun üstünde ilerleyen çizgi;
- odak yüksekliği ve menzil;
- haritada menzil çemberi;
- sektörlü ışıklarda ışığın göründüğü kama.

"Ritmi dinle" ışık yanarken bir ton çalar. Gözünü kapatıp fenerleri kulaktan ayırt edebilirsin.

## Nasıl çalışır?

- **Veri:** Işıklar OpenStreetMap'teki `seamark:light:*` etiketlerinden gelir. Bir Overpass sorgusu ([`veri/sorgu.overpassql`](veri/sorgu.overpassql)) Türkiye sınırı içindeki fenerleri ve seyir ışıklarını çeker. Her ışık için şunlar alınır:
  - karakter (`Fl`, `Iso`, `Oc`, `Q`, `Mo`…), grup, periyot ve renk;
  - menzil ve yükseklik;
  - sektör başlangıcı ve bitişi;
  - uluslararası fener listesi numarası (`E 4903`).

  [`veri/hazirla.py`](veri/hazirla.py) bunları `veri.js`'e yazar.
- **Ritim:** Kayıtların çoğunda fener listesinden alınmış ayrıntılı bir ritim vardır: `0.5+(1)+0.5+(8)`. Parantezsiz sayılar ışık, parantezli sayılar karanlık süresidir (saniye). Bu ritim varsa aynen kullanılır.
  - **Ayrıntılı ritim yoksa:** Karakter, grup ve periyot veriden alınır, yalnız çakış süreleri IALA önerisine göre türetilir. Kartta bu açıkça yazar.
  - **Ritim periyotla çelişiyorsa:** Birkaç kayıtta ritmin toplamı periyotla uyuşmuyor. Bunlarda periyot esas alınır ve çelişki kartta belirtilir.
  - **Periyot ya da Mors harfi eksikse:** 29 ışıkta böyle. Ritim uydurulmaz; ışık haritada soluk ve kıpırtısız durur.
- **Faz:** Gerçekte fenerler birbirine eş zamanlı yanmaz. Her ışık, kimliğinden türetilen sabit bir faz kaymasıyla başlar. Böylece aynı ritimdeki ışıklar birlikte çakmaz, sayfa her açılışta da aynı görünür.
- **Kıyı:** Natural Earth 10m kara verisi (kamu malı) bölgeye kırpılır (Sutherland–Hodgman) ve sadeleştirilir (Douglas–Peucker). Kıyılarımızda tolerans 350 metre, uzak kıyılarda 3 kilometredir. Harita Mercator izdüşümüyle çizilir. Kara katmanı yalnız görüş değişince yeniden çizilir; her karede yalnız ışıklar çizilir.
- **Sektör:** Fener listelerinde sektörler denizden ışığa bakılan kerterizle verilir. Kama bu yüzden ters yöne, ışığın denize yayıldığı tarafa çizilir.
- **Yük:** Çizim saniyede en çok 30 kez yapılır. Sekme gizlenince durur.
- **Adres satırı:** Seçili ışık, görüş ve süzgeç adreste durur. Tarayıcı belleğine bir şey yazılmaz.

**Seyirde kullanılmaz.** OSM verisi gönüllülerce girilir. Eksik, eski ya da hatalı olabilir. Gerçek seyir için güncel resmî fener listesine ve haritalara bakılır.

## Kontroller

- **Dokun / tıkla:** ışığın kartını aç. Boş yere dokunmak kartı kapatır.
- **Sürükle, tekerlek, iki parmak, çift tık:** kaydır ve yakınlaş. Yakında fener adları görünür.
- **Fener ara:** ad ya da fener listesi numarasıyla (ör. `E 4902`) bul ve oraya uç.
- **Yalnız fenerler:** liman ışıklarını gizler. **Rastgele:** bir fener seçer.
- **Klavye:** harita odaktayken oklar kaydırır, `+` ve `−` yakınlaştırır. Boşluk duraklatır, Esc kartı kapatır.
- Hareket azaltma tercihi açıksa ışıklar duraklatılmış başlar.

## Arka plan

Osmanlı kıyılarında fenerlerin çoğu 1855'ten sonra Fransız bir şirketin, *Administration Générale des Phares de l'Empire Ottoman*'ın imtiyazıyla kuruldu. Bugün Kıyı Emniyeti Genel Müdürlüğü işletiyor. Ritimler bir fenerin kimliğidir; komşu fenerler karışmasın diye birbirinden farklı seçilir. Sektörlü ışıklar tehlikeli bölgeyi renkle gösterir: güvenli geçitte beyaz, kayalığa doğru kırmızı ya da yeşil.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `ritim.js` | ritim ayrıştırma, IALA süreleri, `Fl(2) W 10s` gösterimi, anlık durum, faz |
| `app.js` | izdüşüm, kara ve ışık çizimi, kart ve ritim şeridi, ses, etkileşim, adres |
| `veri.js` | üretilmiş veri: kara halkaları ve ışıklar |
| `veri/` | Overpass sorgusu ve `veri.js`'i üreten Python betiği |

## Kaynak ve lisans

- Işık verisi: © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/). `veri.js` bu verinin türetilmiş bir veritabanıdır ve aynı lisansla paylaşılır.
- Kıyı: [Natural Earth](https://www.naturalearthdata.com/), kamu malı.
- Bir ad düzeltmesi var: OSM'de yalnız Arapça adı olan `E 5917` ışığı Arsuz'daki Hınzır Burnu'dur.

---

<sub>Bağımlılık yok: dosyaları bir statik sunucuda aç ya da depo kökünde `npm run dev` çalıştır. Tezgâh'ın bir ilmeği.</sub>
