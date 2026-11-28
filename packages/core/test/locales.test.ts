import { describe, expect, it } from 'vitest';
import { defaultMessages, messagePacks, messagesForLocale, type MessageKey } from '../src';

const placeholders = (text: string) => [...text.matchAll(/\{([a-zA-Z]+)\}/g)].map((m) => m[1]).sort();

describe('message packs (T3.7)', () => {
  for (const [locale, pack] of Object.entries(messagePacks)) {
    describe(locale, () => {
      it('has exactly the registry keys', () => {
        expect(Object.keys(pack).sort()).toEqual(Object.keys(defaultMessages).sort());
      });

      it('keeps every placeholder of the English text', () => {
        const broken: string[] = [];
        for (const key of Object.keys(defaultMessages) as MessageKey[]) {
          if (placeholders(pack[key]).join() !== placeholders(defaultMessages[key]).join()) broken.push(key);
        }
        expect(broken).toEqual([]);
      });

      it('has no empty text', () => {
        for (const [key, value] of Object.entries(pack)) expect(value.trim().length, key).toBeGreaterThan(0);
      });
    });
  }

  it('resolves tags case-insensitively with base-language fallback', () => {
    expect(messagesForLocale('pt-AO')).toBe(messagePacks['pt-AO']);
    expect(messagesForLocale('pt-ao')).toBe(messagePacks['pt-AO']);
    expect(messagesForLocale('pt')).toBe(messagePacks['pt-AO']);
    expect(messagesForLocale('fr-CA')).toBe(messagePacks.fr);
    expect(messagesForLocale('es-MX')).toBe(messagePacks.es);
  });

  it('returns undefined for English and unknown tags so the registry applies', () => {
    expect(messagesForLocale('en')).toBeUndefined();
    expect(messagesForLocale('de')).toBeUndefined();
    expect(messagesForLocale(undefined)).toBeUndefined();
  });
});
