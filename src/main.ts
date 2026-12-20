import './styles/main.css';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { CharacterSelectScene } from './scenes/CharacterSelectScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { GameScene } from './scenes/GameScene';
import { VictoryScene } from './scenes/VictoryScene';
import { StickerAlbumScene } from './scenes/StickerAlbumScene';
import { SettingsScene } from './scenes/SettingsScene';
import { i18n } from './i18n/i18n';
import { saveManager } from './storage/saveManager';
import { soundEngine } from './audio/soundEngine';
import { installTestBridge } from './utils/testBridge';

// Ensure saved language is synced while keeping Ukrainian as default
const saved = saveManager.get();
if (saved.language === 'en' || saved.language === 'uk') {
  i18n.setLocale(saved.language);
}

const container = document.getElementById('game-container') ?? undefined;

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: container,
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#261052',
  antialias: true,
  roundPixels: false,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 3,
  },
  scene: [
    BootScene,
    MenuScene,
    CharacterSelectScene,
    LevelSelectScene,
    GameScene,
    VictoryScene,
    StickerAlbumScene,
    SettingsScene,
  ],
};

const game = new Phaser.Game(config);
installTestBridge(game);

// Unlock Web Audio cleanly on first user interaction
const unlockAudioOnce = (): void => {
  void soundEngine.unlock();
};
window.addEventListener('pointerdown', unlockAudioOnce, { once: true, passive: true });
window.addEventListener('keydown', unlockAudioOnce, { once: true, passive: true });

// Pause audio automatically when browser tab becomes inactive
document.addEventListener('visibilitychange', () => {
  soundEngine.handleVisibilityChange(document.hidden);
});
