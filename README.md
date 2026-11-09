# LifeMaxxing

**Become who you want to be.**

LifeMaxxing is a gamified personal-growth app for iOS and Android. It combines goal and habit tracking, a calendar, a private notebook, a focus timer, and XP / levels / streaks, organized around customizable **Life Areas**.

> Goals → Actions → Progress → Reflection → Growth

| Welcome | Onboarding | Home (dark) | Goal detail |
| --- | --- | --- | --- |
| ![Welcome](docs/screenshots/welcome.png) | ![Life areas](docs/screenshots/onboarding-areas.png) | ![Home](docs/screenshots/home-dark.png) | ![Goal](docs/screenshots/goal-detail.png) |

| Life Area | Focus timer | Analytics |
| --- | --- | --- |
| ![Area](docs/screenshots/area-detail.png) | ![Focus](docs/screenshots/focus.png) | ![Analytics](docs/screenshots/analytics.png) |

_Screenshots are from the web preview build (see [Testing](#testing)); the app targets iOS and Android._

---

## Tech stack

- **Expo SDK 58**, React Native 0.88, React 19, **TypeScript (strict)**
- **Expo Router** (file-based routes in `src/app`, protected route groups)
- **expo-sqlite**: the offline-first local database and source of truth on the device
- **Supabase**: Auth (email/password, password reset) and PostgreSQL with Row Level Security for sync
- **Zustand** for session, UI and timer state
- **React Native Reanimated 4** (respects Reduce Motion), **react-native-svg** (original illustrations and charts)
- **expo-notifications** (local), **expo-secure-store** (auth session), expo-haptics, expo-image-picker, expo-file-system, expo-sharing
- Fonts: **Fraunces** (editorial serif display) and **Inter** (UI), both SIL OFL, via `@expo-google-fonts`

Deliberate deviations from the original stack:

- **No TanStack Query.** Every local read is a synchronous SQLite query, so a small `useData()` hook that re-runs on database changes (`src/hooks/useData.ts`) is simpler and doesn't flicker. Remote data only flows through the sync engine.
- **No chart library.** The charts are simple bars, drawn with a small SVG component (`src/components/BarChart.tsx`). This avoids extra native dependencies.
- All Life Area artwork is **original SVG drawn in code** (`src/components/Illustration.tsx`, 10 scenes). No third-party or Moonly assets are used.

---

## Getting started

### 1. Install

```bash
npm install
```

### 2. Configure Supabase (optional, but needed for accounts and sync)

Without Supabase credentials the app runs in **local-only mode**: everything works and is stored privately on the device, but there is no account or cloud sync.

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the schema. Either paste `supabase/migrations/20261108000000_initial_schema.sql` into the SQL editor and run it, or use the CLI:

   ```bash
   npx supabase link --project-ref <your-project-ref>
   ```

   ```bash
   npx supabase db push
   ```

3. In **Authentication → URL Configuration**, add these redirect URLs: `lifemaxxing://**` (development and production builds) and your Expo Go URL, e.g. `exp://192.168.1.10:8081/--/**`.
4. In **Authentication → Email Templates → Reset Password**, include the code so users can reset without deep links, e.g. `Your code: {{ .Token }}` (keep the link too if you like).
5. Copy the environment file and fill in the **public** values from *Project Settings → API*:

   ```bash
   cp .env.example .env
   ```

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<public anon key>
   ```

   Only the anon key belongs in the app. **Never** put the service-role key in `.env` or anywhere in the app. Access control is enforced by RLS.

### 3. Run on a real device

**Expo Go (quickest):** install *Expo Go* for SDK 58 from the App Store or Play Store, then:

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

---

## Project structure

```
src/
  app/                 Expo Router screens
    (auth)/            welcome, sign-up, sign-in, forgot-password
    onboarding/        areas → goals → personalize → ready
    (tabs)/            home, goals, calendar, notes, focus
    goal/ area/ event/ note/ settings/ focus/   pushed screens
    profile, analytics, achievements, areas, reset-password, index (entry redirect)
  components/          UI kit (components/ui), Illustration, QuestCard, AreaCard, forms, charts, Markdown
  domain/              Pure, tested business logic (no React Native imports)
    dates.ts           timezone-free calendar math on YYYY-MM-DD keys
    recurrence.ts      periods for every recurrence type + versioned rules
    progress.ts        per-type evaluation, dedupe, completion rates
    xp.ts levels.ts    idempotent XP reconciliation and level curve
    streaks.ts         period-based streaks
    timer.ts quietHours.ts
    sync/engine.ts     offline-first sync engine (outbox, cursors, conflicts)
  db/                  SQLite driver, schema (single source of truth), repositories
  features/            view models: goal views, stats, templates, demo data, quick logging
  services/            supabase, auth, sync, notifications, files (avatar, export), haptics
  stores/              zustand: session, ui (theme, toasts), timer
  theme/               tokens (light/dark palettes, type scale, spacing) + ThemeProvider
supabase/
  migrations/          PostgreSQL schema, indexes, RLS, triggers, account deletion
  tests/               SQL tests for RLS isolation, LWW guard, dedupe, deletion
__tests__/             Jest unit tests for the domain layer
```

## How it works

**Offline-first.** The phone's SQLite database is the source of truth. Every write bumps `updated_at` and records the row in an `outbox` keyed by (table, row id) with a fresh mutation id. The sync engine (`src/domain/sync/engine.ts`) pushes outbox rows as idempotent upserts by UUID, then pulls changes since a per-table `server_updated_at` cursor.
- Deletes are soft (`deleted_at`) so they replicate.
- Failed pushes stay queued with exponential backoff, so nothing is silently dropped.
- Conflicting **note** edits keep both versions: the server copy becomes a "(conflict copy)" note.
- Other rows use last-writer-wins. A Postgres trigger also rejects stale writes server-side.
- Data created in local-only mode is uploaded when the user later signs in on that device.

**Goals and recurrence.** Goal definitions (`goals`) are separate from history (`progress_logs`). Scheduling and targets live in versioned `goal_rules`. Editing a goal adds a rule effective from the current period, so past periods are still judged by the rule that applied then.
- Supported schedules: daily, weekly (any weekday counts), every two weeks, calendar months, specific weekdays, every N days, one-time, and date ranges (semesters).
- Periods are computed on timezone-free date keys in the user's chosen time zone.

**Progress.**
- Quantitative goals sum logs per period, and values above 100% are shown as-is.
- Binary goals complete with any log in the period.
- Milestone goals measure completed milestones.
- Logs carry their source (manual, quick, timer, calendar). Timer and calendar logs carry a `source_ref` that is unique per goal (enforced locally and in Postgres), so the same session or event is never counted twice.
- Backdating, editing and deleting logs recalculate progress and XP.

**XP and streaks.** XP is *derived*: after any change, the goal's desired rewards are recomputed from its history and reconciled against an `xp_events` ledger with one row per `source_key` (deterministic id, `revoked_at` instead of deletes). Toggling a completion revives or revokes the same row, so XP can't be farmed. Streaks count completed recurrence periods, so a weekly goal keeps its streak whichever weekday you complete it. The in-progress period never breaks a streak.

**Focus timer.** The state is persisted timestamps (segment start, accumulated focus, break start), so the timer stays accurate in the background and across restarts. Breaks and paused time never count. A saved session logs progress once to the linked time-based goal and earns XP if it's 10 minutes or longer.

**Privacy and security.**
- Every table has `user_id` plus RLS policies limited to `auth.uid()`, with no `anon` access. Composite foreign keys `(x_id, user_id)` prevent referencing another user's rows.
- Account deletion uses a `SECURITY DEFINER` function that deletes only the caller's account; all data cascades.
- The auth session is stored in the Keychain/Keystore via SecureStore, chunked.
- Logging out wipes that account's data from the device. If any changes haven't synced yet, the user is warned first.

---

## Testing

```bash
npm run typecheck
```

```bash
npm test
```

```bash
PGHOST=localhost PGUSER=postgres npm run test:db
```

- `npm test`: 45 Jest tests covering recurrence (weekly and monthly boundaries, week start, biweekly anchors, every N days, ranges, rule versioning), progress per goal type, duplicate-log prevention, XP idempotency and reversal, streaks, levels, timer math, quiet hours, and the sync engine (offline queue and retry, coalescing, cursors, note conflict copies, LWW, stale-write rejection, concurrent sync).
- `npm run test:db`: applies the migration to a local PostgreSQL 15+ with a minimal Supabase `auth` stub (`supabase/tests/00_supabase_stub.sql`). It asserts RLS isolation between two users, anon denial, cross-user FK protection, the stale-write guard (including the upsert path), `source_ref` dedupe, and account deletion cascading only the caller's data.

**Web preview (for UI checks only):** `npm run web` starts a browser build. On web the database is an in-memory **sql.js** SQLite snapshotted to localStorage (`src/db/driver.web.ts`), alerts map to browser dialogs, and notifications are unavailable. The screenshots above and the end-to-end smoke tests used during development ran on this build.

**Manual test checklist (device):**
1. Onboarding: pick areas, add a custom area, choose templates, personalize, start.
2. Home: quick-log a quantitative goal past 100%, toggle a binary goal on/off (XP changes and reverts), complete a milestone.
3. Goal: create each goal type and recurrence. Edit a weekly target mid-week and confirm last week's history didn't change. Backdate, edit and delete logs.
4. Calendar: schedule a focus session linked to a goal, start it from the calendar, complete it, and accept "Record progress?". Complete it again and confirm nothing is double-counted.
5. Focus: start a pomodoro, background the app, come back (the time is correct), finish, save, and take a break.
6. Notes: create from a template, use the toolbar, toggle checklist items in Preview, kill the app (autosaved).
7. Airplane mode: log progress and edit notes, re-enable the network, and watch the profile sync status reach "Synced".
8. Settings: theme, week start (weekly periods shift), time zone, notifications and quiet hours, export JSON, delete account.

---

## Implemented features

- Email sign-up and login, password reset (deep link *or* emailed code), persistent sessions, logout, account deletion, profile with avatar, light/dark/system themes
- Local-only mode with a later upgrade to an account (local data is uploaded)
- Six-step onboarding with suggested *and* custom Life Areas, editable goal templates, optional demo data
- Life Areas: create, rename, color, icon, illustrated cover, reorder, archive, delete (goals kept). Detail page with goals, progress, recent activity, events and notes
- Goals list: swipe a goal left for quick actions (More, Archive/Restore, Delete with confirmation); "More" opens a sheet with Open, Log progress, Focus timer, Schedule, Edit, Archive and Delete. Screen readers get the same actions via accessibility actions
- Goals: quantitative, binary and milestone types; title, description, area, tags, target, unit (presets or custom), all recurrence types, start/end dates, priority, daily reminder, quick-log amounts, milestones, archive
- Hybrid logging: one-tap quick log, a detailed log (amount, date, duration, activity, note), edit/delete, timer-generated and calendar-generated logs with source labels
- Home dashboard: greeting, activity streak, level/XP hero, today's quests with quick actions, Life Area cards, upcoming events, weekly snapshot
- Calendar: day, week and month views; events, tasks and planned focus sessions; daily/weekly/monthly repeats with per-occurrence completion; reminders; goal linking with explicit progress confirmation
- Notes: Markdown editor with toolbar (headings, bold, italic, lists, checklists, quotes, links), preview with tappable checklists, autosave, search, categories, tags, area and goal links, pinning, six templates
- Focus: Pomodoro (customizable focus and break lengths) and stopwatch; pause, resume, finish, discard; goal linking; session history with deletion (which also removes its progress); completion notifications
- Gamification: XP rewards, levels with titles, per-goal and activity streaks, achievement badges derived from records, animated progress
- Analytics: daily completion, goal-period completion, focus time, per-goal and per-area progress, streaks (7 and 30 day ranges)
- Notifications: morning plan, per-goal reminders, event reminders, timer alerts, weekly reflection, quiet hours, permission handling, automatic rescheduling and cancellation of stale reminders
- Settings: theme, haptics, week start, time zone, notifications, JSON export, demo data, change password, logout, delete account
- Accessibility: labels and roles on controls, font scaling, safe areas, keyboard-aware forms, Reduce Motion support, touch targets enlarged with hit slop

## Known limitations

- **Not yet run on a physical iPhone/Android device or against a live Supabase project** (no device or credentials were available while building). Verification so far: strict TypeScript, unit tests, iOS and Android production Metro bundles, the SQL tests on PostgreSQL 16, and browser smoke tests of every main flow on the web build. The web build uses a different SQLite driver, so try it on a device before relying on it.
- **Apple and Google sign-in** are prepared (`signInWithIdToken` in `src/services/auth.ts`) but not shown in the UI. Enabling them requires `expo-apple-authentication` / Google Sign-In, provider credentials, and enabling the providers in Supabase.
- **Avatars are stored on the device** (not uploaded to Supabase Storage). Other devices show initials instead.
- Event times are entered in the device's time zone. Goal days, weeks and months use the time zone in Settings.
- Editing a recurring event applies to all its occurrences (no single-occurrence exceptions).
- Conflict handling is per row (last-writer-wins) except notes, which keep conflict copies.
- Life Area reordering uses up/down buttons rather than drag-and-drop.
- The local database uses expo-sqlite's synchronous API. That's fine at personal scale, but very large histories may warrant moving heavy queries to the async API.
- Event reminders are scheduled up to 14 days ahead and refreshed whenever the app opens or data changes.

## Next steps

1. Run the device checklist above against a real Supabase project.
2. Enable Apple and Google sign-in.
3. Upload avatars to a private Storage bucket with RLS.
4. Drag-and-drop ordering, single-occurrence event edits, and richer trend analytics.
