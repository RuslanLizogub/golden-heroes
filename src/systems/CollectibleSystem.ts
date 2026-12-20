import Phaser from 'phaser';
import type { CollectibleType } from '../types';
import { dist, randRange } from '../utils/math';

export interface CollectibleEntity {
  sprite: Phaser.GameObjects.Image;
  kind: CollectibleType;
  baseY: number;
  phase: number;
  value: number;
}

const TEXTURE_MAP: Record<CollectibleType, string> = {
  star: 'tex_star',
  heart: 'tex_heart',
  crystal: 'tex_crystal',
  note: 'tex_note',
};

export class CollectibleSystem {
  private scene: Phaser.Scene;
  private items: CollectibleEntity[] = [];
  private elapsed = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public spawnArc(
    startX: number,
    centerY: number,
    count: number,
    kind: CollectibleType = 'star',
  ): void {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = startX + i * 58;
      const y = centerY - Math.sin(t * Math.PI) * 75;
      this.spawnSingle(x, y, kind);
    }
  }

  public spawnSingle(x: number, y: number, kind: CollectibleType): void {
    const sprite = this.scene.add.image(x, y, TEXTURE_MAP[kind]).setDepth(28);
    sprite.setScale(kind === 'star' ? 0.62 : 0.68);
    this.items.push({
      sprite,
      kind,
      baseY: y,
      phase: randRange(0, Math.PI * 2),
      value: kind === 'crystal' ? 50 : kind === 'note' ? 25 : 20,
    });
  }

  public update(
    dtSec: number,
    scrollSpeed: number,
    heroX: number,
    heroY: number,
    magnetRadius: number,
    onCollect: (kind: CollectibleType, x: number, y: number, value: number) => void,
  ): void {
    this.elapsed += dtSec;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.sprite.x -= scrollSpeed * dtSec;
      item.sprite.y = item.baseY + Math.sin(this.elapsed * 4.2 + item.phase) * 9;

      // Generous automatic collection magnet for 4-year-old players!
      const d = dist(item.sprite.x, item.sprite.y, heroX, heroY);
      if (d < magnetRadius) {
        const pull = Math.min(1, dtSec * 9.5);
        item.sprite.x += (heroX - item.sprite.x) * pull;
        item.sprite.y += (heroY - item.sprite.y) * pull;
        item.baseY = item.sprite.y;
      }

      if (dist(item.sprite.x, item.sprite.y, heroX, heroY) < 58) {
        onCollect(item.kind, item.sprite.x, item.sprite.y, item.value);
        item.sprite.destroy();
        this.items.splice(i, 1);
        continue;
      }

      if (item.sprite.x < -70) {
        item.sprite.destroy();
        this.items.splice(i, 1);
      }
    }
  }

  public clear(): void {
    for (const item of this.items) {
      item.sprite.destroy();
    }
    this.items = [];
  }
}
