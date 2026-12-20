import Phaser from 'phaser';
import { HERO_CONFIGS, HERO_ORDER } from '../config/characters';
import { ACCESSORIES } from '../config/rewards';
import { HeroineRig } from '../characters/HeroineRig';
import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';
import { soundEngine } from '../audio/soundEngine';
import { createCandyButton } from '../ui/UiFactory';
import { clamp } from '../utils/math';

export class CharacterSelectScene extends Phaser.Scene {
  private rigs: HeroineRig[] = [];
  private unsubLang?: () => void;
  private resizeHandler?: () => void;

  constructor() {
    super('CharacterSelectScene');
  }

  public create(): void {
    this.rigs = [];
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
    const uiScale = clamp(Math.min(width / 1220, height / 700), 0.5, 1.12);

    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x3a1878, 0x6226b5, 0x261252, 0x4b1d96, 1);
    bg.fillRect(0, 0, width, height);

    // Header
    const topY = Math.max(34, 44 * uiScale);
    createCandyButton(
      this,
      Math.max(76, 95 * uiScale),
      topY,
      {
        width: Math.round(145 * uiScale),
        height: Math.round(48 * uiScale),
        fillColor: 0x7b2cbf,
        fontSize: `${Math.round(20 * uiScale)}px`,
        icon: '⬅',
        label: i18n.t('menu.back'),
        depth: 40,
      },
      () => this.scene.start('MenuScene'),
    );

    this.add
      .text(width / 2, topY, `👑 ${i18n.t('menu.chooseHero')}`, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: `${Math.round((isPortrait ? 30 : 40) * uiScale)}px`,
        fontStyle: 'bold',
        color: '#ffe875',
        stroke: '#2e0f63',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(20);

    const save = saveManager.get();

    // 3 Large Animated Heroine Cards
    const cardW = isPortrait ? Math.min(width * 0.88, 340) : Math.min(340 * uiScale, width * 0.29);
    const cardH = isPortrait ? Math.min(148, height * 0.19) : Math.min(410 * uiScale, height * 0.58);

    HERO_ORDER.forEach((heroId, idx) => {
      const cfg = HERO_CONFIGS[heroId];
      const isSelected = save.selectedHero === heroId;

      const cx = isPortrait
        ? width / 2
        : width / 2 + (idx - 1) * (cardW + 26 * uiScale);
      const cy = isPortrait
        ? height * (0.21 + idx * 0.215)
        : height * 0.48;

      const card = this.add.container(cx, cy).setDepth(15);
      const panel = this.add.graphics();
      panel.fillStyle(cfg.palette.primary, isSelected ? 0.95 : 0.72);
      panel.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 24);
      panel.lineStyle(isSelected ? 6 : 3, isSelected ? 0xffd23f : 0xffffff, 0.95);
      panel.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 24);
      card.add(panel);

      if (isPortrait) {
        // Portrait horizontal card: Portrait image on left, live animated rig + info on right
        const imgSize = Math.min(cardH - 22, 114);
        if (this.textures.exists(cfg.portraitKey)) {
          const portrait = this.add
            .image(-cardW / 2 + imgSize / 2 + 14, 0, cfg.portraitKey)
            .setDisplaySize(imgSize, imgSize);
          card.add(portrait);
        }

        const nameTxt = this.add
          .text(-cardW / 2 + imgSize + 28, -cardH * 0.28, i18n.t(cfg.nameKey), {
            fontFamily: 'Fredoka, Nunito, sans-serif',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#fff8c9',
            stroke: '#2b1054',
            strokeThickness: 5,
          })
          .setOrigin(0, 0.5);

        const weaponTxt = this.add
          .text(-cardW / 2 + imgSize + 28, 2, `✨ ${i18n.t(cfg.weaponNameKey)}`, {
            fontFamily: 'Nunito, sans-serif',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
          })
          .setOrigin(0, 0.5);

        const abilityTxt = this.add
          .text(-cardW / 2 + imgSize + 28, 28, `⭐ ${i18n.t(cfg.abilityNameKey)}`, {
            fontFamily: 'Nunito, sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffe875',
          })
          .setOrigin(0, 0.5);

        card.add([nameTxt, weaponTxt, abilityTxt]);
      } else {
        // Landscape vertical showcase card: Generated portrait medallion + live animated heroine rig + weapon & ability
        const portraitSize = Math.round(145 * uiScale);
        if (this.textures.exists(cfg.portraitKey)) {
          const portrait = this.add
            .image(0, -cardH * 0.26, cfg.portraitKey)
            .setDisplaySize(portraitSize, portraitSize);
          const frame = this.add.graphics();
          frame.lineStyle(4, 0xffe875, 1);
          frame.strokeRect(
            -portraitSize / 2,
            -cardH * 0.26 - portraitSize / 2,
            portraitSize,
            portraitSize,
          );
          card.add([portrait, frame]);
        }

        const rig = new HeroineRig(
          this,
          cx + cardW * 0.28,
          cy + cardH * 0.16,
          heroId,
          isSelected ? save.selectedAccessory : 'none',
          0.84 * uiScale,
        );
        rig.setDepth(22);
        rig.setAnimState(isSelected ? 'celebrate' : 'idle');
        this.rigs.push(rig);

        const nameTxt = this.add
          .text(-cardW * 0.42, cardH * 0.02, i18n.t(cfg.nameKey), {
            fontFamily: 'Fredoka, Nunito, sans-serif',
            fontSize: `${Math.round(30 * uiScale)}px`,
            fontStyle: 'bold',
            color: '#fff8c9',
            stroke: '#2b1054',
            strokeThickness: 5,
          })
          .setOrigin(0, 0.5);

        const weaponTxt = this.add
          .text(-cardW * 0.42, cardH * 0.16, `⚔️ ${i18n.t(cfg.weaponNameKey)}`, {
            fontFamily: 'Nunito, sans-serif',
            fontSize: `${Math.round(18 * uiScale)}px`,
            fontStyle: 'bold',
            color: '#ffffff',
          })
          .setOrigin(0, 0.5);

        const abilityTxt = this.add
          .text(-cardW * 0.42, cardH * 0.27, `⭐ ${i18n.t(cfg.abilityNameKey)}`, {
            fontFamily: 'Nunito, sans-serif',
            fontSize: `${Math.round(18 * uiScale)}px`,
            fontStyle: 'bold',
            color: '#ffe875',
          })
          .setOrigin(0, 0.5);

        const badge = this.add
          .text(
            0,
            cardH * 0.41,
            isSelected ? `✓ ${i18n.t('heroes.selected')}` : `▶ ${i18n.t('menu.play')}`,
            {
              fontFamily: 'Fredoka, Nunito, sans-serif',
              fontSize: `${Math.round(20 * uiScale)}px`,
              fontStyle: 'bold',
              color: isSelected ? '#ffe875' : '#ffffff',
              stroke: '#2b1054',
              strokeThickness: 4,
            },
          )
          .setOrigin(0.5);

        card.add([nameTxt, weaponTxt, abilityTxt, badge]);
      }

      const zone = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        void soundEngine.unlock();
        saveManager.update((d) => {
          d.selectedHero = heroId;
        });
        soundEngine.playHeroSelect(heroId);
        this.scene.restart();
      });
      card.add(zone);
    });

    // Bottom Accessory Picker + Play button
    const accY = isPortrait ? height * 0.81 : height * 0.83;
    const unlockedAcc = ACCESSORIES.filter((a) => save.unlockedAccessories.includes(a.id));
    if (unlockedAcc.length > 1) {
      const btnW = Math.min(138 * uiScale, (width - 40) / unlockedAcc.length - 8);
      const startX = width / 2 - ((unlockedAcc.length - 1) * (btnW + 8)) / 2;
      unlockedAcc.forEach((acc, i) => {
        const chosen = save.selectedAccessory === acc.id;
        createCandyButton(
          this,
          startX + i * (btnW + 8),
          accY,
          {
            width: btnW,
            height: Math.round(42 * uiScale),
            fillColor: chosen ? 0xffb703 : 0x5c258d,
            fontSize: `${Math.round(14 * uiScale)}px`,
            label: i18n.t(acc.nameKey),
            depth: 30,
          },
          () => {
            saveManager.update((d) => {
              d.selectedAccessory = acc.id;
            });
            this.scene.restart();
          },
        );
      });
    }

    createCandyButton(
      this,
      width / 2,
      height - Math.max(42, 48 * uiScale),
      {
        width: Math.round(240 * uiScale),
        height: Math.round(60 * uiScale),
        fillColor: 0xffb703,
        fontSize: `${Math.round(26 * uiScale)}px`,
        icon: '▶',
        label: i18n.t('menu.play'),
        depth: 35,
      },
      () => {
        const levelId = saveManager.get().highestUnlockedLevel;
        this.scene.start('GameScene', { levelId, isEndless: false });
      },
    );
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    const reduced = saveManager.get().accessibility.reducedMotion;
    for (const rig of this.rigs) {
      rig.updateAnimation(dtSec, reduced);
    }
  }
}
