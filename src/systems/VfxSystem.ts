import Phaser from 'phaser';
import { MAX_PARTICLES_NORMAL, MAX_PARTICLES_REDUCED } from '../config/gameConfig';
import { saveManager } from '../storage/saveManager';
import { randRange } from '../utils/math';

interface ManagedParticle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  vr: number;
  life: number;
  maxLife: number;
  fade: boolean;
}

export class VfxSystem {
  private scene: Phaser.Scene;
  private particles: ManagedParticle[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  private isReducedMotion(): boolean {
    return saveManager.get().accessibility.reducedMotion;
  }

  private getLimit(): number {
    return this.isReducedMotion() ? MAX_PARTICLES_REDUCED : MAX_PARTICLES_NORMAL;
  }

  public spawnBurst(
    x: number,
    y: number,
    texture: string,
    count: number,
    colors: number[] = [0xffffff],
    speed = 180,
    scale = 0.55,
  ): void {
    const actualCount = this.isReducedMotion() ? Math.max(2, Math.round(count * 0.4)) : count;
    const limit = this.getLimit();

    for (let i = 0; i < actualCount; i++) {
      if (this.particles.length >= limit) {
        const oldest = this.particles.shift();
        oldest?.sprite.destroy();
      }
      const angle = (Math.PI * 2 * i) / actualCount + randRange(-0.25, 0.25);
      const spd = randRange(speed * 0.45, speed * 1.15);
      const img = this.scene.add.image(x, y, texture);
      img.setScale(randRange(scale * 0.7, scale * 1.2));
      img.setTint(colors[i % colors.length]);
      img.setDepth(45);
      this.particles.push({
        sprite: img,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        vr: randRange(-180, 180),
        life: 0,
        maxLife: randRange(0.45, 0.9),
        fade: true,
      });
    }
  }

  public spawnTrail(x: number, y: number, texture: string, tint: number, scale = 0.38): void {
    if (this.particles.length >= this.getLimit()) return;
    const img = this.scene.add.image(x + randRange(-8, 8), y + randRange(-8, 8), texture);
    img.setScale(scale);
    img.setTint(tint);
    img.setDepth(24);
    this.particles.push({
      sprite: img,
      vx: randRange(-75, -25),
      vy: randRange(-25, 25),
      vr: randRange(-90, 90),
      life: 0,
      maxLife: randRange(0.35, 0.65),
      fade: true,
    });
  }

  public spawnCelebrationConfetti(width: number, height: number): void {
    const colors = [0xffd23f, 0xff5fa8, 0x4df4ff, 0xa66cff, 0x7ae582, 0xffffff];
    const textures = ['tex_star', 'tex_heart', 'tex_flower', 'tex_note'];
    const count = this.isReducedMotion() ? 10 : 28;
    for (let i = 0; i < count; i++) {
      const tex = textures[i % textures.length];
      const img = this.scene.add.image(randRange(60, width - 60), randRange(-40, height * 0.25), tex);
      img.setScale(randRange(0.35, 0.65));
      img.setTint(colors[i % colors.length]);
      img.setDepth(65);
      this.particles.push({
        sprite: img,
        vx: randRange(-45, 45),
        vy: randRange(70, 175),
        vr: randRange(-140, 140),
        life: 0,
        maxLife: randRange(1.4, 2.3),
        fade: true,
      });
    }
  }

  public spawnFloatingText(x: number, y: number, message: string, color = '#ffe875'): void {
    const txt = this.scene.add
      .text(x, y, message, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color,
        stroke: '#351470',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(80);

    this.scene.tweens.add({
      targets: txt,
      y: y - 64,
      alpha: 0,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  public spawnGentleShockwave(x: number, y: number, color: number, maxRadius = 260): void {
    const ring = this.scene.add.circle(x, y, 22, color, 0.24);
    ring.setStrokeStyle(5, 0xffffff, 0.85);
    ring.setDepth(42);
    this.scene.tweens.add({
      targets: ring,
      scaleX: maxRadius / 22,
      scaleY: maxRadius / 22,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  public update(dtSec: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSec;
      if (p.life >= p.maxLife || !p.sprite.active) {
        p.sprite.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      p.sprite.x += p.vx * dtSec;
      p.sprite.y += p.vy * dtSec;
      p.sprite.angle += p.vr * dtSec;
      if (p.fade) {
        p.sprite.alpha = Math.max(0, 1 - p.life / p.maxLife);
      }
    }
  }

  public clear(): void {
    for (const p of this.particles) {
      p.sprite.destroy();
    }
    this.particles = [];
  }
}
