import { describe, expect, it } from 'vitest';
import { HERO_CONFIGS, HERO_ORDER } from '../../src/config/characters';
import { WEAPON_CONFIGS } from '../../src/config/weapons';
import { ABILITY_CONFIGS } from '../../src/config/abilities';
import { DIFFICULTY_CONFIGS, DIFFICULTY_ORDER } from '../../src/config/difficulty';
import { ENEMY_CONFIGS } from '../../src/config/enemies';
import { LEVELS } from '../../src/config/levels';
import { ACCESSORIES, STICKERS } from '../../src/config/rewards';

describe('Data-driven game configuration integrity', () => {
  it('defines all three heroines with unique weapons and special abilities', () => {
    expect(HERO_ORDER).toEqual(['rumi', 'mira', 'zoey']);
    const weaponIds = new Set<string>();
    const abilityIds = new Set<string>();

    for (const id of HERO_ORDER) {
      const hero = HERO_CONFIGS[id];
      expect(hero).toBeDefined();
      expect(WEAPON_CONFIGS[hero.weaponId]).toBeDefined();
      expect(ABILITY_CONFIGS[hero.abilityId]).toBeDefined();
      weaponIds.add(hero.weaponId);
      abilityIds.add(hero.abilityId);
    }

    expect(weaponIds.size).toBe(3);
    expect(abilityIds.size).toBe(3);
    expect(ABILITY_CONFIGS.golden_power.heroId).toBe('team');
  });

  it('defines 10 sequential playable levels with valid enemies, bosses, and rewards', () => {
    expect(LEVELS.length).toBe(10);
    const stickerIds = new Set(STICKERS.map((s) => s.id));
    const accessoryIds = new Set(ACCESSORIES.map((a) => a.id));

    LEVELS.forEach((level, idx) => {
      expect(level.id).toBe(idx + 1);
      expect(level.enemies.length).toBeGreaterThanOrEqual(2);
      for (const eId of level.enemies) {
        expect(ENEMY_CONFIGS[eId]).toBeDefined();
      }
      if (level.bossId) {
        expect(ENEMY_CONFIGS[level.bossId].isBoss).toBe(true);
      }
      expect(stickerIds.has(level.rewardStickerId)).toBe(true);
      if (level.rewardAccessoryId) {
        expect(accessoryIds.has(level.rewardAccessoryId)).toBe(true);
      }
    });

    expect(LEVELS[4].bossId).toBe('boss_crystal_guardian');
    expect(LEVELS[5].isUnderwater).toBe(true);
    expect(LEVELS[9].isFinale).toBe(true);
    expect(LEVELS[9].bossId).toBe('boss_golden_maestro');
  });

  it('configures forgiving Kids Mode as default difficulty', () => {
    expect(DIFFICULTY_ORDER).toEqual(['little_star', 'magic_hero', 'super_star']);
    const kids = DIFFICULTY_CONFIGS.little_star;
    expect(kids.unlimitedRecovery).toBe(true);
    expect(kids.autoAttackAssist).toBe(true);
    expect(kids.autoShield).toBe(true);
    expect(kids.maxActiveEnemies).toBeLessThanOrEqual(2);
    expect(kids.magnetRadius).toBeGreaterThan(DIFFICULTY_CONFIGS.super_star.magnetRadius);
  });
});
