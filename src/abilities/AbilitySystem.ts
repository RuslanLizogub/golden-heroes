import Phaser from 'phaser';
import { HERO_ORDER } from '../config/characters';
import { HeroineRig } from '../characters/HeroineRig';
import type { EnemyEntity } from '../enemies/EnemyEntity';
import type { VfxSystem } from '../systems/VfxSystem';
import type { HeroId } from '../types';
import { i18n } from '../i18n/i18n';
import { soundEngine } from '../audio/soundEngine';
import { voiceSystem } from '../systems/VoiceSystem';

export class AbilitySystem {
  private scene: Phaser.Scene;
  private vfx: VfxSystem;
  public isAbilityPlaying = false;

  constructor(scene: Phaser.Scene, vfx: VfxSystem) {
    this.scene = scene;
    this.vfx = vfx;
  }

  public triggerHeroSpecial(
    heroId: HeroId,
    heroRig: HeroineRig,
    enemies: EnemyEntity[],
    onEnemyTransformed: (enemy: EnemyEntity) => void,
    onDone?: () => void,
  ): void {
    if (this.isAbilityPlaying) return;
    this.isAbilityPlaying = true;
    heroRig.setAnimState('special');
    soundEngine.playSpecialAbility();

    const width = this.scene.scale.width;
    const height = this.scene.scale.height;

    const abilityName =
      heroId === 'rumi'
        ? i18n.t('abilities.golden_wave.name')
        : heroId === 'mira'
          ? i18n.t('abilities.fire_tornado.name')
          : i18n.t('abilities.star_rain.name');

    this.vfx.spawnFloatingText(width * 0.5, height * 0.24, abilityName, '#ffe875');
    voiceSystem.speakPraise(abilityName);

    if (heroId === 'rumi') {
      // GOLDEN WAVE: golden circle + expanding golden energy wave
      const circle = this.scene.add.circle(heroRig.x, heroRig.y, 44, 0xffd23f, 0.35);
      circle.setStrokeStyle(6, 0xffffff, 0.95);
      circle.setDepth(52);
      this.scene.tweens.add({
        targets: circle,
        scaleX: 20,
        scaleY: 20,
        alpha: 0,
        duration: 1200,
        ease: 'Cubic.easeOut',
        onComplete: () => circle.destroy(),
      });
      this.vfx.spawnBurst(heroRig.x, heroRig.y, 'tex_star', 18, [0xffd23f, 0xc285ff, 0xffffff], 320, 0.7);
      this.vfx.spawnBurst(heroRig.x, heroRig.y, 'tex_note', 10, [0xffe875, 0xffffff], 260, 0.65);
    } else if (heroId === 'mira') {
      // FIRE TORNADO: spinning pink & golden whirlwind of flowers, hearts & stars
      const tornado = this.scene.add.container(heroRig.x + 80, height * 0.52).setDepth(54);
      for (let i = 0; i < 6; i++) {
        const ring = this.scene.add.ellipse(
          0,
          (i - 2.5) * 44,
          170 - i * 16,
          36,
          i % 2 === 0 ? 0xff5fa8 : 0xffb347,
          0.52,
        );
        ring.setStrokeStyle(3, 0xffffff, 0.85);
        tornado.add(ring);
      }
      this.scene.tweens.add({
        targets: tornado,
        x: width + 140,
        angle: 360,
        duration: 1350,
        ease: 'Sine.easeInOut',
        onComplete: () => tornado.destroy(),
      });
      this.vfx.spawnBurst(width * 0.5, height * 0.5, 'tex_flower', 16, [0xff70a6, 0xffd166, 0xffffff], 280, 0.65);
      this.vfx.spawnBurst(width * 0.55, height * 0.45, 'tex_heart', 12, [0xff4d94, 0xff9ad5], 260, 0.6);
    } else {
      // STAR RAIN: colorful stars rain diagonally from the sky onto every monster
      const colors = [0x4df4ff, 0xffd23f, 0xff70a6, 0xb892ff, 0xffffff];
      for (let i = 0; i < 16; i++) {
        const sx = (width / 16) * i + 40;
        const star = this.scene.add.image(sx, -40 - i * 24, 'tex_star').setDepth(55);
        star.setScale(0.85);
        star.setTint(colors[i % colors.length]);
        this.scene.tweens.add({
          targets: star,
          x: sx + 90,
          y: height + 40,
          angle: 420,
          duration: 1050,
          delay: i * 45,
          ease: 'Sine.easeIn',
          onComplete: () => star.destroy(),
        });
      }
    }

    // Transform all regular monsters and deal big cheerful magic damage to bosses
    this.scene.time.delayedCall(450, () => {
      for (const enemy of [...enemies]) {
        if (!enemy.active || enemy.transformed) continue;
        if (enemy.config.isBoss) {
          const done = enemy.takeMagicHit(5);
          if (done) onEnemyTransformed(enemy);
        } else {
          enemy.transformIntoFriend();
          onEnemyTransformed(enemy);
        }
        this.vfx.spawnBurst(enemy.x, enemy.y, 'tex_star', 8, [0xffd23f, 0xffffff], 220, 0.6);
      }
    });

    this.scene.time.delayedCall(1450, () => {
      this.isAbilityPlaying = false;
      onDone?.();
    });
  }

  public triggerTeamGoldenPower(
    enemies: EnemyEntity[],
    onEnemyTransformed: (enemy: EnemyEntity) => void,
    onBonusStars: (count: number) => void,
    onDone?: () => void,
  ): void {
    if (this.isAbilityPlaying) return;
    this.isAbilityPlaying = true;
    soundEngine.playTeamGoldenPower();

    const width = this.scene.scale.width;
    const height = this.scene.scale.height;

    // Golden atmospheric glow overlay (gentle, non-flashing)
    const goldenGlow = this.scene.add
      .rectangle(width / 2, height / 2, width, height, 0xffd23f, 0)
      .setDepth(58);
    this.scene.tweens.add({
      targets: goldenGlow,
      alpha: 0.34,
      duration: 450,
      yoyo: true,
      hold: 1650,
      onComplete: () => goldenGlow.destroy(),
    });

    const banner = this.scene.add
      .text(width / 2, height * 0.2, `✨ ${i18n.t('abilities.golden_power.name')} ✨`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#fff6b0',
        stroke: '#5a1e9c',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(75)
      .setScale(0.4);

    this.scene.tweens.add({
      targets: banner,
      scaleX: 1,
      scaleY: 1,
      duration: 380,
      ease: 'Back.easeOut',
    });

    voiceSystem.speakPraise(i18n.t('abilities.golden_power.name'));

    // Spawn all three heroines together for a synchronized magical concert dance!
    const trio: HeroineRig[] = [];
    const positions = [width * 0.34, width * 0.5, width * 0.66];
    HERO_ORDER.forEach((hId, idx) => {
      const rig = new HeroineRig(this.scene, positions[idx], height * 0.56, hId, 'none', 1.18);
      rig.setDepth(62);
      rig.setAnimState('dance');
      rig.setAlpha(0);
      this.scene.tweens.add({
        targets: rig,
        alpha: 1,
        y: height * 0.5,
        duration: 380,
        ease: 'Back.easeOut',
      });
      trio.push(rig);
    });

    const danceUpdater = this.scene.time.addEvent({
      delay: 16,
      loop: true,
      callback: () => {
        for (const r of trio) {
          if (r.active) r.updateAnimation(0.016, false);
        }
      },
    });

    // Musical golden energy wave spreading across the entire screen
    this.scene.time.delayedCall(650, () => {
      this.vfx.spawnGentleShockwave(width * 0.5, height * 0.5, 0xffd23f, Math.max(width, height));
      this.vfx.spawnCelebrationConfetti(width, height);

      for (const enemy of [...enemies]) {
        if (!enemy.active || enemy.transformed) continue;
        if (enemy.config.isBoss) {
          const defeated = enemy.takeMagicHit(7);
          if (defeated) onEnemyTransformed(enemy);
        } else {
          enemy.transformIntoFriend();
          onEnemyTransformed(enemy);
        }
      }
      onBonusStars(10);
    });

    this.scene.time.delayedCall(2500, () => {
      danceUpdater.remove(false);
      for (const r of trio) {
        this.scene.tweens.add({
          targets: r,
          alpha: 0,
          duration: 300,
          onComplete: () => r.destroy(),
        });
      }
      this.scene.tweens.add({
        targets: banner,
        alpha: 0,
        y: banner.y - 40,
        duration: 300,
        onComplete: () => banner.destroy(),
      });
      this.isAbilityPlaying = false;
      onDone?.();
    });
  }
}
