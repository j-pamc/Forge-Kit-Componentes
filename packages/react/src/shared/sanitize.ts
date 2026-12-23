/**
 * The one URL rule of the library.
 *
 * Rendered content (Text, RichTextEditor) accepts http(s), mailto and relative URLs. Links the app
 * passes as a prop (`Link`, `Nav` items, cards) also accept `tel:` and `sms:`.
 * Control characters and whitespace are removed before looking for a scheme so
 * `java\nscript:` cannot slip through.
 */

const HAS_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const CONTENT_SCHEME = /^(?:https?|mailto):/i;
const COMPONENT_SCHEME = /^(?:https?|mailto|tel|sms):/i;

function isAllowedUrl(value: string, schemes: RegExp): boolean {
  // Whitespace, C0 controls and a BOM are removed before the scheme check so
  // `java\nscript:` and `\uFEFFjavascript:` cannot pass as relative URLs.
  const compact = value.replace(/[\s\u0000-\u001f\u007f\ufeff]/g, '');
  if (!compact) return false;
  if (!HAS_SCHEME.test(compact)) return true;
  return schemes.test(compact);
}

/** True when a URL found in content is http(s), mailto or relative. */
export function isSafeLinkUrl(value: string): boolean {
  return isAllowedUrl(value, CONTENT_SCHEME);
}

/** True for a safe URL that names its scheme, the only kind a person can type in the link dialog. */
export function isAbsoluteLinkUrl(value: string): boolean {
  return HAS_SCHEME.test(value.trim()) && isSafeLinkUrl(value);
}

/**
 * Returns the URL when it is safe, otherwise `undefined` so the caller can drop the href.
 * Use this for consumer-supplied URLs (`Link.href`, `Image` logo link).
 */
export function safeHref(value: string): string | undefined {
  return isAllowedUrl(value, COMPONENT_SCHEME) ? value : undefined;
}

/**
 * `safeHref` for an optional prop: an absent or empty href stays as it is, and a dropped one is
 * reported in development.
 */
export function componentHref(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return value;
  const safe = safeHref(String(value)) === undefined ? undefined : value;
  if (safe === undefined && process.env.NODE_ENV !== 'production') {
    console.error(`[ForgeKC] dropped an unsafe href: ${value}`);
  }
  return safe;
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
