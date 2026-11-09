# Lifemaxxing

Expo (SDK 58) + Expo Router ile yazılmış alışkanlık / kişisel gelişim uygulaması.
Görsel dil Liquid Glass. Kurallar ve bileşenler için [DESIGN.md](./DESIGN.md).

## Başlangıç

```bash
npm install
```

```bash
npx expo start
```

Liquid Glass (`expo-glass-effect`) ve blur native modüldür. iOS 26'daki gerçek cam efekti için
development build gerekir:

```bash
npx expo run:ios
```

## Yapı

- `src/app/`: ekranlar (`index` = Bugün, `progress` = İlerleme)
- `src/components/glass/`: `GlassSurface`, `GlassGroup`, `GlassButton`, blur hedefi
- `src/components/`: ambient arka plan, cam header, FAB menüsü, içerik kartları
- `src/constants/theme.ts`: renk, yarıçap, hareket token'ları
