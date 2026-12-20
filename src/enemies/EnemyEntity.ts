import Phaser from 'phaser';
import { ENEMY_CONFIGS } from '../config/enemies';
import type { EnemyConfig, EnemyTypeId } from '../types';

export class EnemyEntity extends Phaser.GameObjects.Container {
  public readonly config: EnemyConfig;
  public hp: number;
  public maxHp: number;
  public transformed = false;
  public baseY: number;
  private elapsed = 0;
  private bodyGfx: Phaser.GameObjects.Graphics;
  private happyGfx: Phaser.GameObjects.Graphics;
  private hpBarBg?: Phaser.GameObjects.Rectangle;
  private hpBarFill?: Phaser.GameObjects.Rectangle;
  private speedScale: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    typeId: EnemyTypeId,
    speedScale: number,
    hpMultiplier = 1,
  ) {
    super(scene, x, y);
    this.config = ENEMY_CONFIGS[typeId];
    this.maxHp = Math.max(1, Math.round(this.config.hp * hpMultiplier));
    this.hp = this.maxHp;
    this.baseY = y;
    this.speedScale = speedScale;

    this.bodyGfx = scene.add.graphics();
    this.happyGfx = scene.add.graphics();
    this.happyGfx.setVisible(false);

    this.add([this.bodyGfx, this.happyGfx]);

    if (this.config.isBoss) {
      this.hpBarBg = scene.add.rectangle(0, -this.config.size - 24, 150, 14, 0x25144a, 0.85);
      this.hpBarBg.setStrokeStyle(2, 0xffffff, 0.9);
      this.hpBarFill = scene.add.rectangle(-73, -this.config.size - 24, 146, 10, 0xffd23f, 1);
      this.hpBarFill.setOrigin(0, 0.5);
      this.add([this.hpBarBg, this.hpBarFill]);
    }

    this.drawMonster();
    this.drawTransformedCuteCreature();
    scene.add.existing(this);
  }

  public takeMagicHit(damage: number): boolean {
    if (this.transformed) return false;
    this.hp = Math.max(0, this.hp - damage);

    // Friendly playful squash-and-sparkle feedback
    this.scene.tweens.add({
      targets: this,
      scaleX: 1.18,
      scaleY: 0.86,
      duration: 90,
      yoyo: true,
    });

    if (this.hpBarFill) {
      const ratio = this.hp / this.maxHp;
      this.hpBarFill.width = Math.max(0, 146 * ratio);
    }

    if (this.hp <= 0) {
      this.transformIntoFriend();
      return true;
    }
    return false;
  }

  public transformIntoFriend(): void {
    if (this.transformed) return;
    this.transformed = true;
    this.bodyGfx.setVisible(false);
    this.happyGfx.setVisible(true);
    if (this.hpBarBg) this.hpBarBg.setVisible(false);
    if (this.hpBarFill) this.hpBarFill.setVisible(false);

    // Joyful float-away and funny dance
    this.scene.tweens.add({
      targets: this,
      y: this.y - 110,
      angle: { from: -12, to: 12 },
      scaleX: 1.15,
      scaleY: 1.15,
      alpha: 0,
      duration: 1150,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.destroy();
      },
    });
  }

  public updateMovement(dtSec: number, screenWidth: number, reducedMotion: boolean): boolean {
    if (this.transformed) return true;
    this.elapsed += dtSec;
    const motion = reducedMotion ? 0.45 : 1;

    if (this.config.isBoss) {
      const targetX = screenWidth * 0.78;
      if (this.x > targetX) {
        this.x -= 130 * dtSec;
      } else {
        this.x = targetX + Math.sin(this.elapsed * 1.4) * 32 * motion;
      }
      this.y = this.baseY + Math.sin(this.elapsed * 2.1) * 70 * motion;
      return true;
    }

    const vx = this.config.speed * this.speedScale;
    this.x -= vx * dtSec;

    switch (this.config.movement) {
      case 'ground_hop':
        this.y = this.baseY - Math.abs(Math.sin(this.elapsed * 4.5)) * 34 * motion;
        break;
      case 'float_wave':
        this.y = this.baseY + Math.sin(this.elapsed * 3.2) * 38 * motion;
        break;
      case 'swoop':
        this.y = this.baseY + Math.sin(this.elapsed * 2.6) * 52 * motion;
        break;
      case 'bounce':
        this.y = this.baseY - Math.abs(Math.sin(this.elapsed * 5.2)) * 56 * motion;
        this.scaleY = 0.92 + Math.abs(Math.sin(this.elapsed * 5.2)) * 0.16;
        break;
      case 'march':
        this.y = this.baseY - Math.abs(Math.sin(this.elapsed * 3.4)) * 12 * motion;
        break;
      default:
        break;
    }

    return this.x > -120;
  }

  private drawMonster(): void {
    const g = this.bodyGfx;
    const r = this.config.size * 0.78;
    const c1 = this.config.primaryColor;
    const c2 = this.config.secondaryColor;
    const c3 = this.config.accentColor;

    g.clear();
    g.lineStyle(3, 0x2b164d, 1);

    switch (this.config.id) {
      case 'fluffy_purple':
      case 'rainbow_blob': {
        // Fluffy scalloped cloud-puff monster
        g.fillStyle(c1, 1);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI * 2) / 8;
          g.fillCircle(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46, r * 0.56);
        }
        g.fillCircle(0, 0, r * 0.78);
        g.strokeCircle(0, 0, r * 0.95);
        g.fillStyle(c2, 0.55);
        g.fillEllipse(-6, -8, r * 0.7, r * 0.4);
        break;
      }
      case 'flying_jelly': {
        g.fillStyle(c1, 0.92);
        g.fillEllipse(0, -6, r * 1.7, r * 1.3);
        g.strokeEllipse(0, -6, r * 1.7, r * 1.3);
        g.fillStyle(c2, 0.7);
        g.fillEllipse(-6, -12, r * 0.7, r * 0.45);
        // Cute wiggly jelly tentacles
        g.lineStyle(5, c3, 0.95);
        g.lineBetween(-14, 14, -18, 30);
        g.lineBetween(0, 16, 0, 34);
        g.lineBetween(14, 14, 18, 30);
        break;
      }
      case 'cloud_imp': {
        g.fillStyle(c2, 1);
        g.fillCircle(-16, 4, r * 0.56);
        g.fillCircle(16, 4, r * 0.56);
        g.fillCircle(0, -8, r * 0.7);
        g.fillStyle(c1, 0.35);
        g.fillEllipse(0, 10, r * 1.5, r * 0.55);
        // Tiny golden spark crown
        g.fillStyle(c3, 1);
        g.fillTriangle(-6, -r * 0.75, 0, -r * 1.15, 6, -r * 0.75);
        break;
      }
      case 'bouncing_shroom': {
        // Stem
        g.fillStyle(c2, 1);
        g.fillRoundedRect(-r * 0.45, 0, r * 0.9, r * 0.8, 10);
        g.strokeRoundedRect(-r * 0.45, 0, r * 0.9, r * 0.8, 10);
        // Colorful spotted cap
        g.fillStyle(c1, 1);
        g.fillEllipse(0, -6, r * 1.9, r * 1.2);
        g.strokeEllipse(0, -6, r * 1.9, r * 1.2);
        g.fillStyle(0xffffff, 0.9);
        g.fillCircle(-12, -12, 6);
        g.fillCircle(10, -14, 5);
        g.fillCircle(0, -2, 4);
        break;
      }
      case 'funny_dragon': {
        // Cute chubby cartoon dragon with tiny wings
        g.fillStyle(c3, 1);
        g.fillTriangle(8, -6, 36, -24, 24, 8);
        g.fillStyle(c1, 1);
        g.fillEllipse(0, 0, r * 1.8, r * 1.45);
        g.strokeEllipse(0, 0, r * 1.8, r * 1.45);
        g.fillStyle(c2, 1);
        g.fillEllipse(-4, 8, r * 0.9, r * 0.65);
        // Little round horns
        g.fillTriangle(-14, -18, -20, -32, -6, -22);
        g.fillTriangle(4, -18, 10, -32, 12, -20);
        break;
      }
      case 'shadow_bunny': {
        g.fillStyle(c1, 1);
        // Long floppy cute bunny ears
        g.fillEllipse(-12, -28, 13, 30);
        g.strokeEllipse(-12, -28, 13, 30);
        g.fillEllipse(10, -28, 13, 30);
        g.strokeEllipse(10, -28, 13, 30);
        g.fillStyle(c3, 0.85);
        g.fillEllipse(-12, -28, 6, 18);
        g.fillEllipse(10, -28, 6, 18);
        g.fillStyle(c1, 1);
        g.fillCircle(0, 0, r * 0.86);
        g.strokeCircle(0, 0, r * 0.86);
        break;
      }
      case 'dancing_ghost': {
        g.fillStyle(c1, 0.92);
        g.fillCircle(0, -6, r * 0.82);
        g.fillRoundedRect(-r * 0.82, -6, r * 1.64, r * 0.9, 12);
        g.strokeCircle(0, -6, r * 0.82);
        g.fillStyle(c3, 1);
        g.fillCircle(-12, -26, 6);
        g.fillCircle(12, -26, 6);
        break;
      }
      case 'stone_giant': {
        g.fillStyle(c1, 1);
        g.fillRoundedRect(-r * 0.9, -r * 0.85, r * 1.8, r * 1.7, 16);
        g.strokeRoundedRect(-r * 0.9, -r * 0.85, r * 1.8, r * 1.7, 16);
        g.fillStyle(c3, 0.9);
        g.fillTriangle(0, -r * 1.15, -10, -r * 0.78, 10, -r * 0.78);
        break;
      }
      case 'boss_crystal_guardian':
      case 'boss_golden_maestro': {
        // Big playful magical boss with floating crystal halo
        g.fillStyle(c2, 0.35);
        g.fillCircle(0, 0, r * 1.25);
        g.fillStyle(c1, 1);
        g.lineStyle(4, 0xffffff, 1);
        g.fillCircle(0, 0, r * 0.92);
        g.strokeCircle(0, 0, r * 0.92);
        // Crown
        g.fillStyle(0xffd23f, 1);
        g.fillTriangle(-24, -r * 0.75, -14, -r * 1.25, -4, -r * 0.82);
        g.fillTriangle(-6, -r * 0.82, 0, -r * 1.38, 6, -r * 0.82);
        g.fillTriangle(4, -r * 0.82, 14, -r * 1.25, 24, -r * 0.75);
        // Floating musical/crystal orbs around boss
        g.fillStyle(c3, 1);
        g.fillCircle(-r * 1.12, -10, 11);
        g.fillCircle(r * 1.12, -10, 11);
        break;
      }
    }

    // Playful mischievous (never scary!) cartoon face
    const eyeOff = this.config.isBoss ? 18 : 10;
    const eyeR = this.config.isBoss ? 8 : 5;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(-eyeOff, -3, eyeR + 2);
    g.fillCircle(eyeOff - 3, -3, eyeR + 2);
    g.fillStyle(0x241242, 1);
    g.fillCircle(-eyeOff - 1, -3, eyeR * 0.65);
    g.fillCircle(eyeOff - 4, -3, eyeR * 0.65);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(-eyeOff - 2, -5, 2);
    g.fillCircle(eyeOff - 5, -5, 2);

    // Goofy little "ooh" mouth
    g.fillStyle(0xff6b9d, 1);
    g.fillEllipse(-2, 10, this.config.isBoss ? 16 : 9, this.config.isBoss ? 12 : 7);
  }

  private drawTransformedCuteCreature(): void {
    const g = this.happyGfx;
    g.clear();
    // Joyful glowing bubble + adorable smiling magical bunny/star/butterfly
    g.fillStyle(0xfff5a8, 0.35);
    g.fillCircle(0, 0, 38);
    g.lineStyle(3, 0xffffff, 0.9);
    g.strokeCircle(0, 0, 36);

    if (this.config.transformInto === 'bunny') {
      g.fillStyle(0xffffff, 1);
      g.fillEllipse(-9, -22, 10, 22);
      g.fillEllipse(9, -22, 10, 22);
      g.fillStyle(0xff99cc, 1);
      g.fillEllipse(-9, -22, 5, 13);
      g.fillEllipse(9, -22, 5, 13);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(0, 2, 18);
    } else if (this.config.transformInto === 'butterfly') {
      g.fillStyle(0xff70a6, 1);
      g.fillEllipse(-15, -6, 22, 18);
      g.fillEllipse(15, -6, 22, 18);
      g.fillStyle(0xffd23f, 1);
      g.fillEllipse(-12, 10, 16, 14);
      g.fillEllipse(12, 10, 16, 14);
      g.fillStyle(0x5c258d, 1);
      g.fillEllipse(0, 2, 7, 22);
    } else if (this.config.transformInto === 'flower') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        g.fillStyle(i % 2 === 0 ? 0xff70a6 : 0xffd23f, 1);
        g.fillCircle(Math.cos(a) * 14, Math.sin(a) * 14, 10);
      }
      g.fillStyle(0xfff4a8, 1);
      g.fillCircle(0, 0, 13);
    } else {
      g.fillStyle(0xffd23f, 1);
      g.fillCircle(0, 0, 20);
    }

    // Happy smiling eyes and big joyful grin
    g.lineStyle(2.5, 0x3b185f, 1);
    g.beginPath();
    g.arc(-6, -1, 3.5, Math.PI, 0);
    g.strokePath();
    g.beginPath();
    g.arc(6, -1, 3.5, Math.PI, 0);
    g.strokePath();
    g.beginPath();
    g.arc(0, 5, 5.5, 0.15, Math.PI - 0.15);
    g.strokePath();
  }
}
