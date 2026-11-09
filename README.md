### 1. Install

```bash
npm install
```

### 2. Configure Supabase (optional, but needed for accounts and sync)

…(unchanged, no conflict here)…

### 3. Run on a real device

**Expo Go (quickest):** install _Expo Go_ for SDK 58 from the App Store or Play Store, then:

```bash
npx expo start
```

Scan the QR code (Camera app on iOS, Expo Go on Android). If your phone and computer aren't on the same network:

```bash
npx expo start --tunnel
```

**Development build (recommended for notifications and production-like behavior):**

```bash
npx expo run:ios
```

```bash
npx expo run:android
```

or build in the cloud with EAS:

```bash
npx eas-cli@latest build --profile development --platform all
```

Every native module used here (SQLite, SecureStore, local notifications, haptics, image picker, file system, sharing, Reanimated, SVG) is included in Expo Go.
