/** Texts without i18n: every screen reads its English texts directly. */
export function useTexts<T extends { en: unknown }>(texts: T): T['en'] {
  return texts.en;
}
