import Phaser from 'phaser';
import { STICKERS } from '../config/rewards';
import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';
import { createCandyButton } from '../ui/UiFactory';
import { clamp } from '../utils/math';

const STICKER_ICONS: Record<string, string> = {
  rainbow: '🌈',
  cloud: '☁️',
  mushroom: '🍄',
  candy: '🍭',
  crystal: '💎',
  fish: '🐠',
  neon: '🎵',
  dragon: '🐉',
  moon: '🌙',
  crown: '👑',
  heart: '💖',
  music: '🎶',
  butterfly: '🦋',
  star: '⭐',
  wand: '✨',
};

export class StickerAlbumScene extends Phaser.Scene {
  private unsubLang?: () => void;
  private resizeHandler?: () => void;

  constructor() {
    super('StickerAlbumScene');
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
    const uiScale = clamp(Math.min(width / 1220, height / 700), 0.5, 1.1);
    const save = saveManager.get();

    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x4b1d96, 0x8a38d6, 0x3b187a, 0x220e4a, 1);
    bg.fillRect(0, 0, width, height);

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

    const countText = `${save.unlockedStickers.length}/${STICKERS.length}`;
    this.add
      .text(width / 2, topY, `⭐ ${i18n.t('stickers.title')} (${countText})`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round((isPortrait ? 26 : 36) * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#2e0f63',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(20);

    const cols = isPortrait ? 3 : 4;
    const rows = Math.ceil(STICKERS.length / cols);
    const gridW = Math.min(width * 0.9, 980 * uiScale);
    const gridH = height * 0.76;
    const cellW = gridW / cols;
    const cellH = gridH / rows;
    const startX = width / 2 - gridW / 2 + cellW / 2;
    const startY = height * 0.17 + cellH / 2;

    STICKERS.forEach((sticker, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const sx = startX + col * cellW;
      const sy = startY + row * cellH;
      const unlocked = save.unlockedStickers.includes(sticker.id);

      const cardW = cellW - 14;
      const cardH = cellH - 14;

      const card = this.add.container(sx, sy).setDepth(15);
      const g = this.add.graphics();
      g.fillStyle(unlocked ? sticker.primaryColor : 0x321c61, unlocked ? 0.92 : 0.7);
      g.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 20);
      g.lineStyle(3, unlocked ? 0xffd23f : 0x6f5b9e, 0.95);
      g.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 20);

      const iconTxt = this.add
        .text(0, -cardH * 0.16, unlocked ? STICKER_ICONS[sticker.icon] ?? '⭐' : '❓', {
          fontSize: `${Math.round(Math.min(cardW, cardH) * 0.36)}px`,
        })
        .setOrigin(0.5);

      const nameTxt = this.add
        .text(
          0,
          cardH * 0.22,
          unlocked ? i18n.t(sticker.nameKey) : i18n.t(sticker.unlockHintKey),
          {
            fontFamily: 'Nunito, sans-serif',
            fontSize: `${Math.round((isPortrait ? 13 : 15) * uiScale)}px`,
            fontStyle: 'bold',
            color: unlocked ? '#ffffff' : '#c6b8e8',
            stroke: '#24104e',
            strokeThickness: 3,
            align: 'center',
            wordWrap: { width: cardW - 14 },
          },
        )
        .setOrigin(0.5);

      card.add([g, iconTxt, nameTxt]);
    });
  }
}
