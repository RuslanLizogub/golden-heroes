import Phaser from 'phaser';
import { HERO_ORDER } from '../config/characters';
import { HeroineRig } from '../characters/HeroineRig';
import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';
import { soundEngine } from '../audio/soundEngine';
import { createCandyButton, toggleFullscreen } from '../ui/UiFactory';
import { clamp, randRange } from '../utils/math';

interface FloatingSpark {
  sprite: Phaser.GameObjects.Image;
  vy: number;
  vx: number;
  baseAlpha: number;
  phase: number;
}

export class MenuScene extends Phaser.Scene {
  private heroRigs: HeroineRig[] = [];
  private sparks: FloatingSpark[] = [];
  private unsubLang?: () => void;
  private resizeHandler?: () => void;

  constructor() {
    super('MenuScene');
  }

  public create(): void {
    this.heroRigs = [];
    this.sparks = [];
    this.buildLayout();

    soundEngine.startMusic('menu', 120);

    this.unsubLang = i18n.subscribe(() => {
      if (this.scene.isActive()) {
        this.scene.restart();
      }
    });

    this.resizeHandler = () => {
      if (this.scene.isActive()) {
        this.scene.restart();
      }
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubLang?.();
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });
  }

  private buildLayout(): void {
    const { width, height } = this.scale;
    const isPortrait = height > width;
    const uiScale = clamp(Math.min(width / 1220, height / 700), 0.52, 1.15);

    // 1. Vibrant concert-fantasy sky backdrop
    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x4b1d96, 0x7b2cbf, 0xff70a6, 0xffb74d, 1);
    bg.fillRect(0, 0, width, height);

    // Soft golden stage spotlight rays
    const rays = this.add.graphics().setDepth(1);
    const rayColors = [0xffd23f, 0xff85c0, 0x4df4ff, 0xc77dff];
    for (let i = 0; i < 4; i++) {
      const bx = width * (0.18 + i * 0.21);
      rays.fillStyle(rayColors[i], 0.16);
      rays.fillTriangle(bx, height, bx - width * 0.14, 0, bx + width * 0.14, 0);
    }

    // Rainbow horizon arch & soft foreground stage
    const stageGfx = this.add.graphics().setDepth(2);
    const rainbow = [0xff6b8b, 0xffa94d, 0xffe066, 0x7ae582, 0x4cc9f0, 0xb892ff];
    const archRadius = Math.min(width, height) * 0.62;
    rainbow.forEach((col, idx) => {
      stageGfx.lineStyle(Math.max(6, 12 * uiScale), col, 0.32);
      stageGfx.beginPath();
      stageGfx.arc(width * 0.5, height * 0.9, archRadius - idx * 10 * uiScale, Math.PI, 0);
      stageGfx.strokePath();
    });

    stageGfx.fillStyle(0x3a1878, 0.65);
    stageGfx.fillEllipse(width * 0.5, height * 0.95, width * 1.15, height * 0.36);
    stageGfx.lineStyle(4, 0xffd23f, 0.7);
    stageGfx.strokeEllipse(width * 0.5, height * 0.95, width * 1.15, height * 0.36);

    // 2. Floating stars, notes & petals
    const sparkTextures = ['tex_star', 'tex_note', 'tex_sparkle', 'tex_flower'];
    const sparkCount = saveManager.get().accessibility.reducedMotion ? 10 : 24;
    for (let i = 0; i < sparkCount; i++) {
      const sprite = this.add
        .image(randRange(20, width - 20), randRange(20, height - 20), sparkTextures[i % sparkTextures.length])
        .setDepth(3)
        .setScale(randRange(0.28, 0.52) * uiScale)
        .setAlpha(randRange(0.45, 0.85));
      this.sparks.push({
        sprite,
        vx: randRange(-14, 14),
        vy: randRange(-26, -10),
        baseAlpha: sprite.alpha,
        phase: randRange(0, Math.PI * 2),
      });
    }

    // 3. Top utility bar: Language selector (🇺🇦 / 🇬🇧), Music toggle, Fullscreen
    const topY = Math.max(30, 38 * uiScale);
    const langBtnW = Math.round(176 * uiScale);
    const smallBtnH = Math.round(46 * uiScale);
    const curLang = i18n.getLocale();

    createCandyButton(
      this,
      16 + langBtnW / 2,
      topY,
      {
        width: langBtnW,
        height: smallBtnH,
        fillColor: curLang === 'uk' ? 0x2f7df6 : 0x5c258d,
        fontSize: `${Math.round(18 * uiScale)}px`,
        label: curLang === 'uk' ? i18n.t('language.uk') : i18n.t('language.en'),
        depth: 40,
      },
      () => {
        const next = i18n.toggleLocale();
        saveManager.update((d) => {
          d.language = next;
        });
      },
    );

    const iconBtnW = Math.round(58 * uiScale);
    const musicEnabled = saveManager.get().audio.musicEnabled;
    createCandyButton(
      this,
      width - 16 - iconBtnW * 1.65,
      topY,
      {
        width: iconBtnW,
        height: smallBtnH,
        fillColor: musicEnabled ? 0xff4fa3 : 0x5f5578,
        fontSize: `${Math.round(22 * uiScale)}px`,
        label: musicEnabled ? '🎵' : '🔇',
        depth: 40,
      },
      () => {
        saveManager.update((d) => {
          d.audio.musicEnabled = !d.audio.musicEnabled;
        });
        soundEngine.syncVolumes();
        this.scene.restart();
      },
    );

    createCandyButton(
      this,
      width - 16 - iconBtnW * 0.5,
      topY,
      {
        width: iconBtnW,
        height: smallBtnH,
        fillColor: 0x7b2cbf,
        fontSize: `${Math.round(21 * uiScale)}px`,
        label: '⛶',
        depth: 40,
      },
      () => toggleFullscreen(),
    );

    // 4. Glowing Golden Logo
    const titleY = isPortrait ? height * 0.14 : height * 0.17;
    const titleSize = Math.round((isPortrait ? 44 : 64) * uiScale);
    const titleShadow = this.add
      .text(width / 2, titleY + 5, `✨ ${i18n.t('meta.shortTitle')} ✨`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${titleSize}px`,
        fontStyle: 'bold',
        color: '#2e0f63',
      })
      .setOrigin(0.5)
      .setDepth(18)
      .setAlpha(0.55);

    const titleText = this.add
      .text(width / 2, titleY, `✨ ${i18n.t('meta.shortTitle')} ✨`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${titleSize}px`,
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#5b1ea6',
        strokeThickness: Math.max(6, Math.round(10 * uiScale)),
      })
      .setOrigin(0.5)
      .setDepth(19);

    const subtitleText = this.add
      .text(width / 2, titleY + titleSize * 0.72, i18n.t('meta.subtitle'), {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round((isPortrait ? 22 : 28) * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#5b1ea6',
        strokeThickness: Math.max(4, Math.round(6 * uiScale)),
      })
      .setOrigin(0.5)
      .setDepth(19);

    if (!saveManager.get().accessibility.reducedMotion) {
      this.tweens.add({
        targets: [titleText, titleShadow],
        y: '+=6',
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.add({
        targets: subtitleText,
        scaleX: 1.03,
        scaleY: 1.03,
        duration: 1800,
        yoyo: true,
        repeat: -1,
      });
    }

    // 5. Three Animated Expressive Heroines standing proudly on stage!
    const selectedHero = saveManager.get().selectedHero;
    const selectedAccessory = saveManager.get().selectedAccessory;
    const stageY = isPortrait ? height * 0.43 : height * 0.51;
    const spreadX = isPortrait ? Math.min(110, width * 0.28) : Math.min(265, width * 0.22);
    const rigScale = (isPortrait ? 1.15 : 1.48) * uiScale;

    HERO_ORDER.forEach((heroId, idx) => {
      const hx = width / 2 + (idx - 1) * spreadX;
      const hy = stageY + (idx === 1 ? -14 * uiScale : 10 * uiScale);
      const isChosen = heroId === selectedHero;

      // Glowing pedestal aura under each heroine
      const aura = this.add
        .ellipse(
          hx,
          hy + 60 * rigScale,
          115 * rigScale,
          28 * rigScale,
          isChosen ? 0xffd23f : 0xffffff,
          isChosen ? 0.55 : 0.22,
        )
        .setDepth(10);
      if (isChosen) {
        this.tweens.add({
          targets: aura,
          scaleX: 1.12,
          scaleY: 1.12,
          duration: 900,
          yoyo: true,
          repeat: -1,
        });
      }

      const rig = new HeroineRig(
        this,
        hx,
        hy,
        heroId,
        isChosen ? selectedAccessory : 'none',
        rigScale,
      );
      rig.setDepth(idx === 1 ? 15 : 13);
      rig.setAnimState(isChosen ? 'dance' : 'idle');

      // Tap any heroine right on the main menu to pick her and see her celebrate!
      const hit = this.add
        .zone(hx, hy, 120 * rigScale, 150 * rigScale)
        .setDepth(17)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        void soundEngine.unlock();
        saveManager.update((d) => {
          d.selectedHero = heroId;
        });
        soundEngine.playHeroSelect(heroId);
        this.scene.restart();
      });

      this.heroRigs.push(rig);
    });

    // 6. Big Glowing PLAY button + 4 colorful child-friendly navigation buttons
    const playY = isPortrait ? height * 0.67 : height * 0.74;
    const playW = Math.round((isPortrait ? 270 : 310) * uiScale);
    const playH = Math.round((isPortrait ? 78 : 84) * uiScale);

    const playBtn = createCandyButton(
      this,
      width / 2,
      playY,
      {
        width: playW,
        height: playH,
        fillColor: 0xffb703,
        borderColor: 0xfff8cc,
        textColor: '#ffffff',
        fontSize: `${Math.round(34 * uiScale)}px`,
        icon: '▶',
        label: i18n.t('menu.play'),
        depth: 35,
      },
      () => {
        void soundEngine.unlock();
        const nextLevel = saveManager.get().highestUnlockedLevel;
        this.scene.start('GameScene', { levelId: nextLevel, isEndless: false });
      },
    );

    if (!saveManager.get().accessibility.reducedMotion) {
      this.tweens.add({
        targets: playBtn.container,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 850,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    const navItems = [
      { icon: '👑', key: 'menu.heroes', color: 0xa66cff, scene: 'CharacterSelectScene' },
      { icon: '🗺️', key: 'menu.levels', color: 0x2ec4b6, scene: 'LevelSelectScene' },
      { icon: '⭐', key: 'menu.stickers', color: 0xff5fa8, scene: 'StickerAlbumScene' },
      { icon: '⚙️', key: 'menu.settings', color: 0x4ea8de, scene: 'SettingsScene' },
    ];

    if (isPortrait) {
      const btnW = Math.min(165, width * 0.42);
      const btnH = Math.round(58 * uiScale);
      const row1Y = height * 0.81;
      const row2Y = height * 0.91;
      navItems.forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = width * (col === 0 ? 0.27 : 0.73);
        const by = row === 0 ? row1Y : row2Y;
        createCandyButton(
          this,
          bx,
          by,
          {
            width: btnW,
            height: btnH,
            fillColor: item.color,
            fontSize: `${Math.round(19 * uiScale)}px`,
            icon: item.icon,
            label: i18n.t(item.key),
            depth: 35,
          },
          () => this.scene.start(item.scene),
        );
      });
    } else {
      const btnW = Math.round(215 * uiScale);
      const btnH = Math.round(62 * uiScale);
      const gap = Math.round(22 * uiScale);
      const totalW = navItems.length * btnW + (navItems.length - 1) * gap;
      const startX = width / 2 - totalW / 2 + btnW / 2;
      const navY = height * 0.89;

      navItems.forEach((item, idx) => {
        createCandyButton(
          this,
          startX + idx * (btnW + gap),
          navY,
          {
            width: btnW,
            height: btnH,
            fillColor: item.color,
            fontSize: `${Math.round(22 * uiScale)}px`,
            icon: item.icon,
            label: i18n.t(item.key),
            depth: 35,
          },
          () => this.scene.start(item.scene),
        );
      });
    }
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    const reduced = saveManager.get().accessibility.reducedMotion;
    for (const rig of this.heroRigs) {
      rig.updateAnimation(dtSec, reduced);
    }

    const { width, height } = this.scale;
    for (const s of this.sparks) {
      s.sprite.x += s.vx * dtSec;
      s.sprite.y += s.vy * dtSec;
      s.phase += dtSec * 3;
      s.sprite.alpha = s.baseAlpha * (0.65 + 0.35 * Math.sin(s.phase));
      if (s.sprite.y < -30) {
        s.sprite.y = height + 25;
        s.sprite.x = randRange(20, width - 20);
      }
    }
  }
}
