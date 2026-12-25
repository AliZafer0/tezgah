# Kuyumcu Terazisi

![Kuyumcu Terazisi](cover.jpg)

**[Canlı aç](https://py.execore.cloud/projects/kuyumcu-terazisi/)** · [Galeride önizle](https://py.execore.cloud/#/onizleme/kuyumcu-terazisi) · [← Tezgâh](../../README.md)

> Altınlardan biri sahte. Terazi yalan söylemez, ama her şeyi de söylemez.

## Ne yapar?

Kuyumcunun tezgâhında bir avuç Cumhuriyet altını var, biri sahte: 0,35 gram ağır ya da hafif. Elde iki kefeli bir terazi ve sınırlı tartı hakkı var.

- Altına dokunup seç, sonra **Sola**, **Sağa** ya da **Masaya** gönder. Ya da sürükleyip kefeye (tezgâhtaki kutuya ya da sahnedeki kefenin üstüne) bırak.
- **Tart** kirişin kilidini açar. Kiriş mesnet bıçağının üstünde sallanır ve durur; ibre ölçekte farkı gösterir. Altınlara dokununca kiriş yeniden kilitlenir, tıpkı gerçek terazide yük konurken kirişin askıya alınması gibi.
- **İşaret** seçili altınlara not düşer: ✓ gerçek, ↑ ağır olabilir, ↓ hafif olabilir, ↕ ikisi de. Sağ tıkla da değişir.
- **Tartı defteri** her tartıyı ve kalan olasılık sayısını yazar.
- **Sahteyi göster**: altını seç; sahtenin ağır mı hafif mi olduğu bilinmiyorsa onu da söyle.

Seviyeler:

| Seviye | Altın | Sahte | Tartı |
| --- | --- | --- | --- |
| Çırak | 9 | hafif | 2 |
| Kalfa | 12 | ağır mı hafif mi bilinmiyor | 3 |
| Usta | 13 + ayarı damgalı bir mühürlü altın | bilinmiyor | 3 |
| Üstat | 39 | bilinmiyor | 4 |

Hepsi sınırda: bir altın fazlası verilen tartıyla her durumda çözülmez.

**Kurnaz terazi** (varsayılan) sahteyi baştan seçmez. Her tartıda, o ana kadarki bütün sonuçlarla tutarlı olasılıklardan en çoğunu açık bırakan sonucu verir. Bu yüzden şansla kazanılmaz: her sonuçta kalan tartılara sığan bir yol bulmak gerekir. Erken tahmin edersen terazi senin seçmediğin bir olasılığı seçer. **Dürüst terazi** sahteyi baştan belirler.

**İpucu** o anki duruma göre her sonuçta işe yarayan bir tartı önerir, ikinci basış altınları kefelere koyar.

## Nasıl çalışır?

### Terazi ([`terazi.js`](terazi.js))

Kiriş mesnet bıçağı üstünde döner. Ağırlık merkezi mesnedin `d = 2,1 mm` altındadır, kiriş eğildikçe bu ağırlık onu geri çeker. Uç bıçakları mesnetle aynı çizgide olduğu için yük duyarlılığı değiştirmez, yalnız kirişi ağırlaştırıp salınımı yavaşlatır. Hareket denklemi:

```
I θ̈ = (m_sol − m_sağ) g L cos θ − M g d sin θ − c θ̇
I = M L²/3 + (2 m_kefe + m_sol + m_sağ) L²
```

Dengede `tan θ = Δm · L / (M · d)`. 0,35 g fark, 13 cm kol, 250 g kirişle yaklaşık 5°: göz ibrede rahatça görür. Altın sayıları eşit değilse fark gramlarcadır ve kiriş 12°'deki dayanağa yaslanır. Sönüm boş terazide ζ ≈ 0,3'tür: kiriş üç dört kez sallanıp durur. Gerçek terazi dakikalarca sallanabildiği için zaman 2,4 kat hızlı akar.

Kefeler zincirle asılı sarkaçlardır; kiriş ucunun yatay ivmesiyle sallanırlar. Hesap 4 ms'lik adımlarla yapılır; terazi durunca çizim de durur. "Hareketi azalt" açıksa kiriş doğrudan denge açısına geçer.

### Bulmaca ([`cozucu.js`](cozucu.js))

Bir olasılık "şu altın sahte, şu yönde"dir; 12 altında 24 olasılık vardır. Her tartı üç sonuç verir (sol ağır, sağ ağır, denge), olasılıkları üçe ayırır. r tartıyla en çok 3ʳ olasılık ayırt edilir. Bilinmeyen yönde gerçek sınır biraz daha dardır: ilk tartıda dengeyle kalan altınları karşılaştıracak gerçek altın yoktur. Bu yüzden 3 tartıyla 13 değil 12 altın çözülür; mühürlü bir gerçek altın verilirse 13.

Çözücü durumu yalnız sınıf sayılarıyla tutar:

- **B:** ağır da hafif de olabilir.
- **A:** yalnız ağır olabilir.
- **H:** yalnız hafif olabilir.
- **G:** gerçek.

Bir tartı her sınıftan kaç altının sola ve sağa konduğudur; eksik taraf gerçek altınla tamamlanır. Sol ağır basarsa kalanlar "soldaki B ve A'lar ağır" ile "sağdaki B ve H'ler hafif" olur. Denge çıkarsa kefedekilerin hepsi gerçektir. Çözücü her olası tartıyı dener ve üç sonucun da kalan tartılarla çözülüp çözülmediğine özyinelemeyle bakar. Sonuçlar not edilir (memo), ayna tartılar atlanır, 3ʳ sınırını aşan dal hiç açılmaz. Bütün seviyeler birkaç milisaniyede çözülür. Bir altın fazlasının çözülmediğini de aynı çözücü gösterir.

Kurnaz terazi aynı ayırmayı kullanır: üç kümenin en büyüğünü seçer. Bu, oyuncunun karşısına çıkabilecek en kötü durumdur. Bir strateji ona karşı kazanıyorsa her sahteye karşı kazanır.

## Bilinen sınırlar

- Mühürlü altın dışında oyuncunun bildiği gerçek altınlar da kefeyi denkleştirmek için kullanılabilir. Çözücü de bunları kullanır, ama ipucu bunun yerine her zaman en az altınlı tartıyı aramaz, ilk bulduğunu verir.
- Fizikte bıçak sürtünmesi ve kirişin esnemesi yoktur.
