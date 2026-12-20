import { describe, expect, it } from 'vitest';
import { createDefaultSaveData, sanitizeSaveData } from '../../src/storage/saveManager';

describe('Save data schema and corruption recovery', () => {
  it('defaults to Ukrainian language, Rumi, and Little Star Kids Mode', () => {
    const def = createDefaultSaveData();
    expect(def.version).toBe(1);
    expect(def.language).toBe('uk');
    expect(def.selectedHero).toBe('rumi');
    expect(def.difficulty).toBe('little_star');
    expect(def.highestUnlockedLevel).toBe(1);
    expect(def.unlockedAccessories).toContain('none');
  });

  it('safely recovers from malformed or out-of-range save payloads', () => {
    const recoveredNull = sanitizeSaveData(null);
    expect(recoveredNull.language).toBe('uk');
    expect(recoveredNull.selectedHero).toBe('rumi');

    const recoveredBroken = sanitizeSaveData({
      language: 'ru',
      selectedHero: 'unknown',
      difficulty: 'impossible',
      highestUnlockedLevel: 999,
      completedLevels: [1, 2, 99, -5],
      levelStars: { 1: 10, 2: 2, 40: 3 },
      audio: { musicVolume: 5, sfxVolume: -2 },
    });

    expect(recoveredBroken.language).toBe('uk');
    expect(recoveredBroken.selectedHero).toBe('rumi');
    expect(recoveredBroken.difficulty).toBe('little_star');
    expect(recoveredBroken.highestUnlockedLevel).toBe(10);
    expect(recoveredBroken.completedLevels).toEqual([1, 2]);
    expect(recoveredBroken.levelStars[1]).toBe(3);
    expect(recoveredBroken.levelStars[2]).toBe(2);
    expect(recoveredBroken.audio.musicVolume).toBe(1);
    expect(recoveredBroken.audio.sfxVolume).toBe(0);
  });
});
