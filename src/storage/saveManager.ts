import type { AccessoryId, DifficultyId, HeroId, LevelResult, LocaleCode, SaveDataV1 } from '../types';
import { LEVELS } from '../config/levels';
import { ACCESSORIES } from '../config/rewards';
import { HOLD_FLIGHT_THRESHOLD_DEFAULT_MS } from '../config/gameConfig';
import { i18n } from '../i18n/i18n';

const SAVE_STORAGE_KEY = 'golden-heroes:save:v1';

export function createDefaultSaveData(language: LocaleCode = 'uk'): SaveDataV1 {
  return {
    version: 1,
    language,
    selectedHero: 'rumi',
    selectedAccessory: 'none',
    difficulty: 'little_star',
    highestUnlockedLevel: 1,
    completedLevels: [],
    levelStars: {},
    totalStars: 0,
    totalNotes: 0,
    totalCrystals: 0,
    unlockedStickers: [],
    unlockedAccessories: ['none'],
    endlessBestScore: 0,
    audio: {
      musicEnabled: true,
      sfxEnabled: true,
      voiceEnabled: true,
      musicVolume: 0.65,
      sfxVolume: 0.78,
      useCustomMusic: false,
      customMusicName: null,
    },
    accessibility: {
      reducedMotion: false,
      showDedicatedButtons: false,
      holdThresholdMs: HOLD_FLIGHT_THRESHOLD_DEFAULT_MS,
    },
  };
}

function isValidHero(value: unknown): value is HeroId {
  return value === 'rumi' || value === 'mira' || value === 'zoey';
}

function isValidDifficulty(value: unknown): value is DifficultyId {
  return value === 'little_star' || value === 'magic_hero' || value === 'super_star';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function sanitizeSaveData(raw: unknown): SaveDataV1 {
  const fallback = createDefaultSaveData(i18n.getLocale());
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const validAccessoryIds = new Set(ACCESSORIES.map((a) => a.id));
  const language: LocaleCode = obj.language === 'en' ? 'en' : 'uk';
  const selectedHero: HeroId = isValidHero(obj.selectedHero) ? obj.selectedHero : 'rumi';
  const difficulty: DifficultyId = isValidDifficulty(obj.difficulty)
    ? obj.difficulty
    : 'little_star';

  const completedLevels = Array.isArray(obj.completedLevels)
    ? Array.from(
        new Set(
          obj.completedLevels
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= LEVELS.length),
        ),
      ).sort((a, b) => a - b)
    : [];

  const highestUnlockedLevel = clamp(
    Number(obj.highestUnlockedLevel) || 1,
    1,
    LEVELS.length,
  );

  const levelStars: Record<number, number> = {};
  if (obj.levelStars && typeof obj.levelStars === 'object') {
    for (const [k, v] of Object.entries(obj.levelStars as Record<string, unknown>)) {
      const id = Number(k);
      const stars = Number(v);
      if (Number.isInteger(id) && id >= 1 && id <= LEVELS.length && Number.isFinite(stars)) {
        levelStars[id] = clamp(Math.round(stars), 1, 3);
      }
    }
  }

  const unlockedStickers = Array.isArray(obj.unlockedStickers)
    ? Array.from(new Set(obj.unlockedStickers.filter((s): s is string => typeof s === 'string')))
    : [];

  const unlockedAccessoriesRaw = Array.isArray(obj.unlockedAccessories)
    ? obj.unlockedAccessories.filter(
        (a): a is AccessoryId => typeof a === 'string' && validAccessoryIds.has(a as AccessoryId),
      )
    : [];
  const unlockedAccessories: AccessoryId[] = Array.from(
    new Set<AccessoryId>(['none', ...unlockedAccessoriesRaw]),
  );

  const selectedAccessory: AccessoryId =
    typeof obj.selectedAccessory === 'string' &&
    unlockedAccessories.includes(obj.selectedAccessory as AccessoryId)
      ? (obj.selectedAccessory as AccessoryId)
      : 'none';

  const audioObj = (obj.audio && typeof obj.audio === 'object'
    ? obj.audio
    : {}) as Record<string, unknown>;
  const accObj = (obj.accessibility && typeof obj.accessibility === 'object'
    ? obj.accessibility
    : {}) as Record<string, unknown>;

  return {
    version: 1,
    language,
    selectedHero,
    selectedAccessory,
    difficulty,
    highestUnlockedLevel: Math.max(highestUnlockedLevel, ...completedLevels.map((l) => Math.min(LEVELS.length, l + 1)), 1),
    completedLevels,
    levelStars,
    totalStars: Math.max(0, Math.floor(Number(obj.totalStars) || 0)),
    totalNotes: Math.max(0, Math.floor(Number(obj.totalNotes) || 0)),
    totalCrystals: Math.max(0, Math.floor(Number(obj.totalCrystals) || 0)),
    unlockedStickers,
    unlockedAccessories,
    endlessBestScore: Math.max(0, Math.floor(Number(obj.endlessBestScore) || 0)),
    audio: {
      musicEnabled: typeof audioObj.musicEnabled === 'boolean' ? audioObj.musicEnabled : true,
      sfxEnabled: typeof audioObj.sfxEnabled === 'boolean' ? audioObj.sfxEnabled : true,
      voiceEnabled: typeof audioObj.voiceEnabled === 'boolean' ? audioObj.voiceEnabled : true,
      musicVolume: clamp(Number(audioObj.musicVolume ?? 0.65), 0, 1),
      sfxVolume: clamp(Number(audioObj.sfxVolume ?? 0.78), 0, 1),
      useCustomMusic: Boolean(audioObj.useCustomMusic),
      customMusicName:
        typeof audioObj.customMusicName === 'string' ? audioObj.customMusicName : null,
    },
    accessibility: {
      reducedMotion: Boolean(accObj.reducedMotion),
      showDedicatedButtons: Boolean(accObj.showDedicatedButtons),
      holdThresholdMs: clamp(
        Number(accObj.holdThresholdMs ?? HOLD_FLIGHT_THRESHOLD_DEFAULT_MS),
        100,
        400,
      ),
    },
  };
}

class SaveManager {
  private data: SaveDataV1;

  constructor() {
    this.data = this.load();
  }

  public load(): SaveDataV1 {
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) {
        this.data = createDefaultSaveData(i18n.getLocale());
        return this.data;
      }
      const parsed = JSON.parse(raw) as unknown;
      this.data = sanitizeSaveData(parsed);
      return this.data;
    } catch {
      this.data = createDefaultSaveData(i18n.getLocale());
      return this.data;
    }
  }

  public get(): SaveDataV1 {
    return this.data;
  }

  public save(): void {
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota / private browsing errors safely
    }
  }

  public update(mutator: (draft: SaveDataV1) => void): SaveDataV1 {
    mutator(this.data);
    this.save();
    return this.data;
  }

  public recordLevelCompletion(result: Omit<LevelResult, 'newStickerId' | 'newAccessoryId'>): LevelResult {
    let newStickerId: string | null = null;
    let newAccessoryId: AccessoryId | null = null;

    this.update((draft) => {
      draft.totalStars += result.starsCollected;
      draft.totalNotes += result.notesCollected;
      draft.totalCrystals += result.crystalsCollected;

      if (result.isEndless) {
        draft.endlessBestScore = Math.max(draft.endlessBestScore, result.score);
      } else {
        if (!draft.completedLevels.includes(result.levelId)) {
          draft.completedLevels.push(result.levelId);
          draft.completedLevels.sort((a, b) => a - b);
        }
        draft.highestUnlockedLevel = Math.min(
          LEVELS.length,
          Math.max(draft.highestUnlockedLevel, result.levelId + 1),
        );
        draft.levelStars[result.levelId] = Math.max(
          draft.levelStars[result.levelId] ?? 0,
          result.starRating,
        );

        const levelCfg = LEVELS.find((l) => l.id === result.levelId);
        if (levelCfg) {
          if (!draft.unlockedStickers.includes(levelCfg.rewardStickerId)) {
            draft.unlockedStickers.push(levelCfg.rewardStickerId);
            newStickerId = levelCfg.rewardStickerId;
          }
          if (
            levelCfg.rewardAccessoryId &&
            !draft.unlockedAccessories.includes(levelCfg.rewardAccessoryId)
          ) {
            draft.unlockedAccessories.push(levelCfg.rewardAccessoryId);
            newAccessoryId = levelCfg.rewardAccessoryId;
          }
        }
      }

      if (draft.totalNotes >= 25 && !draft.unlockedStickers.includes('sticker_music')) {
        draft.unlockedStickers.push('sticker_music');
        if (!newStickerId) newStickerId = 'sticker_music';
      }
      if (draft.totalStars >= 60 && !draft.unlockedStickers.includes('sticker_butterfly')) {
        draft.unlockedStickers.push('sticker_butterfly');
        if (!newStickerId) newStickerId = 'sticker_butterfly';
      }
    });

    return {
      ...result,
      newStickerId,
      newAccessoryId,
    };
  }

  public isEndlessUnlocked(): boolean {
    return this.data.completedLevels.includes(LEVELS.length);
  }

  public reset(): SaveDataV1 {
    const lang = i18n.getLocale();
    this.data = createDefaultSaveData(lang);
    this.save();
    return this.data;
  }
}

export const saveManager = new SaveManager();
