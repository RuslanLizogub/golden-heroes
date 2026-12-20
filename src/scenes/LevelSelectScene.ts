import Phaser from 'phaser';
import { LEVELS } from '../config/levels';
import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';
import { soundEngine } from '../audio/soundEngine';
import { createCandyButton } from '../ui/UiFactory';
import { clamp } from '../utils/math';

export class LevelSelectScene extends Phaser.Scene {
  private unsubLang?: () => void;
  private resizeHandler?: () => void;

  constructor() {
    super('LevelSelectScene');
  }

  public create(): void {
    this.buildLayout();

    this.unsubLang = i18n.subscribe(() => {
      if (this.scene.isActive()) this.scene.restart();
    });
    this.resizeHandler = () => {
      if (this.scene.isActive()) this.scene.restart();
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubLang?.();
      if (this.resizeHandler) this.scale.off('resize', this.resizeHandler);
    });
  }

  private buildLayout(): void {
    const { width, height } = this.scale;
    const isPortrait = height > width;
    const uiScale = clamp(Math.min(width / 1220, height / 700), 0.5, 1.12);
    const save = saveManager.get();

    // Magical storybook sky-and-island map background
    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x4ea8de, 0x7b2cbf, 0x7ae582, 0xffd166, 1);
    bg.fillRect(0, 0, width, height);

    // Decorative clouds & gentle hills on the Adventure Map
    const deco = this.add.graphics().setDepth(2);
    deco.fillStyle(0xffffff, 0.28);
    [0.14, 0.38, 0.66, 0.88].forEach((rx, i) => {
      const cx = width * rx;
      const cy = height * (i % 2 === 0 ? 0.18 : 0.24);
      deco.fillCircle(cx - 26, cy + 6, 22);
      deco.fillCircle(cx, cy - 4, 30);
      deco.fillCircle(cx + 28, cy + 6, 22);
    });
    deco.fillStyle(0x57cc78, 0.35);
    deco.fillEllipse(width * 0.22, height * 0.96, width * 0.55, height * 0.24);
    deco.fillEllipse(width * 0.78, height * 0.96, width * 0.55, height * 0.26);

    const WORLD_ICONS = ['🌸', '☁️', '🍄', '🍭', '💎', '🐠', '🌃', '🐉', '🌙', '🎤'];

    // Header
    const topY = Math.max(34, 44 * uiScale);
    createCandyButton(
      this,
      Math.max(76, 95 * uiScale),
      topY,
      {
        width: Math.round(145 * uiScale),
        height: Math.round(48 * uiScale),
        fillColor: 0x7b2cbf,
        fontSize: `${Math.round(20 * uiScale)}px`,
        icon: '⬅',
        label: i18n.t('menu.back'),
        depth: 40,
      },
      () => this.scene.start('MenuScene'),
    );

    this.add
      .text(width / 2, topY, `🗺️ ${i18n.t('levels.title')}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round((isPortrait ? 30 : 40) * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#2e0f63',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Compute node positions for landscape winding adventure map vs portrait 2x5 stepping path
    const points = LEVELS.map((lvl, idx) => {
      if (isPortrait) {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        return {
          x: width * (row % 2 === 0 ? (col === 0 ? 0.28 : 0.72) : col === 0 ? 0.72 : 0.28),
          y: height * (0.19 + row * 0.145),
        };
      }
      return {
        x: width * lvl.mapPosition.x,
        y: height * (0.14 + lvl.mapPosition.y * 0.74),
      };
    });

    // Winding golden magical path connecting the 10 worlds
    const pathGfx = this.add.graphics().setDepth(5);
    pathGfx.lineStyle(Math.max(7, 12 * uiScale), 0xfff5a8, 0.85);
    pathGfx.beginPath();
    points.forEach((pt, idx) => {
      if (idx === 0) pathGfx.moveTo(pt.x, pt.y);
      else pathGfx.lineTo(pt.x, pt.y);
    });
    pathGfx.strokePath();

    // Interactive world nodes
    const nodeR = Math.round((isPortrait ? 32 : 38) * uiScale);
    LEVELS.forEach((lvl, idx) => {
      const pt = points[idx];
      const unlocked = lvl.id <= save.highestUnlockedLevel;
      const stars = save.levelStars[lvl.id] ?? 0;

      const node = this.add.container(pt.x, pt.y).setDepth(15);
      const circle = this.add.graphics();
      circle.fillStyle(unlocked ? lvl.palette.skyTop : 0x5c5475, 1);
      circle.fillCircle(0, 0, nodeR);
      circle.lineStyle(4, unlocked ? 0xffd23f : 0xc0b9d4, 1);
      circle.strokeCircle(0, 0, nodeR);

      const numTxt = this.add
        .text(0, unlocked ? -4 : -2, unlocked ? `${WORLD_ICONS[idx] ?? '⭐'}` : '🔒', {
          fontFamily: 'Fredoka, Nunito, sans-serif',
          fontSize: `${Math.round(26 * uiScale)}px`,
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#2b1054',
          strokeThickness: 4,
        })
        .setOrigin(0.5);

      const badgeTxt = this.add
        .text(nodeR * 0.62, -nodeR * 0.62, String(lvl.id), {
          fontFamily: 'Fredoka, Nunito, sans-serif',
          fontSize: `${Math.round(14 * uiScale)}px`,
          fontStyle: 'bold',
          color: '#351470',
          backgroundColor: '#ffe875',
          padding: { x: 5, y: 1 },
        })
        .setOrigin(0.5);

      const labelY = nodeR + Math.round(16 * uiScale);
      const labelBg = this.add.graphics();
      const nameStr = i18n.t(lvl.nameKey);
      const nameTxt = this.add
        .text(0, labelY, nameStr, {
          fontFamily: 'Nunito, sans-serif',
          fontSize: `${Math.round((isPortrait ? 14 : 15) * uiScale)}px`,
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#2b1054',
          strokeThickness: 4,
          align: 'center',
          wordWrap: { width: isPortrait ? 135 : 125 * uiScale },
        })
        .setOrigin(0.5, 0);

      node.add([circle, labelBg, numTxt, nameTxt, badgeTxt]);

      if (stars > 0) {
        const starStr = '⭐'.repeat(stars);
        const starsTxt = this.add
          .text(0, -nodeR - Math.round(12 * uiScale), starStr, {
            fontSize: `${Math.round(16 * uiScale)}px`,
          })
          .setOrigin(0.5);
        node.add(starsTxt);
      }

      if (unlocked) {
        const hit = this.add
          .zone(0, 0, nodeR * 2.3, nodeR * 2.3)
          .setInteractive({ useHandCursor: true });
        hit.on('pointerdown', () => {
          void soundEngine.unlock();
          soundEngine.playButtonClick();
          this.scene.start('GameScene', { levelId: lvl.id, isEndless: false });
        });
        node.add(hit);
      }
    });

    // Endless Adventure Mode button (unlocked after completing Level 10!)
    if (saveManager.isEndlessUnlocked()) {
      createCandyButton(
        this,
        width / 2,
        height - Math.max(36, 42 * uiScale),
        {
          width: Math.round(290 * uiScale),
          height: Math.round(54 * uiScale),
          fillColor: 0xff4fa3,
          fontSize: `${Math.round(21 * uiScale)}px`,
          icon: '🌈',
          label: i18n.t('menu.endless'),
          depth: 35,
        },
        () => {
          this.scene.start('GameScene', { levelId: 10, isEndless: true });
        },
      );
    }
  }
}
