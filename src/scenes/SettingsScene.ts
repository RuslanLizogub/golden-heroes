import Phaser from 'phaser';
import { DIFFICULTY_CONFIGS, DIFFICULTY_ORDER } from '../config/difficulty';
import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';
import { soundEngine } from '../audio/soundEngine';
import { createCandyButton, toggleFullscreen } from '../ui/UiFactory';
import { clamp } from '../utils/math';

export class SettingsScene extends Phaser.Scene {
  private unsubLang?: () => void;
  private resizeHandler?: () => void;
  private parentGateOverlay?: Phaser.GameObjects.Container;

  constructor() {
    super('SettingsScene');
  }

  public create(): void {
    this.buildLayout();

    this.unsubLang = i18n.subscribe(() => {
      if (this.scene.isActive()) this.scene.restart();
    });
    this.resizeHandler = () => {
      if (this.scene.isActive()) this.scene.restart();
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubLang?.();
      if (this.resizeHandler) this.scale.off('resize', this.resizeHandler);
    });
  }

  private buildLayout(): void {
    const { width, height } = this.scale;
    const isPortrait = height > width;
    const uiScale = clamp(Math.min(width / 1220, height / 700), 0.48, 1.08);
    const save = saveManager.get();

    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x2f1568, 0x5c258d, 0x1d0e42, 0x3a1878, 1);
    bg.fillRect(0, 0, width, height);

    const topY = Math.max(32, 42 * uiScale);
    createCandyButton(
      this,
      Math.max(74, 92 * uiScale),
      topY,
      {
        width: Math.round(140 * uiScale),
        height: Math.round(46 * uiScale),
        fillColor: 0x7b2cbf,
        fontSize: `${Math.round(19 * uiScale)}px`,
        icon: '⬅',
        label: i18n.t('menu.back'),
        depth: 40,
      },
      () => this.scene.start('MenuScene'),
    );

    this.add
      .text(width / 2, topY, `⚙️ ${i18n.t('settings.title')}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round((isPortrait ? 28 : 38) * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#24104e',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(20);

    const panelW = Math.min(width * 0.92, 920 * uiScale);
    const leftX = width / 2 - panelW / 2 + 16;
    const rightX = width / 2 + panelW / 2 - 16;

    const rowGap = isPortrait ? Math.min(62, height * 0.082) : Math.min(68, height * 0.1);
    let y = Math.max(topY + 52, height * 0.16);
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Nunito, sans-serif',
      fontSize: `${Math.round((isPortrait ? 16 : 21) * uiScale)}px`,
      fontStyle: 'bold',
      color: '#ffffff',
    };

    // Row 1: Language selector
    this.add.text(leftX, y, `🌐 ${i18n.t('language.label')}`, labelStyle).setOrigin(0, 0.5).setDepth(20);
    const langBtnW = Math.round((isPortrait ? 124 : 165) * uiScale);
    createCandyButton(
      this,
      rightX - langBtnW * 1.58,
      y,
      {
        width: langBtnW,
        height: Math.round(44 * uiScale),
        fillColor: i18n.getLocale() === 'uk' ? 0x2f7df6 : 0x4c3778,
        fontSize: `${Math.round(16 * uiScale)}px`,
        label: i18n.t('language.uk'),
        depth: 25,
      },
      () => {
        i18n.setLocale('uk');
        saveManager.update((d) => {
          d.language = 'uk';
        });
      },
    );
    createCandyButton(
      this,
      rightX - langBtnW * 0.5,
      y,
      {
        width: langBtnW,
        height: Math.round(44 * uiScale),
        fillColor: i18n.getLocale() === 'en' ? 0x2f7df6 : 0x4c3778,
        fontSize: `${Math.round(16 * uiScale)}px`,
        label: i18n.t('language.en'),
        depth: 25,
      },
      () => {
        i18n.setLocale('en');
        saveManager.update((d) => {
          d.language = 'en';
        });
      },
    );

    // Row 2: Difficulty selector
    y += rowGap;
    this.add.text(leftX, y, `⭐ ${i18n.t('difficulty.title')}`, labelStyle).setOrigin(0, 0.5).setDepth(20);
    const diffBtnW = Math.round((isPortrait ? 86 : 155) * uiScale);
    DIFFICULTY_ORDER.forEach((diffId, idx) => {
      const cfg = DIFFICULTY_CONFIGS[diffId];
      const active = save.difficulty === diffId;
      const bx = rightX - (DIFFICULTY_ORDER.length - 1 - idx) * (diffBtnW + 8) - diffBtnW / 2;
      createCandyButton(
        this,
        bx,
        y,
        {
          width: diffBtnW,
          height: Math.round(44 * uiScale),
          fillColor: active ? 0xffb703 : 0x4c3778,
          fontSize: `${Math.round((isPortrait ? 12 : 15) * uiScale)}px`,
          label: i18n.t(cfg.nameKey),
          depth: 25,
        },
        () => {
          saveManager.update((d) => {
            d.difficulty = diffId;
          });
          this.scene.restart();
        },
      );
    });

    // Row 3: Music volume & toggle
    y += rowGap;
    const musicPct = Math.round(save.audio.musicVolume * 100);
    this.add
      .text(leftX, y, `🎵 ${i18n.t('settings.musicVolume')}: ${musicPct}%`, labelStyle)
      .setOrigin(0, 0.5)
      .setDepth(20);
    const stepW = Math.round(50 * uiScale);
    createCandyButton(
      this,
      rightX - stepW * 2.9,
      y,
      {
        width: stepW,
        height: Math.round(42 * uiScale),
        fillColor: 0x5c258d,
        fontSize: `${Math.round(22 * uiScale)}px`,
        label: '−',
        depth: 25,
      },
      () => {
        saveManager.update((d) => {
          d.audio.musicVolume = clamp(Math.round((d.audio.musicVolume - 0.1) * 10) / 10, 0, 1);
          d.audio.musicEnabled = d.audio.musicVolume > 0;
        });
        soundEngine.syncVolumes();
        this.scene.restart();
      },
    );
    createCandyButton(
      this,
      rightX - stepW * 1.8,
      y,
      {
        width: stepW,
        height: Math.round(42 * uiScale),
        fillColor: 0x5c258d,
        fontSize: `${Math.round(22 * uiScale)}px`,
        label: '+',
        depth: 25,
      },
      () => {
        saveManager.update((d) => {
          d.audio.musicVolume = clamp(Math.round((d.audio.musicVolume + 0.1) * 10) / 10, 0, 1);
          d.audio.musicEnabled = true;
        });
        soundEngine.syncVolumes();
        this.scene.restart();
      },
    );
    createCandyButton(
      this,
      rightX - stepW * 0.5,
      y,
      {
        width: Math.round(74 * uiScale),
        height: Math.round(42 * uiScale),
        fillColor: save.audio.musicEnabled ? 0x2ec4b6 : 0x5f5578,
        fontSize: `${Math.round(15 * uiScale)}px`,
        label: save.audio.musicEnabled ? i18n.t('settings.on') : i18n.t('settings.off'),
        depth: 25,
      },
      () => {
        saveManager.update((d) => {
          d.audio.musicEnabled = !d.audio.musicEnabled;
        });
        soundEngine.syncVolumes();
        this.scene.restart();
      },
    );

    // Row 4: Sound effects volume & toggle
    y += rowGap;
    const sfxPct = Math.round(save.audio.sfxVolume * 100);
    this.add
      .text(leftX, y, `✨ ${i18n.t('settings.sfxVolume')}: ${sfxPct}%`, labelStyle)
      .setOrigin(0, 0.5)
      .setDepth(20);
    createCandyButton(
      this,
      rightX - stepW * 2.9,
      y,
      {
        width: stepW,
        height: Math.round(42 * uiScale),
        fillColor: 0x5c258d,
        fontSize: `${Math.round(22 * uiScale)}px`,
        label: '−',
        depth: 25,
      },
      () => {
        saveManager.update((d) => {
          d.audio.sfxVolume = clamp(Math.round((d.audio.sfxVolume - 0.1) * 10) / 10, 0, 1);
          d.audio.sfxEnabled = d.audio.sfxVolume > 0;
        });
        soundEngine.syncVolumes();
        this.scene.restart();
      },
    );
    createCandyButton(
      this,
      rightX - stepW * 1.8,
      y,
      {
        width: stepW,
        height: Math.round(42 * uiScale),
        fillColor: 0x5c258d,
        fontSize: `${Math.round(22 * uiScale)}px`,
        label: '+',
        depth: 25,
      },
      () => {
        saveManager.update((d) => {
          d.audio.sfxVolume = clamp(Math.round((d.audio.sfxVolume + 0.1) * 10) / 10, 0, 1);
          d.audio.sfxEnabled = true;
        });
        soundEngine.syncVolumes();
        this.scene.restart();
      },
    );
    createCandyButton(
      this,
      rightX - stepW * 0.5,
      y,
      {
        width: Math.round(74 * uiScale),
        height: Math.round(42 * uiScale),
        fillColor: save.audio.sfxEnabled ? 0x2ec4b6 : 0x5f5578,
        fontSize: `${Math.round(15 * uiScale)}px`,
        label: save.audio.sfxEnabled ? i18n.t('settings.on') : i18n.t('settings.off'),
        depth: 25,
      },
      () => {
        saveManager.update((d) => {
          d.audio.sfxEnabled = !d.audio.sfxEnabled;
        });
        soundEngine.syncVolumes();
        this.scene.restart();
      },
    );

    // Row 5: Reduced Motion & Big Dedicated Buttons toggles
    y += rowGap;
    const toggleW = Math.round((isPortrait ? 166 : 360) * uiScale);
    createCandyButton(
      this,
      width / 2 - toggleW * 0.53,
      y,
      {
        width: toggleW,
        height: Math.round(46 * uiScale),
        fillColor: save.accessibility.reducedMotion ? 0x2ec4b6 : 0x4c3778,
        fontSize: `${Math.round((isPortrait ? 12 : 15) * uiScale)}px`,
        label: `${i18n.t('settings.reducedMotion')}: ${save.accessibility.reducedMotion ? i18n.t('settings.on') : i18n.t('settings.off')}`,
        depth: 25,
      },
      () => {
        saveManager.update((d) => {
          d.accessibility.reducedMotion = !d.accessibility.reducedMotion;
        });
        this.scene.restart();
      },
    );
    createCandyButton(
      this,
      width / 2 + toggleW * 0.53,
      y,
      {
        width: toggleW,
        height: Math.round(46 * uiScale),
        fillColor: save.accessibility.showDedicatedButtons ? 0x2ec4b6 : 0x4c3778,
        fontSize: `${Math.round((isPortrait ? 11 : 14) * uiScale)}px`,
        label: `${i18n.t('settings.dedicatedButtons')}: ${save.accessibility.showDedicatedButtons ? i18n.t('settings.on') : i18n.t('settings.off')}`,
        depth: 25,
      },
      () => {
        saveManager.update((d) => {
          d.accessibility.showDedicatedButtons = !d.accessibility.showDedicatedButtons;
        });
        this.scene.restart();
      },
    );

    // Row 6: Parent Local MP3 Music Picker ("Вибрати музику з пристрою")
    y += rowGap;
    const musicStatus = save.audio.customMusicName
      ? i18n.t('settings.customMusicActive', { name: save.audio.customMusicName })
      : i18n.t('settings.customMusicDefault');

    const pickBtnW = Math.round((isPortrait ? 210 : 320) * uiScale);
    createCandyButton(
      this,
      save.audio.customMusicName ? width / 2 - pickBtnW * 0.42 : width / 2,
      y,
      {
        width: pickBtnW,
        height: Math.round(48 * uiScale),
        fillColor: 0xff4fa3,
        fontSize: `${Math.round((isPortrait ? 14 : 17) * uiScale)}px`,
        icon: '🎧',
        label: i18n.t('settings.customMusic'),
        depth: 25,
      },
      () => this.openLocalMusicPicker(),
    );

    if (save.audio.customMusicName) {
      createCandyButton(
        this,
        width / 2 + pickBtnW * 0.55,
        y,
        {
          width: Math.round(190 * uiScale),
          height: Math.round(48 * uiScale),
          fillColor: 0x5c258d,
          fontSize: `${Math.round(14 * uiScale)}px`,
          label: i18n.t('settings.customMusicClear'),
          depth: 25,
        },
        () => {
          void soundEngine.clearCustomMusic().then(() => {
            if (this.scene.isActive()) this.scene.restart();
          });
        },
      );
    }

    this.add
      .text(width / 2, y + Math.round(33 * uiScale), musicStatus, {
        fontFamily: 'Nunito, sans-serif',
        fontSize: `${Math.round(14 * uiScale)}px`,
        color: '#e5d9ff',
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Row 7: Fullscreen & Adult-confirmed Reset Progress
    const bottomY = height - Math.max(40, 48 * uiScale);
    const botBtnW = Math.round((isPortrait ? 166 : 265) * uiScale);
    createCandyButton(
      this,
      width / 2 - botBtnW * 0.58,
      bottomY,
      {
        width: botBtnW,
        height: Math.round(48 * uiScale),
        fillColor: 0x4ea8de,
        fontSize: `${Math.round(17 * uiScale)}px`,
        icon: '⛶',
        label: i18n.t('settings.fullscreen'),
        depth: 25,
      },
      () => toggleFullscreen(),
    );

    createCandyButton(
      this,
      width / 2 + botBtnW * 0.58,
      bottomY,
      {
        width: botBtnW,
        height: Math.round(48 * uiScale),
        fillColor: 0xb83b72,
        fontSize: `${Math.round(17 * uiScale)}px`,
        icon: '🔄',
        label: i18n.t('settings.resetProgress'),
        depth: 25,
      },
      () => this.openParentResetGate(),
    );
  }

  private openLocalMusicPicker(): void {
    const input = document.getElementById('custom-music-input') as HTMLInputElement | null;
    if (!input) return;
    input.value = '';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const ok = await soundEngine.loadCustomMusicFile(file);
      if (!ok) {
        window.alert(i18n.t('settings.customMusicError'));
      }
      if (this.scene.isActive()) {
        this.scene.restart();
      }
    };
    input.click();
  }

  private openParentResetGate(): void {
    if (this.parentGateOverlay) return;
    const { width, height } = this.scale;
    const a = 4 + Math.floor(Math.random() * 5);
    const b = 3 + Math.floor(Math.random() * 6);
    const answer = a + b;
    const choices = [answer, answer + 2, answer - 1].sort(() => Math.random() - 0.5);

    const overlay = this.add.container(0, 0).setDepth(95);
    const dim = this.add
      .rectangle(width / 2, height / 2, width, height, 0x150830, 0.78)
      .setInteractive();
    const box = this.add.graphics();
    const bw = Math.min(440, width * 0.88);
    box.fillStyle(0x3a1878, 0.98);
    box.fillRoundedRect(width / 2 - bw / 2, height / 2 - 140, bw, 280, 24);
    box.lineStyle(4, 0xffd23f, 1);
    box.strokeRoundedRect(width / 2 - bw / 2, height / 2 - 140, bw, 280, 24);

    const title = this.add
      .text(width / 2, height / 2 - 96, `🔒 ${i18n.t('settings.parentGateTitle')}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffe875',
      })
      .setOrigin(0.5);

    const prompt = this.add
      .text(width / 2, height / 2 - 42, i18n.t('settings.parentGatePrompt', { a, b }), {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: bw - 36 },
      })
      .setOrigin(0.5);

    overlay.add([dim, box, title, prompt]);

    choices.forEach((val, idx) => {
      const btn = createCandyButton(
        this,
        width / 2 + (idx - 1) * 105,
        height / 2 + 24,
        {
          width: 86,
          height: 54,
          fillColor: 0xffb703,
          fontSize: '24px',
          label: String(val),
          depth: 96,
        },
        () => {
          if (val === answer) {
            saveManager.reset();
            this.closeParentGate();
            this.scene.restart();
          } else {
            this.closeParentGate();
          }
        },
      );
      overlay.add(btn.container);
    });

    const cancel = createCandyButton(
      this,
      width / 2,
      height / 2 + 96,
      {
        width: 180,
        height: 46,
        fillColor: 0x5c258d,
        fontSize: '19px',
        label: i18n.t('settings.parentGateCancel'),
        depth: 96,
      },
      () => this.closeParentGate(),
    );
    overlay.add(cancel.container);
    this.parentGateOverlay = overlay;
  }

  private closeParentGate(): void {
    this.parentGateOverlay?.destroy();
    this.parentGateOverlay = undefined;
  }
}
