# Testing Guide (`docs/TESTING.md`)

## Automated Test Suites

### 1. Unit Tests (Vitest)
```bash
npm run test
```
Covers:
- `tests/unit/i18n.test.ts` — 100% key parity between `uk.json` and `en.json`, Ukrainian alphabet presence, zero Russian characters, zero punishing failure copy.
- `tests/unit/config.test.ts` — All 3 heroines, unique weapons & abilities, all 10 sequential levels, boss flags, reward sticker & accessory references, forgiving Kids Mode defaults.
- `tests/unit/saveManager.test.ts` — Versioned default schema (`uk`, `rumi`, `little_star`) and recovery from corrupted/out-of-range payloads.

### 2. End-to-End Browser & Responsive Tests (Playwright)
```bash
npm run build
npm run test:e2e
```
Runs real headless Chromium against `vite preview` with `?testMode=1`:
- Ukrainian default language regardless of browser locale, live UA ↔ EN switching, persistence across reloads.
- Zero console errors, zero uncaught exceptions, zero HTTP 404 errors for game assets.
- All 3 heroines (Rumi, Mira, Zoey): Character Select, live mid-level switching, attacks, flight elevation verification, special abilities, Team Superpower (Golden Power), pause/resume.
- Completing all 10 levels in Kids Mode and verifying progress & sticker persistence across reload.
- Responsive rendering and zero scroll-overflow checks across all 8 required viewports: `1920x1080`, `1366x768`, `1280x720`, `1024x768`, `768x1024`, `844x390`, `390x844`, `375x667`.

## Browser Emulation vs. Real-Device Verification
Automated Playwright runs verify desktop Chromium and emulated mobile/tablet viewports. Real physical touch testing on iPhone Safari, iPad Safari, and Android Chrome should be performed whenever audio or safe-area touch behavior is changed.
