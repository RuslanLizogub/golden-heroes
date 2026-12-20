import Phaser from 'phaser';
import { HERO_CONFIGS, HERO_ORDER } from '../config/characters';
import { i18n } from '../i18n/i18n';
import { generateProceduralTextures } from '../ui/ProceduralTextures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public preload(): void {
    const { width, height } = this.scale;

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x4b1d96, 0x6a2ec7, 0x261052, 0x3b187a, 1);
    bg.fillRect(0, 0, width, height);

    const title = this.add
      .text(width / 2, height * 0.36, i18n.t('meta.shortTitle'), {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round(Math.min(width, height) * 0.085)}px`,
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#351470',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: title,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    const barWidth = Math.min(360, width * 0.72);
    const barBg = this.add.rectangle(width / 2, height * 0.56, barWidth, 26, 0x1c0b3d, 0.85);
    barBg.setStrokeStyle(3, 0xffd23f, 0.9);
    const barFill = this.add.rectangle(
      width / 2 - barWidth / 2 + 4,
      height * 0.56,
      10,
      18,
      0xffd23f,
      1,
    );
    barFill.setOrigin(0, 0.5);

    this.add
      .text(width / 2, height * 0.64, `✨ ${i18n.t('menu.loading')}`, {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      barFill.width = Math.max(12, (barWidth - 8) * value);
    });

    for (const heroId of HERO_ORDER) {
      const cfg = HERO_CONFIGS[heroId];
      this.load.image(cfg.portraitKey, cfg.portraitPath);
    }
  }

  public create(): void {
    generateProceduralTextures(this);
    this.scene.start('MenuScene');
  }
}
