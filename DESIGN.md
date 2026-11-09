# Lifemaxxing tasarım dili

**Hedef:** sakin, temiz ve taranabilir bir arayüz. Liquid Glass yalnızca navigasyonda kullanılır,
geri kalan her şey nötr zemin, tek vurgu rengi ve güçlü tipografiyle taşınır.

Bu belge alınmış kararların tek kaynağıdır. Token'lar `src/theme/tokens.ts` içinde yaşar;
bu belgeyle çelişirse belge kazanır ve kod güncellenir.

---

## 0. Karar özeti

| Konu | Karar |
|---|---|
| Arka plan | Nötr soğuk gri + üst köşede tek, statik, çok soluk accent ışıması |
| Renk | Tek accent (yeşil). Alanlar (Beden, Zihin…) renkle değil ikon + etiketle ayrışır |
| Liste yapısı | Gruplanmış liste: bölüm başına tek yüzey, satırlar arası hairline ayraç |
| Cam kapsamı | Sadece navigasyon: tab bar, FAB, bottom sheet |
| Tipografi | Tek aile (sistem fontu), 6 boyut, tabular rakamlar |
| Ekleme akışı | FAB → cam bottom sheet (tür seçimi + form) |
| Koyu tema | Koyu lacivert-gri; derinlik açıklık farkıyla |
| Doku | Yok |

---

## 1. Renk

### 1.1 60-30-10

| Pay | Rol | Token |
|---|---|---|
| %60 | Zemin | `background` |
| %30 | Yapı: gruplu liste yüzeyleri, ayraçlar, ikincil metin | `surface`, `separator`, `textSecondary` |
| %10 | Vurgu: tamamlama, ilerleme, birincil buton, aktif tab | `accent` |

Ekranda accent'ten başka doygun renk olmaz. Tek istisna semantik renklerdir (1.3).
**Komşuluk kontrastı:** her şey renkliyse hiçbir şey öne çıkmaz. Varsayılan durum gridir;
yalnızca tamamlanan, aktif veya kritik olan renklenir.

### 1.2 Palet

| Token | Açık | Koyu |
|---|---|---|
| `background` | `#F2F3F5` | `#0E1014` |
| `surface` (gruplu liste, sheet fallback) | `#FCFCFD` | `#171A20` |
| `surfacePressed` | `#ECEDF0` | `#1F232B` |
| `separator` | `rgba(20,22,26,0.08)` | `rgba(255,255,255,0.08)` |
| `text` | `#14161A` | `#ECEEF2` |
| `textSecondary` | `#5B616B` | `#9AA1AC` |
| `textTertiary` | `#8A9099` | `#6B727D` |
| `iconMuted` (alan ikonları) | `#7A808A` | `#8A919C` |
| `accent` | `#16A34A` | `#30C26A` |
| `onAccent` | `#FFFFFF` | `#06210F` |
| `accentGlow` (zemin ışıması) | `#16A34A` @ %10 | `#30C26A` @ %14 |

Kurallar:
- **Saf siyah (`#000`) yok.** Koyu temada saf beyaz yalnızca `onAccent` gibi en yüksek öncelikli yerlerde kullanılır; metin `#ECEEF2`.
- **Koyu tema bir ters çevirme değildir.** Yüzeyler zeminden bir kademe *açıktır*. Koyu temada gölge kullanılmaz, derinlik açıklık farkıyla verilir.
- Açık temada accent üzerindeki beyaz metin yalnızca ≥17 pt semibold kullanılır (büyük metin, kontrast ≥ 3:1). Küçük accent metin gerekiyorsa `#15803D` kullanılır.

### 1.3 Semantik renkler

| Anlam | Renk | Kullanım |
|---|---|---|
| Başarı | `accent` | Tamamlama, seri |
| Yıkıcı | `#E5484D` | Silme, sıfırlama. Accent asla silme butonunda kullanılmaz |
| Uyarı | `#F5A524` | Seri tehlikede, kaçırılan gün |

### 1.4 Arka plan

- Düz `background` + sağ üst köşede tek bir radial `accentGlow` (ekran genişliğinin ~%120'si çapında, statik).
- Hareketli blob, çoklu gradient ya da noise dokusu **yok**.
- Işıma cama arkasında kıracak hafif bir ton verir; içerik alanında neredeyse fark edilmez.

---

## 2. Tipografi

Tek aile: sistem fontu (iOS'ta SF Pro, Android'de Roboto). Serif ya da Rounded yok.

| Stil | Boyut / satır | Ağırlık | Harf aralığı | Kullanım |
|---|---|---|---|---|
| `largeTitle` | 34 / 40 | 700 | −0.8 (≈ %−2.4) | Ekran başlığı |
| `title` | 22 / 26 | 600 | −0.4 | Sheet başlığı, büyük değer |
| `headline` | 17 / 22 | 600 | −0.2 | Satır başlığı, buton |
| `body` | 17 / 22 | 400 | 0 | Gövde (iOS taban boyutu) |
| `subhead` | 15 / 20 | 400 | 0 | Satır alt metni |
| `caption` | 13 / 18 | 500 | 0 | Bölüm başlığı, tarih, meta |

- **En fazla bu 6 stil.** Yeni boyut eklemek yerine mevcut stillerden biri seçilir.
- Büyük başlıklarda satır yüksekliği %110–120 aralığındadır.
- Rakamlar her yerde `fontVariant: ['tabular-nums']`.
- Bölüm başlıkları büyük harf değil, `caption` + `textSecondary`.
- **İkon = satır yüksekliği:** `body`/`headline` yanında 22 px ikon. İkon ile metin arası 12 px.
- Metin duvarı yok: açıklama yerine ikon, ilerleme çubuğu veya sayı kullanılır.

---

## 3. Boşluk ve düzen

### 3.1 4/8 ızgarası

`4 · 8 · 12 · 16 · 24 · 32 · 48`. Bunların dışında değer kullanılmaz.

| Kullanım | Değer |
|---|---|
| Ekran yan boşluğu | 16 |
| Başlık ↔ alt metin | 4–8 |
| Bölüm başlığı ↔ grup | 8 |
| Bölümler arası | 32 |
| Satır iç dolgusu | 12 dikey · 16 yatay |

### 3.2 Düzen kuralları

- **Tek yön (1D):** her bölüm ya dikey yığındır ya da yatay kaydırmadır. Izgara/matris yok.
- **Çift kapsayıcı yasak:** yüzey içinde yüzey olmaz. Gruplama yüzeyle değil ayraç ve boşlukla yapılır.
- **Kenara kilitleme (edge locking):** metin sola, değer/durum sağa hizalanır (fiş ilkesi). Ortalanmış içerik yalnızca boş durumlarda.
- **Bir ekran = bir işlev.** Ek işlemler bottom sheet'te yapılır.

---

## 4. Yüzeyler ve şekil

### 4.1 Gruplanmış liste

İçerik katmanının tek yapı taşı. Kart içinde kart, renkli hücre ya da ayrı ayrı kartlar yok.

```
Sıradaki                                   ← caption, textSecondary
┌──────────────────────────────────────┐
│ [ikon]  20 sayfa oku              ○  │   ← headline + subhead
│         Zihin · Atomic Habits        │
│      ────────────────────────────────│   ← ayraç ikonun sağından başlar
│ [ikon]  3 L su                    ○  │
│         Beden · 1.8 / 3 L            │
└──────────────────────────────────────┘
```

- Yüzey: `surface`, yarıçap 20, `borderCurve: 'continuous'`. Açık temada kenarlık veya gölge yok; koyu temada ayrışma açıklık farkıyla gelir.
- Ayraç: `separator`, hairline, metin hizasından başlar (ikonun altına girmez).
- Satır min. yüksekliği 56. Tüm satır dokunma alanıdır.
- Alan ikonu `iconMuted` rengindedir, kutusuz. Tamamlanan satırda başlık `textSecondary` olur, check `accent` ile dolar.

### 4.2 Köşeler

| Eleman | Yarıçap |
|---|---|
| Gruplu liste | 20 |
| Bottom sheet (üst köşeler) | 32 |
| Buton, FAB, tab bar, segment, chip | Kapsül |
| İç içe şekil | `concentric(dış, boşluk)` = dış − boşluk |

---

## 5. Liquid Glass

### 5.1 Kapsam: yalnızca navigasyon

| Cam | Cam değil |
|---|---|
| Tab bar (iOS 26'da native, scroll'da küçülür) | Ekran başlığı (zeminde büyük başlık) |
| FAB (tek, accent tint'li) | Gruplu listeler, grafikler |
| Bottom sheet | Segment kontrol, filtreler, chip'ler |

- Camın üstüne cam konmaz. Sheet içindeki kontroller düz yüzey ya da metin olur.
- Ekranda en fazla **bir** tint'li cam vardır: FAB.

### 5.2 Platform kademeleri

`useGlassCapability()` → `GlassSurface` otomatik uyar.

| Seviye | Nerede | Görünüm |
|---|---|---|
| `liquid` | iOS 26+ | Native `GlassView` |
| `blur` | iOS < 26, Android 12+, web | Blur + yarı saydam dolgu + ince ışık kenarı |
| `solid` | Reduce Transparency açık | Opak `surface`, aynı şekil |

Fallback camda specular gradient yumuşak tutulur; göze batan parlama yok.

---

## 6. Bileşen durumları

Her etkileşimli eleman en az şu durumlara sahiptir:

| Durum | Görünüm |
|---|---|
| Default | Baz renk |
| Hover (web) | Satırda `surfacePressed`, accent'te bir ton açık |
| Pressed | Satırda `surfacePressed`; buton/FAB'da ölçek 0.96, yaylı dönüş; accent bir ton koyu |
| Disabled | Opaklık %40, doygunluk sıfır, dokunma kapalı |
| Seçili | Segment/tab'da düz `surfacePressed` kapsül; renk yalnızca accent |

- **Dokunma hedefi** min. 44×44. Görsel olarak küçük olan elemanlar (check dairesi 24 px) daha büyük bir dokunma alanının içindedir.
- Butonlarda yatay dolgu ≥ 2 × dikey dolgu.
- Önemli eylemlerde hafif haptic geri bildirim verilir.

---

## 7. Hareket

- Doğrusal easing yok. Her şey yaylı: `press` (snappy) ve `morph` (yumuşak).
- **İyimser UI:** alışkanlık işaretlenince arayüz anında güncellenir, satır yaylı geçişle "Tamamlanan" grubuna kayar.
- Bottom sheet aşağıdan açılır, arkadaki ekran %95 ölçeğe inip hafifçe kararır, aşağı kaydırmayla kapanır.
- Kaydırma jestinin olduğu her yerde aynı işi yapan bir buton da bulunur (ör. kaydırarak silme + düzenleme modunda sil).
- Geri alınamayan eylemler (hesap silme, tüm veriyi sıfırlama) basit buton yerine kaydırarak onaylama ister.
- `useReducedMotion()` açıksa ölçek ve kayma animasyonları opaklık geçişine iner.

---

## 8. Ekranlar

### 8.1 Bugün

```
[accentGlow]
Pazartesi, 9 Kasım                          ← caption
Bugün                                       ← largeTitle
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━──────── 2/7   ← tek satır ilerleme (accent + track)

Sıradaki
┌ gruplu liste ┐
Tamamlanan
┌ gruplu liste ┐
                                        (+) ← cam FAB
[      cam tab bar      ]
```

- Alan özeti kartı **yok**; alan bilgisi satır alt metninde yer alır.
- Seri ("12 gün") başlığın sağ tarafında `subhead` + küçük alev ikonu olarak, kenara kilitli durur.

### 8.2 İlerleme

- Üstte cam olmayan segment kontrol: Hafta · Ay · Yıl.
- Grafik tek bir yüzeyde: tamamlanan kısım `accent`, kalan kısım `separator` tonunda. Gradient yok.
- İstatistikler gruplu liste satırı olarak, sol etiket / sağ değer:

```
┌──────────────────────────────────────┐
│ Seri                          12 gün │
│ Tamamlama                        %71 │
│ En güçlü alan                  Beden │
│ Gelişecek alan                Sosyal │
└──────────────────────────────────────┘
```

### 8.3 Ekleme sheet'i

- FAB → yarım yükseklikte cam sheet. Üstte tür seçimi (Alışkanlık · Hedef · Günlük), altında form.
- Birincil eylem sheet'in altında tam genişlik, accent dolgulu kapsül ("Ekle").
- Aşağı kaydırma veya dışarı dokunmayla kapanır.

### 8.4 Boş durumlar

- **İlk kullanım:** ortada kısa bir cümle + FAB'a işaret eden ipucu ("İlk alışkanlığını ekle").
- **Sonuçsuz arama/filtre:** ikon + "Sonuç yok" + filtreyi temizle butonu.

---

## 9. Erişilebilirlik

- Metin kontrastı ≥ 4.5:1, büyük metin ≥ 3:1. `textTertiary` yalnızca dekoratif/meta bilgi için.
- Dynamic Type'a saygı: sabit yükseklikli metin kapsayıcısı yok.
- Reduce Transparency → `solid` cam. Reduce Motion → opaklık geçişleri.
- Tüm ikon butonlarında `accessibilityLabel`; check satırlarında `accessibilityRole="checkbox"`.

---

## 10. Yeni ekran / bileşen kontrol listesi

- [ ] Accent dışında doygun renk var mı? Varsa kaldır (semantik değilse).
- [ ] Yüzey içinde yüzey var mı? Ayraç ya da boşlukla değiştir.
- [ ] Boşluklar 4/8 ızgarasında mı? Bölümler arası 32 mi?
- [ ] Metin sola, değer sağa kilitli mi?
- [ ] 6 tipografi stili dışında boyut var mı?
- [ ] Cam kullandıysan bu bir navigasyon elemanı mı?
- [ ] Default / pressed / disabled durumları tanımlı mı? Dokunma alanı ≥ 44 mi?
- [ ] Koyu temada yüzey zeminden açık mı? Saf siyah var mı?

---

## 11. Mevcut koddan geçiş

Bu kararlar mevcut kodun bir kısmını değiştiriyor. Henüz uygulanmadı:

| Şu an | Olacak |
|---|---|
| `src/theme/tokens.ts` — krem/lavanta palet, `peach` ikincil renk | Bölüm 1.2'deki palet; `peach` kalkar, `success` = `accent` |
| Accent lavanta (`#7651BD` / `#A78BFA`) | Accent yeşil (`#16A34A` / `#30C26A`) |
| `fonts`: Fraunces (serif başlık) + Inter | Tek aile: sistem fontu. Fraunces ve `@expo-google-fonts/*` kalkar |
| `type` ölçeği (`hero`, `display`…) | Bölüm 2'deki 6 stil |
| `Card` ile ayrı ayrı kartlar (`QuestCard`, `AreaCard`…) | Gruplanmış liste (bölüm 4.1); kart içinde kart yok |
| Alan renkleri (area color dolguları) | Gri ikon + etiket; renk yalnızca accent |
| `FloatingTabBar` (opak `tabBar` dolgusu) | Cam tab bar (`GlassSurface`), iOS 26'da native |
| `Sheet` (opak) | Cam bottom sheet; `goal/new` modal'ı FAB → sheet akışına taşınır |
| `BarChart` | Tek accent + track, gradient yok |

Liquid Glass bileşenlerinin (`GlassSurface`, `GlassGroup`, `GlassButton`, `useGlassCapability`)
ilk uygulaması `070c5e1` commit'inde duruyor; geçişte buradan alınabilir. Gereken paketler:
`expo-glass-effect`, `expo-blur`.
