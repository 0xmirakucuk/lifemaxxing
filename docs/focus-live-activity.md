# Odak sayacı: kilit ekranı ve Dynamic Island

**Hedef:** Pomodoro / kronometre çalışırken, uygulama kapalıyken bile, kalan süre kilit
ekranında (Uber'in "sürücünüz 4 dk uzakta" kartı gibi) ve iPhone'un Dynamic Island'ında
canlı görünsün. Kullanıcı telefonu açmadan "ne kadar kaldı" sorusunun cevabını görsün.

Durum: **Faz 1 uygulandı** (iOS, salt görüntü). Cihazda doğrulama bekliyor; bkz. §5.

---

## 0. Karar özeti

| Konu | Karar |
|---|---|
| iOS teknolojisi | ActivityKit Live Activity, `expo-widgets` (SDK 58) ile. Layout `@expo/ui/swift-ui` bileşenleriyle JS'te yazılır, ayrı Swift hedefi elle yazılmaz |
| Saniye saniye güncelleme | **Yok.** Geri sayımı sistem çizer (`Text timerInterval` + `ProgressView timerInterval`). Uygulama yalnızca durum değişince (başlat, duraklat, mola, bitir) bir güncelleme yollar |
| Arka planda süre biterse | `staleDate = faz bitiş anı`. Süre dolunca layout `isStale` ile "Süre doldu · kaydetmek için dokun" görünümüne geçer; uygulamanın uyanması gerekmez |
| Push (APNs) | Faz 1'de yok. Tüm güncellemeler yerel (uygulama ön plandayken zaten durum değişiyor) |
| Kontroller (Duraklat / Bitir) | Faz 1: yok, kartın tamamı uygulamayı `/focus`'a açar. Faz 2: Dynamic Island genişletilmiş görünümde Duraklat/Devam düğmesi (önce spike) |
| Android | Faz 2: süreklilik bildirimi (`ongoing`), geri sayım yerine **bitiş saati** ("14:32'de biter") gösterir; böylece arka planda güncelleme gerekmez |
| Web | No-op |
| Tema | Kart her zaman koyu zemin (kilit ekranı fotoğrafının üstünde okunurluk). Vurgu, uygulamadaki tema seçimini izler: Coral → `#F67462`, Lavender → `#A78BFA` |
| Ayar | Ayarlar → Bildirimler'de "Show on Lock Screen" anahtarı (varsayılan açık) |
| Dil | Kart metinleri uygulama diliyle aynı (İngilizce) |

---

## 1. Tasarım

Görsel mockup (etkileşimli, durum ve tema değiştirilebilir): https://claude.ai/artifact/YJSs22W6FcaiyzSK8hUBkh Aşağıdaki metin kaynak kabul edilir.

### 1.1 Durumlar

Live Activity'nin göstereceği her durum, `useTimer` store'undaki bir duruma karşılık gelir:

| Durum | Store | Etiket | Sayaç | İlerleme |
|---|---|---|---|---|
| Odak, çalışıyor | `phase=focus, running` | `Focus` | geri sayım | dolan çubuk / halka |
| Odak, duraklatıldı | `phase=focus, !running` | `Paused` | donmuş (`pauseTime`) | donmuş, %50 opaklık |
| Mola, çalışıyor | `phase=break, running` | `Break` | geri sayım | yeşil değil, **nötr beyaz** (mola odak değildir; DESIGN.md: tek vurgu) |
| Mola, duraklatıldı | `phase=break, !running` | `Break · paused` | donmuş | donmuş |
| Kronometre | `mode=stopwatch` | `Stopwatch` | ileri sayım | yok (yerine "Started 13:58") |
| Süre doldu (stale) | uygulama kapalıyken faz bitti | `Focus complete` / `Break's over` | `00:00` yerine ✓ ikonu | tam dolu |
| Bitti | `stopFocus` / `reset` / `endBreak` | — | — | Kart kapanır (aşağıya bakın) |

Kapanma kuralı:
- Kaydet / At / Sıfırla / mola bitti (uygulama açıkken) → `end('immediate')`. Uygulama zaten
  açık olduğu için ayrı bir "Break's over" kartı bırakmayız.
- Kullanıcı kartı kaydırarak kaldırırsa (ya da iOS 8 saat sınırında bitirirse) o oturum boyunca
  yeniden açmayız; timer `idle`'a dönünce bir sonraki oturum yeniden gösterilir.
- Elle "Finish" denip kaydetme sheet'i açıkken store'da faz duraklatılmış gibi durur; kart bu sırada
  `Paused` gösterir. Kaydedince/atınca kapanır.

### 1.2 Kilit ekranı kartı (banner)

Uber kartı mantığı: **tek büyük bilgi** (kalan süre), altında bağlam, en altta ilerleme.

```
┌──────────────────────────────────────────────┐
│ ✦ Focus · Deep work            ●●○○          │  ← sparkle + faz + hedef adı, sağda pomodoro noktaları
│                                              │
│ 18:42                         ends 14:32     │  ← 44pt tabular, solda; sağda bitiş saati (ikincil)
│ ██████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │  ← 6pt kapsül çubuk, vurgu rengi
└──────────────────────────────────────────────┘
```

- Zemin: `#161513` (Coral koyu `surface` ailesi) / Lavender'da `#171A20`. Kenar boşluğu 16pt.
- Satır 1: sparkle (Coral) ya da odak ikonu (Lavender) 16pt, `Focus` 15pt semibold, ` · ` ve
  hedef adı `textSecondary`, tek satıra kırpılır. Hedef yoksa yalnızca faz adı. Sağda tamamlanan
  pomodoro noktaları (en çok 4; dolu nokta = vurgu, boş = %20 beyaz).
- Satır 2: sayaç 44pt, `monospacedDigit`, regular (Coral'daki odak ekranıyla aynı ağırlık). Sağda
  `ends 14:32` 13pt `textSecondary`.
- Satır 3: `ProgressView timerInterval` lineer, 6pt, yuvarlak uçlar, iz `rgba(255,255,255,0.14)`.
- Duraklatıldı: sayaç ve çubuk %50 opak, satır 1'de `Paused`, sağdaki bitiş saati yerine `tap to resume`.
- Stale (süre doldu): satır 2'de büyük ✓ + `Focus complete`, sağda `Save →`.
- `isLuminanceReduced` (Always-On): çubuk gizlenir, sayaç beyaz %70, vurgu rengi kullanılmaz.

### 1.3 Dynamic Island

**Compact** (diğer uygulamalar açıkken, adanın iki yanı):

```
 (◔)  ▬▬▬▬▬▬▬▬▬  18:42
 lead            trail
```
- Leading: faz ikonu (SF Symbol: Coral'da `sparkle`, Lavender'da `timer`, molada
  `cup.and.saucer.fill`, duraklatılmışta `pause.fill`, bitince `checkmark.circle.fill`), vurgu rengi.
  *Sapma:* mockup'taki dairesel halka yerine ikon. SwiftUI'nin `ProgressView(timerInterval:)`'ı
  kendi zaman etiketini de çiziyor ve 18pt'lik alanda bunu güvenle gizlemenin yolu yok; cihazda
  denedikten sonra halkaya dönebiliriz.
- Trailing: `18:42` 15pt `monospacedDigit` semibold, vurgu rengi. Genişliği sabit tutmak için
  `frame(width: 52)`; böylece saniyeler değiştikçe ada zıplamaz.

**Minimal** (başka bir Live Activity de varken): yalnızca faz ikonu.

**Expanded** (uzun basınca):

```
╭────────────────────────────────────────╮
│ ✦ Focus               18:42            │  leading: ikon + faz  · trailing: 28pt sayaç
│   Deep work                            │  center/bottom: hedef adı
│ ██████████░░░░░░░░░░░░░░░  ends 14:32  │  bottom: çubuk + bitiş saati
│ [ Pause ]                [ Finish ]    │  Faz 2 (spike sonrası)
╰────────────────────────────────────────╯
```

### 1.4 Etkileşim

- Kartın / adanın herhangi bir yerine dokunmak `lifemaxxing://focus` açar (deep link,
  mevcut `useNotificationRouting` ile aynı rota).
- Stale durumda dokunma, odak ekranında "Save session" sheet'ini açar (`focus.tsx` zaten açılışta
  `remaining <= 0` durumunu yakalayıp kaydetme akışını başlatıyor).
- Sesli/titreşimli uyarı Live Activity'nin işi değildir: mevcut `scheduleTimerAlert` yerel bildirimi
  aynen kalır. Live Activity görsel, bildirim işitsel kanaldır.

---

## 2. Mimari

```
useTimer (zustand, kaynak gerçek)
   │  subscribe — yalnızca durum geçişleri (phase / running / mode / goalId değişince)
   ▼
src/domain/liveActivity.ts   toActivityProps(state, now, extras) → FocusActivityProps   (saf, test edilir)
   ▼
src/services/liveActivity.ts sync(props | null): start / update / end, eski örnekleri temizle
   ▼
src/widgets/FocusActivity.tsx  createLiveActivity('FocusActivity', layout)  — 'widget' direktifi,
                               @expo/ui/swift-ui ile banner + compact + minimal + expanded
```

### 2.1 Props sözleşmesi

Props JSON olarak seri hale getirildiği için tarih yerine epoch ms kullanılır.

```ts
export interface FocusActivityProps {
  mode: 'pomodoro' | 'stopwatch';
  phase: 'focus' | 'break';
  /** Sayaç aralığının başlangıcı: now - geçen süre. */
  startMs: number;
  /** Pomodoro: startMs + toplam faz süresi. Kronometre: startMs + 8 saat. */
  endMs: number;
  /** Duraklatıldıysa donma anı; çalışıyorsa null. */
  pausedAtMs: number | null;
  goalTitle: string | null;
  completedPomodoros: number;
  /** Pomodoro faz uzunluğunu doldurdu (kaydetme bekliyor). */
  complete: boolean;
  accent: string; // palettes[style].dark.cta → '#F67462' | '#A78BFA'
  sparkle: boolean; // Coral teması
}
```

Duraklatmada aralık hilesi: `startMs = now - elapsed`, `endMs = startMs + total`,
`pausedAtMs = now`. Devam edildiğinde aynı formül yeni `now` ile yeniden hesaplanır; böylece
duraklama süresi otomatik olarak dışarıda kalır ve `domain/timer.ts` ile aynı matematik kullanılır.

### 2.2 Senkronizasyon kuralları

- **Tek örnek:** her `sync` çağrısında `getInstances()` ile bakılır; birden fazla varsa fazlası
  `end('immediate')`. Uygulama açılışında (`hydrate` sonrası) store `idle` ise kalan örnekler kapatılır,
  değilse mevcut olan güncellenir (uygulama öldürülüp yeniden açılma senaryosu).
- **Tetikleyiciler:** `start`, `pause`, `resume`, `startBreak`, `endBreak`, `stopFocus`, `reset`,
  `configure(goalId)` ve tema değişimi. Bunların hepsi store üzerinden geçtiği için `focus.tsx`'e
  dokunmadan kök layout'ta tek bir `useLiveActivitySync()` hook'u yeterli.
- **staleDate:** pomodoro çalışırken `endMs`; duraklatılmış veya kronometrede verilmez.
- **Ayar kapalıysa** ya da platform iOS değilse `sync` hiçbir şey yapmaz.
- Güncelleme sayısı oturum başına ~3-6; ActivityKit bütçesine yaklaşmayız, `frequentUpdates` gerekmez.

### 2.3 Sistem sınırları

- Live Activity en fazla **8 saat** aktif kalır, sonra kilit ekranında 4 saat daha durur.
  Kronometre 8 saati aşarsa kart sistem tarafından bitirilir ve o oturumda yeniden açılmaz.
- Kullanıcı Ayarlar → LifeMaxxing → Live Activities'i kapatabilir; `start` hata verirse sessizce yutulur
  (`console.warn`), uygulama akışı bozulmaz.
- Expo Go'da çalışmaz: development build gerekir (`eas build --profile development`).

---

## 3. Uygulama planı

### Faz 1 — iOS Live Activity (kilit ekranı + Dynamic Island, salt görüntü)

1. **Bağımlılık ve yapılandırma**
   - `npx expo install expo-widgets @expo/ui`
   - `app.json` → `plugins`'e `expo-widgets` (`groupIdentifier: group.app.lifemaxxing.mobile`,
     `widgets: [{ name: 'FocusActivity', ... }]`). Tam alan adları `docs.expo.dev/versions/v58.0.0/sdk/widgets/`
     üzerinden doğrulanacak (bu oturumda docs erişilemedi; API, paketin 58.0.29 tip tanımlarından okundu).
   - `npx expo-doctor`.
2. **Saf eşleme** `src/domain/liveActivity.ts` + `__tests__/liveActivity.test.ts`
   - Odak çalışıyor / duraklatıldı / devam edildi (duraklama dışarıda kalıyor mu), mola, kronometre,
     idle → `null`.
3. **Layout** `src/widgets/FocusActivity.tsx` — §1.2 ve §1.3. `isStale`, `isLuminanceReduced` dalları.
4. **Servis** `src/services/liveActivity.ts` — `sync`, `endAll`, iOS dışı no-op, try/catch.
5. **Hook** `src/hooks/useLiveActivitySync.ts` — `useTimer.subscribe` + tema; `src/app/_layout.tsx`'te
   `hydrate` sonrası çağrılır.
6. **Ayar** — `kv: live_activity_enabled` (cihaza özel, senkronize edilmez; tema seçimiyle aynı yaklaşım).
   `src/app/settings/notifications.tsx`'e anahtar.
7. **Doğrulama** — `npx tsc --noEmit`, `npx expo lint`, `jest`; dev build ile iPhone 15 Pro+ (fiziksel)
   ve iOS simülatöründe: başlat → kilitle → duraklat → devam → mola → bitir; uygulamayı öldürüp süre
   dolmasını bekle (stale görünümü); tema değiştir.

### Faz 2 — Kontroller ve Android

8. **Spike: Dynamic Island düğmeleri.** `@expo/ui` `Button` + `addUserInteractionListener` uygulama
   askıdayken tetikleniyor mu, yoksa düğme yalnızca uygulamayı mı açıyor? Askıdayken çalışmıyorsa
   düğme koymayız (yarım çalışan bir Duraklat düğmesi, hiç olmamasından kötü).
9. **Android ongoing bildirim** — `createCustomNotification` (`@expo/ui/jetpack-compose`) ya da
   `expo-notifications` ile; içerik: `Focus · Deep work`, `ends 14:32`, statik çubuk. `enableAndroid: true`.
   Android 16 "Live Updates" (status bar çipi) ayrıca değerlendirilir.

### Kapsam dışı

- Ana ekran widget'ı (bugünkü hedefler) — aynı altyapıyla sonra eklenebilir.
- APNs ile uzaktan güncelleme / başka cihazdan başlatma.
- Apple Watch Smart Stack (iOS 18 `activityFamily: small` otomatik olarak banner'ı küçültür;
  `bannerSmall` ile ayrıca ele alınabilir).

---

## 4. Kararlar

1. Faz 1 Dynamic Island'da düğme yok. ✔
2. Mola rengi nötr beyaz (DESIGN.md "tek vurgu"). ✔
3. Android Faz 2'de. ✔

## 5. Uygulama notları (Faz 1)

| Dosya | Görev |
|---|---|
| `src/domain/liveActivity.ts` | Saf eşleme: `toActivityProps`, `staleDateMs`, `sameActivity` (`__tests__/live-activity.test.ts`) |
| `src/widgets/FocusActivity.tsx` | `createLiveActivity` layout'u. `'widget'` direktifli fonksiyon Babel tarafından string'e çevrilip widget runtime'ında çalışır: **gövdesi dışındaki hiçbir şeye (import edilen sabitler, yardımcılar) referans veremez**; bileşenler ve modifier'lar orada global. Template literal kullanmayın |
| `src/services/liveActivity.ios.ts` | Tek örnek; start / update / end, sıraya alınmış çağrılar, kaydırılıp kapatılmayı algılama |
| `src/services/liveActivity.ts` | iOS dışı no-op |
| `src/services/liveActivitySettings.ts` | `kv: live_activity_enabled` (cihaza özel) |
| `src/hooks/useLiveActivitySync.ts` | `useTimer` + tema aboneliği, uygulamaya dönüşte yeniden senkron; `_layout.tsx`'te `hydrate` sonrası |
| `app.json` | `expo-widgets` plugin'i: `groupIdentifier: group.app.lifemaxxing.mobile`, widget hedefi `app.lifemaxxing.mobile.ExpoWidgetsTarget` |

Doğrulandı (bu ortamda): `tsc`, `jest`, değişen dosyalarda ESLint (`eslint-config-expo`), iOS ve web
Metro export'u, `expo prebuild --platform ios` (widget hedefi, `NSSupportsLiveActivities`, App Group
entitlement'ı oluşuyor), layout fonksiyonunun widget runtime'ı gibi tek başına `eval` edilip tüm
durumlarda çalışması.

Cihazda doğrulanacak (development build gerekir: `npx eas-cli@latest build --profile development --platform ios`):

- [ ] Başlat → kilitle: kart ve geri sayım akıyor, çubuk doluyor, alttaki zaman etiketi görünmüyor
- [ ] Duraklat / devam: sayaç donuyor, devamda duraklama süresi dışarıda kalıyor
- [ ] Mola: beyaz ton, hedef adı yok
- [ ] Uygulamayı öldür, süre dolsun: "Focus complete · Save →"; dokununca kaydetme sheet'i
- [ ] Dynamic Island compact / minimal / expanded; compact'ta ada genişliği sabit
- [ ] Tema değiştir: vurgu rengi güncelleniyor
- [ ] Ayarlar → "Show on Lock Screen" kapat/aç
- [ ] iOS Ayarlar'da Live Activities kapalıyken uygulama akışı bozulmuyor
- [ ] EAS kimlik bilgileri: App Group ve widget hedefi için provisioning (ilk build'de EAS soracak)
