# SmartCart

SmartCart is a local-first Expo app for shopping lists, recipes, and meal planning.

## Install

```bash
npm install
```

## Run

```bash
npm run start
```

## Build

Use EAS Build for native binaries.

```bash
npx eas build --platform android
npx eas build --platform ios
```

## Gemini API Key

Open `Profil` > `Intelligence Artificielle` and paste your own Gemini API key.

- The key is stored locally in SecureStore.
- There is no default key.
- AI features stay disabled until a valid key is saved.

## Local Data

- Lists, items, recipes, profiles, settings, and meal plans are stored in SQLite.
- Export and import use encrypted JSON files stored and shared locally.
- No backend, no cloud sync.

## Export / Import

Use `Profil` > `Export / Import chiffré`.

- Export creates an encrypted JSON backup.
- Import restores from an encrypted backup file.

## Notes

- Recipe URL import uses `allorigins.win` as a public proxy.
- AI calls are only made when the user explicitly requests them.
