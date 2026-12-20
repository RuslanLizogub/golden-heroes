# ✨ Golden Heroes: Magic Adventure

> 🇺🇦 [Читати українською (`README.md`)](./README.md)  
> 🎮 **Play Online:** [https://golden-heroes.logoshub.dev/](https://golden-heroes.logoshub.dev/)

A joyful, colorful musical fantasy browser game built by a father for his four-year-old daughter.  
Choose **Rumi**, **Mira**, or **Zoey**, soar through 10 rainbow worlds, collect golden stars, transform cute mischievous monsters into smiling magical friends, and unleash **Golden Power** together!

![Golden Heroes Main Menu](./docs/screenshots/01-main-menu-uk.png)

## 🌟 Key Features

- **Built for age 4+ independent play:** Single-finger controls, no reading required, forgiving **Little Star** Kids Mode with auto-assist, magic shield, wide star magnet, and zero "Game Over" stress.
- **Three playable heroines unlocked immediately:**
  - **Rumi** — Glowing Crystal Sword & **Golden Wave**.
  - **Mira** — Curved Fire Glaive & **Fire Tornado**.
  - **Zoey** — Auto-aiming Star Blades & **Star Rain**.
- **Team Superpower — Golden Power:** All three heroines perform a synchronized musical dance, filling the sky with golden light and confetti.
- **10 Playable Worlds + Endless Adventure:** Rainbow Garden, Cloud Kingdom, Magic Forest, Candy Land, Crystal Castle (boss), Underwater Dreams (swimming), Star City, Dragon Island, Moon Palace, and Golden Concert (grand finale boss).
- **Collectible Sticker Album & Accessories:** 12 magical stickers and 6 wearable heroine accessories.
- **Ukrainian (primary default) & English:** Instant live language toggle with full Ukrainian Cyrillic typography (`Є`, `І`, `Ї`, `Ґ`).
- **Music & Local Custom MP3 Support:** Original Web Audio pop soundtrack plus parent-facing **"Choose music from this device"** picker (local playback with IndexedDB persistence, never uploaded).
- **100% Privacy-Friendly:** Zero ads, zero in-app purchases, zero analytics, zero tracking.

## 📸 Screenshots

| Character Select | Adventure Map |
| :---: | :---: |
| ![Character Select](./docs/screenshots/02-character-select.png) | ![Adventure Map](./docs/screenshots/03-adventure-map.png) |

| Rainbow Garden | Team Superpower — Golden Power |
| :---: | :---: |
| ![Rainbow Garden](./docs/screenshots/04-gameplay-rainbow-garden.png) | ![Golden Power](./docs/screenshots/05-team-golden-power.png) |

## 🎮 Controls

- **Touch / Mouse:** Tap anywhere to cast magic; press and hold to fly (or swim in Level 6); release to float gently down. Tap the big star for special magic, the crown for Golden Power, or the top-left portrait to switch heroines.
- **Keyboard:** `Space` attack, `↑`/`W` fly, `↓`/`S` descend, `E` special ability, `1`/`2`/`3` switch heroines, `Esc` pause.
- **Optional Big Touch Buttons:** Toggle dedicated **Magic** and **Fly** buttons inside Settings.

## 🎧 Playing a Local "Golden" MP3 (For Parents)

1. Open **Settings** (`⚙️`).
2. Tap **Choose music from this device**.
3. Pick your local authorized `.mp3` file — it plays locally in the browser and persists in IndexedDB without uploading anywhere.
4. For local dev, you can also place a file at `public/audio/custom/golden.mp3` (excluded from Git).

## 🛠️ Development & Verification

```bash
npm install
npm run dev        # Local dev server
npm run test:all   # Typecheck + ESLint + Vitest + Production Build + Playwright E2E
```

See [`AGENTS.md`](./AGENTS.md) and [`docs/`](./docs/) for full architecture, gameplay, audio, localization, testing, and deployment documentation.
