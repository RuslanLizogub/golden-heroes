# Game Design (`docs/GAME_DESIGN.md`)

## Child-First Design Philosophy (Ages 4+)

Every mechanical decision prioritizes joy, confidence, and independent play for a four-year-old child:

- **One-finger controls:** Tap anywhere on the gameplay area to unleash magic; press and hold to fly (or swim in Level 6); release to float softly downward.
- **Automatic forward adventure:** No complex platforming or precision jumping is ever required.
- **Auto-aiming & flight assist:** Projectiles gently home toward nearby monsters, and flying automatically launches magic attacks.
- **Forgiving Kids Mode (`Little Star` — default):**
  - Gentle movement speed (`0.72x`) and slow enemies (`0.58x`).
  - Maximum 2 enemies nearby at once.
  - Automatic protective bubble shield & unlimited recovery — zero "Game Over" screens.
  - Automatic attack assist when an enemy approaches closely.
  - Wide collectible attraction magnet (`230px`).
- **Playful, non-scary combat:** Cute monsters transform into smiling bunnies, butterflies, stars, flowers, bubbles, or musical birds when freed from mischievous magic.
- **Frequent positive rewards:** Every level grants stars, encouraging Ukrainian/English praise, a collectible sticker, and milestone hero accessories.

## Difficulty Balancing (`src/config/difficulty.ts`)

| Mode | Ukrainian | Speed | Max Enemies | Hearts | Auto-Assist | Magnet |
| --- | --- | --- | --- | --- | --- | --- |
| Little Star (Default) | Маленька зірочка | 0.72× | 2 | 5 + Auto Shield | Yes | 230 px |
| Magic Hero | Магічна героїня | 1.00× | 4 | 3 (gentle refill) | No | 150 px |
| Super Star | Суперзірка | 1.24× | 6 | 3 (gentle refill) | No | 115 px |
