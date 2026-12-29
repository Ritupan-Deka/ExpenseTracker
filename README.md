# ExpenseTracker

A clean, local-first personal expense tracker built with Expo, Expo Router, and React Native.

## Features

- **Home Overview**: Monthly spending total, daily spending bar chart, remaining daily budget pace, overall balance, upcoming repeating entries, and recent activity.
- **Activity**: Search by description or category (with quick clear), filter by type (`All`, `Expense`, `Income`) and month, grouped by day.
- **Reports**: Monthly income vs. expenses breakdown, 6-month trend bars, and tappable category shares that drill directly into filtered Activity.
- **Quick Entry**: Fast expense/income logging with INR formatting, smart category guessing from history and keywords, one-tap past-entry fill chips, and "Save and add another".
- **Bank Message Parser**: Paste Indian bank/UPI SMS messages (parsed locally on device) to auto-detect debits, credits, dates, merchants, and categories while skipping OTPs, failures, and duplicates.
- **Repeating Entries**: Weekly or monthly auto-added entries (e.g. rent, salary, bills) with confirmation before stopping.
- **Monthly Budget & CSV Export**: Track budget progress and export all entries to CSV.

## Tech Stack

- [Expo](https://expo.dev/) `^53.0.11` & [Expo Router](https://docs.expo.dev/router/introduction/) `~5.1.0`
- React `19.0.0` / React Native `0.79.3` (iOS, Android, and Web)
- Local persistence via `@react-native-async-storage/async-storage`

## Getting Started

```bash
npm install
npm start
```

Run on a specific platform:

```bash
npm run android
npm run ios
npm run web
```

## Tests

Pure logic in `lib/` is tested with Node's built-in test runner:

```bash
npm test
```

## Project Structure

```text
app/            Expo Router screens ((tabs)/, add-entry, [entryId], messages, repeating)
components/     Reusable UI components (Bars, Budget, Chips, ConfirmDialog, EntryRow, Header, MonthSwitch, SuccessToast)
constants/      Shared colors and layout styles
lib/            Storage, summary math, category guessing, bank SMS parser, repeating rules, CSV export, and unit tests
assets/         App icons and splash assets
```
