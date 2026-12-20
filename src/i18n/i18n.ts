import enData from './en.json';
import ukData from './uk.json';
import type { LocaleCode } from '../types';

export type TranslationDict = typeof ukData;

const STORAGE_KEY = 'golden-heroes:language';

const DICTIONARIES: Record<LocaleCode, TranslationDict> = {
  uk: ukData,
  en: enData,
};

type LanguageListener = (locale: LocaleCode) => void;

function resolvePath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

class LocalizationManager {
  private locale: LocaleCode = 'uk';
  private listeners = new Set<LanguageListener>();

  constructor() {
    this.locale = this.loadSavedLocale();
    this.syncDocumentMetadata();
  }

  private loadSavedLocale(): LocaleCode {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'uk' || saved === 'en') {
        return saved;
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
    // Ukrainian is always the primary default language regardless of browser language.
    return 'uk';
  }

  public getLocale(): LocaleCode {
    return this.locale;
  }

  public setLocale(locale: LocaleCode): void {
    if (locale !== 'uk' && locale !== 'en') return;
    if (this.locale === locale) return;
    this.locale = locale;
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Ignore storage failures
    }
    this.syncDocumentMetadata();
    for (const listener of this.listeners) {
      listener(locale);
    }
  }

  public toggleLocale(): LocaleCode {
    const next: LocaleCode = this.locale === 'uk' ? 'en' : 'uk';
    this.setLocale(next);
    return next;
  }

  public subscribe(listener: LanguageListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public t(key: string, params?: Record<string, string | number>): string {
    const value = resolvePath(DICTIONARIES[this.locale], key);
    let text = typeof value === 'string' ? value : key;
    if (params) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        text = text.replaceAll(`{${paramKey}}`, String(paramValue));
      }
    }
    return text;
  }

  public getArray(key: string): string[] {
    const value = resolvePath(DICTIONARIES[this.locale], key);
    return Array.isArray(value) ? value.map(String) : [];
  }

  public getRandomPraise(): string {
    const list = this.getArray('rewards.praise');
    if (list.length === 0) return '!';
    return list[Math.floor(Math.random() * list.length)];
  }

  private syncDocumentMetadata(): void {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = this.locale;
    document.title = this.t('meta.title');
    const container = document.getElementById('game-container');
    if (container) {
      container.setAttribute('aria-label', this.t('meta.title'));
    }
  }
}

export const i18n = new LocalizationManager();

export function flattenTranslationKeys(
  obj: Record<string, unknown>,
  prefix = '',
): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flattenTranslationKeys(value as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

export function getTranslationDictionaries(): Record<LocaleCode, TranslationDict> {
  return DICTIONARIES;
}
