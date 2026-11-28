import { createElement, type ReactNode } from 'react';
import { safeLinkAttributes } from '../shared/sanitize';

/**
 * The safe inline subset accepted by Text's `html` prop. Block markup is not
 * part of the subset: unknown elements are unwrapped and their text is kept.
 */
export const TEXT_HTML_TAGS = [
  'b',
  'strong',
  'i',
  'em',
  'u',
  's',
  'del',
  'mark',
  'code',
  'kbd',
  'a',
  'br',
  'sub',
  'sup',
  'small',
  'span'
] as const;

const ALLOWED = new Set<string>(TEXT_HTML_TAGS);

/** Elements whose text is code or metadata and must disappear with the tag. */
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

export interface RichContent {
  nodes: ReactNode[];
  block: boolean;
}

interface TextNode {
  type: 'text';
  value: string;
}

interface ElementNode {
  type: 'element';
  tag: string;
  attributes: Record<string, string>;
  children: HtmlNode[];
}

type HtmlNode = TextNode | ElementNode;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0'
};

const decodeCodePoint = (code: number, fallback: string): string =>
  Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : fallback;

const decodeEntities = (value: string): string =>
  value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, token: string) => {
    if (token.startsWith('#x') || token.startsWith('#X')) {
      return decodeCodePoint(Number.parseInt(token.slice(2), 16), match);
    }
    if (token.startsWith('#')) {
      return decodeCodePoint(Number.parseInt(token.slice(1), 10), match);
    }
    return NAMED_ENTITIES[token.toLowerCase()] ?? match;
  });

const safeTitle = (value: string | null): string | undefined => value || undefined;

/* -------------------------------------------------------------------------- */
/* Client path: parse with DOMParser and walk the inert template content.      */
/* -------------------------------------------------------------------------- */

function convertDomChildren(parent: ParentNode, nextKey: () => string): ReactNode[] {
  const output: ReactNode[] = [];

  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === 3) {
      const text = node.nodeValue ?? '';
      if (text) output.push(text);
      continue;
    }
    if (node.nodeType !== 1) continue;

    const element = node as Element;
    const tag = element.tagName.toLowerCase();

    if (DROP_WITH_CONTENT.has(tag)) continue;

    if (!ALLOWED.has(tag)) {
      output.push(...convertDomChildren(element, nextKey));
      continue;
    }

    if (tag === 'br') {
      output.push(createElement('br', { key: nextKey() }));
      continue;
    }

    const children = convertDomChildren(element, nextKey);
    const key = nextKey();

    if (tag === 'a') {
      const link = safeLinkAttributes(
        element.getAttribute('href') ?? '',
        element.getAttribute('target'),
        element.getAttribute('title')
      );
      // An unsafe link is unwrapped: keep its label, never its href.
      if (!link) {
        output.push(...children);
        continue;
      }
      output.push(createElement('a', { key, className: 'fkc-link', ...link }, ...children));
      continue;
    }

    const props: Record<string, unknown> = { key };
    const title = safeTitle(element.getAttribute('title'));
    if (title) props.title = title;
    if (tag === 'code') props.className = 'fkc-code';
    if (tag === 'kbd') props.className = 'fkc-kbd';
    output.push(createElement(tag, props, ...children));
  }

  return output;
}

function htmlWithDomParser(html: string): RichContent {
  const doc = new DOMParser().parseFromString(`<template>${html}</template>`, 'text/html');
  const template = doc.querySelector('template');
  let key = 0;
  const nextKey = () => `text-html-${key++}`;
  return {
    nodes: template ? convertDomChildren(template.content, nextKey) : [],
    block: false
  };
}

/* -------------------------------------------------------------------------- */
/* Server path: a tiny tokenizer that never executes markup.                  */
/* -------------------------------------------------------------------------- */

const parseAttributes = (source: string): Record<string, string> => {
  const attributes: Record<string, string> = {};
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    const name = match[1]?.toLowerCase();
    if (!name) continue;
    const raw = match[2] ?? match[3] ?? match[4] ?? '';
    attributes[name] = decodeEntities(raw);
  }
  return attributes;
};

/** Finds the `>` that closes a tag while ignoring `>` inside quoted values. */
const findTagEnd = (source: string, start: number): number => {
  let quote: '"' | "'" | null = null;
  for (let index = start; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '>') {
      return index;
    }
  }
  return -1;
};

function parseHtmlTree(html: string): HtmlNode[] {
  const roots: HtmlNode[] = [];
  const stack: Array<{ tag: string; children: HtmlNode[] }> = [
    { tag: '#root', children: roots }
  ];
  let index = 0;

  const current = () => stack[stack.length - 1]!.children;

  while (index < html.length) {
    const open = html.indexOf('<', index);
    if (open === -1) {
      const value = decodeEntities(html.slice(index));
      if (value) current().push({ type: 'text', value });
      break;
    }

    if (open > index) {
      const value = decodeEntities(html.slice(index, open));
      if (value) current().push({ type: 'text', value });
    }

    if (html.startsWith('<!--', open)) {
      const end = html.indexOf('-->', open + 4);
      index = end === -1 ? html.length : end + 3;
      continue;
    }

    if (html.startsWith('<!', open) || html.startsWith('<?', open)) {
      const end = html.indexOf('>', open + 2);
      index = end === -1 ? html.length : end + 1;
      continue;
    }

    const end = findTagEnd(html, open + 1);
    if (end === -1) {
      const value = decodeEntities(html.slice(open));
      if (value) current().push({ type: 'text', value });
      break;
    }

    const raw = html.slice(open + 1, end).trim();
    index = end + 1;

    if (!raw) continue;

    if (raw.startsWith('/')) {
      const tag = raw.slice(1).trim().toLowerCase();
      for (let depth = stack.length - 1; depth > 0; depth -= 1) {
        if (stack[depth]!.tag === tag) {
          stack.length = depth;
          break;
        }
      }
      continue;
    }

    const selfClosing = raw.endsWith('/');
    const body = selfClosing ? raw.slice(0, -1).trim() : raw;
    const match = /^([a-zA-Z][\w:-]*)([\s\S]*)$/.exec(body);
    if (!match) continue;

    const tag = match[1]!.toLowerCase();
    const node: ElementNode = {
      type: 'element',
      tag,
      attributes: parseAttributes(match[2] ?? ''),
      children: []
    };
    current().push(node);

    if (!selfClosing && !VOID_TAGS.has(tag)) {
      stack.push({ tag, children: node.children });
    }
  }

  return roots;
}

function convertTree(nodes: HtmlNode[], nextKey: () => string): ReactNode[] {
  const output: ReactNode[] = [];

  for (const node of nodes) {
    if (node.type === 'text') {
      if (node.value) output.push(node.value);
      continue;
    }

    if (DROP_WITH_CONTENT.has(node.tag)) continue;

    if (!ALLOWED.has(node.tag)) {
      output.push(...convertTree(node.children, nextKey));
      continue;
    }

    if (node.tag === 'br') {
      output.push(createElement('br', { key: nextKey() }));
      continue;
    }

    const children = convertTree(node.children, nextKey);
    const key = nextKey();

    if (node.tag === 'a') {
      const link = safeLinkAttributes(
        node.attributes.href ?? '',
        node.attributes.target,
        node.attributes.title
      );
      if (!link) {
        output.push(...children);
        continue;
      }
      output.push(createElement('a', { key, className: 'fkc-link', ...link }, ...children));
      continue;
    }

    const props: Record<string, unknown> = { key };
    if (node.attributes.title) props.title = node.attributes.title;
    if (node.tag === 'code') props.className = 'fkc-code';
    if (node.tag === 'kbd') props.className = 'fkc-kbd';
    output.push(createElement(node.tag, props, ...children));
  }

  return output;
}

function htmlWithTokenizer(html: string): RichContent {
  let key = 0;
  const nextKey = () => `text-html-${key++}`;
  return { nodes: convertTree(parseHtmlTree(html), nextKey), block: false };
}

/**
 * Turns the safe HTML subset into React nodes. The browser uses DOMParser; on
 * the server a small tokenizer builds the same tree without executing markup.
 */
export function htmlToReact(html: string): RichContent {
  if (typeof DOMParser === 'undefined') return htmlWithTokenizer(html);
  try {
    return htmlWithDomParser(html);
  } catch {
    return htmlWithTokenizer(html);
  }
}
