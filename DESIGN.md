# Lifemaxxing tasarım dili

**Hedef:** sakin, temiz ve taranabilir bir arayüz. Liquid Glass yalnızca navigasyonda kullanılır,
geri kalan her şey nötr zemin, tek vurgu rengi ve güçlü tipografiyle taşınır.

İkinci tema **Coral Stack** için bkz. [docs/coral-stack.md](docs/coral-stack.md); bu belge Lavender temasını anlatır.

Bu belge alınmış kararların tek kaynağıdır. Token'lar `src/theme/tokens.ts` içinde yaşar;
bu belgeyle çelişirse belge kazanır ve kod güncellenir.

---

## 0. Karar özeti

| Konu | Karar |
|---|---|
| Arka plan | Nötr soğuk gri + üst köşede tek, statik, çok soluk accent ışıması |
| Renk | Tek accent (lavanta). Alanlar (Beden, Zihin…) renkle değil ikon + etiketle ayrışır |
| Liste yapısı | Gruplanmış liste: bölüm başına tek yüzey, satırlar arası hairline ayraç |
| Cam kapsamı | Sadece navigasyon: üst bar, tab bar, bottom sheet |
| Tipografi | Tek aile (sistem fontu), 6 boyut, tabular rakamlar |
| Ekleme akışı | Üst bardaki "+" → o sekmenin eylemi (Bugün'de cam ekleme sheet'i) |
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
| `accent` | `#7651BD` | `#A78BFA` |
| `onAccent` | `#FFFFFF` | `#0E1014` |
| `accentGlow` (zemin ışıması) | `#7651BD` @ %10 | `#A78BFA` @ %16 |

Kurallar:
- **Saf siyah (`#000`) yok.** Koyu temada saf beyaz yalnızca `onAccent` gibi en yüksek öncelikli yerlerde kullanılır; metin `#ECEEF2`.
- **Koyu tema bir ters çevirme değildir.** Yüzeyler zeminden bir kademe *açıktır*. Koyu temada gölge kullanılmaz, derinlik açıklık farkıyla verilir.
- Açık temada accent `#7651BD`: beyaz metinle ve küçük accent metinle de kontrast ≥ 4.5:1.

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
| Buton, "+", tab bar, segment, chip | Kapsül |
| İç içe şekil | `concentric(dış, boşluk)` = dış − boşluk |

---

## 5. Liquid Glass

### 5.1 Kapsam: yalnızca navigasyon

| Cam | Cam değil |
|---|---|
| Üst bar: avatar · arama kapsülü · sekmenin "+"'sı (Odak hariç) | Ekran başlığı (zeminde büyük başlık) |
| Tab bar | Gruplu listeler, grafikler |
| "+" (tek, accent tint'li) | Segment kontrol, filtreler, chip'ler |
| Bottom sheet | |

- Camın üstüne cam konmaz. Sheet içindeki kontroller düz yüzey ya da metin olur.
- Ekranda en fazla **bir** tint'li cam vardır: üst bardaki "+".
- Üst bar parçaları ayrı cam şekillerdir (GlassContainer yok); birleşip çizgi gibi görünmezler.
- Arama yerinde genişler: avatar sola kayıp kaybolur, kapsül tam genişliğe uzar ve alana dönüşür, "+" dönerek "×" olur, ekran kararır ve kısayollar / sonuçlar belirir. "×" tersine çevirir.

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
| Pressed | Satırda `surfacePressed`; buton ve "+"da ölçek 0.96, yaylı dönüş; accent bir ton koyu |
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
[(avatar) (  Search           ) (+)]      ← cam üst bar
━━━━━━━━━━━━━━━━━━━━━━━━━━──── 2/7  🔥 14  ← ilerleme + seri, sağa kilitli

Bugünün görevleri
┌ gruplu liste ┐
Tamamlanan
┌ gruplu liste ┐
[      cam tab bar      ]
```

- Tarih ve selamlama ("Good evening, …") yok; ekran doğrudan görevlerle başlar.
- Alan özeti kartı **yok**; alan bilgisi satır alt metninde yer alır.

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

- Bugün'deki "+" → cam sheet: Hedef · Etkinlik · Not · Yaşam alanı. Diğer sekmelerde "+" doğrudan o sekmenin oluşturma ekranını açar.
- Birincil eylem sheet'in altında tam genişlik, accent dolgulu kapsül ("Ekle").
- Aşağı kaydırma veya dışarı dokunmayla kapanır.

### 8.4 Boş durumlar

- **İlk kullanım:** ortada kısa bir cümle + üst bardaki "+"ya işaret eden ipucu ("İlk alışkanlığını ekle").
- **Sonuçsuz arama/filtre:** ikon + "Sonuç yok" + filtreyi temizle butonu.

---

### 8.5 Onboarding

Duolingo'nun akış mantığı, bizim görsel dilimiz: maskot yok, karakteri metinler ve "yaşayan" ışıma taşır.

| # | Ekran | Not |
|---|---|---|
| 0 | Karşılama | "Get started" cihazda başlar; hesap en sonda |
| 1 | Adın ne? | Sonraki ekranlar ismiyle konuşur |
| 2 | Neyi değiştirmek istiyorsun? | Çoklu seçim → yaşam alanları |
| 3 | Günde ne kadar zaman? | 5/10/20/30 dk → hedef sayısı (1/2/2/3) ve büyüklüğü |
| 4 | Senin için plan | Önerilen hedefler işaretli gelir |
| 5 | Ne zaman hatırlatalım? | Sabah/Öğle/Akşam → "neden" ekranı → sistem izni |
| 6 | İlk kazanım | Tek cümle "neden başladım" → ilk not + bugünün ilk görevi → 🔥 1 günlük seri |
| 7 | İlerlemeni kaydet | Hesap ya da cihazda kal (Supabase yoksa gösterilmez) |

- Üst satır: geri · ilerleme çubuğu (1–5. adımlar); başlık `hero`, tek satır alt metin.
- Seçenekler gruplu liste satırı; seçili = `accentSoft` zemin + ✓. "Devam" altta sabit, cevapsız pasif.
- Işıma her adımda büyür (`AccentGlow strength`), seçimde bir kez "nefes alır" (`pulse`).

### 8.6 Bildirimler

- Ton destekleyici, hafif oyunbaz; suçluluk yok. Dil cihaza göre TR/EN.
- Günde en fazla 2: akıllı günlük hatırlatma (kullanıcının olağan saatinden ~1 saat önce, 08:00–20:00) + 20:30 seri hatırlatması (sadece o gün ilerleme yoksa).
- Uygulama açılmazsa: 1–2. gün normal, 3. gün tek "geri dön" notu, 7. gün son not, sonra sessizlik.
- Sessiz saatlerde günlük/geri dönüş saati kaydırılır, seri hatırlatması atlanır.
- Metin havuzu: `src/domain/notificationCopy.ts`; planlayıcı: `src/domain/notificationPlan.ts` (birim testli).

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

## 11. Koddaki karşılıklar

| Karar | Nerede |
|---|---|
| Palet, tipografi, boşluk, köşeler | `src/theme/tokens.ts` (`peach` artık accent'e eşit; `warning` eklendi) |
| Sistem fontu | Fraunces/Inter ve `@expo-google-fonts/*` kaldırıldı; `fontWeight` kullanılır |
| Cam primitive'i | `src/components/glass/GlassSurface.tsx` + `useGlassCapability.ts` |
| Accent ışıması | `src/components/glass/AccentGlow.tsx`, `Screen` içinde |
| Onboarding | `src/app/onboarding/*`, `src/components/OnboardingFrame.tsx`, `src/features/onboarding.ts` |
| Bildirim planı | `src/domain/notificationPlan.ts`, `src/domain/notificationCopy.ts`, `src/services/notifications.ts` |
| Cam üst bar + yerinde arama | `src/components/TopBar.tsx`, `src/components/SearchResults.tsx`, `src/components/topBarInset.tsx` |
| Cam tab bar | `src/components/FloatingTabBar.tsx` |
| Cam bottom sheet | `src/components/ui/Sheet.tsx` (kenarlardan içeride yüzen) |
| Sekme başına "+" | `src/stores/topBar.ts` (`useTopBarAdd`), `src/components/AddSheet.tsx` |
| Gruplu liste | `src/components/ui/Group.tsx`, `QuestCard grouped` |
| Renksiz alanlar | `AreaCard`, `Chip` (renk yok sayılır), `AreaForm` (renk seçici kaldırıldı) |
| Düz kart | `Card`: kenarlık ve gölge yok |

Henüz bu dile taşınmamış ekranlar: Goals, Calendar, Notes ve Focus listeleri hâlâ ayrı `Card` kullanıyor;
alan/hedef detaylarındaki illüstrasyon başlıkları nötr tonla duruyor.
