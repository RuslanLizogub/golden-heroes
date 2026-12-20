import Phaser from 'phaser';
import { HERO_ORDER } from '../config/characters';
import { LEVELS } from '../config/levels';
import { ACCESSORIES, STICKERS } from '../config/rewards';
import { HeroineRig } from '../characters/HeroineRig';
import { VfxSystem } from '../systems/VfxSystem';
import { soundEngine } from '../audio/soundEngine';
import { voiceSystem } from '../systems/VoiceSystem';
import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';
import { createCandyButton } from '../ui/UiFactory';
import { clamp } from '../utils/math';
import type { LevelResult } from '../types';

export class VictoryScene extends Phaser.Scene {
  private result!: LevelResult;
  private rigs: HeroineRig[] = [];
  private vfx!: VfxSystem;
  private confettiTimer = 0;

  constructor() {
    super('VictoryScene');
  }

  public init(data: { result?: LevelResult }): void {
    this.result = data?.result ?? {
      levelId: 1,
      isEndless: false,
      heroId: saveManager.get().selectedHero,
      starsCollected: 12,
      notesCollected: 3,
      crystalsCollected: 1,
      monstersHelped: 6,
      score: 420,
      starRating: 3,
      newStickerId: null,
      newAccessoryId: null,
      isFinale: false,
    };
  }

  public create(): void {
    this.rigs = [];
    this.vfx = new VfxSystem(this);
    const { width, height } = this.scale;
    const uiScale = clamp(Math.min(width / 1220, height / 700), 0.52, 1.12);

    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x4b1d96, 0x7b2cbf, 0xff70a6, 0xffd23f, 1);
    bg.fillRect(0, 0, width, height);

    soundEngine.startMusic('victory', 126);
    soundEngine.playVictoryFanfare();

    const praise = i18n.getRandomPraise();
    voiceSystem.speakPraise(praise);

    const headline = this.result.isFinale
      ? i18n.t('rewards.finaleComplete')
      : `${praise} ${i18n.t('rewards.levelComplete')}`;

    this.add
      .text(width / 2, height * 0.13, `🎉 ${headline}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round(38 * uiScale)}px`,
        fontStyle: 'bold',
        color: '#fff6b0',
        stroke: '#3a156b',
        strokeThickness: 7,
        align: 'center',
        wordWrap: { width: width * 0.9 },
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Big sparkling earned stars
    this.add
      .text(width / 2, height * 0.25, '⭐'.repeat(this.result.starRating), {
        fontSize: `${Math.round(52 * uiScale)}px`,
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Dancing heroine(s) — all 3 for Level 10 finale, selected hero otherwise
    const heroesToShow = this.result.isFinale ? HERO_ORDER : [this.result.heroId];
    heroesToShow.forEach((hId, idx) => {
      const hx =
        heroesToShow.length === 1
          ? width / 2
          : width / 2 + (idx - 1) * Math.min(200 * uiScale, width * 0.26);
      const rig = new HeroineRig(
        this,
        hx,
        height * 0.48,
        hId,
        saveManager.get().selectedAccessory,
        1.25 * uiScale,
      );
      rig.setDepth(25);
      rig.setAnimState('celebrate');
      this.rigs.push(rig);
    });

    // Stats & newly unlocked sticker/accessory badge
    const statsLine = `⭐ ${i18n.t('rewards.starsEarned')}: ${this.result.starsCollected}   •   🐰 ${i18n.t('rewards.friendsHelped')}: ${this.result.monstersHelped}`;
    this.add
      .text(width / 2, height * 0.67, statsLine, {
        fontFamily: 'Nunito, sans-serif',
        fontSize: `${Math.round(22 * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#351470',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(22);

    const rewardsLines: string[] = [];
    if (this.result.newStickerId) {
      const st = STICKERS.find((s) => s.id === this.result.newStickerId);
      if (st) rewardsLines.push(`🎁 ${i18n.t('rewards.newSticker')} ${i18n.t(st.nameKey)}`);
    }
    if (this.result.newAccessoryId) {
      const acc = ACCESSORIES.find((a) => a.id === this.result.newAccessoryId);
      if (acc) rewardsLines.push(`👑 ${i18n.t('rewards.newAccessory')} ${i18n.t(acc.nameKey)}`);
    }

    if (rewardsLines.length > 0) {
      this.add
        .text(width / 2, height * 0.74, rewardsLines.join('   '), {
          fontFamily: 'Fredoka, Nunito, sans-serif',
          fontSize: `${Math.round(22 * uiScale)}px`,
          fontStyle: 'bold',
          color: '#ffe875',
          stroke: '#351470',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(22);
    }

    // Navigation buttons
    const hasNext = !this.result.isEndless && this.result.levelId < LEVELS.length;
    const btnY = height * 0.87;
    const btnW = Math.min(200 * uiScale, width * 0.29);
    const btnH = Math.round(58 * uiScale);

    createCandyButton(
      this,
      width * 0.22,
      btnY,
      {
        width: btnW,
        height: btnH,
        fillColor: 0x7b2cbf,
        fontSize: `${Math.round(20 * uiScale)}px`,
        icon: '🏠',
        label: i18n.t('menu.home'),
        depth: 35,
      },
      () => this.scene.start('MenuScene'),
    );

    createCandyButton(
      this,
      width * 0.5,
      btnY,
      {
        width: btnW,
        height: btnH,
        fillColor: 0x2ec4b6,
        fontSize: `${Math.round(20 * uiScale)}px`,
        icon: '🔄',
        label: i18n.t('menu.playAgain'),
        depth: 35,
      },
      () =>
        this.scene.start('GameScene', {
          levelId: this.result.levelId,
          isEndless: this.result.isEndless,
        }),
    );

    createCandyButton(
      this,
      width * 0.78,
      btnY,
      {
        width: btnW,
        height: btnH,
        fillColor: 0xffb703,
        fontSize: `${Math.round(22 * uiScale)}px`,
        icon: hasNext ? '▶' : '🗺️',
        label: hasNext ? i18n.t('menu.nextLevel') : i18n.t('menu.levels'),
        depth: 35,
      },
      () => {
        if (hasNext) {
          this.scene.start('GameScene', { levelId: this.result.levelId + 1, isEndless: false });
        } else {
          this.scene.start('LevelSelectScene');
        }
      },
    );

    this.vfx.spawnCelebrationConfetti(width, height);
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    const reduced = saveManager.get().accessibility.reducedMotion;
    for (const r of this.rigs) {
      r.updateAnimation(dtSec, reduced);
    }
    this.vfx.update(dtSec);

    this.confettiTimer += delta;
    if (!reduced && this.confettiTimer > 1500) {
      this.confettiTimer = 0;
      this.vfx.spawnCelebrationConfetti(this.scale.width, this.scale.height);
    }
  }
}
