import { escapeText } from './sanitize';

/**
 * HTML → Markdown export for RichTextEditor.
 *
 * The output is the same Markdown subset the Text component reads: headings,
 * bold, italic, strike, inline code, links, lists (including `- [ ]` task
 * items), quotes and GFM tables. Formatting is read from semantic tags, never
 * from inline styles.
 */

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
  'td',
  'th',
  'figure',
  'figcaption',
  'hr'
]);

const escapeInline = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/([`*_[\]~])/g, '\\$1');

const collapse = (value: string): string => value.replace(/\s+/g, ' ');

const inlineText = (node: Node): string => {
  if (node.nodeType === 3) return collapse(node.nodeValue ?? '');
  return '';
};

const wrap = (inner: string, marker: string, closing = marker): string => {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner);
  if (!match || !match[2]) return inner;
  return `${match[1]}${marker}${match[2]}${closing}${match[3]}`;
};

const hrefOf = (value: string): string => value.replace(/\s/g, '%20').replace(/\)/g, '%29');

const renderInline = (node: Node): string => {
  if (node.nodeType === 3) return escapeInline(collapse(node.nodeValue ?? ''));
  if (node.nodeType !== 1) return '';

  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  const children = (): string => renderInlineNodes(element.childNodes);

  switch (tag) {
    case 'script':
    case 'style':
    case 'template':
    case 'noscript':
      return '';
    case 'br':
      return '  \n';
    case 'strong':
    case 'b':
      return wrap(children(), '**');
    case 'em':
    case 'i':
      return wrap(children(), '*');
    case 's':
    case 'strike':
    case 'del':
      return wrap(children(), '~~');
    case 'code':
      return wrap((element.textContent ?? '').replace(/`/g, '\\`'), '`');
    case 'a': {
      const href = element.getAttribute('href')?.trim() ?? '';
      const label = children().trim();
      if (!href) return label;
      return `[${label || href}](${hrefOf(href)})`;
    }
    case 'img': {
      const src = element.getAttribute('src')?.trim() ?? '';
      if (!src) return '';
      return `![${element.getAttribute('alt') ?? ''}](${hrefOf(src)})`;
    }
    default:
      return children();
  }
};

const renderInlineNodes = (nodes: ArrayLike<Node>): string =>
  Array.from(nodes)
    .map(renderInline)
    .join('');

const renderPre = (element: Element): string => {
  const codeElement = element.querySelector('code');
  const language =
    codeElement?.className.match(/(?:^|\s)language-([\w-]+)/)?.[1] ?? '';
  const code = (element.textContent ?? '').replace(/\n$/, '');
  const fence = code.includes('```') ? '````' : '```';
  return `${fence}${language}\n${code}\n${fence}`;
};

const renderList = (list: Element, depth = 0): string[] => {
  const ordered = list.tagName.toLowerCase() === 'ol';
  const start = Number.parseInt(list.getAttribute('start') ?? '1', 10) || 1;
  const items = Array.from(list.children).filter(
    (child) => child.tagName.toLowerCase() === 'li'
  );
  const lines: string[] = [];

  items.forEach((item, itemIndex) => {
    const nested: Element[] = [];
    const contentNodes: Node[] = [];

    for (const child of Array.from(item.childNodes)) {
      if (child.nodeType !== 1) {
        contentNodes.push(child);
        continue;
      }

      const childTag = (child as Element).tagName.toLowerCase();
      if (childTag === 'ul' || childTag === 'ol' || childTag === 'table') {
        nested.push(child as Element);
      } else if (!(child as Element).hasAttribute('data-task-checkbox')) {
        contentNodes.push(child);
      }
    }

    const taskMarker = item.querySelector(':scope > [data-task-checkbox]');
    const task =
      Boolean(taskMarker) ||
      item.hasAttribute('data-checked') ||
      Boolean(item.closest('ul[data-task-list]'));
    const checked =
      item.getAttribute('data-checked') === 'true' ||
      taskMarker?.getAttribute('aria-checked') === 'true';

    const marker = ordered ? `${start + itemIndex}. ` : '- ';
    const prefix = `${'  '.repeat(depth)}${marker}${task ? `[${checked ? 'x' : ' '}] ` : ''}`;
    const content = renderInlineNodes(contentNodes).replace(/\s+/g, ' ').trim();
    lines.push(`${prefix}${content}`);

    for (const child of nested) {
      const childTag = child.tagName.toLowerCase();
      if (childTag === 'ul' || childTag === 'ol') {
        lines.push(...renderList(child, depth + 1));
      } else {
        const table = renderTable(child);
        if (table) lines.push(...table.split('\n').map((line) => `${'  '.repeat(depth + 1)}${line}`));
      }
    }
  });

  return lines;
};

const renderTable = (table: Element): string => {
  const rows = Array.from(table.querySelectorAll('tr'));
  if (rows.length === 0) return '';

  const cellsOf = (row: Element): string[] =>
    Array.from(row.children)
      .filter((cell) => ['th', 'td'].includes(cell.tagName.toLowerCase()))
      .map((cell) =>
        renderInlineNodes(cell.childNodes)
          .replace(/\s+/g, ' ')
          .trim()
          .replace(/\|/g, '\\|')
          .replace(/\n/g, '<br>')
      );

  const width = Math.max(...rows.map((row) => cellsOf(row).length));
  if (width === 0) return '';

  const pad = (cells: string[]): string[] => {
    const copy = cells.slice(0, width);
    while (copy.length < width) copy.push('');
    return copy;
  };

  const header = pad(cellsOf(rows[0]!));
  const separator = Array.from({ length: width }, () => '---');
  const body = rows.slice(1).map((row) => pad(cellsOf(row)));

  return [
    `| ${header.join(' | ')} |`,
    `| ${separator.join(' | ')} |`,
    ...body.map((cells) => `| ${cells.join(' | ')} |`)
  ].join('\n');
};

const renderBlock = (element: Element): string => {
  const tag = element.tagName.toLowerCase();

  if (tag === 'ul' || tag === 'ol') return renderList(element).join('\n');
  if (tag === 'table') return renderTable(element);
  if (tag === 'pre') return renderPre(element);
  if (tag === 'hr') return '---';

  if (/^h[1-6]$/.test(tag)) {
    // Text reads #–###; deeper headings keep their outline at level 3.
    const level = Math.min(Number.parseInt(tag.slice(1), 10), 3);
    const content = renderInlineNodes(element.childNodes).trim();
    return content ? `${'#'.repeat(level)} ${content}` : '';
  }

  if (tag === 'blockquote') {
    return renderBlocks(element.childNodes)
      .split('\n')
      .map((line) => (line ? `> ${line}` : '>'))
      .join('\n');
  }

  return renderInlineNodes(element.childNodes).trim();
};

const renderBlocks = (nodes: ArrayLike<ChildNode>): string => {
  const blocks: string[] = [];
  let inline: Node[] = [];

  const flush = () => {
    if (inline.length === 0) return;
    const text = renderInlineNodes(inline).trim();
    if (text) blocks.push(text);
    inline = [];
  };

  for (const node of Array.from(nodes)) {
    if (node.nodeType === 3) {
      if (!(node.nodeValue ?? '').trim()) {
        if (inline.length > 0) inline.push(node);
        continue;
      }
      inline.push(node);
      continue;
    }

    if (node.nodeType !== 1) continue;
    const element = node as Element;
    if (BLOCK_TAGS.has(element.tagName.toLowerCase())) {
      flush();
      const block = renderBlock(element);
      if (block) blocks.push(block);
    } else {
      inline.push(node);
    }
  }

  flush();
  return blocks.join('\n\n');
};

/** Converts sanitized editor HTML to Markdown. */
export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return '';

  if (typeof DOMParser === 'undefined') {
    return collapse(html.replace(/<[^>]*>/g, ' ')).trim();
  }

  const doc = new DOMParser().parseFromString(`<template>${html}</template>`, 'text/html');
  const template = doc.querySelector('template');
  if (!template) return '';
  return renderBlocks(template.content.childNodes).replace(/\n{3,}/g, '\n\n').trim();
}

const inlineMarkdown = (text: string): string =>
  text
    .split(/(`[^`\n]+`)/)
    .map((part, index) => {
      if (index % 2) return `<code>${escapeText(part.slice(1, -1))}</code>`;
      return escapeText(part)
        .replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_, a: string, b: string) => `<strong>${a ?? b}</strong>`)
        .replace(/~~(.+?)~~/g, '<s>$1</s>')
        .replace(/\*([^*\n]+)\*|(?<!\w)_([^_\n]+)_(?!\w)/g, (_, a: string, b: string) => `<em>${a ?? b}</em>`)
        .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
    })
    .join('');

/** Converts Markdown text to editor HTML (headings, lists, quotes, code, links and emphasis). */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const stack: { indent: number; tag: string }[] = [];
  let out = '';
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    out += `<p>${inlineMarkdown(paragraph.join(' ').trim())}</p>`;
    paragraph = [];
  };
  const closeList = () => {
    while (stack.length > 0) out += `</li></${stack.pop()!.tag}>`;
  };
  const endBlocks = () => {
    flushParagraph();
    closeList();
  };
  const listItem = (indent: number, tag: string, content: string) => {
    while (stack.length > 0 && stack[stack.length - 1]!.indent > indent) {
      out += `</li></${stack.pop()!.tag}>`;
    }
    const current = stack[stack.length - 1];
    if (!current || current.indent < indent) {
      out += `<${tag}><li>${content}`;
      stack.push({ indent, tag });
    } else if (current.tag === tag) {
      out += `</li><li>${content}`;
    } else {
      out += `</li></${current.tag}><${tag}><li>${content}`;
      stack[stack.length - 1] = { indent, tag };
    }
  };

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!;

    const fence = /^\s*```/.exec(line);
    if (fence) {
      endBlocks();
      const code: string[] = [];
      while (index + 1 < lines.length && !/^\s*```\s*$/.test(lines[index + 1]!)) {
        code.push(lines[++index]!);
      }
      index++;
      out += `<pre><code>${escapeText(code.join('\n'))}</code></pre>`;
      continue;
    }

    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      endBlocks();
      const level = Math.min(heading[1]!.length, 3);
      out += `<h${level}>${inlineMarkdown(heading[2]!)}</h${level}>`;
      continue;
    }

    if (/^>\s?/.test(line)) {
      endBlocks();
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index]!)) {
        quote.push(lines[index]!.replace(/^>\s?/, ''));
        index++;
      }
      index--;
      out += `<blockquote>${markdownToHtml(quote.join('\n'))}</blockquote>`;
      continue;
    }

    const item = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line);
    if (item) {
      flushParagraph();
      const indent = item[1]!.replace(/\t/g, '  ').length;
      listItem(indent, /\d/.test(item[2]!) ? 'ol' : 'ul', inlineMarkdown(item[3]!.trim()));
      continue;
    }

    if (!line.trim()) {
      endBlocks();
      continue;
    }

    closeList();
    paragraph.push(line.trim());
  }

  endBlocks();
  return out;
}
