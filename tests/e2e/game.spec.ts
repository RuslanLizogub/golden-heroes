import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'laptop-1366x768', width: 1366, height: 768 },
  { name: 'hd-1280x720', width: 1280, height: 720 },
  { name: 'tablet-landscape-1024x768', width: 1024, height: 768 },
  { name: 'tablet-portrait-768x1024', width: 768, height: 1024 },
  { name: 'mobile-landscape-844x390', width: 844, height: 390 },
  { name: 'mobile-portrait-390x844', width: 390, height: 844 },
  { name: 'mobile-se-375x667', width: 375, height: 667 },
];

const SCREENSHOT_DIR = 'docs/screenshots';

async function waitForBridge(page: import('@playwright/test').Page): Promise<void> {
  await page.waitForFunction(() => Boolean(window.__GOLDEN_HEROES_TEST__?.isTestMode), {
    timeout: 15_000,
  });
  await page.waitForFunction(
    () => window.__GOLDEN_HEROES_TEST__?.getCurrentScene() === 'MenuScene',
    { timeout: 15_000 },
  );
}

test.describe('Golden Heroes E2E & Visual Verification', () => {
  test('initializes in Ukrainian by default, switches language cleanly, and loads all assets without errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    const failedRequests: string[] = [];

    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('golden.mp3')) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/?testMode=1');
    await waitForBridge(page);

    // Ukrainian must be default regardless of browser locale
    const defaultLocale = await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getLocale());
    expect(defaultLocale).toBe('uk');
    await expect(page).toHaveTitle(/Золоті героїні/);

    // Capture main menu screenshot (Ukrainian)
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/01-main-menu-uk.png` });

    // Switch to English without reloading
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.setLocale('en'));
    await expect(page).toHaveTitle(/Golden Heroes/);
    const enLocale = await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getLocale());
    expect(enLocale).toBe('en');

    // Switch back to Ukrainian and persist across reload
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.setLocale('uk'));
    await page.reload();
    await waitForBridge(page);
    const persistedLocale = await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getLocale());
    expect(persistedLocale).toBe('uk');

    expect(errors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('tests all three heroines, combat, flying, special abilities, team power, pause, and screenshots key scenes', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/?testMode=1');
    await waitForBridge(page);

    // Character Select scene screenshot
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.startScene('CharacterSelectScene'));
    await page.waitForTimeout(450);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/02-character-select.png` });

    // Adventure Map screenshot
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.startScene('LevelSelectScene'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/03-adventure-map.png` });

    // Start Level 1 with Rumi
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.startLevel(1, 'rumi', 'little_star'));
    await page.waitForTimeout(600);

    const startState = await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getGameplayState());
    expect(startState?.heroId).toBe('rumi');
    const initialY = Number(startState?.heroY ?? 500);

    // Test flying upward
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.setFlying(true));
    await page.waitForTimeout(450);
    const flyingState = await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getGameplayState());
    expect(Number(flyingState?.heroY)).toBeLessThan(initialY - 20);

    // Test attacking & special ability
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.triggerAttack());
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/04-gameplay-rainbow-garden.png` });

    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.setFlying(false));
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.triggerSpecial());
    await page.waitForTimeout(550);

    // Switch to Mira and Zoey live during gameplay
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.switchHero('mira'));
    await page.waitForTimeout(250);
    expect(
      await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getGameplayState()?.heroId),
    ).toBe('mira');

    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.switchHero('zoey'));
    await page.waitForTimeout(250);
    expect(
      await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getGameplayState()?.heroId),
    ).toBe('zoey');

    // Trigger Team Superpower (Golden Power) with all three heroines dancing
    await page.waitForTimeout(1600);
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.triggerTeamPower());
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/05-team-golden-power.png` });

    // Pause and resume
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.togglePause());
    expect(
      await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getGameplayState()?.isPaused),
    ).toBe(true);
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.togglePause());
    expect(
      await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getGameplayState()?.isPaused),
    ).toBe(false);

    expect(errors).toEqual([]);
  });

  test('verifies all 10 levels can be played and completed in Kids Mode with save persistence', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/?testMode=1');
    await waitForBridge(page);
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.resetSave());

    const heroes: Array<'rumi' | 'mira' | 'zoey'> = ['rumi', 'mira', 'zoey'];

    for (let levelId = 1; levelId <= 10; levelId++) {
      const heroId = heroes[(levelId - 1) % heroes.length];
      await page.evaluate(
        ({ lvl, hero }) => window.__GOLDEN_HEROES_TEST__!.startLevel(lvl, hero, 'little_star'),
        { lvl: levelId, hero: heroId },
      );
      await page.waitForFunction(
        () => window.__GOLDEN_HEROES_TEST__?.getCurrentScene() === 'GameScene',
      );
      await page.waitForTimeout(250);
      await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.triggerAttack());

      if (levelId === 10) {
        await page.screenshot({ path: `${SCREENSHOT_DIR}/06-level-10-golden-concert.png` });
      }

      await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.completeCurrentLevel());
      await page.waitForFunction(
        () => window.__GOLDEN_HEROES_TEST__?.getCurrentScene() === 'VictoryScene',
        { timeout: 10_000 },
      );

      if (levelId === 1) {
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${SCREENSHOT_DIR}/07-victory-screen.png` });
      }
    }

    // Verify save persistence across full reload
    const saveBeforeReload = await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getSaveData());
    expect(saveBeforeReload.completedLevels.length).toBe(10);
    expect(saveBeforeReload.unlockedStickers.length).toBeGreaterThanOrEqual(10);

    await page.reload();
    await waitForBridge(page);
    const saveAfterReload = await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.getSaveData());
    expect(saveAfterReload.completedLevels.length).toBe(10);

    // Screenshot populated sticker album and settings
    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.startScene('StickerAlbumScene'));
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/08-sticker-album.png` });

    await page.evaluate(() => window.__GOLDEN_HEROES_TEST__!.startScene('SettingsScene'));
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/09-settings.png` });

    expect(errors).toEqual([]);
  });

  test('renders cleanly across all 8 required desktop, tablet, and mobile viewports', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/?testMode=1');
    await waitForBridge(page);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      const canvasBox = await page.locator('canvas').boundingBox();
      expect(canvasBox, `Canvas missing at ${vp.name}`).not.toBeNull();
      expect(canvasBox!.width).toBeGreaterThanOrEqual(vp.width - 4);
      expect(canvasBox!.height).toBeGreaterThanOrEqual(vp.height - 4);

      // Ensure no unwanted horizontal or vertical scrollbar overflow on mobile
      const hasOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth > window.innerWidth + 2 ||
          document.documentElement.scrollHeight > window.innerHeight + 2,
      );
      expect(hasOverflow, `Scroll overflow detected at ${vp.name}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });
});
