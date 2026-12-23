import { createElement, type ReactNode } from 'react';
import { Heading } from '../Heading';
import { safeLinkAttributes } from '../shared/sanitize';
import type { RichContent } from './html';

interface InlineContext {
  next: () => number;
}

const nextKey = (context: InlineContext): string => `text-md-${context.next()}`;

const isBlockStart = (line: string): boolean => {
  const value = line.trimStart();
  return (
    /^#{1,3}[ \t]+/.test(value) ||
    /^>\s?/.test(value) ||
    /^[-*][ \t]+/.test(value) ||
    /^\d+\.[ \t]+/.test(value)
  );
};

const isWord = (char: string | undefined): boolean => char !== undefined && /[\p{L}\p{N}]/u.test(char);
const isSpace = (char: string | undefined): boolean => char === undefined || /\s/.test(char);

/**
 * End of the emphasis opened at `start`, or -1. A marker next to a space does not open or close, and one
 * inside a word is plain text, so `snake_case_name` and `2*3*4` stay as written.
 */
function emphasisEnd(text: string, start: number): number {
  const marker = text[start]!;
  if (isWord(text[start - 1]) || isSpace(text[start + 1])) return -1;
  for (let end = text.indexOf(marker, start + 2); end !== -1; end = text.indexOf(marker, end + 1)) {
    if (!isSpace(text[end - 1]) && !isWord(text[end + 1])) return end;
  }
  return -1;
}

/**
 * Inline Markdown: **bold**, *italic* / _italic_, ~~strike~~, `code` and
 * [links](url). Link labels are parsed recursively; unsafe URLs keep the label
 * and lose the anchor.
 */
function parseInline(text: string, context: InlineContext): ReactNode[] {
  const output: ReactNode[] = [];
  let buffer = '';
  let index = 0;

  const flush = () => {
    if (buffer) {
      output.push(buffer);
      buffer = '';
    }
  };

  while (index < text.length) {
    const char = text[index]!;

    if (char === '\\' && index + 1 < text.length) {
      buffer += text[index + 1]!;
      index += 2;
      continue;
    }

    if (char === '`') {
      const end = text.indexOf('`', index + 1);
      if (end !== -1) {
        flush();
        output.push(
          createElement(
            'code',
            { key: nextKey(context), className: 'fkc-code' },
            text.slice(index + 1, end)
          )
        );
        index = end + 1;
        continue;
      }
    }

    if (char === '~' && text[index + 1] === '~') {
      const end = text.indexOf('~~', index + 2);
      if (end > index + 2) {
        flush();
        output.push(
          createElement('s', { key: nextKey(context) }, ...parseInline(text.slice(index + 2, end), context))
        );
        index = end + 2;
        continue;
      }
    }

    if (char === '*' && text[index + 1] === '*') {
      const end = text.indexOf('**', index + 2);
      if (end > index + 2) {
        flush();
        output.push(
          createElement(
            'strong',
            { key: nextKey(context) },
            ...parseInline(text.slice(index + 2, end), context)
          )
        );
        index = end + 2;
        continue;
      }
    }

    if (char === '[') {
      const close = text.indexOf(']', index + 1);
      if (close !== -1 && text[close + 1] === '(') {
        const end = text.indexOf(')', close + 2);
        if (end !== -1) {
          const label = text.slice(index + 1, close);
          const href = text.slice(close + 2, end).trim();
          const link = safeLinkAttributes(href);
          flush();
          if (link) {
            output.push(
              createElement(
                'a',
                { key: nextKey(context), className: 'fkc-link', ...link },
                ...parseInline(label, context)
              )
            );
          } else {
            // Unsafe URL: keep the visible label, drop the link.
            output.push(...parseInline(label, context));
          }
          index = end + 1;
          continue;
        }
      }
    }

    if (char === '*' || char === '_') {
      const end = emphasisEnd(text, index);
      if (end !== -1) {
        flush();
        output.push(
          createElement(
            'em',
            { key: nextKey(context) },
            ...parseInline(text.slice(index + 1, end), context)
          )
        );
        index = end + 1;
        continue;
      }
    }

    buffer += char;
    index += 1;
  }

  flush();
  return output;
}

/** Joins source lines: a single newline is a space, two trailing spaces a <br>. */
function inlineLines(lines: string[], context: InlineContext): ReactNode[] {
  const output: ReactNode[] = [];
  let previousHardBreak = false;

  lines.forEach((line, index) => {
    const hardBreak = / {2,}$/.test(line);
    const content = line.replace(/[ \t]+$/, '').trim();

    if (index > 0 && !previousHardBreak) output.push(' ');
    if (content) output.push(...parseInline(content, context));
    if (hardBreak && index < lines.length - 1) {
      output.push(createElement('br', { key: nextKey(context) }));
      previousHardBreak = true;
    } else {
      previousHardBreak = false;
    }
  });

  return output;
}

interface ListItem {
  content: string;
  task?: boolean;
}

const TASK_PATTERN = /^\[([ xX])\][ \t]+([\s\S]*)$/;

/**
 * Block Markdown: paragraphs, bullet/ordered lists, task items, quotes and
 * #–### headings. Output is React nodes (never an HTML string).
 */
export function markdownToReact(markdown: string): RichContent {
  const context: InlineContext = {
    next: (() => {
      let value = 0;
      return () => value++;
    })()
  };
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index]!;

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = /^(#{1,3})[ \t]+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1]!.length as 1 | 2 | 3;
      blocks.push(
        createElement(Heading, { key: nextKey(context), level }, ...parseInline(heading[2]!.trim(), context))
      );
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index]!)) {
        quoteLines.push(lines[index]!.replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push(
        createElement('blockquote', { key: nextKey(context) }, ...inlineLines(quoteLines, context))
      );
      continue;
    }

    const unordered = /^[-*][ \t]+/.test(line);
    const ordered = /^\d+\.[ \t]+/.test(line);

    if (unordered || ordered) {
      const itemPattern = ordered ? /^\d+\.[ \t]+/ : /^[-*][ \t]+/;
      const startMatch = ordered ? /^(\d+)\./.exec(line) : null;
      const items: ListItem[] = [];

      while (index < lines.length && itemPattern.test(lines[index]!)) {
        let content = lines[index]!.replace(itemPattern, '');
        index += 1;

        // Continuation lines belong to the same item until another block starts.
        while (
          index < lines.length &&
          lines[index]!.trim() &&
          !itemPattern.test(lines[index]!) &&
          !isBlockStart(lines[index]!)
        ) {
          content += `\n${lines[index]!.trim()}`;
          index += 1;
        }

        const task = TASK_PATTERN.exec(content);
        if (task) {
          items.push({ content: task[2]!, task: task[1]!.toLowerCase() === 'x' });
        } else {
          items.push({ content });
        }
      }

      const hasTasks = !ordered && items.some((item) => item.task !== undefined);
      const listProps: Record<string, unknown> = { key: nextKey(context) };
      if (ordered && startMatch) {
        const start = Number.parseInt(startMatch[1]!, 10);
        if (start > 1) listProps.start = start;
      }
      if (hasTasks) listProps['data-fkc-task-list'] = '';

      const children = items.map((item) => {
        const inline = inlineLines(item.content.split('\n'), context);
        if (item.task !== undefined) {
          return createElement(
            'li',
            {
              key: nextKey(context),
              'data-fkc-task': '',
              'data-fkc-checked': item.task ? 'true' : 'false'
            },
            createElement('input', {
              type: 'checkbox',
              checked: item.task,
              disabled: true,
              readOnly: true,
              tabIndex: -1,
              'aria-label': item.task ? 'Done' : 'Not done'
            }),
            ...inline
          );
        }
        return createElement('li', { key: nextKey(context) }, ...inline);
      });

      blocks.push(createElement(ordered ? 'ol' : 'ul', listProps, ...children));
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length && lines[index]!.trim() && !isBlockStart(lines[index]!)) {
      paragraphLines.push(lines[index]!);
      index += 1;
    }

    blocks.push(
      createElement('p', { key: nextKey(context) }, ...inlineLines(paragraphLines, context))
    );
  }

  return { nodes: blocks, block: true };
}
