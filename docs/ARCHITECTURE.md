# Architecture (`docs/ARCHITECTURE.md`)

## Overview

**Golden Heroes: Magic Adventure** is a lightweight, 100% client-side TypeScript + Phaser 3 web game bundled with Vite. It requires zero backend servers, zero databases, zero authentication, and zero external runtime APIs.

```mermaid
flowchart TD
  Main[src/main.ts] --> PhaserGame[Phaser.Game RESIZE]
  PhaserGame --> Scenes[Scenes: Boot, Menu, CharacterSelect, LevelSelect, Game, Victory, StickerAlbum, Settings]
  Scenes --> Config[Data-Driven Config: characters, weapons, abilities, enemies, levels, difficulty, rewards]
  Scenes --> CoreSystems[Gameplay Systems: Weapon, Ability, Background, Collectible, Input, VFX, Voice]
  Scenes --> I18n[i18n Manager: uk.json / en.json]
  Scenes --> Storage[SaveManager localStorage + AudioStore IndexedDB]
  Scenes --> Audio[SoundEngine Web Audio + Custom Local MP3]
```

## Key Architectural Principles

1. **Data-driven content:** Characters, weapons, abilities, enemies, levels, difficulty curves, stickers, and accessories live in typed modules under `src/config/`. Adding content does not require modifying core engine loops.
2. **Responsive fullscreen canvas:** Phaser runs with `Phaser.Scale.RESIZE`. Every scene calculates layout metrics from current viewport dimensions and adapts between landscape and portrait orientations automatically.
3. **Resilient local persistence:** `SaveManager` validates and clamps every loaded field on startup (`sanitizeSaveData`), guaranteeing safe recovery from missing or corrupted `localStorage` data.
4. **Zero-copyright-risk audio & art:** Original procedural Web Audio synthesis + original generated 2D cartoon portraits + articulated Phaser character rigs. Parents can optionally load a local MP3 file via browser File Picker (stored locally in IndexedDB, never uploaded).
5. **Deterministic test hook:** `?testMode=1` attaches `window.__GOLDEN_HEROES_TEST__` for automated Playwright testing across all scenes, heroines, and 10 levels without showing any debug controls to players.
