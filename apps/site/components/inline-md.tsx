import Link from 'next/link';
import { type ReactNode } from 'react';

/**
 * The inline marks used in specs, rules and guides: `code`, **bold**, [text](/path)
 * links and bare site paths such as /docs/components/scrollspy. Nothing is injected as HTML.
 */
const TOKEN =
  /(?<code>`[^`]+`)|(?<bold>\*\*[^*]+\*\*)|(?<link>\[(?<label>[^\]]+)\]\((?<href>[^)]+)\))|(?<path>\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?docs\/[A-Za-z0-9\-_./#?=&%]+)/g;

/** Trailing sentence punctuation is not part of a bare path. */
function splitTrailing(path: string): [string, string] {
  const punctuation = /[.,;:!?]+$/.exec(path)?.[0] ?? '';
  return [path.slice(0, path.length - punctuation.length), punctuation];
}

export function InlineMd({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const match of text.matchAll(TOKEN)) {
    const at = match.index ?? 0;
    if (at > cursor) nodes.push(text.slice(cursor, at));
    const groups = match.groups ?? {};

    if (groups.code) {
      nodes.push(<code key={at}>{groups.code.slice(1, -1)}</code>);
    } else if (groups.bold) {
      nodes.push(<strong key={at}>{groups.bold.slice(2, -2)}</strong>);
    } else if (groups.link) {
      const href = groups.href ?? '';
      const label = groups.label ?? '';
      nodes.push(
        href.startsWith('/') ? (
          <Link key={at} href={href}>
            {label}
          </Link>
        ) : (
          <a key={at} href={href} rel="noopener noreferrer">
            {label}
          </a>
        )
      );
    } else if (groups.path) {
      const [href, punctuation] = splitTrailing(groups.path);
      nodes.push(
        <Link key={at} href={href}>
          {href}
        </Link>
      );
      if (punctuation) nodes.push(punctuation);
    }

    cursor = at + match[0].length;
  }

  if (cursor < text.length) nodes.push(text.slice(cursor));
  return <>{nodes}</>;
}
