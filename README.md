# HaziriBook

Offline daily-wage worker book for a small contractor: attendance, advances, payments and PDF wage reports.
Everything is stored on the phone with SQLite — no login, no internet.

## Run it

```bash
cd HaziriBook
npm install
npx expo start
```

Then scan the QR code with **Expo Go** (Android/iOS), or press `a` / `i` for an emulator.

On first launch the app creates the database and loads **sample data** (5 workers, 14 days of attendance,
one advance, one payment) so you can test immediately. Settings → *Erase all data* clears it.

## Stack

- Expo SDK 58 (managed workflow), React Native 0.88, TypeScript
- `expo-sqlite` for storage, `@react-navigation` bottom tabs + native stack
- `expo-print` + `expo-sharing` for PDF reports (share to WhatsApp from the share sheet)
- `expo-notifications` for the daily reminder, `expo-file-system` + `expo-document-picker` for JSON backup

## Screens

| Screen | What it does |
| --- | --- |
| Home | Today's date, present/absent/half counts, total pending wages, quick "Mark attendance" |
| Attendance | One-tap Present / Half-day / Absent for every active worker, date stepper + calendar, optional site tag |
| Workers | Search, add/edit/deactivate, photo |
| Worker detail | Colour-coded month calendar, month + all-time totals, pay/advance shortcuts |
| Advances | Give an advance, total and history per worker |
| Payments | Period picker, auto-calculated amount, history |
| Reports | Week / month / custom range, optional site filter, PDF export + share |
| Settings | Language (English / हिंदी / मराठी), currency, theme, app-lock PIN, daily reminder, backup/restore, erase |

## Rules used

- Earned = `present days × daily rate + half days × daily rate ÷ 2`
- Pending = `earned − advances − payments`
- Attendance is unique per worker per day (`UNIQUE(worker_id, date)` + upsert), so re-marking a day updates it
- Payments store the period they settle, so the "calculated amount" of a period is
  `earned(period) − advances(period) − payments(period)`. Pending balance is always all-time.

## Project structure

```
App.tsx                       providers, lock gate, navigation container
src/
  db/          client.ts (connection + query helpers), schema.ts (migrations), seed.ts (sample data)
  domain/      date.ts, money.ts, wages.ts (wage rules), summary.ts (balances), format.ts
  services/    workers, attendance, advances, payments, sites, settings, reports, pdf, backup, reminder
  i18n/        translations.ts (en / hi / mr)
  context/     AppProvider.tsx (settings, language, currency, theme, lock)
  components/  ui.tsx, Calendar.tsx, DateField.tsx, PinPad.tsx, WorkerPicker.tsx
  screens/     Home, Attendance, Workers, WorkerForm, WorkerDetail, Advances, Payments, Reports, Settings, Sites, Lock
  navigation/  RootNavigator.tsx, types.ts
```

All screens read through `src/services/*` and `src/db/*`, never SQL directly. A cloud-sync layer can wrap
those service functions later without touching the UI.

## Checks

```bash
npx tsc --noEmit      # typecheck
npx expo-doctor       # dependency/config health
```

## Known limits

- Daily reminders work in Expo Go; on Android, push notifications need a development build, local
  scheduled notifications are fine.
- Backup files are plain JSON written to the app cache and shared through the system share sheet.
- PDF text uses the phone's system fonts, so Devanagari renders on Android/iOS devices.
