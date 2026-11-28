/**
 * HTML sanitation and clipboard normalisation for RichTextEditor.
 *
 * Both helpers are deliberately dependency free: the sanitizer walks a parsed
 * template and keeps only allow-listed elements and attributes, while the paste
 * normaliser reduces Word/Google Docs markup to semantic structure before the
 * same allow-list is applied.
 */

import { isImageAlign, isImageSize, isSafeImageSrc } from './image';

/** Attributes per tag kept by the sanitizer. */
export type RichTextEditorAttributes = Record<string, string[]>;

/** Tags kept by the sanitizer unless the caller supplies its own allow-list. */
export const DEFAULT_ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'h1',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'a',
  'span',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td'
];

/** Attributes kept by the sanitizer unless the caller supplies its own allow-list. */
export const DEFAULT_ALLOWED_ATTRIBUTES: RichTextEditorAttributes = {
  p: ['style'],
  h1: ['style'],
  h2: ['style'],
  h3: ['style'],
  li: ['style', 'data-checked'],
  ul: ['data-task-list'],
  span: ['style'],
  a: ['href', 'title', 'target'],
  img: ['src', 'alt', 'data-align', 'data-size'],
  th: ['colspan', 'rowspan', 'style'],
  td: ['colspan', 'rowspan', 'style']
};

const DROP_WITH_CONTENT = new Set([
  'script',
  'style',
  'template',
  'noscript',
  'iframe',
  'object',
  'embed',
  'textarea',
  'title'
]);

const URL_ATTRIBUTES = new Set(['href', 'src', 'action', 'formaction', 'xlink:href']);
const HAS_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const SAFE_LINK_SCHEME = /^(?:https?|mailto):/i;
const TASK_CHECKBOX_ATTRIBUTES = new Set([
  'data-task-checkbox',
  'contenteditable',
  'role',
  'aria-checked'
]);

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Visible text of an HTML string, used for the placeholder and the count. */
export const plainText = (html: string): string =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();

/** Escapes plain text for an HTML string. */
export const escapeText = escapeHtml;

/** True when the HTML has visible text or an image, so an image-only note is not "empty". */
export const hasContent = (html: string): boolean => plainText(html).length > 0 || /<img\b/i.test(html);

const parseHtml = (html: string): HTMLTemplateElement | null => {
  if (typeof DOMParser === 'undefined') return null;
  const doc = new DOMParser().parseFromString(`<template>${html}</template>`, 'text/html');
  return doc.querySelector('template');
};

const isSafeLinkUrl = (value: string): boolean => {
  const compact = value.replace(/[\u0000-\u0020]/g, '');
  if (!HAS_SCHEME.test(compact)) return true;
  return SAFE_LINK_SCHEME.test(compact);
};

const textAlignOf = (style: string | null): string | null => {
  if (!style) return null;
  const match = /(?:^|;)\s*text-align\s*:\s*([a-z-]+)/i.exec(style);
  const value = match?.[1]?.toLowerCase();
  if (!value) return null;
  return ['left', 'center', 'right', 'justify', 'start', 'end'].includes(value) ? value : null;
};

const isInsideTaskList = (element: Element): boolean =>
  Boolean(element.parentElement?.closest('ul[data-task-list]'));

const isTaskCheckbox = (element: Element): boolean =>
  element.tagName.toLowerCase() === 'span' &&
  element.hasAttribute('data-task-checkbox') &&
  isInsideTaskList(element);

const keepTaskAttribute = (
  element: Element,
  name: string,
  value: string
): boolean => {
  if (isTaskCheckbox(element)) {
    if (!TASK_CHECKBOX_ATTRIBUTES.has(name)) return false;
    if (name === 'contenteditable') return value === 'false';
    if (name === 'role') return value === 'checkbox';
    if (name === 'aria-checked') return value === 'true' || value === 'false';
    return name === 'data-task-checkbox';
  }

  const tag = element.tagName.toLowerCase();
  if (tag === 'ul' && name === 'data-task-list') return true;
  if (tag === 'li' && name === 'data-checked' && isInsideTaskList(element)) {
    return value === 'true' || value === 'false';
  }
  return false;
};

const sanitizeElement = (
  root: Element | DocumentFragment,
  allowedTags: Set<string>,
  allowedAttributes: RichTextEditorAttributes
): void => {
  for (const element of Array.from(root.children)) {
    const tag = element.tagName.toLowerCase();

    // Elements whose content is code or metadata disappear with their text.
    if (DROP_WITH_CONTENT.has(tag)) {
      element.remove();
      continue;
    }

    if (!allowedTags.has(tag)) {
      sanitizeElement(element, allowedTags, allowedAttributes);
      const fragment = element.ownerDocument.createDocumentFragment();
      while (element.firstChild) fragment.appendChild(element.firstChild);
      element.replaceWith(fragment);
      continue;
    }

    const allowed = new Set((allowedAttributes[tag] ?? []).map((name) => name.toLowerCase()));
    const allowsTarget = allowed.has('target');
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value;

      if (name === 'style') {
        if (!allowed.has('style')) {
          element.removeAttribute(attribute.name);
          continue;
        }
        const align = textAlignOf(value);
        if (align) element.setAttribute('style', `text-align: ${align}`);
        else element.removeAttribute(attribute.name);
        continue;
      }

      if (name.startsWith('on')) {
        element.removeAttribute(attribute.name);
        continue;
      }

      if (URL_ATTRIBUTES.has(name)) {
        const safe = name === 'src' ? isSafeImageSrc(value) : isSafeLinkUrl(value);
        if (!safe) {
          element.removeAttribute(attribute.name);
          continue;
        }
      }

      // The data attributes are the whole presentation contract for images, so
      // only the documented values survive even when a caller widens the allow-list.
      if (tag === 'img' && name === 'data-size' && !isImageSize(value)) {
        element.removeAttribute(attribute.name);
        continue;
      }
      if (tag === 'img' && name === 'data-align' && !isImageAlign(value)) {
        element.removeAttribute(attribute.name);
        continue;
      }

      if (!allowed.has(name) && !keepTaskAttribute(element, name, value)) {
        element.removeAttribute(attribute.name);
        continue;
      }

      if (name === 'colspan' || name === 'rowspan') {
        const span = Number(value);
        if (!Number.isInteger(span) || span < 1) {
          element.removeAttribute(attribute.name);
        } else {
          element.setAttribute(attribute.name, String(span));
        }
        continue;
      }

      if (
        (name === 'data-checked' || name === 'aria-checked') &&
        !['true', 'false'].includes(value)
      ) {
        element.removeAttribute(attribute.name);
      } else if (name === 'contenteditable' && value !== 'false') {
        element.removeAttribute(attribute.name);
      } else if (name === 'role' && value !== 'checkbox') {
        element.removeAttribute(attribute.name);
      }
    }

    if (tag === 'a' && element.hasAttribute('href') && (allowsTarget || element.hasAttribute('target'))) {
      if (!element.hasAttribute('target')) element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    }

    sanitizeElement(element, allowedTags, allowedAttributes);
  }
};

/**
 * Sanitizes HTML against an allow-list without executing scripts.
 * On the server (no DOMParser) it returns the text content escaped.
 */
export function sanitizeHtml(
  html: string,
  options: { allowedTags?: string[]; allowedAttributes?: RichTextEditorAttributes } = {}
): string {
  if (typeof DOMParser === 'undefined') {
    return escapeHtml(html.replace(/<[^>]*>/g, ''));
  }

  const template = parseHtml(html);
  if (!template) return escapeHtml(html);

  const allowedTags = new Set(
    (options.allowedTags ?? DEFAULT_ALLOWED_TAGS).map((tag) => tag.toLowerCase())
  );
  const allowedAttributes = options.allowedAttributes ?? DEFAULT_ALLOWED_ATTRIBUTES;
  sanitizeElement(template.content, allowedTags, allowedAttributes);
  return template.innerHTML;
}

/* -------------------------------------------------------------------------- */
/* Clipboard normalisation                                                     */
/* -------------------------------------------------------------------------- */

const PASTE_BLOCK_TAGS = new Set([
  'div',
  'section',
  'article',
  'header',
  'footer',
  'aside',
  'main',
  'nav',
  'address',
  'fieldset',
  'figure'
]);

const PASTE_DROP_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'textarea',
  'button',
  'select',
  'option',
  'audio',
  'video',
  'source',
  'template',
  'title',
  'img'
]);

const PASTE_KEEP_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'a',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td'
]);

const PASTE_TAG_MAP: Record<string, string> = {
  b: 'strong',
  i: 'em',
  strike: 's',
  h4: 'h3',
  h5: 'h3',
  h6: 'h3'
};

const wantsInline = (style: string): { bold: boolean; italic: boolean; underline: boolean; strike: boolean } => {
  const lower = style.toLowerCase();
  return {
    bold: /font-weight\s*:\s*(bold|[6-9]00)/.test(lower),
    italic: /font-style\s*:\s*italic/.test(lower),
    underline: /text-decoration[^:]*:\s*[^;]*underline/.test(lower),
    strike: /text-decoration[^:]*:\s*[^;]*line-through/.test(lower)
  };
};

const wrapInline = (node: Node, style: string): Node => {
  const inline = wantsInline(style);
  let wrapped = node;
  if (inline.bold) {
    const strong = document.createElement('strong');
    strong.appendChild(wrapped);
    wrapped = strong;
  }
  if (inline.italic) {
    const em = document.createElement('em');
    em.appendChild(wrapped);
    wrapped = em;
  }
  if (inline.underline) {
    const u = document.createElement('u');
    u.appendChild(wrapped);
    wrapped = u;
  }
  if (inline.strike) {
    const s = document.createElement('s');
    s.appendChild(wrapped);
    wrapped = s;
  }
  return wrapped;
};

const cleanPasteNode = (node: Node): Node | null => {
  if (node.nodeType === 3) return document.createTextNode(node.nodeValue ?? '');
  if (node.nodeType !== 1) return null;

  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  if (PASTE_DROP_TAGS.has(tag)) return null;

  const targetTag = PASTE_BLOCK_TAGS.has(tag) ? 'p' : (PASTE_TAG_MAP[tag] ?? tag);

  if (!PASTE_KEEP_TAGS.has(targetTag)) {
    const fragment = document.createDocumentFragment();
    for (const child of Array.from(element.childNodes)) {
      const cleaned = cleanPasteNode(child);
      if (cleaned) fragment.appendChild(cleaned);
    }
    return wrapInline(fragment, element.getAttribute('style') ?? '');
  }

  if (tag === 'a') {
    const href = element.getAttribute('href') ?? '';
    if (!href || !isSafeLinkUrl(href)) {
      const fragment = document.createDocumentFragment();
      for (const child of Array.from(element.childNodes)) {
        const cleaned = cleanPasteNode(child);
        if (cleaned) fragment.appendChild(cleaned);
      }
      return fragment;
    }
    const link = document.createElement('a');
    link.setAttribute('href', href);
    if (element.getAttribute('title')) link.setAttribute('title', element.getAttribute('title') as string);
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
    for (const child of Array.from(element.childNodes)) {
      const cleaned = cleanPasteNode(child);
      if (cleaned) link.appendChild(cleaned);
    }
    return link;
  }

  const output = document.createElement(targetTag);
  const align = textAlignOf(element.getAttribute('style'));
  if (align && ['p', 'h1', 'h2', 'h3', 'li'].includes(targetTag)) {
    output.setAttribute('style', `text-align: ${align}`);
  }
  if (targetTag === 'th' || targetTag === 'td') {
    for (const name of ['colspan', 'rowspan']) {
      const value = Number(element.getAttribute(name));
      if (Number.isInteger(value) && value >= 1) output.setAttribute(name, String(value));
    }
  }
  for (const child of Array.from(element.childNodes)) {
    const cleaned = cleanPasteNode(child);
    if (cleaned) output.appendChild(cleaned);
  }
  return output;
};

/**
 * Reduces HTML from Word, Google Docs and web pages to semantic structure.
 * Origin styles, classes and inline spans are removed; bold/italic/underline/
 * strike expressed through styles are converted to the matching tags.
 */
export function normalizePasteHtml(html: string): string {
  if (!html || typeof document === 'undefined') return '';
  const template = document.createElement('template');
  template.innerHTML = html;

  const fragment = document.createDocumentFragment();
  for (const child of Array.from(template.content.childNodes)) {
    const cleaned = cleanPasteNode(child);
    if (cleaned) fragment.appendChild(cleaned);
  }

  const holder = document.createElement('div');
  holder.appendChild(fragment);
  return holder.innerHTML;
}

/** Plain-text clipboard content becomes one paragraph per line. */
export function plainTextToHtml(text: string): string {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  return lines
    .map((line) => (line.trim() === '' ? '<p><br></p>' : `<p>${escapeHtml(line)}</p>`))
    .join('');
}
