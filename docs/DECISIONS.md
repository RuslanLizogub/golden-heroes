# Technical & Design Decisions (`docs/DECISIONS.md`)

1. **Ukrainian Primary Default (`uk`) Regardless of Browser Locale:**
   - The player is a Ukrainian-speaking 4-year-old child. Defaulting unconditionally to `uk` guarantees an immediate native experience on any family device, while English (`en`) remains one tap away.
2. **Original Generated Character Portraits + Articulated Procedural Phaser Rigs:**
   - Generated original 2D cartoon portraits give storybook-quality polish in menus, character selection, and HUD badges without infringing third-party copyrighted screenshots.
   - Articulated multi-part Phaser rigs deliver fluid 60 FPS blinking, flowing braids/ponytails, weapon swings, flying wings, and equippable accessories with small bundle size and zero sprite-sheet seams.
3. **Phaser `RESIZE` Scale Mode with Adaptive Portrait/Landscape Layouts:**
   - Eliminates black bars on phones and tablets in both portrait and landscape orientations while keeping buttons oversized and touch-safe for 4-year-old fingers.
4. **Procedural Web Audio Soundtrack + Local-Only Custom MP3 Picker (IndexedDB):**
   - Guarantees zero copyright infringement in the public repository while letting parents load the family's authorized "Golden" MP3 locally on any device with zero server uploads.
5. **Relative Vite Base (`./`) + GitHub Pages Custom Domain (`golden-heroes.logoshub.dev`):**
   - Allows seamless deployment to `https://golden-heroes.logoshub.dev/` (matching `dino.logoshub.dev` under Logos Hub) while staying compatible with `/golden-heroes/` subpath previews.
