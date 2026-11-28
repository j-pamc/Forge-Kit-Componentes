/**
 * Source-mode HTML formatting for RichTextEditor.
 *
 * The textarea shows sanitized HTML with block structure indented, but inline
 * content (a paragraph, a table cell) stays on one line. That keeps the source
 * readable without inserting whitespace that would change the document when it
 * is loaded back.
 */

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr'
]);

const BLOCK_TAGS = new Set([
  'p',
  'div',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'aside',
  'nav',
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
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'figure',
  'figcaption',
  'hr'
]);

const CONTAINER_TAGS = new Set([
  'ul',
  'ol',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'blockquote',
  'div',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'aside',
  'nav',
  'figure'
]);

const INDENT = '  ';

const tagOf = (node: Element): string => node.tagName.toLowerCase();

const isBlockChild = (element: Element): boolean =>
  Array.from(element.children).some((child) => BLOCK_TAGS.has(tagOf(child)));

const openTag = (element: Element): string => {
  const html = element.outerHTML;
  const end = html.indexOf('>');
  return end === -1 ? html : html.slice(0, end + 1);
};

const inlineElement = (element: Element): string =>
  `${openTag(element)}${element.innerHTML}</${tagOf(element)}>`;

const formatNode = (node: Node, depth: number): string[] => {
  const indent = INDENT.repeat(depth);

  if (node.nodeType === 3) {
    const text = (node.nodeValue ?? '').replace(/\s+/g, ' ').trim();
    return text ? [`${indent}${text}`] : [];
  }

  if (node.nodeType !== 1) return [];

  const element = node as Element;
  const tag = tagOf(element);

  if (VOID_TAGS.has(tag)) return [`${indent}${openTag(element)}`];
  // Preformatted content owns its whitespace: never re-indent inside it.
  if (tag === 'pre') return [`${indent}${inlineElement(element)}`];
  if (!isBlockChild(element)) return [`${indent}${inlineElement(element)}`];

  const lines = [`${indent}${openTag(element)}`];
  for (const child of Array.from(element.childNodes)) {
    lines.push(...formatNode(child, depth + 1));
  }
  lines.push(`${indent}</${tag}>`);
  return lines;
};

/** Pretty-prints sanitized HTML for the source textarea. */
export function formatHtml(html: string): string {
  if (typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString(`<template>${html}</template>`, 'text/html');
  const template = doc.querySelector('template');
  if (!template) return html;

  const lines: string[] = [];
  for (const child of Array.from(template.content.childNodes)) {
    lines.push(...formatNode(child, 0));
  }
  return lines.join('\n');
}

const isContainer = (node: Node): boolean =>
  node.nodeType === 9 ||
  node.nodeType === 11 ||
  (node.nodeType === 1 &&
    (CONTAINER_TAGS.has((node as Element).tagName.toLowerCase()) ||
      Array.from((node as Element).children).some((child) =>
        BLOCK_TAGS.has(child.tagName.toLowerCase())
      )));

const compact = (parent: Node): void => {
  for (const child of Array.from(parent.childNodes)) {
    if (child.nodeType === 3) {
      const value = child.nodeValue ?? '';
      if (!value.trim()) {
        if (isContainer(parent)) parent.removeChild(child);
      } else if (
        parent.nodeType === 1 &&
        ['li', 'td', 'th'].includes((parent as Element).tagName.toLowerCase()) &&
        Array.from((parent as Element).children).some((element) =>
          BLOCK_TAGS.has(element.tagName.toLowerCase())
        )
      ) {
        child.nodeValue = value.trim();
      }
      continue;
    }
    if (child.nodeType === 1) compact(child);
  }
};

/**
 * Removes only the indentation whitespace the formatter adds between block
 * elements, so editing source and switching back keeps the same document.
 */
export function compactHtml(html: string): string {
  if (typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString(`<template>${html}</template>`, 'text/html');
  const template = doc.querySelector('template');
  if (!template) return html;
  compact(template.content);
  return template.innerHTML;
}
