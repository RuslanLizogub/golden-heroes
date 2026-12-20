import type { AbilityConfig } from '../types';

export const ABILITY_CONFIGS: Record<string, AbilityConfig> = {
  golden_wave: {
    id: 'golden_wave',
    heroId: 'rumi',
    nameKey: 'abilities.golden_wave.name',
    descKey: 'abilities.golden_wave.desc',
    durationMs: 2200,
    energyCost: 100,
    primaryColor: 0xffd23f,
    secondaryColor: 0xa66cff,
  },
  fire_tornado: {
    id: 'fire_tornado',
    heroId: 'mira',
    nameKey: 'abilities.fire_tornado.name',
    descKey: 'abilities.fire_tornado.desc',
    durationMs: 2400,
    energyCost: 100,
    primaryColor: 0xff5fa8,
    secondaryColor: 0xffb347,
  },
  star_rain: {
    id: 'star_rain',
    heroId: 'zoey',
    nameKey: 'abilities.star_rain.name',
    descKey: 'abilities.star_rain.desc',
    durationMs: 2400,
    energyCost: 100,
    primaryColor: 0x38efff,
    secondaryColor: 0xffec70,
  },
  golden_power: {
    id: 'golden_power',
    heroId: 'team',
    nameKey: 'abilities.golden_power.name',
    descKey: 'abilities.golden_power.desc',
    durationMs: 3400,
    energyCost: 100,
    primaryColor: 0xffd23f,
    secondaryColor: 0xffffff,
  },
};
