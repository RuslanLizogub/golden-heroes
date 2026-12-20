export type LocaleCode = 'uk' | 'en';

export type HeroId = 'rumi' | 'mira' | 'zoey';

export type DifficultyId = 'little_star' | 'magic_hero' | 'super_star';

export type AccessoryId =
  | 'none'
  | 'golden_tiara'
  | 'rainbow_bow'
  | 'star_clips'
  | 'crystal_wings'
  | 'flower_crown'
  | 'concert_headphones';

export type EnemyTypeId =
  | 'fluffy_purple'
  | 'flying_jelly'
  | 'cloud_imp'
  | 'bouncing_shroom'
  | 'funny_dragon'
  | 'shadow_bunny'
  | 'dancing_ghost'
  | 'rainbow_blob'
  | 'stone_giant'
  | 'boss_crystal_guardian'
  | 'boss_golden_maestro';

export type CollectibleType = 'star' | 'heart' | 'crystal' | 'note';

export type LevelThemeId =
  | 'rainbow_garden'
  | 'cloud_kingdom'
  | 'magic_forest'
  | 'candy_land'
  | 'crystal_castle'
  | 'underwater_dreams'
  | 'star_city'
  | 'dragon_island'
  | 'moon_palace'
  | 'golden_concert';

export interface HeroPalette {
  primary: number;
  secondary: number;
  accent: number;
  glow: number;
  hair: number;
  hairHighlight: number;
  dress: number;
  dressTrim: number;
  skin: number;
  eyes: number;
  cssPrimary: string;
  cssGlow: string;
}

export interface HeroConfig {
  id: HeroId;
  nameKey: string;
  titleKey: string;
  weaponId: string;
  weaponNameKey: string;
  abilityId: string;
  abilityNameKey: string;
  abilityDescKey: string;
  palette: HeroPalette;
  portraitKey: string;
  portraitPath: string;
  moveStyle: 'graceful' | 'dancer' | 'playful';
  wingStyle: 'light' | 'butterfly' | 'star';
  attackRange: number;
  attackCooldownMs: number;
  projectileSpeed: number;
  projectileCount: number;
  flightLift: number;
  voicePitch: number;
}

export interface WeaponConfig {
  id: string;
  heroId: HeroId;
  nameKey: string;
  kind: 'sword' | 'glaive' | 'blades';
  comboHits: number;
  damage: number;
  arcRadius: number;
  autoAim: boolean;
  boomerang: boolean;
  trailColor: number;
  sparkleColor: number;
}

export interface AbilityConfig {
  id: string;
  heroId: HeroId | 'team';
  nameKey: string;
  descKey: string;
  durationMs: number;
  energyCost: number;
  primaryColor: number;
  secondaryColor: number;
}

export interface DifficultyConfig {
  id: DifficultyId;
  nameKey: string;
  descKey: string;
  scrollSpeedMultiplier: number;
  enemySpeedMultiplier: number;
  maxActiveEnemies: number;
  spawnIntervalMs: number;
  maxHearts: number;
  unlimitedRecovery: boolean;
  autoAttackAssist: boolean;
  autoShield: boolean;
  magnetRadius: number;
  energyGainMultiplier: number;
  scoreMultiplier: number;
  bossHpMultiplier: number;
  levelDurationMultiplier: number;
}

export interface EnemyConfig {
  id: EnemyTypeId;
  nameKey: string;
  hp: number;
  speed: number;
  size: number;
  movement: 'ground_hop' | 'float_wave' | 'swoop' | 'bounce' | 'march' | 'boss_hover';
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  transformInto: 'bunny' | 'butterfly' | 'star' | 'flower' | 'bubble_pet' | 'note_bird';
  scoreValue: number;
  isBoss?: boolean;
}

export interface LevelPalette {
  skyTop: number;
  skyBottom: number;
  hillFar: number;
  hillNear: number;
  groundTop: number;
  groundBody: number;
  accent: number;
  ambientParticle: number;
}

export interface LevelConfig {
  id: number;
  key: string;
  theme: LevelThemeId;
  nameKey: string;
  subtitleKey: string;
  tutorialKey?: string;
  durationSec: number;
  baseScrollSpeed: number;
  isUnderwater?: boolean;
  isFinale?: boolean;
  enemies: EnemyTypeId[];
  bossId?: EnemyTypeId;
  rewardStickerId: string;
  rewardAccessoryId?: AccessoryId;
  musicTempoBpm: number;
  musicScale: number[];
  palette: LevelPalette;
  mapPosition: { x: number; y: number };
}

export interface StickerConfig {
  id: string;
  nameKey: string;
  icon: 'star' | 'rainbow' | 'cloud' | 'mushroom' | 'candy' | 'crystal' | 'fish' | 'neon' | 'dragon' | 'moon' | 'crown' | 'heart' | 'music' | 'butterfly' | 'wand';
  primaryColor: number;
  accentColor: number;
  unlockHintKey: string;
}

export interface AccessoryConfig {
  id: AccessoryId;
  nameKey: string;
  primaryColor: number;
  accentColor: number;
  unlockLevel: number;
}

export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  useCustomMusic: boolean;
  customMusicName: string | null;
}

export interface AccessibilitySettings {
  reducedMotion: boolean;
  showDedicatedButtons: boolean;
  holdThresholdMs: number;
}

export interface SaveDataV1 {
  version: 1;
  language: LocaleCode;
  selectedHero: HeroId;
  selectedAccessory: AccessoryId;
  difficulty: DifficultyId;
  highestUnlockedLevel: number;
  completedLevels: number[];
  levelStars: Record<number, number>;
  totalStars: number;
  totalNotes: number;
  totalCrystals: number;
  unlockedStickers: string[];
  unlockedAccessories: AccessoryId[];
  endlessBestScore: number;
  audio: AudioSettings;
  accessibility: AccessibilitySettings;
}

export interface LevelResult {
  levelId: number;
  isEndless: boolean;
  heroId: HeroId;
  starsCollected: number;
  notesCollected: number;
  crystalsCollected: number;
  monstersHelped: number;
  score: number;
  starRating: 1 | 2 | 3;
  newStickerId: string | null;
  newAccessoryId: AccessoryId | null;
  isFinale: boolean;
}
