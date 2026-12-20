# Localization (`docs/LOCALIZATION.md`)

## Supported Languages

- **Ukrainian (`uk`)** — Primary default language on first load regardless of browser language.
- **English (`en`)** — Optional secondary language.
- **Russian:** Strictly prohibited across all authored strings, comments, docs, and voice selection.

## Architecture

- Translation dictionaries live in `src/i18n/uk.json` and `src/i18n/en.json`.
- `src/i18n/i18n.ts` exposes `i18n.t(key, params)`, `i18n.setLocale()`, `i18n.toggleLocale()`, and `i18n.subscribe()`.
- Changing language updates `document.documentElement.lang`, `document.title`, `localStorage`, and refreshes active UI immediately without restarting the game.
- `tests/unit/i18n.test.ts` automatically verifies:
  1. 100% key parity between `uk.json` and `en.json`.
  2. Presence of Ukrainian alphabet characters (`Є`, `І`, `Ї`).
  3. Zero Russian-only Cyrillic characters (`ы`, `э`, `ъ`, `ё`) and zero punishing failure copy.
