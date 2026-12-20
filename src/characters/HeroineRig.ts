import Phaser from 'phaser';
import { HERO_CONFIGS } from '../config/characters';
import type { AccessoryId, HeroId } from '../types';

export type HeroAnimState =
  | 'idle'
  | 'run'
  | 'fly'
  | 'attack'
  | 'combo'
  | 'special'
  | 'dance'
  | 'celebrate'
  | 'recover';

export class HeroineRig extends Phaser.GameObjects.Container {
  public heroId: HeroId;
  private accessory: AccessoryId;
  private animState: HeroAnimState = 'idle';

  private shadow: Phaser.GameObjects.Ellipse;
  private wingsGfx: Phaser.GameObjects.Graphics;
  private backHairContainer: Phaser.GameObjects.Container;
  private bodyContainer: Phaser.GameObjects.Container;
  private leftLeg: Phaser.GameObjects.Graphics;
  private rightLeg: Phaser.GameObjects.Graphics;
  private torsoGfx: Phaser.GameObjects.Graphics;
  private headContainer: Phaser.GameObjects.Container;
  private faceGfx: Phaser.GameObjects.Graphics;
  private eyesOpenGfx: Phaser.GameObjects.Graphics;
  private eyesBlinkGfx: Phaser.GameObjects.Graphics;
  private accessoryGfx: Phaser.GameObjects.Graphics;
  private weaponArmContainer: Phaser.GameObjects.Container;
  private weaponGfx: Phaser.GameObjects.Graphics;
  private shieldGfx: Phaser.GameObjects.Graphics;

  private elapsed = 0;
  private blinkTimer = 2.2;
  private isBlinking = false;
  private attackSwingProgress = 0;
  private shieldActive = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    heroId: HeroId,
    accessory: AccessoryId = 'none',
    scale = 1,
  ) {
    super(scene, x, y);
    this.heroId = heroId;
    this.accessory = accessory;

    this.shadow = scene.add.ellipse(0, 62, 64, 16, 0x1a0b38, 0.28);
    this.wingsGfx = scene.add.graphics();
    this.backHairContainer = scene.add.container(0, -18);
    this.bodyContainer = scene.add.container(0, 0);
    this.leftLeg = scene.add.graphics();
    this.rightLeg = scene.add.graphics();
    this.torsoGfx = scene.add.graphics();
    this.headContainer = scene.add.container(0, -34);
    this.faceGfx = scene.add.graphics();
    this.eyesOpenGfx = scene.add.graphics();
    this.eyesBlinkGfx = scene.add.graphics();
    this.accessoryGfx = scene.add.graphics();
    this.weaponArmContainer = scene.add.container(14, -4);
    this.weaponGfx = scene.add.graphics();
    this.shieldGfx = scene.add.graphics();

    this.headContainer.add([
      this.faceGfx,
      this.eyesOpenGfx,
      this.eyesBlinkGfx,
      this.accessoryGfx,
    ]);
    this.weaponArmContainer.add(this.weaponGfx);

    this.bodyContainer.add([
      this.wingsGfx,
      this.backHairContainer,
      this.leftLeg,
      this.rightLeg,
      this.torsoGfx,
      this.headContainer,
      this.weaponArmContainer,
    ]);

    this.add([this.shadow, this.bodyContainer, this.shieldGfx]);
    this.setScale(scale);

    this.redrawCharacter();
    scene.add.existing(this);
  }

  public setHero(heroId: HeroId, accessory?: AccessoryId): void {
    this.heroId = heroId;
    if (accessory !== undefined) {
      this.accessory = accessory;
    }
    this.redrawCharacter();
  }

  public setAccessory(accessory: AccessoryId): void {
    this.accessory = accessory;
    this.drawAccessory();
  }

  public setAnimState(state: HeroAnimState): void {
    this.animState = state;
    if (state === 'attack' || state === 'combo') {
      this.attackSwingProgress = 1;
    }
  }

  public setShield(active: boolean): void {
    this.shieldActive = active;
    this.drawShield();
  }

  public getWeaponTipWorld(): { x: number; y: number } {
    const scale = this.scaleX || 1;
    return {
      x: this.x + 56 * scale,
      y: this.y - 12 * scale,
    };
  }

  private redrawCharacter(): void {
    const cfg = HERO_CONFIGS[this.heroId];
    const p = cfg.palette;

    // Clear all sub-graphics
    this.backHairContainer.removeAll(true);
    this.leftLeg.clear();
    this.rightLeg.clear();
    this.torsoGfx.clear();
    this.faceGfx.clear();
    this.eyesOpenGfx.clear();
    this.eyesBlinkGfx.clear();
    this.weaponGfx.clear();

    // 1. Back hair (iconic silhouettes from visual references)
    const backHair = this.scene.add.graphics();
    if (this.heroId === 'rumi') {
      // Iconic super-long thick lavender-purple braid cascading down with golden bow
      backHair.lineStyle(3, 0x4b2478, 1);
      backHair.fillStyle(p.hair, 1);
      const segments = [
        { x: -16, y: -12, r: 13 },
        { x: -24, y: 2, r: 12 },
        { x: -30, y: 17, r: 11 },
        { x: -34, y: 32, r: 10 },
        { x: -38, y: 46, r: 9 },
        { x: -42, y: 58, r: 7.5 },
      ];
      for (const seg of segments) {
        backHair.fillCircle(seg.x, seg.y, seg.r);
        backHair.strokeCircle(seg.x, seg.y, seg.r);
        backHair.fillStyle(p.hairHighlight, 0.55);
        backHair.fillCircle(seg.x - 2, seg.y - 2, seg.r * 0.42);
        backHair.fillStyle(p.hair, 1);
      }
      // Golden ribbon bow at tip of braid
      backHair.fillStyle(0xffd23f, 1);
      backHair.fillTriangle(-44, 60, -56, 54, -54, 67);
      backHair.fillTriangle(-42, 60, -32, 55, -34, 68);
      backHair.fillCircle(-43, 61, 4.5);
    } else if (this.heroId === 'mira') {
      // Very long sleek magenta-pink high ponytail with soft flowing curves
      backHair.fillStyle(p.hair, 1);
      backHair.lineStyle(2.6, 0x7a1c4a, 1);
      const strands = [
        { x: -16, y: -16, rx: 14, ry: 18 },
        { x: -26, y: 2, rx: 16, ry: 22 },
        { x: -34, y: 22, rx: 15, ry: 24 },
        { x: -38, y: 42, rx: 12, ry: 18 },
        { x: -34, y: 54, rx: 8, ry: 12 },
      ];
      for (const s of strands) {
        backHair.fillEllipse(s.x, s.y, s.rx * 2, s.ry * 2);
      }
      // Soft coral-pink sheen highlight
      backHair.fillStyle(p.hairHighlight, 0.55);
      backHair.fillEllipse(-26, 8, 12, 34);
      backHair.fillEllipse(-34, 32, 9, 22);
    } else {
      // Zoey: twin dark-blue braided space buns
      backHair.fillStyle(p.hair, 1);
      backHair.lineStyle(3, 0x101330, 1);
      backHair.fillCircle(-24, -22, 13);
      backHair.strokeCircle(-24, -22, 13);
      backHair.fillCircle(24, -22, 13);
      backHair.strokeCircle(24, -22, 13);
      // Golden star hairpins on buns
      backHair.fillStyle(0xffd23f, 1);
      backHair.fillCircle(-22, -26, 4.2);
      backHair.fillCircle(22, -26, 4.2);
    }
    this.backHairContainer.add(backHair);

    // 2. Legs & Footwear (exact outfit matches!)
    const drawLeg = (g: Phaser.GameObjects.Graphics, offsetX: number): void => {
      if (this.heroId === 'rumi') {
        // Skin leg + tall sleek black boots with bright pink/coral stripe
        g.fillStyle(p.skin, 1);
        g.fillRoundedRect(offsetX - 6, 20, 12, 18, 5);
        g.fillStyle(0x1b192e, 1);
        g.lineStyle(2.5, 0x0e0c1a, 1);
        g.fillRoundedRect(offsetX - 7, 34, 15, 25, 6);
        g.strokeRoundedRect(offsetX - 7, 34, 15, 25, 6);
        // Pink-red stripe down boot
        g.fillStyle(0xff4f8b, 1);
        g.fillRect(offsetX + 1, 36, 3.5, 20);
      } else if (this.heroId === 'mira') {
        // Skin upper leg + tall dark thigh-high boots with hot-pink knee pads
        g.fillStyle(p.skin, 1);
        g.fillRoundedRect(offsetX - 5.5, 20, 11, 14, 4);
        g.fillStyle(0x241736, 1);
        g.lineStyle(2.5, 0x120a1f, 1);
        g.fillRoundedRect(offsetX - 6.5, 30, 14, 29, 6);
        g.strokeRoundedRect(offsetX - 6.5, 30, 14, 29, 6);
        // Hot-pink knee pad accent
        g.fillStyle(0xff3e8a, 1);
        g.fillRoundedRect(offsetX - 4, 34, 9, 9, 4);
      } else {
        // Zoey: billowy navy & golden-yellow patterned jogger pants + chunky navy/gold sneakers
        g.fillStyle(0x1d255e, 1);
        g.lineStyle(2.5, 0x0f1438, 1);
        g.fillRoundedRect(offsetX - 8, 18, 17, 30, 7);
        g.strokeRoundedRect(offsetX - 8, 18, 17, 30, 7);
        // Golden pattern stripe
        g.fillStyle(0xf4c839, 1);
        g.fillRoundedRect(offsetX - 5, 24, 11, 7, 3);
        // Chunky navy/gold sneaker
        g.fillStyle(0x222c73, 1);
        g.fillRoundedRect(offsetX - 8, 46, 19, 12, 5);
        g.fillStyle(0xffcf33, 1);
        g.fillRoundedRect(offsetX - 8, 53, 19, 5, 3);
      }
    };
    drawLeg(this.leftLeg, -9);
    drawLeg(this.rightLeg, 9);

    // 3. Torso / Iconic Costume
    this.torsoGfx.lineStyle(2.8, 0x26174a, 1);
    if (this.heroId === 'rumi') {
      // White high-neck inner top
      this.torsoGfx.fillStyle(0xffffff, 1);
      this.torsoGfx.fillRoundedRect(-14, -18, 28, 26, 8);
      // Bright golden-yellow cropped bomber jacket
      this.torsoGfx.fillStyle(0xffcc29, 1);
      this.torsoGfx.fillRoundedRect(-19, -18, 14, 25, 7);
      this.torsoGfx.fillRoundedRect(5, -18, 14, 25, 7);
      this.torsoGfx.strokeRoundedRect(-19, -18, 14, 25, 7);
      this.torsoGfx.strokeRoundedRect(5, -18, 14, 25, 7);
      // Black bomber collar & trim
      this.torsoGfx.fillStyle(0x1e1b30, 1);
      this.torsoGfx.fillRoundedRect(-14, -20, 28, 6, 3);
      // Silver star necklace
      this.torsoGfx.fillStyle(0xe8f4ff, 1);
      this.torsoGfx.fillCircle(0, -10, 4);
      // Dark navy shorts with bright pink waistband
      this.torsoGfx.fillStyle(0xff4f94, 1);
      this.torsoGfx.fillRoundedRect(-16, 7, 32, 6, 3);
      this.torsoGfx.fillStyle(0x212445, 1);
      this.torsoGfx.fillRoundedRect(-16, 12, 32, 14, 5);
      this.torsoGfx.strokeRoundedRect(-16, 12, 32, 14, 5);
    } else if (this.heroId === 'mira') {
      // Dark navy concert tee with neon pink/cyan wave art
      this.torsoGfx.fillStyle(0x201d42, 1);
      this.torsoGfx.fillRoundedRect(-17, -18, 34, 24, 8);
      this.torsoGfx.strokeRoundedRect(-17, -18, 34, 24, 8);
      // Neon wave emblem on shirt
      this.torsoGfx.lineStyle(2.5, 0xff5fa8, 1);
      this.torsoGfx.beginPath();
      this.torsoGfx.moveTo(-10, -7);
      this.torsoGfx.lineTo(-3, -12);
      this.torsoGfx.lineTo(3, -5);
      this.torsoGfx.lineTo(10, -10);
      this.torsoGfx.strokePath();
      this.torsoGfx.lineStyle(2, 0x4df4ff, 1);
      this.torsoGfx.beginPath();
      this.torsoGfx.moveTo(-9, -2);
      this.torsoGfx.lineTo(0, -6);
      this.torsoGfx.lineTo(9, -2);
      this.torsoGfx.strokePath();
      // Bright golden-orange mini skirt with gold chain & red tassel
      this.torsoGfx.lineStyle(2.5, 0x8a4200, 1);
      this.torsoGfx.fillStyle(0xffa629, 1);
      this.torsoGfx.beginPath();
      this.torsoGfx.moveTo(-15, 6);
      this.torsoGfx.lineTo(15, 6);
      this.torsoGfx.lineTo(22, 26);
      this.torsoGfx.lineTo(-22, 26);
      this.torsoGfx.closePath();
      this.torsoGfx.fillPath();
      this.torsoGfx.strokePath();
      // Red tassel
      this.torsoGfx.fillStyle(0xff3b6b, 1);
      this.torsoGfx.fillRoundedRect(10, 13, 5, 11, 2);
    } else {
      // Zoey: turquoise-teal sleeveless pop-hero top with golden star trim
      this.torsoGfx.fillStyle(0x1db4c4, 1);
      this.torsoGfx.fillRoundedRect(-15, -18, 30, 24, 8);
      this.torsoGfx.strokeRoundedRect(-15, -18, 30, 24, 8);
      this.torsoGfx.lineStyle(2.2, 0xffd23f, 1);
      this.torsoGfx.strokeRoundedRect(-12, -15, 24, 18, 6);
      // Golden star clasp
      this.torsoGfx.fillStyle(0xffd23f, 1);
      this.torsoGfx.fillCircle(0, -13, 4);
      // Navy & gold waist band + golden waist tassel
      this.torsoGfx.fillStyle(0x1d255e, 1);
      this.torsoGfx.fillRoundedRect(-16, 7, 32, 16, 6);
      this.torsoGfx.fillStyle(0xffcf33, 1);
      this.torsoGfx.fillRoundedRect(6, 10, 5, 13, 2);
    }

    // 4. Head, Face, Bangs, Eyes, Warm Smile
    this.faceGfx.fillStyle(p.skin, 1);
    this.faceGfx.lineStyle(2.8, 0x5c3648, 1);
    this.faceGfx.fillCircle(0, 0, 22);
    this.faceGfx.strokeCircle(0, 0, 22);

    // Rosy cheerful cheeks
    this.faceGfx.fillStyle(0xff8eb4, 0.45);
    this.faceGfx.fillEllipse(-11, 5, 8, 5);
    this.faceGfx.fillEllipse(13, 5, 8, 5);

    // Friendly smile
    this.faceGfx.lineStyle(2.6, 0x993556, 1);
    this.faceGfx.beginPath();
    this.faceGfx.arc(2, 6, 6.5, 0.15, Math.PI - 0.15);
    this.faceGfx.strokePath();

    // Front hairstyle / crown
    this.faceGfx.fillStyle(p.hair, 1);
    this.faceGfx.lineStyle(2.6, 0x261547, 1);
    if (this.heroId === 'rumi') {
      // High braided lavender topknot + swept bangs
      this.faceGfx.fillEllipse(0, -23, 24, 14);
      this.faceGfx.strokeEllipse(0, -23, 24, 14);
      this.faceGfx.fillEllipse(0, -15, 36, 14);
      this.faceGfx.strokeEllipse(0, -15, 36, 14);
      this.faceGfx.fillStyle(p.hairHighlight, 0.5);
      this.faceGfx.fillEllipse(-4, -24, 10, 5);
    } else if (this.heroId === 'mira') {
      // Pink sleek hair crown + face-framing strands
      this.faceGfx.fillEllipse(0, -14, 42, 16);
      this.faceGfx.strokeEllipse(0, -14, 42, 16);
      this.faceGfx.fillRoundedRect(-22, -12, 7, 24, 3);
      this.faceGfx.fillRoundedRect(15, -12, 7, 20, 3);
      // High ponytail tie on top-back
      this.faceGfx.fillStyle(0xffd23f, 1);
      this.faceGfx.fillCircle(-10, -23, 6);
    } else {
      // Zoey: midnight-blue hair with cute short wispy bangs
      this.faceGfx.fillEllipse(0, -14, 42, 18);
      this.faceGfx.strokeEllipse(0, -14, 42, 18);
      this.faceGfx.fillRect(-15, -13, 7, 9);
      this.faceGfx.fillRect(-4, -13, 8, 10);
      this.faceGfx.fillRect(7, -13, 8, 9);
      this.faceGfx.fillStyle(p.hairHighlight, 0.55);
      this.faceGfx.fillEllipse(-5, -17, 14, 4);
    }

    // Open eyes (big expressive friendly cartoon eyes)
    const drawEye = (ex: number): void => {
      this.eyesOpenGfx.fillStyle(0xffffff, 1);
      this.eyesOpenGfx.fillEllipse(ex, -1, 9, 10);
      this.eyesOpenGfx.fillStyle(p.eyes, 1);
      this.eyesOpenGfx.fillCircle(ex + 1, -1, 4.2);
      this.eyesOpenGfx.fillStyle(0x1f1238, 1);
      this.eyesOpenGfx.fillCircle(ex + 1.4, -1, 2.3);
      // Starry eye shine
      this.eyesOpenGfx.fillStyle(0xffffff, 1);
      this.eyesOpenGfx.fillCircle(ex - 0.5, -3.2, 1.8);
      this.eyesOpenGfx.fillCircle(ex + 2.5, 1.2, 1.0);
    };
    drawEye(-6);
    drawEye(10);

    // Blinking happy curved eyes
    this.eyesBlinkGfx.lineStyle(2.6, 0x2a1440, 1);
    this.eyesBlinkGfx.beginPath();
    this.eyesBlinkGfx.arc(-6, 0, 4.5, Math.PI + 0.3, -0.3);
    this.eyesBlinkGfx.strokePath();
    this.eyesBlinkGfx.beginPath();
    this.eyesBlinkGfx.arc(10, 0, 4.5, Math.PI + 0.3, -0.3);
    this.eyesBlinkGfx.strokePath();
    this.eyesBlinkGfx.setVisible(false);

    // 5. Signature Glowing Weapon in Hand
    this.drawWeapon();
    this.drawAccessory();
    this.drawWings(0);
    this.drawShield();
  }

  private drawWeapon(): void {
    this.weaponGfx.clear();
    const p = HERO_CONFIGS[this.heroId].palette;

    // Small hand
    this.weaponGfx.fillStyle(p.skin, 1);
    this.weaponGfx.lineStyle(2, 0x5c3648, 1);
    this.weaponGfx.fillCircle(4, 2, 6);
    this.weaponGfx.strokeCircle(4, 2, 6);

    if (this.heroId === 'rumi') {
      // Glowing iridescent lavender-golden crystal sword
      this.weaponGfx.fillStyle(0xffd23f, 1);
      this.weaponGfx.lineStyle(2, 0x8a5a00, 1);
      this.weaponGfx.fillRoundedRect(1, -2, 8, 14, 3);
      this.weaponGfx.fillRoundedRect(-6, -7, 22, 6, 3);
      // Glowing crystal blade
      this.weaponGfx.fillStyle(0xe0b3ff, 0.95);
      this.weaponGfx.lineStyle(2.5, 0xffffff, 1);
      this.weaponGfx.beginPath();
      this.weaponGfx.moveTo(0, -7);
      this.weaponGfx.lineTo(10, -7);
      this.weaponGfx.lineTo(8, -56);
      this.weaponGfx.lineTo(5, -66);
      this.weaponGfx.lineTo(2, -56);
      this.weaponGfx.closePath();
      this.weaponGfx.fillPath();
      this.weaponGfx.strokePath();
      // Golden center shimmer
      this.weaponGfx.lineStyle(2, 0xffe680, 0.95);
      this.weaponGfx.lineBetween(5, -10, 5, -58);
    } else if (this.heroId === 'mira') {
      // Long glowing pink-cyan curved magical glaive with golden bells
      this.weaponGfx.lineStyle(5, 0xffd23f, 1);
      this.weaponGfx.lineBetween(-16, 30, 16, -24);
      this.weaponGfx.lineStyle(2.5, 0xff99dd, 0.95);
      this.weaponGfx.lineBetween(-10, 20, 10, -14);
      // Curved crystal blade
      this.weaponGfx.fillStyle(0xff85c8, 0.95);
      this.weaponGfx.lineStyle(2.5, 0xffffff, 1);
      this.weaponGfx.beginPath();
      this.weaponGfx.moveTo(14, -22);
      this.weaponGfx.lineTo(32, -46);
      this.weaponGfx.lineTo(25, -62);
      this.weaponGfx.lineTo(8, -36);
      this.weaponGfx.closePath();
      this.weaponGfx.fillPath();
      this.weaponGfx.strokePath();
      // Cyan edge sheen + golden bells
      this.weaponGfx.lineStyle(2.5, 0x72efdd, 0.95);
      this.weaponGfx.lineBetween(15, -28, 26, -54);
      this.weaponGfx.fillStyle(0xffd23f, 1);
      this.weaponGfx.fillCircle(9, -18, 4);
      this.weaponGfx.fillCircle(17, -14, 3.5);
    } else {
      // Zoey: Fan of three glowing icy-cyan crystal throwing blades with golden tassels
      const angles = [-0.45, 0, 0.45];
      for (const a of angles) {
        const dx = Math.sin(a) * 32;
        const dy = -Math.cos(a) * 32;
        this.weaponGfx.fillStyle(0x66f4ff, 0.95);
        this.weaponGfx.lineStyle(2, 0xffffff, 1);
        this.weaponGfx.beginPath();
        this.weaponGfx.moveTo(4, -2);
        this.weaponGfx.lineTo(4 + dx * 0.55 - Math.cos(a) * 5, -2 + dy * 0.55 - Math.sin(a) * 5);
        this.weaponGfx.lineTo(4 + dx, -2 + dy);
        this.weaponGfx.lineTo(4 + dx * 0.55 + Math.cos(a) * 5, -2 + dy * 0.55 + Math.sin(a) * 5);
        this.weaponGfx.closePath();
        this.weaponGfx.fillPath();
        this.weaponGfx.strokePath();
      }
      // Golden tassel
      this.weaponGfx.fillStyle(0xffd23f, 1);
      this.weaponGfx.fillTriangle(4, 5, -1, 16, 9, 16);
    }
  }

  private drawAccessory(): void {
    this.accessoryGfx.clear();
    if (this.accessory === 'none') return;

    if (this.accessory === 'golden_tiara') {
      this.accessoryGfx.fillStyle(0xffd23f, 1);
      this.accessoryGfx.lineStyle(2, 0xffffff, 1);
      this.accessoryGfx.beginPath();
      this.accessoryGfx.moveTo(-14, -20);
      this.accessoryGfx.lineTo(-9, -31);
      this.accessoryGfx.lineTo(-3, -24);
      this.accessoryGfx.lineTo(0, -35);
      this.accessoryGfx.lineTo(3, -24);
      this.accessoryGfx.lineTo(9, -31);
      this.accessoryGfx.lineTo(14, -20);
      this.accessoryGfx.closePath();
      this.accessoryGfx.fillPath();
      this.accessoryGfx.strokePath();
    } else if (this.accessory === 'flower_crown') {
      const colors = [0xff70a6, 0xffe066, 0x72efdd, 0xc77dff, 0xff9f1c];
      colors.forEach((c, idx) => {
        const fx = -16 + idx * 8;
        const fy = -20 - (idx === 2 ? 3 : 0);
        this.accessoryGfx.fillStyle(c, 1);
        this.accessoryGfx.fillCircle(fx, fy, 5.5);
        this.accessoryGfx.fillStyle(0xffffff, 1);
        this.accessoryGfx.fillCircle(fx, fy, 2);
      });
    } else if (this.accessory === 'rainbow_bow') {
      this.accessoryGfx.fillStyle(0xff5fa8, 1);
      this.accessoryGfx.fillTriangle(12, -22, 24, -30, 22, -16);
      this.accessoryGfx.fillStyle(0x4df4ff, 1);
      this.accessoryGfx.fillTriangle(12, -22, 2, -31, 4, -17);
      this.accessoryGfx.fillStyle(0xffd23f, 1);
      this.accessoryGfx.fillCircle(12, -22, 4.5);
    } else if (this.accessory === 'star_clips') {
      this.accessoryGfx.fillStyle(0xffd23f, 1);
      this.accessoryGfx.fillCircle(-15, -16, 4.5);
      this.accessoryGfx.fillStyle(0x4df4ff, 1);
      this.accessoryGfx.fillCircle(16, -15, 4.5);
    } else if (this.accessory === 'concert_headphones') {
      this.accessoryGfx.lineStyle(4, 0x4df4ff, 1);
      this.accessoryGfx.beginPath();
      this.accessoryGfx.arc(0, -4, 24, Math.PI, 0);
      this.accessoryGfx.strokePath();
      this.accessoryGfx.fillStyle(0xff4fa3, 1);
      this.accessoryGfx.fillRoundedRect(-26, -8, 8, 15, 4);
      this.accessoryGfx.fillRoundedRect(18, -8, 8, 15, 4);
    } else if (this.accessory === 'crystal_wings') {
      // Crystal halo gem above head + wings boosted during drawWings
      this.accessoryGfx.fillStyle(0x9bf6ff, 0.9);
      this.accessoryGfx.lineStyle(2, 0xffffff, 1);
      this.accessoryGfx.fillTriangle(0, -37, -6, -27, 6, -27);
      this.accessoryGfx.strokeTriangle(0, -37, -6, -27, 6, -27);
    }
  }

  private drawWings(flap: number): void {
    this.wingsGfx.clear();
    const showWings =
      this.animState === 'fly' ||
      this.animState === 'special' ||
      this.animState === 'dance' ||
      this.accessory === 'crystal_wings';
    if (!showWings) return;

    const cfg = HERO_CONFIGS[this.heroId];
    const spread = 1 + Math.sin(flap) * 0.16;
    const alpha = this.animState === 'fly' || this.animState === 'special' ? 0.78 : 0.55;

    if (cfg.wingStyle === 'butterfly') {
      this.wingsGfx.fillStyle(0xff66b3, alpha);
      this.wingsGfx.lineStyle(2, 0xffe680, 0.9);
      this.wingsGfx.fillEllipse(-26 * spread, -16, 36 * spread, 24);
      this.wingsGfx.fillEllipse(20 * spread, -16, 30 * spread, 20);
      this.wingsGfx.fillStyle(0xffb347, alpha);
      this.wingsGfx.fillEllipse(-22 * spread, 4, 26 * spread, 18);
      this.wingsGfx.fillEllipse(16 * spread, 4, 22 * spread, 15);
    } else if (cfg.wingStyle === 'star') {
      this.wingsGfx.fillStyle(0x4df4ff, alpha);
      this.wingsGfx.lineStyle(2, 0xffffff, 0.9);
      this.wingsGfx.fillTriangle(-8, -8, -48 * spread, -30, -34 * spread, 6);
      this.wingsGfx.fillTriangle(-8, 0, -40 * spread, 16, -24 * spread, 22);
      this.wingsGfx.fillTriangle(8, -8, 42 * spread, -26, 28 * spread, 6);
    } else {
      // Rumi golden-violet light wings
      this.wingsGfx.fillStyle(0xffd84d, alpha);
      this.wingsGfx.lineStyle(2.5, 0xffffff, 0.9);
      this.wingsGfx.fillTriangle(-8, -10, -52 * spread, -34, -30 * spread, 6);
      this.wingsGfx.fillStyle(0xc285ff, alpha * 0.9);
      this.wingsGfx.fillTriangle(-8, -2, -42 * spread, 12, -20 * spread, 20);
      this.wingsGfx.fillStyle(0xffd84d, alpha * 0.85);
      this.wingsGfx.fillTriangle(8, -10, 44 * spread, -28, 24 * spread, 4);
    }
  }

  private drawShield(): void {
    this.shieldGfx.clear();
    if (!this.shieldActive) return;
    this.shieldGfx.lineStyle(3.5, 0xffe875, 0.85);
    this.shieldGfx.fillStyle(0xc8a2ff, 0.16);
    this.shieldGfx.fillCircle(0, -6, 62);
    this.shieldGfx.strokeCircle(0, -6, 62);
  }

  public updateAnimation(dtSec: number, reducedMotion = false): void {
    this.elapsed += dtSec;
    const motion = reducedMotion ? 0.35 : 1;

    // Friendly blinking every 2.2 - 4.2 seconds
    this.blinkTimer -= dtSec;
    if (this.blinkTimer <= 0) {
      if (!this.isBlinking) {
        this.isBlinking = true;
        this.blinkTimer = 0.13;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 2.1 + Math.random() * 2.2;
      }
      this.eyesOpenGfx.setVisible(!this.isBlinking);
      this.eyesBlinkGfx.setVisible(this.isBlinking);
    }

    // Attack swing decay
    if (this.attackSwingProgress > 0) {
      this.attackSwingProgress = Math.max(0, this.attackSwingProgress - dtSec * 4.4);
    }

    const t = this.elapsed;

    // Reset baseline transforms
    this.bodyContainer.y = 0;
    this.bodyContainer.rotation = 0;
    this.leftLeg.rotation = 0;
    this.rightLeg.rotation = 0;
    this.headContainer.y = -34;
    this.backHairContainer.rotation = Math.sin(t * 3.4) * 0.08 * motion;

    if (this.animState === 'idle') {
      this.bodyContainer.y = Math.sin(t * 3.2) * 4 * motion;
      this.weaponArmContainer.rotation = 0.28 + Math.sin(t * 2.8) * 0.1 * motion;
    } else if (this.animState === 'run') {
      const stride = Math.sin(t * 12) * 0.38 * motion;
      this.leftLeg.rotation = stride;
      this.rightLeg.rotation = -stride;
      this.bodyContainer.y = -Math.abs(Math.sin(t * 12)) * 6 * motion;
      this.bodyContainer.rotation = 0.07 * motion;
      this.backHairContainer.rotation = (-0.18 + Math.sin(t * 12) * 0.12) * motion;
      this.weaponArmContainer.rotation = 0.32 + Math.sin(t * 12) * 0.16 * motion;
    } else if (this.animState === 'fly') {
      this.bodyContainer.y = Math.sin(t * 5.5) * 6 * motion;
      this.bodyContainer.rotation = 0.14 * motion;
      this.leftLeg.rotation = 0.25;
      this.rightLeg.rotation = 0.12;
      this.backHairContainer.rotation = (-0.3 + Math.sin(t * 8) * 0.1) * motion;
      this.weaponArmContainer.rotation = 0.35 + Math.sin(t * 6) * 0.12 * motion;
      this.shadow.setAlpha(0.12);
    } else if (this.animState === 'special' || this.animState === 'dance') {
      this.bodyContainer.y = -10 + Math.sin(t * 8) * 8 * motion;
      this.bodyContainer.rotation = Math.sin(t * 7) * 0.12 * motion;
      this.leftLeg.rotation = Math.sin(t * 7) * 0.28 * motion;
      this.rightLeg.rotation = -Math.sin(t * 7) * 0.28 * motion;
      this.weaponArmContainer.rotation = 0.42 + Math.sin(t * 8) * 0.24 * motion;
    } else if (this.animState === 'celebrate') {
      this.bodyContainer.y = -Math.abs(Math.sin(t * 7.5)) * 16 * motion;
      this.weaponArmContainer.rotation = 0.46 + Math.sin(t * 8) * 0.22 * motion;
    } else if (this.animState === 'recover') {
      this.bodyContainer.y = Math.sin(t * 6) * 4 * motion;
    }

    if (this.animState !== 'fly') {
      this.shadow.setAlpha(0.28);
    }

    if (this.attackSwingProgress > 0) {
      const swing = Math.sin(this.attackSwingProgress * Math.PI);
      this.weaponArmContainer.rotation = 0.2 + swing * 1.45;
      this.bodyContainer.rotation += swing * 0.1 * motion;
    }

    this.drawWings(t * 11 * motion);
  }
}
