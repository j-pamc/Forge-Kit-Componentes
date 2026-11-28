/**
 * Clipboard pipeline for RichTextEditor: detects the source of pasted content
 * and converts it to the editor vocabulary before the usual sanitisation.
 */

import { markdownToHtml } from './markdown';
import {
  normalizePasteHtml,
  plainTextToHtml,
  sanitizeHtml,
  escapeText,
  type RichTextEditorAttributes
} from './sanitize';

/** Attribute that marks HTML copied from an editor, so paste can keep it unchanged. */
export const RTE_CLIPBOARD_ATTRIBUTE = 'data-fkc-rte';

export type PasteSource = 'editor' | 'word' | 'docs' | 'html' | 'markdown' | 'pdf' | 'text';

export interface PasteOptions {
  allowedTags?: string[];
  allowedAttributes?: RichTextEditorAttributes;
}

const WORD_MARKER = /urn:schemas-microsoft-com:office|class=["']?Mso|<o:p[\s>]|mso-list\s*:/i;
const DOCS_MARKER = /id=["']docs-internal-guid-/i;
const EDITOR_MARKER = new RegExp(`${RTE_CLIPBOARD_ATTRIBUTE}\\b`);
const MARKDOWN_RULES = [
  /^#{1,6}\s+\S/m,
  /\*\*[^*\n]+\*\*/,
  /^\s*(?:[-*+]|\d+[.)])\s+\S/m,
  /\[[^\]\n]+\]\([^)\s]+\)/,
  /^\s*```/m,
  /^>\s?\S/m
];
const WORD_LIST = /mso-list\s*:\s*l\d+\s+level(\d+)/i;
const WORD_IGNORE = /mso-list\s*:\s*ignore/i;
const ORDERED_MARKER = /^\(?(?:\d+|[a-z]{1,4}|[ivxlcdm]+)[.)]$/i;
const PDF_ITEM = /^(?:([•◦▪\-*])|\d{1,3}[.)]|[a-z][.)])\s+(.*)$/i;
const PDF_BULLET = /^[•◦▪]\s/;

const continues = (previous: string, next: string): boolean =>
  /^\p{Ll}/u.test(next) && !/[.:?!]$/.test(previous);

const joinLines = (previous: string, next: string): string =>
  /\p{L}-$/u.test(previous) ? previous.slice(0, -1) + next : `${previous} ${next}`;

const isMarkdownText = (text: string): boolean =>
  MARKDOWN_RULES.filter((rule) => rule.test(text)).length >= 2;

const isPdfText = (text: string): boolean => {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').map((line) => line.trim());
  return lines.some(
    (line, index) =>
      PDF_BULLET.test(line) ||
      (line !== '' && lines[index + 1] !== undefined && continues(line, lines[index + 1]!))
  );
};

/** Chooses the conversion for a paste from its HTML and plain text. */
export function detectPasteSource(html: string, text: string): PasteSource {
  if (html.trim()) {
    if (EDITOR_MARKER.test(html)) return 'editor';
    if (WORD_MARKER.test(html)) return 'word';
    if (DOCS_MARKER.test(html)) return 'docs';
    return 'html';
  }
  if (isMarkdownText(text)) return 'markdown';
  if (isPdfText(text)) return 'pdf';
  return 'text';
}

/** Builds nested lists in front of `anchor` from flat entries with a level and a list type. */
const nestList = (
  entries: { level: number; ordered: boolean; nodes: Node[] }[],
  anchor: Element
): void => {
  const doc = anchor.ownerDocument;
  const stack: { list: HTMLElement; ordered: boolean; li?: HTMLElement }[] = [];
  for (const entry of entries) {
    const level = Math.max(1, Math.min(entry.level, stack.length + 1));
    while (stack.length > level) stack.pop();
    if (stack.length === level && stack[level - 1]!.ordered !== entry.ordered) stack.pop();
    while (stack.length < level) {
      const list = doc.createElement(entry.ordered ? 'ol' : 'ul');
      const parent = stack[stack.length - 1];
      if (!parent) anchor.parentNode?.insertBefore(list, anchor);
      else if (parent.li) parent.li.appendChild(list);
      else parent.list.appendChild(list);
      stack.push({ list, ordered: entry.ordered });
    }
    const li = doc.createElement('li');
    li.append(...entry.nodes);
    stack[level - 1]!.list.appendChild(li);
    stack[level - 1]!.li = li;
  }
};

const unwrap = (element: Element): void => element.replaceWith(...Array.from(element.childNodes));

const parseFragment = (html: string): DocumentFragment => {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
};

const serializeFragment = (root: DocumentFragment): string => {
  const template = document.createElement('template');
  template.content.append(root);
  return template.innerHTML;
};

const removeComments = (node: Node): void => {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 8) child.remove();
    else removeComments(child);
  }
};

/** Word clipboard HTML: drops Office markup, turns mso-list paragraphs into nested lists and maps headings. */
export function cleanWordHtml(html: string): string {
  const root = parseFragment(html);
  removeComments(root);
  root
    .querySelectorAll('style, xml, meta, link, [style*="mso-element"], [style*="display:none"]')
    .forEach((node) => node.remove());
  root.querySelectorAll('a[href^="#_msocom"]').forEach((node) => node.remove());
  for (const element of Array.from(root.querySelectorAll('*'))) {
    if (element.tagName.includes(':')) unwrap(element);
  }

  for (const paragraph of Array.from(root.querySelectorAll('p'))) {
    const heading = /\bMsoHeading([1-3])\b/.exec(paragraph.className);
    if (!heading) continue;
    const replacement = document.createElement(`h${heading[1]}`);
    replacement.append(...Array.from(paragraph.childNodes));
    paragraph.replaceWith(replacement);
  }

  const listed = Array.from(root.querySelectorAll('p')).filter((paragraph) =>
    WORD_LIST.test(paragraph.getAttribute('style') ?? '')
  );
  const done = new Set<Element>();
  for (const first of listed) {
    if (done.has(first)) continue;
    const run: Element[] = [];
    let node: Element | null = first;
    while (node && node.tagName === 'P' && WORD_LIST.test(node.getAttribute('style') ?? '')) {
      run.push(node);
      node = node.nextElementSibling;
    }
    const entries = run.map((paragraph) => {
      const marker = Array.from(paragraph.querySelectorAll('span')).find((span) =>
        WORD_IGNORE.test(span.getAttribute('style') ?? '')
      );
      const markerText = (marker?.textContent ?? '').replace(/[\s ]/g, '');
      marker?.remove();
      return {
        level: Number(WORD_LIST.exec(paragraph.getAttribute('style') ?? '')?.[1] ?? 1),
        ordered: ORDERED_MARKER.test(markerText),
        nodes: Array.from(paragraph.childNodes)
      };
    });
    nestList(entries, first);
    for (const paragraph of run) {
      done.add(paragraph);
      paragraph.remove();
    }
  }

  root.querySelectorAll<HTMLElement>('[style]').forEach((element) => {
    element.setAttribute(
      'style',
      (element.getAttribute('style') ?? '').replace(/mso-[^;:]*:[^;]*;?/gi, '')
    );
  });

  return serializeFragment(root);
}

const docsLevel = (item: Element): number => {
  const aria = Number(item.getAttribute('aria-level'));
  if (aria >= 1) return aria;
  const margin = /margin-left\s*:\s*([\d.]+)pt/i.exec(item.getAttribute('style') ?? '');
  return margin ? Math.max(1, Math.round(Number(margin[1]) / 36)) : 1;
};

/** Google Docs clipboard HTML: removes the docs-internal-guid wrapper and rebuilds flat, leveled lists. */
export function cleanDocsHtml(html: string): string {
  const root = parseFragment(html);
  root.querySelectorAll('[id^="docs-internal-guid-"]').forEach(unwrap);

  for (const list of Array.from(root.querySelectorAll('ul, ol'))) {
    if (list.parentElement?.closest('ul, ol')) continue;
    const items = Array.from(list.children).filter((child) => child.tagName === 'LI');
    if (
      !items.some(
        (item) => item.hasAttribute('aria-level') || /margin-left/.test(item.getAttribute('style') ?? '')
      )
    ) {
      continue;
    }
    nestList(
      items.map((item) => ({
        level: docsLevel(item),
        ordered: item.parentElement?.tagName === 'OL',
        nodes: Array.from(item.childNodes)
      })),
      list
    );
    list.remove();
  }

  root.querySelectorAll('li > p').forEach(unwrap);
  return serializeFragment(root);
}

/** Plain text from a PDF: joins wrapped lines, de-hyphenates, keeps blank lines as breaks and maps bullets. */
export function pdfTextToHtml(text: string): string {
  const items: { kind: 'p' | 'ul' | 'ol'; text: string }[] = [];
  let gap = true;
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      gap = true;
      continue;
    }
    const last = items[items.length - 1];
    const item = PDF_ITEM.exec(line);
    if (!item && last && !gap && continues(last.text, line)) {
      last.text = joinLines(last.text, line);
      continue;
    }
    if (item) items.push({ kind: item[1] ? 'ul' : 'ol', text: item[2]!.trim() });
    else items.push({ kind: 'p', text: line });
    gap = false;
  }

  let html = '';
  let open: 'ul' | 'ol' | null = null;
  for (const item of items) {
    if (item.kind === 'p') {
      if (open) html += `</${open}>`;
      open = null;
      html += `<p>${escapeText(item.text)}</p>`;
      continue;
    }
    if (open !== item.kind) {
      if (open) html += `</${open}>`;
      html += `<${item.kind}>`;
      open = item.kind;
    }
    html += `<li>${escapeText(item.text)}</li>`;
  }
  if (open) html += `</${open}>`;
  return html;
}

/**
 * Converts pasted HTML or plain text to sanitised editor HTML. Returns an empty
 * string when there is nothing to insert.
 */
export function pasteToHtml(html: string, text: string, options: PasteOptions = {}): string {
  const source = detectPasteSource(html, text);
  if (source === 'editor') {
    const marked = parseFragment(html).querySelector(`[${RTE_CLIPBOARD_ATTRIBUTE}]`);
    return sanitizeHtml(marked ? marked.innerHTML : html, options);
  }
  if (source === 'word' || source === 'docs' || source === 'html') {
    const cleaned =
      source === 'word' ? cleanWordHtml(html) : source === 'docs' ? cleanDocsHtml(html) : html;
    return sanitizeHtml(normalizePasteHtml(cleaned), options);
  }
  if (!text) return '';
  if (source === 'markdown') return sanitizeHtml(markdownToHtml(text), options);
  if (source === 'pdf') return sanitizeHtml(pdfTextToHtml(text), options);
  return plainTextToHtml(text);
}
