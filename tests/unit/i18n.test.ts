import { describe, expect, it } from 'vitest';
import uk from '../../src/i18n/uk.json';
import en from '../../src/i18n/en.json';
import { flattenTranslationKeys } from '../../src/i18n/i18n';

describe('Localization completeness and strict Ukrainian/English policy', () => {
  it('has identical translation key sets in Ukrainian and English', () => {
    const ukKeys = flattenTranslationKeys(uk as unknown as Record<string, unknown>);
    const enKeys = flattenTranslationKeys(en as unknown as Record<string, unknown>);
    expect(ukKeys).toEqual(enKeys);
    expect(ukKeys.length).toBeGreaterThan(80);
  });

  it('contains zero Russian-specific characters or prohibited negative messages', () => {
    const ukSerialized = JSON.stringify(uk);
    const enSerialized = JSON.stringify(en);

    // Strictly forbid Russian-only Cyrillic characters (ы, э, ъ, ё)
    expect(ukSerialized).not.toMatch(/[ыэъёЫЭЪЁ]/);
    expect(enSerialized).not.toMatch(/[ыэъёЫЭЪЁ]/);

    // Ensure Ukrainian alphabet characters appear naturally
    expect(ukSerialized).toMatch(/[Іі]/);
    expect(ukSerialized).toMatch(/[Її]/);
    expect(ukSerialized).toMatch(/[Єє]/);

    // Never display punishing failure phrasing to a 4-year-old child
    expect(enSerialized.toLowerCase()).not.toContain('game over');
    expect(enSerialized.toLowerCase()).not.toContain('you failed');
    expect(enSerialized.toLowerCase()).not.toContain('you lost');
  });
});
