import type { MessageKey } from '../messages';
import { es } from './es';
import { fr } from './fr';
import { ptAO } from './pt-AO';

export { es, fr, ptAO };

/** Complete message packs by language tag. English is the registry itself (no pack needed). */
export const messagePacks = {
  'pt-AO': ptAO,
  fr,
  es
} as const satisfies Record<string, Record<MessageKey, string>>;

export type PackLocale = keyof typeof messagePacks;

/**
 * The pack for a language tag, or `undefined` for English and unknown tags (the registry applies).
 * Matching is case-insensitive and falls back to the base language: `fr-CA` → `fr`, `pt` → `pt-AO`.
 */
export function messagesForLocale(locale: string | undefined): Record<MessageKey, string> | undefined {
  if (!locale) return undefined;
  const tag = locale.toLowerCase();
  for (const key of Object.keys(messagePacks) as PackLocale[]) {
    if (key.toLowerCase() === tag) return messagePacks[key];
  }
  const base = tag.split('-')[0];
  for (const key of Object.keys(messagePacks) as PackLocale[]) {
    if (key.toLowerCase().split('-')[0] === base) return messagePacks[key];
  }
  return undefined;
}
