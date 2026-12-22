/**
 * Link sanitation shared by the Text HTML and Markdown renderers.
 *
 * The allow-list is deliberately small: http(s), mailto and relative URLs.
 * Control characters and whitespace are removed before looking for a scheme so
 * `java\nscript:` cannot slip through.
 */

const HAS_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const SAFE_LINK_SCHEME = /^(?:https?|mailto):/i;

/** True when a URL is http(s), mailto or relative. */
export function isSafeLinkUrl(value: string): boolean {
  // Whitespace, C0 controls and a BOM are removed before the scheme check so
  // `java\nscript:` and `\uFEFFjavascript:` cannot pass as relative URLs.
  const compact = value.replace(/[\s\u0000-\u001f\u007f\ufeff]/g, '');
  if (!compact) return false;
  if (!HAS_SCHEME.test(compact)) return true;
  return SAFE_LINK_SCHEME.test(compact);
}

/**
 * Returns the URL when it is safe, otherwise `undefined` so the caller can drop the href.
 * Use this for consumer-supplied URLs (`Link.href`, `Image` logo link).
 */
export function safeHref(value: string): string | undefined {
  return isSafeLinkUrl(value) ? value : undefined;
}

export interface SafeLinkAttributes {
  href: string;
  target?: string;
  rel?: string;
  title?: string;
}

/**
 * Builds anchor attributes for a safe URL, or null when the URL must be
 * dropped. Only `_blank` is accepted as a target and it always gets the
 * secured rel pair.
 */
export function safeLinkAttributes(
  href: string,
  target?: string | null,
  title?: string | null
): SafeLinkAttributes | null {
  if (!isSafeLinkUrl(href)) return null;

  const attributes: SafeLinkAttributes = { href };
  if (title) attributes.title = title;
  if (target === '_blank') {
    attributes.target = '_blank';
    attributes.rel = 'noopener noreferrer';
  }
  return attributes;
}
