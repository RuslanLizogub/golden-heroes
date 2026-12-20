import { i18n } from '../i18n/i18n';
import { saveManager } from '../storage/saveManager';

class VoiceSystem {
  private lastSpokenAt = 0;

  public speakPraise(customText?: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!saveManager.get().audio.voiceEnabled || !saveManager.get().audio.sfxEnabled) return;

    const now = Date.now();
    if (now - this.lastSpokenAt < 3500) return;
    this.lastSpokenAt = now;

    try {
      const text = customText ?? i18n.getRandomPraise();
      const locale = i18n.getLocale();
      const targetLang = locale === 'uk' ? 'uk' : 'en';

      const voices = window.speechSynthesis.getVoices();
      const matchingVoice = voices.find((v) => v.lang.toLowerCase().startsWith(targetLang));
      // Only speak when a voice matching Ukrainian or English exists so Russian voices are never used.
      if (!matchingVoice && locale === 'uk') {
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale === 'uk' ? 'uk-UA' : 'en-US';
      if (matchingVoice) utterance.voice = matchingVoice;
      utterance.pitch = 1.25;
      utterance.rate = 1.02;
      utterance.volume = Math.min(0.85, saveManager.get().audio.sfxVolume);

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech synthesis is strictly optional
    }
  }
}

export const voiceSystem = new VoiceSystem();
