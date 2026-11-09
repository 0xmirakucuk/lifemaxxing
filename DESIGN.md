# Lifemaxxing tasarım dili: Liquid Glass

Bu belge uygulamanın görsel dilini ve onu uygulayan bileşenleri anlatır.
Token'lar `src/constants/theme.ts`, cam bileşenleri `src/components/glass/` altında.

## 1. İki katman kuralı

| Katman | Ne var | Malzeme |
|---|---|---|
| **İçerik** | Alışkanlık kartları, özetler, grafikler, listeler | Opak/yarı opak `surface` — **cam değil** |
| **Kontrol** | Tab bar, header, FAB, toolbar, segment kontrol, sheet | `GlassSurface` — cam |

- Cam her zaman içeriğin **üstünde yüzer**; içerik altından akar (`position: absolute` + scroll padding).
- **Camın üstüne cam koyma.** Cam içindeki seçili durumlar `theme.track` gibi düz dolgularla gösterilir.
- İçerik kartlarını cam yapma isteği gelirse: yapma. Cam, kontrol olduğunu belli eden bir sinyaldir.

## 2. Camın arkasında her zaman renk olmalı

Her ekran şu sırayla kurulur:

```tsx
<GlassScope>
  <AmbientBackground energy={progress} />  {/* 1. canlı renk  */}
  <ScrollView>…içerik…</ScrollView>          {/* 2. içerik     */}
  <GlassHeader /> <GlassFabMenu />           {/* 3. cam kontrol */}
</GlassScope>
```

- `AmbientBackground` yavaşça hareket eden radial gradient blob'lar çizer. `energy` (0–1) günlük
  ilerlemeyle bağlıdır: ilerledikçe yeşil blob büyür, cam bu rengi kırdığı için tüm arayüz ısınır.
- İçerik kartlarındaki canlı **pillar renkleri** (`Pillars`) de camın kıracağı renklerdir.
- `GlassScope`, Android'de blur hedefini paylaşmak için gerekli (aşağıya bak).

## 3. Şekil: kapsül + eş merkezli köşe

- Kontroller kapsüldür (`Radii.capsule`). Kartlar `Radii.lg` / `Radii.xl`, her zaman `borderCurve: 'continuous'`.
- İç içe şekillerde **iç yarıçap = dış yarıçap − boşluk**: `concentric(outer, inset)`.
  Örnekler: `HabitCard` ikon kutusu, `PillarSummary` hücreleri, web tab bar'daki seçili kapsül.

## 4. Renk ve tint

- Cam nötrdür; rengini arkasından alır.
- **Tint yalnızca birincil aksiyonda**: ekranda tek bir `GlassButton kind="prominent"` (FAB).
- Accent (`theme.accent`) ilerleme ve tamamlanma içindir, dekorasyon için değil.

## 5. Hareket

- Tüm etkileşimler yaylıdır (`Motion.press`, `Motion.morph`); doğrusal easing kullanma.
- Birbirine yakın cam elemanları `GlassGroup` içine koy: iOS 26'da yaklaşınca birleşir,
  ayrılınca damla gibi bölünür (FAB menüsü, header, toolbar).
- Tab bar scroll'da küçülür (`minimizeBehavior="onScrollDown"`).
- `useReducedMotion()` açıksa ambient animasyon durur.

## 6. Platform kademeleri

`useGlassCapability()` üç seviyeden birini döner; `GlassSurface` otomatik uyar.

| Seviye | Nerede | Görünüm |
|---|---|---|
| `liquid` | iOS 26+ | Native `GlassView` / `GlassContainer` — kırılma, specular ışık, interactive, morph |
| `blur` | iOS < 26, Android 12+, web | `BlurView` + yarı saydam dolgu + üstte specular gradient + ışık hairline'ı + gölge |
| `solid` | Reduce Transparency açık | Opak `glassSolid` yüzey, aynı şekil |

Notlar:
- Android'de `BlurView` sadece `BlurTargetView`'i bulanıklaştırabilir. Ambient arka plan hedeftir;
  kayan içerik kartları Android'de camın arkasında bulanıklaşmaz, ambient renk yine kırılır.
- iOS 26'da native tab bar sistem tarafından cam olarak çizilir; `backgroundColor` verme.
- Liquid Glass bileşenleri native modül gerektirir → Expo Go yerine development build:
  `npx expo run:ios` veya `npx eas-cli@latest build --profile development`.

## 7. Erişilebilirlik

- Cam üstündeki metin en az `fontWeight: '500'`; ince font yok.
- Reduce Transparency (iOS) / `prefers-reduced-transparency` (web) → `solid` seviye.
- Metin/arka plan kontrastı ≥ 4.5:1 — açık temada `textSecondary` %58 opaklığın altına inmez.

## 8. Yeni bileşen eklerken kontrol listesi

- [ ] Bu bir kontrol mü? Değilse cam kullanma.
- [ ] Arkasında ambient/renkli içerik var mı?
- [ ] Köşeler kapsül ya da eş merkezli mi?
- [ ] Yakınında başka cam varsa aynı `GlassGroup` içinde mi?
- [ ] Ekranda zaten bir `prominent` buton varsa tint'i kaldır.
- [ ] `solid` seviyede (Reduce Transparency) okunuyor mu?
