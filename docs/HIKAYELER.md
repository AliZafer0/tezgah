# Tezgâh Hikâyeleri (2027) — genişletme planı

Durum: **yalnız altyapı hazır, bölüm geliştirilmedi.** Günlük deney akışı değişmedi.

## Ne var

- `playground.json` içinde isteğe bağlı alan: `"seri": { "id": "hikayeler-2027", "bolum": 1 }`.
  Doğrulama `scripts/lib/projects.mjs` içinde; hatalı değer uyarıyla yok sayılır, deney yine listelenir.
- Seri tanımı: `apps/hub/src/seriler.js` (`ad`, `aciklama`, `bolumSayisi: 12`).
- Galeri ana sayfasında "Tezgâh Hikâyeleri" bölümü yalnız en az bir bölüm **yayımlanınca** görünür;
  bölümler numara sırasıyla listelenir, "n / 12 bölüm yayında" yazar. Bölüm yoksa hiçbir şey görünmez.
- Her bölüm sıradan bir deneydir: kendi klasörü, kendi adresi, kendi README'si. Kategori, teknik ve
  ayrıntı sayfası diğer deneylerdeki gibi kendiliğinden oluşur.

## Bir bölüm eklemek

1. `npm run create:project -- <slug>` ile deneyi her zamanki gibi oluştur.
2. `playground.json`'a `"seri": { "id": "hikayeler-2027", "bolum": <1-12> }` ekle.
3. README'de her deneydeki gibi `## Ne yapar?` ve `## Nasıl çalışır?` bölümlerini yaz; ayrıntı sayfası bunlardan üretilir.

## Açık kararlar (kullanıcıya ait)

- Bölüm konuları ve yayın günleri.
- Bölümlerin ayrıca bir "hikâye metni" sayfası isteyip istemediği (şimdilik README yeterli).
