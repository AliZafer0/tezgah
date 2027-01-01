// Bulmaca sözlüğü: her satır "SÖZCÜK|tanım". Tanımlar bu proje için yazıldı.
// Sözcükler büyük harfle ve şapkasız yazılır (ızgarada Â/Î/Û yok); yalnız Türk alfabesinin 29 harfi.
const HAM = `
ADA|Dört yanı suyla çevrili kara parçası
ARI|Bal yapan böcek
AŞI|Hastalığa karşı bağışıklık kazandıran madde
ATA|Dede, ecdat
AYI|Kış uykusuna yatan iri memeli
BAL|Arının ürettiği tatlı
BAŞ|Vücudun en üst bölümü
BEL|Gövdenin kalça üstündeki ince yeri
BOY|Uzunluk; aynı soydan gelen topluluk
BUZ|Donmuş su
CAM|Pencereye takılan saydam madde
CAN|Yaşama gücü
ÇAM|Yaprağını dökmeyen, iğne yapraklı ağaç
ÇAY|Demlenerek içilen içecek; küçük akarsu
ÇİT|Bahçeyi çevreleyen engel
ÇÖL|Kumla kaplı kurak yer
DAĞ|Çevresinden çok yüksek yer şekli
DEF|Zilli, çerçeveli vurmalı çalgı
DİL|Tat alma organı; lisan
DİŞ|Çiğneme organı
DİZ|Bacağın büküldüğü eklem
DUA|Tanrı'ya yakarış
DÜŞ|Uykuda görülen şey
ELA|Sarıya çalan açık kahverengi (göz)
FAL|Gelecekten haber verme iddiası
GÖL|Karayla çevrili durgun su
GÖZ|Görme organı
GÜL|Dikenli, kokulu çiçek
GÜZ|Sonbahar
HAL|Sebze ve meyvenin toptan satıldığı yer
HAN|Yolcuların konakladığı eski yapı
HAT|Güzel yazı sanatı; çizgi
HUY|Mizaç, yaradılış
İKİ|Birden sonra gelen sayı
İLK|Sırada başta olan
JET|Tepkili uçak
KAN|Damarlarda dolaşan sıvı
KAR|Kışın yağan beyaz yağış; kazanç
KAŞ|Gözün üstündeki kıllar
KAZ|Uzun boyunlu kümes hayvanı
KEK|Fırında pişen kabarık tatlı
KIŞ|Yılın en soğuk mevsimi
KİN|Sürüp giden düşmanlık duygusu
KOL|Omuzdan ele uzanan uzuv
KÖK|Bitkinin topraktaki bölümü
KUM|Sahili kaplayan ince taneler
KUŞ|Kanatlı, tüylü hayvan
KÜP|Altı yüzü kare olan cisim; büyük toprak kap
LAF|Söz, lakırdı
LİF|İnce iplik biçiminde yapı
MAÇ|Karşılaşma
MİL|Deniz uzaklık birimi; akarsuyun taşıdığı ince çamur
MUM|Fitilli aydınlatma aracı
MUZ|Sarı kabuklu tropik meyve
NAR|Taneli, kırmızı güz meyvesi
NEM|Rutubet
NEY|Kamıştan yapılan üflemeli çalgı
NUR|Işık, aydınlık
OBA|Göçebe çadırlarından oluşan topluluk
ODA|Evin bölümlerinden her biri
OVA|Düz ve geniş ekili alan
OYA|İğneyle yapılan ince süs işi
PİL|Elektrik veren küçük araç
PUL|Mektuba yapıştırılan damga
RAF|Eşya konan yatay tahta
SAÇ|Başta biten kıllar
SAZ|Bağlama; bataklık bitkisi
SEL|Ani ve şiddetli su baskını
SES|Kulakla duyulan titreşim
SIR|Gizli tutulan şey
SİS|Yere inmiş bulut
SÜT|Yavruyu besleyen beyaz sıvı
ŞAH|Satrançta en önemli taş
ŞAL|Omuza alınan örtü
ŞEF|Bir işin başındaki kişi
ŞİŞ|Kebap pişirilen demir çubuk
TAÇ|Hükümdarın başına taktığı süs
TAŞ|Sert mineral kütlesi
TAY|Atın yavrusu
TEK|Çift olmayan
TEL|Metalden ince uzun iplik
TOP|Yuvarlak oyun aracı
TUZ|Yemeğe tat veren beyaz madde
VAN|Kedisiyle ünlü doğu ili
YAY|Ok atma aracı; esnek metal parça
YAZ|Yılın en sıcak mevsimi
YOL|Gidip gelinen yer
YÜN|Koyundan kırkılan lif
YÜZ|Doksan dokuzdan sonra gelen sayı; surat
ZAR|Tavlada atılan küp
ZİL|Çalınca ses veren araç
BEŞ|Dörtten sonra gelen sayı
BİN|On kere yüz
ÇİĞ|Sabahları otlarda biriken damlacıklar; pişmemiş
ALP|Yiğit, kahraman
ERK|Güç, iktidar
MAT|Parlak olmayan; satrançta oyunun sonu
TİN|Ruh
ALTI|Beşten sonra gelen sayı
ARPA|Bira ve yem yapımında kullanılan tahıl
AŞÇI|Yemek pişiren kişi
AVLU|Duvarla çevrili açık alan
AYVA|Tüylü kabuklu güz meyvesi
BABA|Çocuğun erkek ebeveyni
BACA|Dumanın çıktığı boru
BOZA|Darıdan yapılan ekşimsi kış içeceği
CAMİ|Müslümanların ibadet yeri
CUMA|Perşembeden sonraki gün
ÇATI|Yapının üst örtüsü
ÇİNİ|Sırlı süsleme karosu
ÇİVİ|Çakılan sivri metal
DERE|Küçük akarsu
DEVE|Hörgüçlü çöl hayvanı
DOLU|Buz taneleri hâlinde yağış; boş olmayan
DOST|Yakın arkadaş
EBRU|Su üstünde yapılan kâğıt süsleme sanatı
EKİM|Yılın onuncu ayı
ELÇİ|Bir devleti başka ülkede temsil eden kişi
ELLİ|Kırk dokuzdan sonra gelen sayı
ELMA|Kırmızısı da yeşili de olan ağaç meyvesi
EMEK|Bir iş için harcanan çaba
ERİK|Ekşi, küçük yaz meyvesi
ESER|Yapıt
ETEK|Belden aşağı giyilen giysi
FİDE|Dikilmek üzere yetiştirilen genç bitki
GECE|Güneşin batışından doğuşuna kadar süren zaman
GEMİ|Büyük deniz taşıtı
HALI|Yere serilen havlı dokuma
HAVA|Soluduğumuz gaz karışımı
HECE|Sözcüğün tek solukta söylenen parçası
İĞNE|Dikiş aracı
İNCİ|İstiridyede oluşan değerli süs
İNEK|Süt veren dişi sığır
İPEK|Kozadan çekilen parlak lif
KALE|Surlu savunma yapısı; futbolda gol yeri
KALP|Kanı pompalayan organ
KAPI|Girip çıkılan açıklık
KARS|Kaşarıyla ve Ani Harabeleri'yle ünlü il
KAYA|Büyük taş kütlesi
KEDİ|Miyavlayan ev hayvanı
KEÇİ|Sarp kayalara tırmanan, kıl veren hayvan
KENT|Şehir
KIRK|Otuz dokuzdan sonra gelen sayı
KURT|Sürü hâlinde avlanan yabani hayvan
KUTU|Kapaklı kap
KUZU|Koyunun yavrusu
LALE|Osmanlı'nın simge çiçeği
MART|Yılın üçüncü ayı
MASA|Üzerinde yemek yenen ya da yazı yazılan mobilya
MAVİ|Gökyüzünün rengi
MEŞE|Palamut veren, sert odunlu ağaç
NANE|Serinletici kokulu ot
NEŞE|Sevinç
OCAK|Yılın ilk ayı; ateş yakılan yer
ODUN|Yakacak ağaç parçası
OKEY|Taşlarla dört kişi oynanan oyun
OKUL|Eğitim verilen kurum
OMUZ|Kolun gövdeye bağlandığı yer
ORDU|Silahlı kuvvetler; fındığıyla bilinen Karadeniz ili
OTUZ|Yirmi dokuzdan sonra gelen sayı
ÖĞLE|Günün ortası
ÖYKÜ|Hikâye
PARA|Alışverişte kullanılan değer aracı
PİDE|Fırında pişen yassı ekmek
RENK|Kırmızı, mavi, yeşil gibi
RİZE|Çayıyla ünlü Karadeniz ili
SAAT|Zamanı gösteren araç
SALI|Pazartesiden sonraki gün
SARI|Limonun rengi
SÜRÜ|Birlikte otlayan hayvan topluluğu
ŞAİR|Şiir yazan kişi
ŞANS|Talih
ŞİİR|Dizelerden oluşan edebî tür
TAVA|Kızartma kabı
TEPE|Küçük dağ
UÇAK|Havada uçan taşıt
ULAK|Haber götüren kişi
UMUT|Ümit
USTA|İşinin ehli, çırağı yetiştiren kişi
UYKU|Bedenin dinlendiği bilinçsiz hâl
ÜZÜM|Bağda yetişen salkımlı meyve
VADİ|İki dağ arasındaki uzun çukur
VAZO|Çiçek konan kap
YEDİ|Altıdan sonra gelen sayı
YUVA|Kuşun barınağı
AKIL|Düşünme ve anlama gücü
ALTIN|Sarı renkli değerli maden
ASLAN|Yeleli, iri yırtıcı kedi
AYDIN|İnciriyle ünlü Ege ili
AYRAN|Yoğurtla yapılan içecek
ADANA|Kebabıyla ünlü Çukurova ili
AKŞAM|Günün son saatleri
BADEM|Ağacı erken çiçek açan yemiş
BAHAR|Kıştan sonra gelen mevsim
BAHÇE|Çiçek ve ağaç yetiştirilen yer
BAKIR|Kızıl renkli metal
BALIK|Solungaçla soluyan su hayvanı
BARIŞ|Savaşın sona ermesi, esenlik
BEYAZ|Karın rengi
BEYİN|Düşünmeyi sağlayan organ
BİBER|Acısı da tatlısı da olan sebze
BIÇAK|Kesici araç
BİLGİ|Öğrenilmiş şeylerin tümü
BİLYE|Cam misket
BOĞAZ|İki denizi bağlayan dar su yolu; gırtlak
BÖREK|Yufkayla yapılan hamur işi
BULUT|Gökte yüzen su damlacığı kümesi
BURSA|Uludağ'ın eteğindeki il
BURUN|Koku alma organı; denize uzanan kara ucu
BUZUL|Yavaşça akan kalın buz kütlesi
CEVİZ|Beyne benzeyen kabuklu yemiş
ÇADIR|Kumaştan taşınabilir barınak
ÇARŞI|Dükkânların sıralandığı alışveriş yeri
ÇATAL|Dişli yemek aracı
ÇEKİÇ|Çivi çakma aracı
ÇEŞME|Suyu akan yapı
ÇİÇEK|Bitkinin renkli, kokulu bölümü
ÇİLEK|Kırmızı, küçük taneli meyve
ÇOBAN|Sürü güden kişi
ÇORBA|Yemeğe başlarken içilen sıcak yemek
ÇORUM|Leblebisiyle ünlü il
DAMLA|Küçük sıvı taneciği
DAVUL|Tokmakla çalınan büyük vurmalı çalgı
DEFNE|Yaprağı yemeğe konan ağaç
DEMİR|Paslanabilen sert metal
DENİZ|Büyük tuzlu su kütlesi
DOKUZ|Sekizden sonra gelen sayı
DOLMA|İçi pirinçle doldurulan sebze yemeği
DUDAK|Ağzın kenarı
DUVAR|Yapının dikey bölümü
DÜĞME|Giysiyi ilikleyen küçük parça
DÜĞÜN|Evlenme töreni
EKMEK|Undan yapılan temel besin
ELMAS|En sert değerli taş
EYLÜL|Yılın dokuzuncu ayı
FIRIN|Ekmek pişirilen yer
GURUR|Övünç
GÜMÜŞ|Beyaz renkli değerli maden
GÜNEŞ|Dünya'ya ısı ve ışık veren yıldız
HAFTA|Yedi günlük süre
HAKİM|Yargıç
HALAY|Omuz omuza oynanan halk oyunu
HAMAM|Kubbeli yıkanma yeri
HAMSİ|Karadeniz'in ünlü küçük balığı
HATAY|Künefesiyle ünlü il
HAVUÇ|Turuncu kök sebze
HAYAL|Düş, imge
HELVA|Tahin ya da irmikle yapılan tatlı
HOROZ|Sabahları öten kümes hayvanı
HORON|Karadeniz halk oyunu
HUZUR|İç rahatlığı
İBRİK|Emzikli, kulplu su kabı
İNCİR|Aydın'ın ünlü meyvesi
İZMİR|Kordon'uyla ünlü Ege ili
KADER|Alın yazısı
KAĞIT|Üzerine yazı yazılan ince yaprak
KAHVE|Telvesiyle fala bakılan içecek
KALEM|Yazı yazma aracı
KARGA|Kara tüylü, gaklayan kuş
KASIM|Yılın on birinci ayı
KAŞIK|Çorba içilen araç
KAVAL|Çobanların çaldığı üflemeli çalgı
KAVUN|Kokulu, sarı etli yaz meyvesi
KAZAN|Büyük pişirme kabı
KEBAP|Şişte ya da közde pişen et
KEMİK|İskeleti oluşturan sert doku
KİLİM|Havsız, düz dokuma yaygı
KİLİT|Anahtarla açılan kapatma aracı
KİRAZ|Sapı ikili, kırmızı yaz meyvesi
KİTAP|Ciltli, basılı yapıt
KOYUN|Yünü için beslenen hayvan
KONYA|Mevlana Müzesi'nin bulunduğu il
KÖMÜR|Yakılan kara mineral
KÖPRÜ|İki yakayı birleştiren yapı
KUBBE|Yarım küre biçimli tavan
KULAK|İşitme organı
KUMAŞ|Dokunmuş bez
KÜREK|Kayık yürütme ya da toprak atma aracı
LİMAN|Gemilerin barındığı yer
LİMON|Ekşi, sarı meyve
LOKUM|Şekerli, yumuşak Türk tatlısı
LÜFER|İstanbul'un ünlü mevsim balığı
MAKAS|İki ağızlı kesme aracı
MANTI|Yoğurtla yenen küçük hamur bohçaları
MARTI|Kıyıların çığlıklı kuşu
MASAL|Olağanüstü olayları anlatan anlatı
MAYIS|Yılın beşinci ayı
MİDYE|İçi pilavla doldurulan kabuklu deniz hayvanı
MİMAR|Yapı tasarlayan kişi
MUTLU|Sevinçli
NEHİR|Denize dökülen büyük akarsu
NİSAN|Yılın dördüncü ayı
ORMAN|Ağaçlarla kaplı geniş alan
ÖRDEK|Yassı gagalı, yüzen kuş
ÖZGÜR|Bağımsız
ÖZLEM|Hasret
PAMUK|Kumaş yapılan bitkisel lif
PAZAR|Haftanın son günü; açık alışveriş yeri
PİLAV|Pirinçle yapılan yemek
PİLOT|Uçak kullanan kişi
PINAR|Kaynak, yer altından çıkan su
RAKAM|Sayıyı gösteren işaret
ROMAN|Uzun anlatı türü
SABAH|Günün ilk saatleri
SARAY|Hükümdarın oturduğu yapı
SEKİZ|Yediden sonra gelen sayı
SEPET|Örgü taşıma kabı
SEVGİ|Bağlılık ve yakınlık duygusu
SİMİT|Susamlı halka biçimli çörek
SİVAS|Kangal köpeğiyle ünlü il
SİYAH|Gecenin rengi
SOFRA|Yemek yenen yer
SOĞAN|Doğrarken göz yaşartan sebze
ŞAHİN|Keskin gözlü avcı kuş
ŞEKER|Tatlı, kristal besin
ŞUBAT|Yılın en kısa ayı
TABAK|Yemek konan yayvan kap
TAHTA|Kereste; okulda yazı yazılan yüzey
TARLA|Ekin ekilen toprak
TAVLA|Zarla oynanan oyun
TAVUK|Yumurtlayan kümes hayvanı
TERZİ|Giysi diken kişi
TİLKİ|Kurnazlığıyla bilinen hayvan
TURNA|Türkülere konu olan uzun bacaklı kuş
TURŞU|Sirkede ya da tuzlu suda bekletilen sebze
TÜRKÜ|Halk ezgisi
YAYLA|Yüksekteki yazlık otlak
YAZAR|Kitap yazan kişi
YEŞİL|Çimenin rengi
YILAN|Ayaksız sürüngen
YUNUS|Akıllı deniz memelisi
ZAFER|Utku
ZURNA|Davulun eşlik ettiği üflemeli çalgı
ARALIK|Yılın son ayı
BARDAK|Su içilen kap
BAYRAK|Bir ulusu simgeleyen gönder bezi
BERBER|Saç ve sakal kesen kişi
BULGUR|Kaynatılıp kırılmış buğday
BUĞDAY|Ekmeğin yapıldığı tahıl
BÜLBÜL|Gülle anılan, güzel öten kuş
ÇİFTÇİ|Toprağı ekip biçen kişi
DESTAN|Kahramanlık anlatan uzun şiir
DİRSEK|Kolun büküldüğü eklem
DOKTOR|Hekim
DÜRBÜN|Uzağı yakın gösteren araç
EDİRNE|Selimiye Camii'nin bulunduğu il
FINDIK|Karadeniz'in ünlü kabuklu yemişi
FINCAN|Kahve içilen küçük kap
FISTIK|Antep'in ünlü yemişi
HARİTA|Yeryüzünün küçültülmüş çizimi
KADİFE|Havlı, yumuşak kumaş
KAPTAN|Gemiyi yöneten kişi
KARPUZ|Yeşil kabuklu, kırmızı etli yaz meyvesi
KERVAN|Yük hayvanlarıyla yolculuk eden kafile
KIRAĞI|Soğukta otlarda oluşan buz kristalleri
KÖRFEZ|Karaya sokulmuş deniz parçası
KUZGUN|İri, parlak siyah kuş
LEYLEK|Baharla gelen göçmen kuş
MAĞARA|Kayada doğal oyuk
MANİSA|Mesir macunuyla ünlü il
MARDİN|Taş evleriyle ünlü il
MEKTUP|Zarfa konup gönderilen yazı
MERSİN|Tantunisiyle ünlü liman ili
MİNARE|Ezan okunan ince uzun kule
MİSKET|Bilye
PARMAK|Elin beş ucundan her biri
PEYNİR|Sütten yapılan kahvaltılık
PUSULA|Kuzeyi gösteren araç
RESSAM|Resim yapan kişi
RÜZGAR|Hava akımı
SAMSUN|Atatürk'ün 19 Mayıs 1919'da ayak bastığı il
SÖZLÜK|Sözcüklerin anlamlarını veren kitap
ŞELALE|Yüksekten dökülen su
ŞİMŞEK|Bulutlar arası elektrik parıltısı
TAKVİM|Günleri, ayları gösteren çizelge
TAVŞAN|Uzun kulaklı, hızlı koşan hayvan
TEMMUZ|Yılın yedinci ayı
TIRNAK|Parmak ucundaki sert örtü
TOPRAK|Bitkilerin yetiştiği yer yüzeyi
YAĞMUR|Buluttan düşen su damlaları
YAPRAK|Ağacın yeşil, yassı bölümü
YELKEN|Rüzgârla gemiyi yürüten bez
YILDIZ|Gece gökte parlayan gök cismi
YÜZYIL|Yüz yıllık süre
ZEYBEK|Ege'nin ağır halk oyunu
ZEYTİN|Yağı çıkarılan küçük meyve
TEZHİP|Kitap süsleme sanatı
AĞUSTOS|Yılın sekizinci ayı
AHTAPOT|Sekiz kollu deniz hayvanı
ANAHTAR|Kilidi açan araç
ANTALYA|Kaleiçi'siyle ünlü Akdeniz ili
BAKLAVA|Şerbetli, katmerli tatlı
BALIKÇI|Balık tutan kişi
DEMİRCİ|Demir döven usta
DOMATES|Kırmızı, sulu sebze
ERZURUM|Palandöken Dağı'nın bulunduğu il
HACİVAT|Karagöz'ün bilgiç arkadaşı
HAZİRAN|Yılın altıncı ayı
ISPANAK|Yeşil yapraklı sebze
KARAGÖZ|Gölge oyununun saf kahramanı
KESTANE|Kışın közlenen yemiş
KIRMIZI|Kanın rengi
KUYUMCU|Altın işleyen ya da satan kişi
MANGALA|Çukurlara taş dağıtılan eski akıl oyunu
PATATES|Kızartması sevilen yumru
PENCERE|Işık ve hava alan açıklık
SATRANÇ|Altmış dört karede oynanan oyun
TENCERE|Yemek pişirilen derin kap
TESTERE|Dişli kesme aracı
TRABZON|Sümela Manastırı'nın bulunduğu il
UÇURTMA|Rüzgârda uçurulan kâğıt oyuncak
MARANGOZ|Tahta işleyen usta
MERDİVEN|Basamaklı çıkış yolu
MİNYATÜR|Küçük boyutlu, ince işli resim
ÖĞRETMEN|Ders veren kişi
PORTAKAL|Turuncu, sulu kış meyvesi
YANARDAĞ|Lav püskürten dağ
YILDIRIM|Yere düşen şimşek
GÖKKUŞAĞI|Yağmurdan sonra görülen renkli yay
`;

/** @type {ReadonlyArray<{kelime: string, tanim: string}>} */
export const SOZLUK = Object.freeze(
  HAM.trim()
    .split('\n')
    .map((satir) => satir.split('|'))
    .filter(([k, t]) => k && t)
    .map(([kelime, tanim]) => Object.freeze({ kelime, tanim })),
);

export const HARFLER = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
