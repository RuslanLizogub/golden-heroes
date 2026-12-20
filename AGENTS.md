# AGENTS.md — Operational Guide for AI Coding Agents

This document provides complete operational context for future AI agents maintaining or extending **Golden Heroes: Magic Adventure** (`golden-heroes`).

## 1. Project Purpose & Target Audience

- **Purpose:** A joyful, musical fantasy side-scrolling browser game created by a father for his 4-year-old daughter.
- **Target audience:** Children aged 4–7 (optimized first for a 4-year-old playing independently with a single finger and no reading required).
- **Emotional goal:** Every tap produces bright, empowering, magical feedback. There are no scary monsters, no violent imagery, no harsh failure screens ("Game Over"), no countdown stress, no ads, and no tracking.

## 2. Strict Language Policy

- **Supported languages:** Exactly two: **Ukrainian (`uk`, mandatory primary default)** and **English (`en`, optional secondary)**.
- **Default language:** Ukrainian is always the default regardless of browser `navigator.language`, unless the user explicitly switches to English (persisted in `localStorage`).
- **Strictly prohibited:** Russian language is strictly forbidden everywhere — UI strings, comments, commit messages, documentation, fallback messages, audio/voice assets, and tests.
- **Code & docs convention:**
  - Source code identifiers, technical comments, filenames, commit messages, and `AGENTS.md` / `docs/*`: **English**.
  - `README.md`: **Ukrainian** (primary).
  - `README.en.md`: **English**.
  - User-facing strings: centralized strictly in `src/i18n/uk.json` and `src/i18n/en.json`. Never hardcode user-facing copy inside scene or system code.
  - Fonts: `Fredoka` and `Nunito` (full Ukrainian Cyrillic support including `Є`, `І`, `Ї`, `Ґ`).

## 3. Technology Stack

- **Language:** TypeScript 5 (`strict: true`)
- **Game Engine:** Phaser 3 (`Phaser.Scale.RESIZE`)
- **Bundler:** Vite 6 (`base: process.env.VITE_BASE_PATH || './'`)
- **Audio:** Web Audio API procedural synthesizer + optional local MP3 playback (`public/audio/custom/golden.mp3` or browser file picker persisted in IndexedDB)
- **Persistence:** Versioned `localStorage` (`golden-heroes:save:v1`) + IndexedDB (`golden-heroes-audio-db`)
- **Testing:** Vitest (unit) + Playwright (real-browser E2E & responsive visual QA)
- **CI/CD & Hosting:** GitHub Actions → GitHub Pages (`golden-heroes.logoshub.dev` via Cloudflare DNS CNAME to `ruslanlizogub.github.io`)

## 4. Directory Structure

```text
golden-heroes/
├── public/
│   ├── assets/characters/    # Modular heroine portraits (rumi.jpg, mira.jpg, zoey.jpg)
│   ├── audio/custom/         # Optional local golden.mp3 (gitignored)
│   ├── icons/favicon.svg
│   └── CNAME                 # Custom domain for GitHub Pages (golden-heroes.logoshub.dev)
├── src/
│   ├── main.ts               # Phaser bootstrap, audio unlock, visibility pause, test bridge
│   ├── styles/main.css       # Fullscreen safe-area layout, scroll/zoom prevention
│   ├── types/index.ts        # Central TypeScript interfaces
│   ├── config/               # Data-driven specs: characters, weapons, abilities, enemies, levels, difficulty, rewards, gameConfig
│   ├── i18n/                 # uk.json, en.json, i18n.ts
│   ├── storage/              # saveManager.ts, audioStore.ts (IndexedDB)
│   ├── audio/soundEngine.ts  # Procedural synth soundtrack, SFX, custom MP3, fade-in/out
│   ├── characters/HeroineRig.ts   # Articulated animated 2D heroine container
│   ├── enemies/EnemyEntity.ts     # Cute enemies, bosses, joyful transformation animations
│   ├── weapons/WeaponSystem.ts    # Auto-aiming attacks, combos, boomerang star blades
│   ├── abilities/AbilitySystem.ts # Golden Wave, Fire Tornado, Star Rain, Team Golden Power
│   ├── systems/              # InputSystem, BackgroundSystem, CollectibleSystem, VfxSystem, VoiceSystem
│   ├── scenes/               # Boot, Menu, CharacterSelect, LevelSelect, Game, Victory, StickerAlbum, Settings
│   ├── ui/                   # UiFactory (candy buttons), ProceduralTextures
│   └── utils/                # math.ts, testBridge.ts (?testMode=1 deterministic test API)
├── tests/
│   ├── unit/                 # Vitest unit tests (i18n parity, no-Russian check, configs, save recovery)
│   └── e2e/                  # Playwright browser tests across all 10 levels & 8 viewports
├── docs/                     # Detailed technical & design docs + QA screenshots
└── .github/workflows/ci-deploy.yml
```

## 5. Scene Lifecycle & Transitions

```mermaid
flowchart LR
  BootScene --> MenuScene
  MenuScene --> CharacterSelectScene
  MenuScene --> LevelSelectScene
  MenuScene --> StickerAlbumScene
  MenuScene --> SettingsScene
  MenuScene --> GameScene
  CharacterSelectScene --> GameScene
  LevelSelectScene --> GameScene
  GameScene --> VictoryScene
  VictoryScene --> GameScene
  VictoryScene --> LevelSelectScene
  VictoryScene --> MenuScene
```

## 6. Core Gameplay Systems

- **Heroines (`src/config/characters.ts`, `src/characters/HeroineRig.ts`):**
  - **Rumi (`rumi`):** Violet/gold palette, lavender braided ponytail, golden bomber jacket, glowing crystal sword, **Golden Wave** (`golden_wave`).
  - **Mira (`mira`):** Pink/orange/gold palette, magenta ponytail, neon concert tee & orange skirt, curved crystal glaive, **Fire Tornado** (`fire_tornado`).
  - **Zoey (`zoey`):** Turquoise/blue/gold palette, midnight-blue twin space buns, teal top & patterned pants, auto-aiming star throwing blades, **Star Rain** (`star_rain`).
  - **Team Superpower (`golden_power`):** All three heroines appear together for a synchronized dance, turning the sky golden and transforming all visible monsters.
- **Difficulty (`src/config/difficulty.ts`):**
  - `little_star` (default): slow movement, max 2 enemies, auto-attack assist, auto-shield, unlimited recovery, huge collectible magnet radius.
  - `magic_hero`: moderate pace, 3 hearts with gentle encouraging recovery, manual combat focus.
  - `super_star`: faster pace, more enemies, higher boss HP, 1.8x score multiplier.
- **Controls (`src/systems/InputSystem.ts`):**
  - Touch/Mouse: tap gameplay area to attack; press & hold (threshold configurable in `save.accessibility.holdThresholdMs`) to fly/swim upward; release to float gently down. Auto-attacks enemies during flight.
  - Keyboard: `Space` attack, `ArrowUp`/`W` fly, `ArrowDown`/`S` descend, `E` special ability, `1`/`2`/`3` switch heroine, `Escape` pause.
  - Optional large dedicated **Magic** and **Fly** touch buttons toggleable in Settings.
- **Save Schema (`src/storage/saveManager.ts`):**
  - Versioned `SaveDataV1` stored at `localStorage['golden-heroes:save:v1']`.
  - `sanitizeSaveData()` validates every field and safely recovers from corrupted or outdated payloads.
  - Reset Progress in Settings is protected by a parent math confirmation modal.

## 7. How to Extend the Game

### Add a New Heroine
1. Add the new ID to `HeroId` in `src/types/index.ts`.
2. Add character config to `src/config/characters.ts`, weapon to `src/config/weapons.ts`, and ability to `src/config/abilities.ts`.
3. Add portrait asset to `public/assets/characters/<id>.jpg`.
4. Add visual drawing branch in `src/characters/HeroineRig.ts` and ability animation in `src/abilities/AbilitySystem.ts`.
5. Add matching translation keys to BOTH `src/i18n/uk.json` and `src/i18n/en.json`.
6. Update `tests/unit/config.test.ts` and `docs/CHARACTERS.md`.

### Add a New Level
1. Append a `LevelConfig` entry in `src/config/levels.ts` (including theme, enemies, reward sticker, music scale, and `mapPosition`).
2. Add optional custom background visuals in `src/systems/BackgroundSystem.ts`.
3. Add `levels.<id>.name` and `levels.<id>.subtitle` to BOTH `src/i18n/uk.json` and `src/i18n/en.json`.
4. Update `docs/LEVELS.md` and `tests/unit/config.test.ts`.

### Add a New Enemy
1. Add ID to `EnemyTypeId` in `src/types/index.ts`.
2. Define stats and palette in `src/config/enemies.ts`.
3. Add cartoon rendering in `src/enemies/EnemyEntity.ts`.
4. Add `enemies.<id>` to BOTH `src/i18n/uk.json` and `src/i18n/en.json`.

### Add Custom Local Music
- Local development: place an authorized MP3 file at `public/audio/custom/golden.mp3` (gitignored automatically).
- Runtime in browser: open **Settings** → **Вибрати музику з пристрою** / **Choose music from this device**. Audio is played locally and persisted in IndexedDB without uploading to any server.

## 8. Commands

```bash
npm install           # Install dependencies
npm run dev           # Start Vite dev server on http://localhost:5173
npm run typecheck     # TypeScript strict check
npm run lint          # ESLint check across src/ and tests/
npm run test          # Run Vitest unit tests
npm run build         # Typecheck + production bundle into dist/
npm run preview       # Preview production bundle on http://localhost:4173
npm run test:e2e      # Run Playwright browser E2E tests against built preview
npm run test:all      # Full verification pipeline
```

## 9. Testing & Deterministic Test Mode

- Passing `?testMode=1` attaches `window.__GOLDEN_HEROES_TEST__` (defined in `src/utils/testBridge.ts`).
- This bridge is never active or visible during normal play without the query parameter.
- Unit tests enforce 100% key parity between `uk.json` and `en.json` and verify that zero Russian characters appear in localized content.

## 10. Deployment & Documentation Rules

- Push to `main` triggers `.github/workflows/ci-deploy.yml`: typecheck → lint → unit tests → build → Playwright smoke tests → GitHub Pages deploy.
- Custom domain `golden-heroes.logoshub.dev` is configured via `public/CNAME` and Cloudflare DNS CNAME (`ruslanlizogub.github.io`, DNS-only).
- Whenever adding features, heroines, levels, or architectural changes, update `CHANGELOG.md`, `docs/PROJECT_STATUS.md`, and relevant `docs/*.md` files in the same change.
