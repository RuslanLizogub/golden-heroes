import Phaser from 'phaser';
import { soundEngine } from '../audio/soundEngine';

export interface ButtonStyleOptions {
  width: number;
  height: number;
  fillColor: number;
  borderColor?: number;
  textColor?: string;
  fontSize?: string;
  icon?: string;
  label: string;
  radius?: number;
  depth?: number;
}

export interface CandyButton {
  container: Phaser.GameObjects.Container;
  labelText: Phaser.GameObjects.Text;
  setLabel: (text: string) => void;
  setFillColor: (color: number) => void;
}

export function createCandyButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: ButtonStyleOptions,
  onClick: () => void,
): CandyButton {
  const {
    width,
    height,
    borderColor = 0xffffff,
    textColor = '#ffffff',
    fontSize = '24px',
    icon,
    radius = Math.min(28, height * 0.45),
    depth = 30,
  } = options;

  let currentFill = options.fillColor;

  const container = scene.add.container(x, y).setDepth(depth);
  const bg = scene.add.graphics();

  const drawBg = (fill: number, pressed = false): void => {
    bg.clear();
    // Soft bottom shadow
    bg.fillStyle(0x1b0b3d, 0.34);
    bg.fillRoundedRect(-width / 2, -height / 2 + (pressed ? 2 : 6), width, height, radius);
    // Main pill
    bg.fillStyle(fill, 1);
    bg.fillRoundedRect(-width / 2, -height / 2 + (pressed ? 2 : 0), width, height, radius);
    // Glossy top highlight
    bg.fillStyle(0xffffff, 0.24);
    bg.fillRoundedRect(
      -width / 2 + 10,
      -height / 2 + (pressed ? 6 : 4),
      width - 20,
      height * 0.38,
      radius * 0.7,
    );
    // Crisp white candy border
    bg.lineStyle(3.5, borderColor, 0.95);
    bg.strokeRoundedRect(-width / 2, -height / 2 + (pressed ? 2 : 0), width, height, radius);
  };

  drawBg(currentFill);

  const displayText = icon ? `${icon} ${options.label}` : options.label;
  const labelText = scene.add
    .text(0, 0, displayText, {
      fontFamily: 'Fredoka, Nunito, sans-serif',
      fontSize,
      fontStyle: 'bold',
      color: textColor,
      stroke: '#3a156b',
      strokeThickness: 4,
      align: 'center',
    })
    .setOrigin(0.5);

  const hitZone = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });

  hitZone.on('pointerover', () => {
    scene.tweens.add({ targets: container, scaleX: 1.04, scaleY: 1.04, duration: 90 });
  });

  hitZone.on('pointerout', () => {
    drawBg(currentFill, false);
    scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 90 });
  });

  hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    pointer.event?.stopPropagation?.();
    drawBg(currentFill, true);
    container.setScale(0.95);
    void soundEngine.unlock();
    soundEngine.playButtonClick();
  });

  hitZone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
    pointer.event?.stopPropagation?.();
    drawBg(currentFill, false);
    container.setScale(1);
    onClick();
  });

  container.add([bg, labelText, hitZone]);

  return {
    container,
    labelText,
    setLabel: (text: string) => {
      labelText.setText(icon ? `${icon} ${text}` : text);
    },
    setFillColor: (color: number) => {
      currentFill = color;
      drawBg(currentFill, false);
    },
  };
}

export function toggleFullscreen(): void {
  if (typeof document === 'undefined') return;
  try {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  } catch {
    // Fullscreen may be unsupported on some mobile Safari views
  }
}
