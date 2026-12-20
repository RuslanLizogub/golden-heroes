import Phaser from 'phaser';
import { saveManager } from '../storage/saveManager';
import type { HeroId } from '../types';

export interface InputCallbacks {
  onAttack: () => void;
  onSpecial: () => void;
  onSwitchHero: (heroId: HeroId) => void;
  onPause: () => void;
  isPointerOverUI: (x: number, y: number) => boolean;
}

export class InputSystem {
  private scene: Phaser.Scene;
  private callbacks: InputCallbacks;

  private pointerDown = false;
  private pointerDownAt = 0;
  private pointerTriggeredFlight = false;
  private flyButtonHeld = false;
  private testFlying = false;

  private keyUp?: Phaser.Input.Keyboard.Key;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyDown?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;

  constructor(scene: Phaser.Scene, callbacks: InputCallbacks) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.bindPointer();
    this.bindKeyboard();
  }

  private bindPointer(): void {
    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.callbacks.isPointerOverUI(pointer.x, pointer.y)) return;
      this.pointerDown = true;
      this.pointerDownAt = performance.now();
      this.pointerTriggeredFlight = false;
      // Immediate joyful attack feedback on touch/click!
      this.callbacks.onAttack();
    });

    this.scene.input.on('pointerup', () => {
      this.pointerDown = false;
      this.pointerTriggeredFlight = false;
    });

    this.scene.input.on('pointerupoutside', () => {
      this.pointerDown = false;
      this.pointerTriggeredFlight = false;
    });
  }

  private bindKeyboard(): void {
    const kb = this.scene.input.keyboard;
    if (!kb) return;

    this.keyUp = kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyDown = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);

    kb.on('keydown-SPACE', () => this.callbacks.onAttack());
    kb.on('keydown-E', () => this.callbacks.onSpecial());
    kb.on('keydown-ONE', () => this.callbacks.onSwitchHero('rumi'));
    kb.on('keydown-TWO', () => this.callbacks.onSwitchHero('mira'));
    kb.on('keydown-THREE', () => this.callbacks.onSwitchHero('zoey'));
    kb.on('keydown-ESC', () => this.callbacks.onPause());
  }

  public setFlyButtonHeld(held: boolean): void {
    this.flyButtonHeld = held;
  }

  public setTestFlying(flying: boolean): void {
    this.testFlying = flying;
  }

  public isFlying(): boolean {
    if (this.testFlying || this.flyButtonHeld) return true;
    if (this.keyUp?.isDown || this.keyW?.isDown) return true;
    if (this.pointerDown) {
      const threshold = saveManager.get().accessibility.holdThresholdMs;
      if (performance.now() - this.pointerDownAt >= threshold) {
        this.pointerTriggeredFlight = true;
        return true;
      }
    }
    return this.pointerTriggeredFlight && this.pointerDown;
  }

  public isDescending(): boolean {
    return Boolean(this.keyDown?.isDown || this.keyS?.isDown);
  }
}
