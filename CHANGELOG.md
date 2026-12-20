# Changelog

All notable changes to **Golden Heroes: Magic Adventure** are documented here.

## [1.0.1] - 2026-12-20

### Added
- Persistent bottom in-game controls help bar in Ukrainian and English showing tap/click/keyboard actions (Magic, Fly/Swim, Special, Golden Power, Hero Switch, Pause) with responsive layout for desktop and mobile viewports.

## [1.0.0] - 2026-12-20

### Added
- Complete browser game in Ukrainian (primary) and English with live language switching and zero Russian content.
- Three immediately playable heroines with original reference-guided 2D portraits and articulated animated Phaser rigs:
  - **Rumi (Румі):** Magical crystal sword & **Golden Wave (Золота хвиля)**.
  - **Mira (Міра):** Curved crystal glaive & **Fire Tornado (Вогняний вихор)**.
  - **Zoey (Зої):** Auto-aiming star throwing blades & **Star Rain (Зоряний дощ)**.
- **Team Superpower — Golden Power (Золота сила):** Synchronized trio dance turning the world golden and transforming all visible monsters.
- **10 Complete Playable Worlds** with distinct parallax art, enemies, tutorials, two friendly bosses (Crystal Guardian & Golden Maestro), grand concert finale, and unlockable **Endless Adventure Mode**.
- **3 Difficulty Modes:** Little Star (age 4+ default with auto-assist & protective shield), Magic Hero, and Super Star.
- **Reward System:** Golden stars, hearts, rainbow crystals, musical notes, 12 collectible stickers, and 6 wearable heroine accessories.
- **Web Audio Music & SFX Engine** plus parent-facing local MP3 picker with IndexedDB persistence and optional `public/audio/custom/golden.mp3`.
- **Save System** with versioned `localStorage`, corruption recovery, and parent math-gated progress reset.
- Full unit (Vitest) and browser E2E (Playwright) test suites covering all 10 levels and 8 viewports, plus automated GitHub Actions CI/CD to GitHub Pages (`golden-heroes.logoshub.dev`).
