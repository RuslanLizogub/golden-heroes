import type Phaser from 'phaser';
import type { DifficultyId, HeroId, LocaleCode, SaveDataV1 } from '../types';
import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';

export interface GoldenHeroesTestAPI {
  isTestMode: boolean;
  getCurrentScene: () => string;
  getLocale: () => LocaleCode;
  setLocale: (locale: LocaleCode) => void;
  getSaveData: () => SaveDataV1;
  startScene: (sceneKey: string, data?: Record<string, unknown>) => void;
  startLevel: (levelId: number, heroId?: HeroId, difficulty?: DifficultyId) => void;
  triggerAttack: () => void;
  setFlying: (flying: boolean) => void;
  triggerSpecial: () => void;
  triggerTeamPower: () => void;
  switchHero: (heroId: HeroId) => void;
  togglePause: () => void;
  completeCurrentLevel: () => void;
  getGameplayState: () => Record<string, unknown> | null;
  resetSave: () => void;
}

declare global {
  interface Window {
    __GOLDEN_HEROES_TEST__?: GoldenHeroesTestAPI;
  }
}

export function isTestModeEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('testMode') === '1';
}

export function installTestBridge(game: Phaser.Game): void {
  if (!isTestModeEnabled()) return;

  const getActiveGameScene = (): (Phaser.Scene & Record<string, unknown>) | null => {
    const active = game.scene.getScenes(true);
    const gameScene = active.find((s) => s.scene.key === 'GameScene');
    return (gameScene as (Phaser.Scene & Record<string, unknown>) | undefined) ?? null;
  };

  window.__GOLDEN_HEROES_TEST__ = {
    isTestMode: true,
    getCurrentScene: () => {
      const active = game.scene.getScenes(true);
      return active[active.length - 1]?.scene.key ?? 'unknown';
    },
    getLocale: () => i18n.getLocale(),
    setLocale: (locale: LocaleCode) => {
      i18n.setLocale(locale);
      saveManager.update((d) => {
        d.language = locale;
      });
    },
    getSaveData: () => structuredClone(saveManager.get()),
    startScene: (sceneKey: string, data?: Record<string, unknown>) => {
      const active = game.scene.getScenes(true);
      for (const s of active) {
        if (s.scene.key !== sceneKey) {
          game.scene.stop(s.scene.key);
        }
      }
      game.scene.start(sceneKey, data);
    },
    startLevel: (levelId: number, heroId?: HeroId, difficulty?: DifficultyId) => {
      saveManager.update((d) => {
        if (heroId) d.selectedHero = heroId;
        if (difficulty) d.difficulty = difficulty;
        d.highestUnlockedLevel = Math.max(d.highestUnlockedLevel, levelId);
      });
      const active = game.scene.getScenes(true);
      for (const s of active) {
        game.scene.stop(s.scene.key);
      }
      game.scene.start('GameScene', { levelId, isEndless: false });
    },
    triggerAttack: () => {
      const gs = getActiveGameScene();
      if (gs && typeof gs.performHeroAttack === 'function') {
        (gs.performHeroAttack as () => void)();
      }
    },
    setFlying: (flying: boolean) => {
      const gs = getActiveGameScene();
      if (gs && typeof gs.setTestFlying === 'function') {
        (gs.setTestFlying as (f: boolean) => void)(flying);
      }
    },
    triggerSpecial: () => {
      const gs = getActiveGameScene();
      if (gs && typeof gs.activateSpecialForTest === 'function') {
        (gs.activateSpecialForTest as () => void)();
      }
    },
    triggerTeamPower: () => {
      const gs = getActiveGameScene();
      if (gs && typeof gs.activateTeamPowerForTest === 'function') {
        (gs.activateTeamPowerForTest as () => void)();
      }
    },
    switchHero: (heroId: HeroId) => {
      const gs = getActiveGameScene();
      if (gs && typeof gs.switchHero === 'function') {
        (gs.switchHero as (id: HeroId) => void)(heroId);
      }
    },
    togglePause: () => {
      const gs = getActiveGameScene();
      if (gs && typeof gs.togglePause === 'function') {
        (gs.togglePause as () => void)();
      }
    },
    completeCurrentLevel: () => {
      const gs = getActiveGameScene();
      if (gs && typeof gs.forceCompleteForTest === 'function') {
        (gs.forceCompleteForTest as () => void)();
      }
    },
    getGameplayState: () => {
      const gs = getActiveGameScene();
      if (gs && typeof gs.getDebugState === 'function') {
        return (gs.getDebugState as () => Record<string, unknown>)();
      }
      return null;
    },
    resetSave: () => {
      saveManager.reset();
    },
  };
}
