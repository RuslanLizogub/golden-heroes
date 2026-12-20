import Phaser from 'phaser';
import type { LevelConfig } from '../types';
import { GROUND_Y_RATIO } from '../config/gameConfig';
import { randRange } from '../utils/math';

interface ScrollingProp {
  obj: Phaser.GameObjects.Container | Phaser.GameObjects.Image | Phaser.GameObjects.Arc;
  speedFactor: number;
  baseY: number;
  bobAmp: number;
  bobSpeed: number;
  phase: number;
}

export class BackgroundSystem {
  private scene: Phaser.Scene;
  private level: LevelConfig;
  private skyGfx: Phaser.GameObjects.Graphics;
  private hillsFar: Phaser.GameObjects.Container[] = [];
  private hillsNear: Phaser.GameObjects.Container[] = [];
  private props: ScrollingProp[] = [];
  private groundStrip: Phaser.GameObjects.Graphics;
  private groundOffset = 0;
  private elapsed = 0;
  private width: number;
  private height: number;
  private groundY: number;

  constructor(scene: Phaser.Scene, level: LevelConfig) {
    this.scene = scene;
    this.level = level;
    this.width = scene.scale.width;
    this.height = scene.scale.height;
    this.groundY = this.height * GROUND_Y_RATIO;

    this.skyGfx = scene.add.graphics().setDepth(0);
    this.groundStrip = scene.add.graphics().setDepth(14);

    this.buildSkyAndBackdrop();
    this.buildParallaxHills();
    this.buildThemeProps();
    this.drawGround();
  }

  private buildSkyAndBackdrop(): void {
    const p = this.level.palette;
    const g = this.skyGfx;
    g.clear();
    g.fillGradientStyle(p.skyTop, p.skyTop, p.skyBottom, p.skyBottom, 1);
    g.fillRect(0, 0, this.width, this.height);

    // Theme-specific iconic sky centerpiece
    switch (this.level.theme) {
      case 'rainbow_garden': {
        const rainbowColors = [0xff6b8b, 0xffa94d, 0xffe066, 0x7ae582, 0x4cc9f0, 0xb892ff];
        rainbowColors.forEach((col, i) => {
          g.lineStyle(14, col, 0.52);
          g.beginPath();
          g.arc(this.width * 0.56, this.groundY + 30, 340 - i * 14, Math.PI, 0);
          g.strokePath();
        });
        g.fillStyle(0xfff4a8, 0.9);
        g.fillCircle(this.width * 0.14, this.height * 0.18, 46);
        g.fillStyle(0xffffff, 0.45);
        g.fillCircle(this.width * 0.14, this.height * 0.18, 64);
        break;
      }
      case 'cloud_kingdom': {
        g.fillStyle(0xfff5b8, 0.85);
        g.fillCircle(this.width * 0.82, this.height * 0.18, 52);
        for (let i = 0; i < 6; i++) {
          g.fillStyle(0xffffff, 0.14);
          g.fillTriangle(
            this.width * 0.82,
            this.height * 0.18,
            this.width * (0.2 + i * 0.15),
            this.height,
            this.width * (0.3 + i * 0.15),
            this.height,
          );
        }
        break;
      }
      case 'moon_palace': {
        // Giant glowing crescent moon
        g.fillStyle(0xfff5b8, 0.95);
        g.fillCircle(this.width * 0.78, this.height * 0.22, 62);
        g.fillStyle(p.skyTop, 1);
        g.fillCircle(this.width * 0.805, this.height * 0.195, 52);
        // Starfield
        for (let i = 0; i < 45; i++) {
          g.fillStyle(0xffffff, randRange(0.4, 0.95));
          g.fillCircle(randRange(20, this.width - 20), randRange(20, this.height * 0.58), randRange(1.5, 3.5));
        }
        break;
      }
      case 'star_city':
      case 'golden_concert': {
        // Concert spotlights sweeping upward
        const beamColors =
          this.level.theme === 'golden_concert'
            ? [0xffd23f, 0xff70a6, 0x4df4ff, 0xc77dff]
            : [0x4df4ff, 0xff4fa3, 0xffd23f, 0xa66cff];
        for (let i = 0; i < 4; i++) {
          const bx = this.width * (0.16 + i * 0.23);
          g.fillStyle(beamColors[i], 0.18);
          g.fillTriangle(bx, this.groundY, bx - 110, 0, bx + 110, 0);
        }
        for (let i = 0; i < 36; i++) {
          g.fillStyle(0xfff4b8, randRange(0.35, 0.9));
          g.fillCircle(randRange(10, this.width - 10), randRange(15, this.height * 0.55), randRange(1.5, 3));
        }
        break;
      }
      case 'underwater_dreams': {
        // Shimmering underwater light shafts
        for (let i = 0; i < 5; i++) {
          const sx = this.width * (0.12 + i * 0.2);
          g.fillStyle(0xade8f4, 0.15);
          g.fillTriangle(sx, 0, sx - 55, this.height, sx + 85, this.height);
        }
        break;
      }
      case 'dragon_island': {
        g.fillStyle(0xfff1a8, 0.9);
        g.fillCircle(this.width * 0.65, this.height * 0.34, 70);
        g.fillStyle(0xffbe5c, 0.28);
        g.fillCircle(this.width * 0.65, this.height * 0.34, 105);
        break;
      }
      default: {
        for (let i = 0; i < 24; i++) {
          g.fillStyle(0xffffff, randRange(0.25, 0.75));
          g.fillCircle(randRange(20, this.width - 20), randRange(20, this.height * 0.45), randRange(1.5, 3));
        }
        break;
      }
    }
  }

  private buildParallaxHills(): void {
    const p = this.level.palette;
    const createHillSegment = (color: number, yBase: number, depth: number, peaks: number): Phaser.GameObjects.Container => {
      const c = this.scene.add.container(0, 0).setDepth(depth);
      const g = this.scene.add.graphics();
      g.fillStyle(color, 1);

      if (this.level.theme === 'star_city') {
        // Neon city buildings
        const bCount = 9;
        const bw = this.width / bCount;
        for (let i = 0; i < bCount; i++) {
          const bh = 110 + ((i * 53) % 150);
          g.fillRoundedRect(i * bw + 6, yBase - bh, bw - 14, bh + 80, 8);
          g.fillStyle(p.accent, 0.65);
          for (let wy = yBase - bh + 18; wy < yBase - 16; wy += 24) {
            g.fillRect(i * bw + 18, wy, 12, 10);
            g.fillRect(i * bw + bw - 38, wy, 12, 10);
          }
          g.fillStyle(color, 1);
        }
      } else if (this.level.theme === 'crystal_castle' || this.level.theme === 'moon_palace') {
        // Fantasy castle spires & crystalline hills
        const count = 6;
        const span = this.width / count;
        for (let i = 0; i < count; i++) {
          const cx = i * span + span * 0.5;
          const h = 110 + ((i * 47) % 110);
          g.fillTriangle(cx - span * 0.6, yBase + 40, cx, yBase - h, cx + span * 0.6, yBase + 40);
          g.fillStyle(0xffffff, 0.2);
          g.fillTriangle(cx, yBase - h, cx + 14, yBase + 40, cx + span * 0.45, yBase + 40);
          g.fillStyle(color, 1);
        }
      } else {
        const span = this.width / peaks;
        for (let i = 0; i <= peaks; i++) {
          g.fillEllipse(i * span, yBase + 20, span * 1.45, 190 + (i % 2) * 55);
        }
      }

      c.add(g);
      return c;
    };

    for (let i = 0; i < 2; i++) {
      const far = createHillSegment(p.hillFar, this.groundY - 40, 3, 4);
      far.x = i * this.width;
      this.hillsFar.push(far);

      const near = createHillSegment(p.hillNear, this.groundY + 12, 6, 5);
      near.x = i * this.width;
      this.hillsNear.push(near);
    }
  }

  private buildThemeProps(): void {
    // Clouds / floating islands / coral / glowing mushrooms / lanterns / concert lights
    const count = 8;
    for (let i = 0; i < count; i++) {
      const x = (this.width / count) * i + randRange(0, 90);
      const y =
        this.level.theme === 'underwater_dreams'
          ? randRange(this.height * 0.16, this.groundY - 50)
          : randRange(this.height * 0.12, this.height * 0.44);

      const container = this.scene.add.container(x, y).setDepth(8);
      const g = this.scene.add.graphics();

      if (this.level.theme === 'underwater_dreams') {
        // Friendly floating fish & bubbles
        g.fillStyle(i % 2 === 0 ? 0xff9f1c : 0xff70a6, 0.85);
        g.fillEllipse(0, 0, 34, 20);
        g.fillTriangle(14, 0, 28, -10, 28, 10);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(-8, -3, 3.5);
        g.fillStyle(0x22223b, 1);
        g.fillCircle(-9, -3, 1.8);
      } else if (this.level.theme === 'candy_land') {
        // Floating cotton-candy clouds & candy swirls
        g.fillStyle(0xfff0f7, 0.9);
        g.fillCircle(-22, 4, 20);
        g.fillCircle(0, -4, 26);
        g.fillCircle(24, 4, 20);
        g.fillStyle(0xff85c0, 0.55);
        g.fillCircle(0, 4, 14);
      } else if (this.level.theme === 'magic_forest') {
        // Glowing fairy firefly orbs
        g.fillStyle(0x9bf6ff, 0.35);
        g.fillCircle(0, 0, 18);
        g.fillStyle(0xffffff, 0.95);
        g.fillCircle(0, 0, 7);
      } else if (this.level.theme === 'golden_concert') {
        // Floating golden musical sparkles & stage star rings
        g.lineStyle(3, 0xffd23f, 0.7);
        g.strokeCircle(0, 0, 22);
        g.fillStyle(0xfff5a8, 0.45);
        g.fillCircle(0, 0, 12);
      } else {
        // Fluffy magical clouds
        g.fillStyle(0xffffff, 0.82);
        g.fillCircle(-24, 6, 20);
        g.fillCircle(0, -4, 28);
        g.fillCircle(26, 6, 20);
      }

      container.add(g);
      this.props.push({
        obj: container,
        speedFactor: randRange(0.18, 0.42),
        baseY: y,
        bobAmp: randRange(6, 16),
        bobSpeed: randRange(1.2, 2.5),
        phase: randRange(0, Math.PI * 2),
      });
    }

    // Foreground ground decorations (flowers, glowing mushrooms, lollipops, corals, stage lights)
    for (let i = 0; i < 7; i++) {
      const x = (this.width / 7) * i + randRange(20, 110);
      const y = this.groundY - 10;
      const deco = this.scene.add.container(x, y).setDepth(15);
      const g = this.scene.add.graphics();
      if (this.level.theme === 'magic_forest') {
        g.fillStyle(0xfff1e6, 1);
        g.fillRoundedRect(-5, -18, 10, 22, 4);
        g.fillStyle(0xff5d8f, 1);
        g.fillEllipse(0, -20, 32, 18);
        g.fillStyle(0x9bf6ff, 0.9);
        g.fillCircle(-6, -22, 3.5);
        g.fillCircle(6, -18, 3);
      } else if (this.level.theme === 'candy_land') {
        g.fillStyle(0xffffff, 1);
        g.fillRect(-3, -30, 6, 32);
        g.fillStyle(i % 2 === 0 ? 0xff5fa8 : 0x4df4ff, 1);
        g.fillCircle(0, -34, 15);
        g.lineStyle(3, 0xffffff, 0.9);
        g.strokeCircle(0, -34, 8);
      } else if (this.level.theme === 'underwater_dreams') {
        g.fillStyle(i % 2 === 0 ? 0xff70a6 : 0xffb703, 0.95);
        g.fillRoundedRect(-12, -26, 8, 28, 4);
        g.fillRoundedRect(-2, -36, 8, 38, 4);
        g.fillRoundedRect(8, -22, 8, 24, 4);
      } else if (this.level.theme === 'golden_concert' || this.level.theme === 'star_city') {
        g.fillStyle(0xffd23f, 0.9);
        g.fillRoundedRect(-10, -14, 20, 14, 4);
        g.fillStyle(0xffffff, 0.85);
        g.fillCircle(0, -14, 6);
      } else {
        // Magical colorful flowers
        g.fillStyle(0x43aa63, 1);
        g.fillRect(-2, -18, 4, 20);
        g.fillStyle(i % 2 === 0 ? 0xff70a6 : 0xffd23f, 1);
        g.fillCircle(0, -20, 9);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(0, -20, 3.5);
      }
      deco.add(g);
      this.props.push({
        obj: deco,
        speedFactor: 0.92,
        baseY: y,
        bobAmp: 0,
        bobSpeed: 0,
        phase: 0,
      });
    }
  }

  private drawGround(): void {
    const p = this.level.palette;
    const g = this.groundStrip;
    g.clear();

    g.fillStyle(p.groundBody, 1);
    g.fillRect(0, this.groundY, this.width, this.height - this.groundY + 20);

    g.fillStyle(p.groundTop, 1);
    g.fillRect(0, this.groundY - 6, this.width, 22);

    // Scrolling sparkles / path stripes on ground
    const stripeSpacing = 96;
    const offset = -(this.groundOffset % stripeSpacing);
    g.fillStyle(0xffffff, 0.24);
    for (let x = offset; x < this.width + stripeSpacing; x += stripeSpacing) {
      g.fillRoundedRect(x, this.groundY + 24, 42, 8, 4);
    }
  }

  public update(dtSec: number, scrollSpeed: number, reducedMotion: boolean): void {
    this.elapsed += dtSec;
    this.groundOffset += scrollSpeed * dtSec;
    const motion = reducedMotion ? 0.35 : 1;

    for (const seg of this.hillsFar) {
      seg.x -= scrollSpeed * 0.16 * dtSec;
      if (seg.x <= -this.width) seg.x += this.width * 2;
    }
    for (const seg of this.hillsNear) {
      seg.x -= scrollSpeed * 0.38 * dtSec;
      if (seg.x <= -this.width) seg.x += this.width * 2;
    }

    for (const prop of this.props) {
      prop.obj.x -= scrollSpeed * prop.speedFactor * dtSec;
      if (prop.obj.x < -80) {
        prop.obj.x = this.width + randRange(30, 120);
      }
      if (prop.bobAmp > 0) {
        prop.obj.y = prop.baseY + Math.sin(this.elapsed * prop.bobSpeed + prop.phase) * prop.bobAmp * motion;
      }
    }

    this.drawGround();
  }

  public getGroundY(): number {
    return this.groundY;
  }
}
