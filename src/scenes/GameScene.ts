import Phaser from 'phaser';
import { HERO_CONFIGS, HERO_ORDER } from '../config/characters';
import { DIFFICULTY_CONFIGS } from '../config/difficulty';
import {
  GROUND_Y_RATIO,
  HERO_X_RATIO,
  SKY_TOP_LIMIT_RATIO,
  SPECIAL_ENERGY_MAX,
  TEAM_POWER_ENERGY_MAX,
} from '../config/gameConfig';
import { getLevelById } from '../config/levels';
import { HeroineRig } from '../characters/HeroineRig';
import { EnemyEntity } from '../enemies/EnemyEntity';
import { WeaponSystem } from '../weapons/WeaponSystem';
import { AbilitySystem } from '../abilities/AbilitySystem';
import { BackgroundSystem } from '../systems/BackgroundSystem';
import { CollectibleSystem } from '../systems/CollectibleSystem';
import { InputSystem } from '../systems/InputSystem';
import { VfxSystem } from '../systems/VfxSystem';
import { voiceSystem } from '../systems/VoiceSystem';
import { soundEngine } from '../audio/soundEngine';
import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';
import { createCandyButton } from '../ui/UiFactory';
import { clamp, dist, pickRandom, randRange } from '../utils/math';
import type { HeroId, LevelConfig } from '../types';

export interface GameSceneData {
  levelId?: number;
  isEndless?: boolean;
}

export class GameScene extends Phaser.Scene {
  private level!: LevelConfig;
  private isEndless = false;
  private heroId: HeroId = 'rumi';

  private bgSystem!: BackgroundSystem;
  private vfx!: VfxSystem;
  private weaponSystem!: WeaponSystem;
  private abilitySystem!: AbilitySystem;
  private collectibles!: CollectibleSystem;
  private inputSystem!: InputSystem;
  private heroRig!: HeroineRig;

  private enemies: EnemyEntity[] = [];
  private bossSpawned = false;
  private bossEntity: EnemyEntity | null = null;
  private levelFinished = false;
  private isPaused = false;

  private heroY = 0;
  private heroVy = 0;
  private lastAttackAt = 0;
  private lastFlightAutoAttackAt = 0;
  private invulnerableUntil = 0;
  private elapsedSec = 0;
  private targetDurationSec = 65;
  private spawnTimerMs = 0;
  private collectibleTimerMs = 0;
  private trailTimerMs = 0;

  private hearts = 5;
  private maxHearts = 5;
  private starsCollected = 0;
  private notesCollected = 0;
  private crystalsCollected = 0;
  private monstersHelped = 0;
  private score = 0;
  private specialEnergy = 35;
  private teamEnergy = 20;

  // HUD elements
  private starText!: Phaser.GameObjects.Text;
  private heartsText!: Phaser.GameObjects.Text;
  private progressFill!: Phaser.GameObjects.Rectangle;
  private progressBarW = 240;
  private specialBtnContainer!: Phaser.GameObjects.Container;
  private specialRingGfx!: Phaser.GameObjects.Graphics;
  private specialLabel!: Phaser.GameObjects.Text;
  private teamBtnContainer!: Phaser.GameObjects.Container;
  private teamRingGfx!: Phaser.GameObjects.Graphics;
  private portraitImg?: Phaser.GameObjects.Image;
  private pauseOverlay?: Phaser.GameObjects.Container;
  private heroSwitchOverlay?: Phaser.GameObjects.Container;
  private uiRects: Phaser.Geom.Rectangle[] = [];
  private visibilityHandler?: () => void;

  constructor() {
    super('GameScene');
  }

  public init(data: GameSceneData): void {
    this.isEndless = Boolean(data?.isEndless);
    this.level = getLevelById(data?.levelId ?? saveManager.get().highestUnlockedLevel);
    this.heroId = saveManager.get().selectedHero;
  }

  public create(): void {
    const save = saveManager.get();
    const diff = DIFFICULTY_CONFIGS[save.difficulty];

    this.enemies = [];
    this.bossSpawned = false;
    this.bossEntity = null;
    this.levelFinished = false;
    this.isPaused = false;
    this.uiRects = [];

    this.elapsedSec = 0;
    this.targetDurationSec = Math.round(this.level.durationSec * diff.levelDurationMultiplier);
    this.spawnTimerMs = 900;
    this.collectibleTimerMs = 500;
    this.trailTimerMs = 0;
    this.lastAttackAt = 0;
    this.lastFlightAutoAttackAt = 0;
    this.invulnerableUntil = 0;

    this.maxHearts = diff.maxHearts;
    this.hearts = diff.maxHearts;
    this.starsCollected = 0;
    this.notesCollected = 0;
    this.crystalsCollected = 0;
    this.monstersHelped = 0;
    this.score = 0;
    this.specialEnergy = save.difficulty === 'little_star' ? 50 : 25;
    this.teamEnergy = 20;

    const { width, height } = this.scale;
    const groundY = height * GROUND_Y_RATIO;
    const heroX = width * HERO_X_RATIO;
    this.heroY = groundY - 58;
    this.heroVy = 0;

    this.bgSystem = new BackgroundSystem(this, this.level);
    this.vfx = new VfxSystem(this);
    this.weaponSystem = new WeaponSystem(this, this.vfx);
    this.abilitySystem = new AbilitySystem(this, this.vfx);
    this.collectibles = new CollectibleSystem(this);

    const rigScale = clamp(Math.min(width / 1220, height / 700), 0.62, 1.05);
    this.heroRig = new HeroineRig(
      this,
      heroX,
      this.heroY,
      this.heroId,
      save.selectedAccessory,
      rigScale,
    );
    this.heroRig.setDepth(30);
    this.heroRig.setShield(diff.autoShield);

    this.inputSystem = new InputSystem(this, {
      onAttack: () => this.performHeroAttack(),
      onSpecial: () => this.tryActivateSpecial(),
      onSwitchHero: (id) => this.switchHero(id),
      onPause: () => this.togglePause(),
      isPointerOverUI: (px, py) => this.isPointInsideUI(px, py),
    });

    this.buildHUD();
    this.showLevelIntroBanner();

    // Start level music
    soundEngine.startMusic('adventure', this.level.musicTempoBpm, this.level.musicScale);

    // Spawn an immediate welcoming arc of stars so fun starts within second 1!
    this.collectibles.spawnArc(width * 0.65, groundY - 120, 5, 'star');

    // Auto-pause if browser tab becomes hidden
    this.visibilityHandler = () => {
      if (document.hidden && !this.isPaused && !this.levelFinished) {
        this.togglePause();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.visibilityHandler) {
        document.removeEventListener('visibilitychange', this.visibilityHandler);
      }
      this.vfx.clear();
      this.weaponSystem.clear();
      this.collectibles.clear();
    });
  }

  private isPointInsideUI(x: number, y: number): boolean {
    if (this.isPaused || this.heroSwitchOverlay) return true;
    return this.uiRects.some((r) => r.contains(x, y));
  }

  private registerUiArea(x: number, y: number, w: number, h: number): void {
    this.uiRects.push(new Phaser.Geom.Rectangle(x - w / 2, y - h / 2, w, h));
  }

  private buildHUD(): void {
    const { width, height } = this.scale;
    const uiScale = clamp(Math.min(width / 1220, height / 700), 0.54, 1.05);
    const topY = Math.max(36, 44 * uiScale);

    // 1. Character Portrait Switcher button (top-left)
    const portraitSize = Math.round(64 * uiScale);
    const portraitX = 16 + portraitSize / 2;
    const portraitBg = this.add
      .circle(portraitX, topY, portraitSize / 2 + 4, 0xffd23f, 1)
      .setDepth(70);
    const heroCfg = HERO_CONFIGS[this.heroId];
    if (this.textures.exists(heroCfg.portraitKey)) {
      this.portraitImg = this.add
        .image(portraitX, topY, heroCfg.portraitKey)
        .setDisplaySize(portraitSize, portraitSize)
        .setDepth(71);
    }
    const portraitZone = this.add
      .zone(portraitX, topY, portraitSize + 14, portraitSize + 14)
      .setDepth(72)
      .setInteractive({ useHandCursor: true });
    portraitZone.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event?.stopPropagation?.();
      soundEngine.playButtonClick();
      this.openHeroSwitcher();
    });
    this.registerUiArea(portraitX, topY, portraitSize + 20, portraitSize + 20);
    void portraitBg;

    // 2. Hearts & Star Counter
    const infoX = portraitX + portraitSize / 2 + 16;
    this.heartsText = this.add
      .text(infoX, topY - 14 * uiScale, '❤️'.repeat(this.hearts), {
        fontSize: `${Math.round(22 * uiScale)}px`,
      })
      .setDepth(70);

    this.starText = this.add
      .text(infoX, topY + 12 * uiScale, '⭐ 0', {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round(22 * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#351470',
        strokeThickness: 5,
      })
      .setDepth(70);

    // 3. Level Progress Bar (top-center)
    this.progressBarW = Math.min(260 * uiScale, width * 0.28);
    const barX = width / 2;
    this.add
      .text(barX, topY - 18 * uiScale, `${this.level.id}. ${i18n.t(this.level.nameKey)}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round(18 * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#351470',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(70);

    const barBg = this.add
      .rectangle(barX, topY + 8 * uiScale, this.progressBarW, 14 * uiScale, 0x24104e, 0.8)
      .setDepth(70);
    barBg.setStrokeStyle(2, 0xffffff, 0.9);
    this.progressFill = this.add
      .rectangle(
        barX - this.progressBarW / 2 + 2,
        topY + 8 * uiScale,
        6,
        10 * uiScale,
        0xffd23f,
        1,
      )
      .setOrigin(0, 0.5)
      .setDepth(71);

    // 4. Pause Button (top-right)
    const pauseSize = Math.round(54 * uiScale);
    const pauseX = width - 16 - pauseSize / 2;
    createCandyButton(
      this,
      pauseX,
      topY,
      {
        width: pauseSize,
        height: pauseSize,
        fillColor: 0x7b2cbf,
        fontSize: `${Math.round(24 * uiScale)}px`,
        label: '⏸',
        depth: 72,
      },
      () => this.togglePause(),
    );
    this.registerUiArea(pauseX, topY, pauseSize + 14, pauseSize + 14);

    // 5. Large Glowing Special Ability Star Button (bottom-right)
    const specR = Math.round(48 * uiScale);
    const specX = width - Math.max(66, 78 * uiScale);
    const specY = height - Math.max(68, 82 * uiScale);
    this.specialBtnContainer = this.add.container(specX, specY).setDepth(75);
    this.specialRingGfx = this.add.graphics();
    const specStar = this.add.image(0, -4, 'tex_star').setScale(0.95 * uiScale);
    this.specialLabel = this.add
      .text(0, specR + 10 * uiScale, '', {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round(14 * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#351470',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    const specZone = this.add
      .zone(0, 0, specR * 2.2, specR * 2.2)
      .setInteractive({ useHandCursor: true });
    specZone.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event?.stopPropagation?.();
      this.tryActivateSpecial();
    });
    this.specialBtnContainer.add([this.specialRingGfx, specStar, this.specialLabel, specZone]);
    this.registerUiArea(specX, specY, specR * 2.4, specR * 2.4);

    // 6. Team Superpower ("Golden Power") Button (above Special button when charged!)
    const teamR = Math.round(38 * uiScale);
    const teamX = specX;
    const teamY = specY - specR * 2.15;
    this.teamBtnContainer = this.add.container(teamX, teamY).setDepth(75);
    this.teamRingGfx = this.add.graphics();
    const teamIcon = this.add
      .text(0, 0, '👑', { fontSize: `${Math.round(30 * uiScale)}px` })
      .setOrigin(0.5);
    const teamZone = this.add
      .zone(0, 0, teamR * 2.2, teamR * 2.2)
      .setInteractive({ useHandCursor: true });
    teamZone.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event?.stopPropagation?.();
      this.tryActivateTeamPower();
    });
    this.teamBtnContainer.add([this.teamRingGfx, teamIcon, teamZone]);
    this.registerUiArea(teamX, teamY, teamR * 2.3, teamR * 2.3);

    // 7. Optional Large Dedicated Magic & Fly Buttons (if enabled in Settings)
    if (saveManager.get().accessibility.showDedicatedButtons) {
      const btnW = Math.round(126 * uiScale);
      const btnH = Math.round(64 * uiScale);
      const flyX = 24 + btnW / 2;
      const btnY = height - Math.max(54, 62 * uiScale);
      const flyBtn = createCandyButton(
        this,
        flyX,
        btnY,
        {
          width: btnW,
          height: btnH,
          fillColor: 0x2ec4b6,
          fontSize: `${Math.round(20 * uiScale)}px`,
          icon: '🦋',
          label: i18n.t('hud.fly'),
          depth: 75,
        },
        () => {},
      );
      const flyZone = this.add
        .zone(flyX, btnY, btnW, btnH)
        .setDepth(76)
        .setInteractive({ useHandCursor: true });
      flyZone.on('pointerdown', (p: Phaser.Input.Pointer) => {
        p.event?.stopPropagation?.();
        this.inputSystem.setFlyButtonHeld(true);
      });
      flyZone.on('pointerup', () => this.inputSystem.setFlyButtonHeld(false));
      flyZone.on('pointerout', () => this.inputSystem.setFlyButtonHeld(false));
      this.registerUiArea(flyX, btnY, btnW + 10, btnH + 10);
      void flyBtn;

      const atkX = flyX + btnW + 16;
      createCandyButton(
        this,
        atkX,
        btnY,
        {
          width: btnW,
          height: btnH,
          fillColor: 0xff4fa3,
          fontSize: `${Math.round(20 * uiScale)}px`,
          icon: '✨',
          label: i18n.t('hud.attack'),
          depth: 75,
        },
        () => this.performHeroAttack(),
      );
      this.registerUiArea(atkX, btnY, btnW + 10, btnH + 10);
    }

    // 8. Persistent Bottom Controls Help Bar (clear, visual, non-intrusive)
    this.buildControlsHelpBar(uiScale);

    this.redrawAbilityMeters();
  }

  private buildControlsHelpBar(uiScale: number): void {
    const { width, height } = this.scale;
    const hasDedicated = saveManager.get().accessibility.showDedicatedButtons;
    const isWide = width >= 920 && !hasDedicated;

    const helpKey = this.level.isUnderwater
      ? isWide
        ? 'hud.controlsHelpDesktopSwim'
        : 'hud.controlsHelpMobileSwim'
      : isWide
        ? 'hud.controlsHelpDesktop'
        : 'hud.controlsHelpMobile';

    const leftReserve = hasDedicated ? Math.round(300 * uiScale) : 16;
    const rightReserve = Math.round(145 * uiScale);
    const availableW = Math.max(220, width - leftReserve - rightReserve);
    const barCenterX = leftReserve + availableW / 2;
    const barY = height - Math.max(22, 24 * uiScale);

    const fontSize = Math.max(11, Math.round((isWide ? 15 : 13) * uiScale));
    const helpText = this.add
      .text(0, 0, i18n.t(helpKey), {
        fontFamily: 'Nunito, Fredoka, sans-serif',
        fontSize: `${fontSize}px`,
        fontStyle: 'bold',
        color: '#fff8d6',
        align: 'center',
        wordWrap: { width: availableW - 28 },
      })
      .setOrigin(0.5);

    const pillW = Math.min(availableW, helpText.width + Math.round(30 * uiScale));
    const pillH = Math.max(30, helpText.height + Math.round(12 * uiScale));

    const container = this.add.container(barCenterX, barY).setDepth(72);
    const bg = this.add.graphics();
    bg.fillStyle(0x200c45, 0.78);
    bg.fillRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
    bg.lineStyle(2, 0xffd23f, 0.72);
    bg.strokeRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);

    container.add([bg, helpText]);
  }

  private showLevelIntroBanner(): void {
    const { width, height } = this.scale;
    const hintKey = this.level.tutorialKey ?? 'tutorial.tapHint';
    const banner = this.add.container(width / 2, height * 0.25).setDepth(74);
    const panel = this.add.graphics();
    const bw = Math.min(width * 0.84, 540);
    panel.fillStyle(0x3a1878, 0.88);
    panel.fillRoundedRect(-bw / 2, -40, bw, 80, 22);
    panel.lineStyle(3, 0xffd23f, 0.95);
    panel.strokeRoundedRect(-bw / 2, -40, bw, 80, 22);

    const txt = this.add
      .text(0, 0, `✨ ${i18n.t(hintKey)}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#fff6b0',
        align: 'center',
        wordWrap: { width: bw - 32 },
      })
      .setOrigin(0.5);

    banner.add([panel, txt]);

    this.time.delayedCall(4200, () => {
      if (!banner.active) return;
      this.tweens.add({
        targets: banner,
        alpha: 0,
        y: banner.y - 24,
        duration: 450,
        onComplete: () => {
          banner.destroy();
        },
      });
    });
  }

  private redrawAbilityMeters(): void {
    const uiScale = clamp(Math.min(this.scale.width / 1220, this.scale.height / 700), 0.54, 1.05);
    const specR = Math.round(46 * uiScale);
    const specRatio = clamp(this.specialEnergy / SPECIAL_ENERGY_MAX, 0, 1);

    this.specialRingGfx.clear();
    this.specialRingGfx.fillStyle(specRatio >= 1 ? 0xffb703 : 0x3b187a, 0.88);
    this.specialRingGfx.fillCircle(0, 0, specR);
    this.specialRingGfx.lineStyle(6, 0xffffff, 0.3);
    this.specialRingGfx.strokeCircle(0, 0, specR);
    this.specialRingGfx.lineStyle(6, specRatio >= 1 ? 0xfff8b0 : 0xffd23f, 1);
    this.specialRingGfx.beginPath();
    this.specialRingGfx.arc(
      0,
      0,
      specR,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * specRatio,
    );
    this.specialRingGfx.strokePath();
    this.specialLabel.setText(specRatio >= 1 ? i18n.t('abilities.ready') : '');

    // Team Golden Power meter
    const teamR = Math.round(35 * uiScale);
    const teamRatio = clamp(this.teamEnergy / TEAM_POWER_ENERGY_MAX, 0, 1);
    this.teamRingGfx.clear();
    this.teamRingGfx.fillStyle(teamRatio >= 1 ? 0xff4fa3 : 0x2d1460, 0.86);
    this.teamRingGfx.fillCircle(0, 0, teamR);
    this.teamRingGfx.lineStyle(5, teamRatio >= 1 ? 0xffe875 : 0x9b5de5, 1);
    this.teamRingGfx.beginPath();
    this.teamRingGfx.arc(
      0,
      0,
      teamR,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * teamRatio,
    );
    this.teamRingGfx.strokePath();
    this.teamBtnContainer.setScale(teamRatio >= 1 ? 1.08 : 0.92);
  }

  public performHeroAttack(): void {
    if (this.isPaused || this.levelFinished || this.abilitySystem.isAbilityPlaying) return;
    const now = performance.now();
    const heroCfg = HERO_CONFIGS[this.heroId];
    if (now - this.lastAttackAt < heroCfg.attackCooldownMs) return;
    this.lastAttackAt = now;

    void soundEngine.unlock();
    soundEngine.playAttack(this.heroId);
    this.heroRig.setAnimState('attack');
    const tip = this.heroRig.getWeaponTipWorld();
    this.weaponSystem.fireAttack(this.heroId, tip.x, tip.y, this.enemies);
  }

  public tryActivateSpecial(): void {
    if (this.isPaused || this.levelFinished || this.abilitySystem.isAbilityPlaying) return;
    if (this.specialEnergy < SPECIAL_ENERGY_MAX) return;
    this.specialEnergy = 0;
    this.redrawAbilityMeters();
    this.abilitySystem.triggerHeroSpecial(
      this.heroId,
      this.heroRig,
      this.enemies,
      (enemy) => this.handleEnemyTransformed(enemy),
    );
  }

  public tryActivateTeamPower(): void {
    if (this.isPaused || this.levelFinished || this.abilitySystem.isAbilityPlaying) return;
    if (this.teamEnergy < TEAM_POWER_ENERGY_MAX) return;
    this.teamEnergy = 0;
    this.redrawAbilityMeters();
    this.abilitySystem.triggerTeamGoldenPower(
      this.enemies,
      (enemy) => this.handleEnemyTransformed(enemy),
      (bonus) => {
        this.starsCollected += bonus;
        this.score += bonus * 25;
        this.starText.setText(`⭐ ${this.starsCollected}`);
      },
    );
  }

  public switchHero(heroId: HeroId): void {
    if (this.heroId === heroId) return;
    this.heroId = heroId;
    saveManager.update((d) => {
      d.selectedHero = heroId;
    });
    this.heroRig.setHero(heroId, saveManager.get().selectedAccessory);
    const cfg = HERO_CONFIGS[heroId];
    if (this.portraitImg && this.textures.exists(cfg.portraitKey)) {
      this.portraitImg.setTexture(cfg.portraitKey);
    }
    soundEngine.playHeroSelect(heroId);
    this.vfx.spawnBurst(this.heroRig.x, this.heroRig.y, 'tex_star', 12, [
      cfg.palette.primary,
      cfg.palette.secondary,
      0xffffff,
    ]);
    this.vfx.spawnFloatingText(this.heroRig.x, this.heroRig.y - 75, i18n.t(cfg.nameKey), '#ffe875');
  }

  private openHeroSwitcher(): void {
    if (this.heroSwitchOverlay || this.levelFinished) return;
    this.isPaused = true;
    const { width, height } = this.scale;
    const overlay = this.add.container(0, 0).setDepth(95);
    const dimmer = this.add
      .rectangle(width / 2, height / 2, width, height, 0x150830, 0.72)
      .setInteractive();
    overlay.add(dimmer);

    const title = this.add
      .text(width / 2, height * 0.22, `👑 ${i18n.t('menu.chooseHero')}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#2e0f63',
        strokeThickness: 6,
      })
      .setOrigin(0.5);
    overlay.add(title);

    const cardGap = Math.min(220, width * 0.28);
    HERO_ORDER.forEach((hId, idx) => {
      const cfg = HERO_CONFIGS[hId];
      const cx = width / 2 + (idx - 1) * cardGap;
      const cy = height * 0.52;
      const btn = createCandyButton(
        this,
        cx,
        cy,
        {
          width: Math.min(185, width * 0.25),
          height: 150,
          fillColor: cfg.palette.primary,
          borderColor: this.heroId === hId ? 0xffd23f : 0xffffff,
          fontSize: '24px',
          label: i18n.t(cfg.nameKey),
          depth: 96,
        },
        () => {
          this.switchHero(hId);
          this.closeHeroSwitcher();
        },
      );
      overlay.add(btn.container);
    });

    const closeBtn = createCandyButton(
      this,
      width / 2,
      height * 0.78,
      {
        width: 200,
        height: 54,
        fillColor: 0x7b2cbf,
        fontSize: '22px',
        label: i18n.t('menu.continue'),
        depth: 96,
      },
      () => this.closeHeroSwitcher(),
    );
    overlay.add(closeBtn.container);
    this.heroSwitchOverlay = overlay;
  }

  private closeHeroSwitcher(): void {
    this.heroSwitchOverlay?.destroy();
    this.heroSwitchOverlay = undefined;
    this.isPaused = false;
  }

  public togglePause(): void {
    if (this.levelFinished) return;
    if (this.heroSwitchOverlay) {
      this.closeHeroSwitcher();
      return;
    }
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.showPauseOverlay();
    } else {
      this.pauseOverlay?.destroy();
      this.pauseOverlay = undefined;
    }
  }

  private showPauseOverlay(): void {
    const { width, height } = this.scale;
    const overlay = this.add.container(0, 0).setDepth(95);
    const bg = this.add
      .rectangle(width / 2, height / 2, width, height, 0x150830, 0.72)
      .setInteractive();
    const title = this.add
      .text(width / 2, height * 0.28, `⏸ ${i18n.t('hud.paused')}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#2e0f63',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const resumeBtn = createCandyButton(
      this,
      width / 2,
      height * 0.46,
      {
        width: 260,
        height: 64,
        fillColor: 0xffb703,
        fontSize: '26px',
        icon: '▶',
        label: i18n.t('menu.continue'),
        depth: 96,
      },
      () => this.togglePause(),
    );

    const restartBtn = createCandyButton(
      this,
      width / 2,
      height * 0.6,
      {
        width: 260,
        height: 58,
        fillColor: 0x2ec4b6,
        fontSize: '23px',
        icon: '🔄',
        label: i18n.t('menu.playAgain'),
        depth: 96,
      },
      () => this.scene.restart({ levelId: this.level.id, isEndless: this.isEndless }),
    );

    const homeBtn = createCandyButton(
      this,
      width / 2,
      height * 0.73,
      {
        width: 260,
        height: 58,
        fillColor: 0x7b2cbf,
        fontSize: '23px',
        icon: '🏠',
        label: i18n.t('menu.home'),
        depth: 96,
      },
      () => this.scene.start('MenuScene'),
    );

    overlay.add([bg, title, resumeBtn.container, restartBtn.container, homeBtn.container]);
    this.pauseOverlay = overlay;
  }

  private handleEnemyTransformed(enemy: EnemyEntity): void {
    const diff = DIFFICULTY_CONFIGS[saveManager.get().difficulty];
    this.monstersHelped += 1;
    this.score += Math.round(enemy.config.scoreValue * diff.scoreMultiplier);
    this.specialEnergy = Math.min(
      SPECIAL_ENERGY_MAX,
      this.specialEnergy + 18 * diff.energyGainMultiplier,
    );
    this.teamEnergy = Math.min(
      TEAM_POWER_ENERGY_MAX,
      this.teamEnergy + 14 * diff.energyGainMultiplier,
    );
    this.redrawAbilityMeters();

    soundEngine.playMonsterTransform();
    this.vfx.spawnBurst(enemy.x, enemy.y, 'tex_star', 10, [0xffd23f, 0xff70a6, 0x4df4ff], 220, 0.6);
    this.vfx.spawnBurst(enemy.x, enemy.y, 'tex_note', 4, [0xffe875, 0xffffff], 170, 0.5);

    if (this.monstersHelped % 4 === 0 || enemy.config.isBoss) {
      const praise = i18n.getRandomPraise();
      this.vfx.spawnFloatingText(enemy.x, enemy.y - 40, praise, '#ffe875');
      voiceSystem.speakPraise(praise);
    }

    // Bonus stars drop from transformed enemy
    this.collectibles.spawnSingle(enemy.x, enemy.y, 'star');

    if (enemy.config.isBoss) {
      this.bossEntity = null;
      this.completeLevel();
    }
  }

  private spawnEnemy(): void {
    const diff = DIFFICULTY_CONFIGS[saveManager.get().difficulty];
    const activeRegular = this.enemies.filter((e) => e.active && !e.transformed);
    if (activeRegular.length >= diff.maxActiveEnemies) return;

    const { width, height } = this.scale;
    const groundY = height * GROUND_Y_RATIO;
    const typeId = pickRandom(this.level.enemies);
    const isFlyingType =
      typeId === 'flying_jelly' ||
      typeId === 'cloud_imp' ||
      typeId === 'funny_dragon' ||
      typeId === 'dancing_ghost';

    const spawnY = isFlyingType
      ? randRange(height * 0.26, groundY - 120)
      : groundY - 46;

    const enemy = new EnemyEntity(
      this,
      width + 70,
      spawnY,
      typeId,
      diff.enemySpeedMultiplier,
      1,
    );
    enemy.setDepth(29);
    this.enemies.push(enemy);
  }

  private spawnBoss(): void {
    if (!this.level.bossId || this.bossSpawned) return;
    this.bossSpawned = true;
    const diff = DIFFICULTY_CONFIGS[saveManager.get().difficulty];
    const { width, height } = this.scale;

    soundEngine.startMusic('boss', this.level.musicTempoBpm + 6, this.level.musicScale);
    this.vfx.spawnFloatingText(width / 2, height * 0.25, `✨ ${i18n.t('hud.bossIncoming')} ✨`, '#ffe875');

    const boss = new EnemyEntity(
      this,
      width + 120,
      height * 0.48,
      this.level.bossId,
      diff.enemySpeedMultiplier,
      diff.bossHpMultiplier,
    );
    boss.setDepth(32);
    this.bossEntity = boss;
    this.enemies.push(boss);
  }

  private completeLevel(): void {
    if (this.levelFinished) return;
    this.levelFinished = true;

    const finishTransition = (): void => {
      const starRating: 1 | 2 | 3 =
        this.starsCollected >= 18 ? 3 : this.starsCollected >= 9 ? 2 : 1;

      const savedResult = saveManager.recordLevelCompletion({
        levelId: this.level.id,
        isEndless: this.isEndless,
        heroId: this.heroId,
        starsCollected: this.starsCollected,
        notesCollected: this.notesCollected,
        crystalsCollected: this.crystalsCollected,
        monstersHelped: this.monstersHelped,
        score: this.score,
        starRating,
        isFinale: Boolean(this.level.isFinale),
      });

      this.scene.start('VictoryScene', { result: savedResult });
    };

    // Level 10 Grand Finale: automatic Team Golden Power dance & fireworks before Victory!
    if (this.level.isFinale && !this.isEndless) {
      this.abilitySystem.triggerTeamGoldenPower(
        this.enemies,
        () => {},
        (bonus) => {
          this.starsCollected += bonus;
          this.score += bonus * 30;
        },
        () => finishTransition(),
      );
    } else {
      this.vfx.spawnCelebrationConfetti(this.scale.width, this.scale.height);
      soundEngine.playVictoryFanfare();
      this.time.delayedCall(900, finishTransition);
    }
  }

  public update(_time: number, delta: number): void {
    if (this.isPaused || this.levelFinished) return;

    const dtSec = Math.min(0.05, delta / 1000);
    const save = saveManager.get();
    const diff = DIFFICULTY_CONFIGS[save.difficulty];
    const heroCfg = HERO_CONFIGS[this.heroId];
    const { width, height } = this.scale;
    const groundY = this.bgSystem.getGroundY();
    const minY = height * SKY_TOP_LIMIT_RATIO + 40;
    const maxY = groundY - 58;

    this.elapsedSec += dtSec;

    // Update level progress bar
    if (!this.isEndless) {
      const progress = clamp(this.elapsedSec / this.targetDurationSec, 0, 1);
      this.progressFill.width = Math.max(6, (this.progressBarW - 4) * progress);

      if (this.level.bossId && progress >= 0.75 && !this.bossSpawned) {
        this.spawnBoss();
      } else if (!this.level.bossId && progress >= 1) {
        this.completeLevel();
        return;
      }
    }

    // Scroll world
    const scrollSpeed = this.level.baseScrollSpeed * diff.scrollSpeedMultiplier;
    this.bgSystem.update(dtSec, scrollSpeed, save.accessibility.reducedMotion);

    // Hero flight / swim / float physics
    const flying = this.inputSystem.isFlying();
    const descending = this.inputSystem.isDescending();

    if (flying) {
      const lift = this.level.isUnderwater ? heroCfg.flightLift * 0.85 : heroCfg.flightLift;
      if (this.heroVy > -170) {
        this.heroVy = -195;
      }
      this.heroVy = clamp(this.heroVy - lift * 4.6 * dtSec, -lift, 320);
      // Automatic friendly attack during flight when enemies are nearby!
      const now = performance.now();
      if (now - this.lastFlightAutoAttackAt > 560 && this.enemies.some((e) => e.active && !e.transformed)) {
        this.lastFlightAutoAttackAt = now;
        this.performHeroAttack();
      }
    } else if (descending) {
      this.heroVy = clamp(this.heroVy + 760 * dtSec, -350, 460);
    } else {
      // Soft feather-light float downward
      const gravity = this.level.isUnderwater ? 260 : 410;
      this.heroVy = clamp(this.heroVy + gravity * dtSec, -350, 260);
    }

    this.heroY = clamp(this.heroY + this.heroVy * dtSec, minY, maxY);
    if (this.heroY >= maxY && this.heroVy > 0) {
      this.heroVy = 0;
    }

    this.heroRig.x = width * HERO_X_RATIO;
    this.heroRig.y = this.heroY;

    if (!this.abilitySystem.isAbilityPlaying) {
      if (this.heroY < maxY - 12 || flying) {
        this.heroRig.setAnimState('fly');
      } else {
        this.heroRig.setAnimState('run');
      }
    }
    this.heroRig.updateAnimation(dtSec, save.accessibility.reducedMotion);

    // Hero flying trail sparkles / petals / shooting stars / bubbles
    this.trailTimerMs += delta;
    if ((flying || this.heroY < maxY - 24) && this.trailTimerMs > 75) {
      this.trailTimerMs = 0;
      const trailTex = this.level.isUnderwater
        ? 'tex_bubble'
        : this.heroId === 'mira'
          ? 'tex_flower'
          : this.heroId === 'zoey'
            ? 'tex_star'
            : 'tex_note';
      this.vfx.spawnTrail(
        this.heroRig.x - 28,
        this.heroRig.y + 8,
        trailTex,
        heroCfg.palette.glow,
        0.4,
      );
    }

    // Spawn enemies & collectibles
    this.spawnTimerMs -= delta;
    if (this.spawnTimerMs <= 0 && !this.bossEntity) {
      this.spawnTimerMs = diff.spawnIntervalMs;
      this.spawnEnemy();
    }

    this.collectibleTimerMs -= delta;
    if (this.collectibleTimerMs <= 0) {
      this.collectibleTimerMs = 2100;
      const arcY = randRange(height * 0.28, groundY - 110);
      const roll = Math.random();
      if (roll < 0.16) {
        this.collectibles.spawnSingle(width + 60, arcY, 'crystal');
      } else if (roll < 0.34) {
        this.collectibles.spawnArc(width + 60, arcY, 3, 'note');
      } else if (roll < 0.44 && this.hearts < this.maxHearts) {
        this.collectibles.spawnSingle(width + 60, arcY, 'heart');
      } else {
        this.collectibles.spawnArc(width + 60, arcY, 4, 'star');
      }
    }

    // Update collectibles with generous magnet radius
    this.collectibles.update(
      dtSec,
      scrollSpeed,
      this.heroRig.x,
      this.heroRig.y,
      diff.magnetRadius,
      (kind, cx, cy, val) => {
        soundEngine.playCollect(kind);
        this.score += Math.round(val * diff.scoreMultiplier);
        if (kind === 'star') {
          this.starsCollected += 1;
          this.specialEnergy = Math.min(
            SPECIAL_ENERGY_MAX,
            this.specialEnergy + 6 * diff.energyGainMultiplier,
          );
          this.teamEnergy = Math.min(
            TEAM_POWER_ENERGY_MAX,
            this.teamEnergy + 5 * diff.energyGainMultiplier,
          );
        } else if (kind === 'note') {
          this.notesCollected += 1;
          this.teamEnergy = Math.min(
            TEAM_POWER_ENERGY_MAX,
            this.teamEnergy + 12 * diff.energyGainMultiplier,
          );
        } else if (kind === 'crystal') {
          this.crystalsCollected += 1;
          this.specialEnergy = Math.min(SPECIAL_ENERGY_MAX, this.specialEnergy + 28);
          this.teamEnergy = Math.min(TEAM_POWER_ENERGY_MAX, this.teamEnergy + 20);
        } else if (kind === 'heart') {
          this.hearts = Math.min(this.maxHearts, this.hearts + 1);
          this.heartsText.setText('❤️'.repeat(this.hearts));
        }

        this.starText.setText(`⭐ ${this.starsCollected}`);
        this.redrawAbilityMeters();
        this.vfx.spawnBurst(cx, cy, 'tex_sparkle', 5, [0xffe875, 0xffffff], 140, 0.45);
      },
    );

    // Update weapons & projectiles
    this.weaponSystem.update(
      dtSec,
      width,
      height,
      this.heroRig.x,
      this.heroRig.y,
      this.enemies,
      (enemy) => this.handleEnemyTransformed(enemy),
    );

    // Update enemies + forgiving collision + Kids Mode auto-assist!
    const now = performance.now();
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (!enemy.active) {
        this.enemies.splice(i, 1);
        continue;
      }
      const keep = enemy.updateMovement(dtSec, width, save.accessibility.reducedMotion);
      if (!keep) {
        enemy.destroy();
        this.enemies.splice(i, 1);
        continue;
      }

      if (enemy.transformed) continue;

      const d = dist(this.heroRig.x, this.heroRig.y, enemy.x, enemy.y);

      // Kids Mode automatic attack helper when an enemy approaches the child!
      if (diff.autoAttackAssist && d < 250 && now - this.lastAttackAt > 420) {
        this.performHeroAttack();
      }

      // Forgiving bump collision
      if (d < enemy.config.size * 0.72 + 26 && now > this.invulnerableUntil) {
        this.invulnerableUntil = now + 1500;
        soundEngine.playGentleBounce();

        if (diff.unlimitedRecovery || diff.autoShield) {
          // Kids Mode: protective magic bubble playfully bounces enemy away & transforms regular enemies!
          this.vfx.spawnGentleShockwave(this.heroRig.x, this.heroRig.y, 0xffe875, 160);
          this.vfx.spawnFloatingText(
            this.heroRig.x,
            this.heroRig.y - 68,
            i18n.t('hud.shieldProtected'),
            '#9bf6ff',
          );
          if (!enemy.config.isBoss) {
            enemy.transformIntoFriend();
            this.handleEnemyTransformed(enemy);
          }
        } else {
          this.hearts = Math.max(0, this.hearts - 1);
          this.heartsText.setText(this.hearts > 0 ? '❤️'.repeat(this.hearts) : '💖');
          this.heroRig.setAnimState('recover');

          if (this.hearts <= 0) {
            // Gentle encouraging refill — never negative "Game Over"!
            this.hearts = this.maxHearts;
            this.heartsText.setText('❤️'.repeat(this.hearts));
            this.vfx.spawnGentleShockwave(this.heroRig.x, this.heroRig.y, 0xff70a6, 200);
            this.vfx.spawnFloatingText(
              width / 2,
              height * 0.34,
              i18n.t('hud.tryAgainGentle'),
              '#ffe875',
            );
          }
        }
      }
    }

    this.vfx.update(dtSec);
  }

  // Deterministic helpers exposed ONLY via ?testMode=1 bridge
  public setTestFlying(flying: boolean): void {
    this.inputSystem.setTestFlying(flying);
  }

  public activateSpecialForTest(): void {
    this.specialEnergy = SPECIAL_ENERGY_MAX;
    this.tryActivateSpecial();
  }

  public activateTeamPowerForTest(): void {
    this.teamEnergy = TEAM_POWER_ENERGY_MAX;
    this.tryActivateTeamPower();
  }

  public forceCompleteForTest(): void {
    this.starsCollected = Math.max(this.starsCollected, 20);
    this.monstersHelped = Math.max(this.monstersHelped, 5);
    this.score = Math.max(this.score, 600);
    this.completeLevel();
  }

  public getDebugState(): Record<string, unknown> {
    return {
      levelId: this.level.id,
      heroId: this.heroId,
      heroY: Math.round(this.heroY),
      hearts: this.hearts,
      starsCollected: this.starsCollected,
      monstersHelped: this.monstersHelped,
      score: this.score,
      specialEnergy: this.specialEnergy,
      teamEnergy: this.teamEnergy,
      isPaused: this.isPaused,
      enemyCount: this.enemies.filter((e) => e.active && !e.transformed).length,
      bossSpawned: this.bossSpawned,
    };
  }
}
