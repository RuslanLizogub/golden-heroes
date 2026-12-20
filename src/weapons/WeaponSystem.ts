import Phaser from 'phaser';
import { HERO_CONFIGS } from '../config/characters';
import { WEAPON_CONFIGS } from '../config/weapons';
import type { HeroId } from '../types';
import type { EnemyEntity } from '../enemies/EnemyEntity';
import type { VfxSystem } from '../systems/VfxSystem';
import { dist } from '../utils/math';

export interface MagicProjectile {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  damage: number;
  heroId: HeroId;
  boomerang: boolean;
  returning: boolean;
  age: number;
  hitIds: Set<EnemyEntity>;
}

export class WeaponSystem {
  private scene: Phaser.Scene;
  private vfx: VfxSystem;
  private projectiles: MagicProjectile[] = [];
  private comboStep = 0;

  constructor(scene: Phaser.Scene, vfx: VfxSystem) {
    this.scene = scene;
    this.vfx = vfx;
  }

  public fireAttack(
    heroId: HeroId,
    originX: number,
    originY: number,
    enemies: EnemyEntity[],
  ): void {
    const heroCfg = HERO_CONFIGS[heroId];
    const weaponCfg = WEAPON_CONFIGS[heroCfg.weaponId];
    this.comboStep = (this.comboStep + 1) % weaponCfg.comboHits;

    // 1. Visual melee slash arc right in front of the heroine
    this.spawnSlashArc(originX + 28, originY, weaponCfg.trailColor, weaponCfg.arcRadius, this.comboStep);

    // Immediate generous close-range melee hit
    for (const enemy of enemies) {
      if (enemy.transformed || !enemy.active) continue;
      if (dist(originX + 35, originY, enemy.x, enemy.y) <= weaponCfg.arcRadius + enemy.config.size) {
        enemy.takeMagicHit(weaponCfg.damage);
        this.vfx.spawnBurst(enemy.x, enemy.y, 'tex_sparkle', 7, [
          weaponCfg.trailColor,
          weaponCfg.sparkleColor,
          0xffffff,
        ]);
      }
    }

    // 2. Auto-targeted magical projectiles (generous for 4-year-olds!)
    const target = this.findNearestEnemy(originX, originY, enemies);
    const baseAngle = target
      ? Math.atan2(target.y - originY, Math.max(40, target.x - originX))
      : 0;

    const texKey =
      heroId === 'rumi' ? 'proj_rumi' : heroId === 'mira' ? 'proj_mira' : 'proj_zoey';

    const count =
      heroId === 'zoey' ? (this.comboStep === 2 ? 3 : 2) : this.comboStep === 2 ? 2 : 1;

    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.24;
      const angle = baseAngle + spread;
      const sprite = this.scene.add.image(originX + 26, originY, texKey);
      sprite.setScale(heroId === 'mira' ? 0.92 : 0.82);
      sprite.setDepth(35);
      sprite.setRotation(angle);

      this.projectiles.push({
        sprite,
        vx: Math.cos(angle) * heroCfg.projectileSpeed,
        vy: Math.sin(angle) * heroCfg.projectileSpeed,
        damage: weaponCfg.damage,
        heroId,
        boomerang: weaponCfg.boomerang && this.comboStep === 2,
        returning: false,
        age: 0,
        hitIds: new Set(),
      });
    }
  }

  private spawnSlashArc(
    x: number,
    y: number,
    color: number,
    radius: number,
    comboStep: number,
  ): void {
    const gfx = this.scene.add.graphics();
    gfx.setDepth(36);
    gfx.lineStyle(comboStep === 2 ? 14 : 9, color, 0.85);
    gfx.beginPath();
    gfx.arc(x, y, radius * 0.55, -1.1, 1.1);
    gfx.strokePath();
    gfx.lineStyle(4, 0xffffff, 0.95);
    gfx.beginPath();
    gfx.arc(x, y, radius * 0.55, -0.9, 0.9);
    gfx.strokePath();

    this.scene.tweens.add({
      targets: gfx,
      alpha: 0,
      scaleX: 1.22,
      scaleY: 1.22,
      duration: 210,
      ease: 'Quad.easeOut',
      onComplete: () => gfx.destroy(),
    });
  }

  private findNearestEnemy(x: number, y: number, enemies: EnemyEntity[]): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestDist = Infinity;
    for (const enemy of enemies) {
      if (enemy.transformed || !enemy.active || enemy.x < x - 40) continue;
      const d = dist(x, y, enemy.x, enemy.y);
      if (d < bestDist) {
        bestDist = d;
        best = enemy;
      }
    }
    return best;
  }

  public update(
    dtSec: number,
    screenWidth: number,
    screenHeight: number,
    heroX: number,
    heroY: number,
    enemies: EnemyEntity[],
    onEnemyTransformed: (enemy: EnemyEntity) => void,
  ): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dtSec;

      if (p.boomerang && p.age > 0.42 && !p.returning) {
        p.returning = true;
      }

      if (p.returning) {
        const angleToHero = Math.atan2(heroY - p.sprite.y, heroX - p.sprite.x);
        p.vx = Math.cos(angleToHero) * 760;
        p.vy = Math.sin(angleToHero) * 760;
      } else {
        // Gentle homing assist towards nearest visible enemy
        const target = this.findNearestEnemy(p.sprite.x, p.sprite.y, enemies);
        if (target && dist(p.sprite.x, p.sprite.y, target.x, target.y) < 360) {
          const desiredAngle = Math.atan2(target.y - p.sprite.y, target.x - p.sprite.x);
          const speed = Math.hypot(p.vx, p.vy);
          p.vx = p.vx * 0.9 + Math.cos(desiredAngle) * speed * 0.1;
          p.vy = p.vy * 0.9 + Math.sin(desiredAngle) * speed * 0.1;
        }
      }

      p.sprite.x += p.vx * dtSec;
      p.sprite.y += p.vy * dtSec;
      if (p.heroId === 'zoey') {
        p.sprite.angle += 540 * dtSec;
      } else {
        p.sprite.rotation = Math.atan2(p.vy, p.vx);
      }

      if (Math.random() < 0.35) {
        const tint = HERO_CONFIGS[p.heroId].palette.glow;
        this.vfx.spawnTrail(p.sprite.x, p.sprite.y, 'tex_sparkle', tint, 0.32);
      }

      let consumed = false;
      for (const enemy of enemies) {
        if (enemy.transformed || !enemy.active || p.hitIds.has(enemy)) continue;
        const hitRadius = enemy.config.size + 34;
        if (dist(p.sprite.x, p.sprite.y, enemy.x, enemy.y) <= hitRadius) {
          p.hitIds.add(enemy);
          const defeated = enemy.takeMagicHit(p.damage);
          this.vfx.spawnBurst(enemy.x, enemy.y, 'tex_sparkle', 8, [
            HERO_CONFIGS[p.heroId].palette.primary,
            HERO_CONFIGS[p.heroId].palette.secondary,
            0xffffff,
          ]);
          if (defeated) {
            onEnemyTransformed(enemy);
          }
          if (!p.boomerang) {
            consumed = true;
            break;
          }
        }
      }

      const outOfBounds =
        p.sprite.x > screenWidth + 90 ||
        p.sprite.x < -90 ||
        p.sprite.y < -90 ||
        p.sprite.y > screenHeight + 90 ||
        p.age > 2.2 ||
        (p.returning && dist(p.sprite.x, p.sprite.y, heroX, heroY) < 42);

      if (consumed || outOfBounds) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  public clear(): void {
    for (const p of this.projectiles) {
      p.sprite.destroy();
    }
    this.projectiles = [];
  }
}
