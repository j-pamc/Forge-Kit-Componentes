/**
 * Spec tests — Text rich content (spec/components/Text.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { Text, ForgeKCProvider } from '../src';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Text — HTML subset', () => {
  it('renders underline and other allowed inline elements', () => {
    const { container } = render(
      <Text html="<u>Underlined</u> <strong>bold</strong> <em>italic</em> <del>gone</del> <mark>hi</mark>" />
    );

    expect(container.querySelector('u')?.textContent).toBe('Underlined');
    expect(container.querySelector('strong')?.textContent).toBe('bold');
    expect(container.querySelector('em')?.textContent).toBe('italic');
    expect(container.querySelector('del')?.textContent).toBe('gone');
    expect(container.querySelector('mark')?.textContent).toBe('hi');
  });

  it('keeps safe links and secures target=_blank', () => {
    const { container } = render(
      <Text html={'<a href="https://example.com" target="_blank" title="Example">Site</a>'}/>
    );
    const link = container.querySelector('a')!;

    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.getAttribute('title')).toBe('Example');
  });

  it('removes scripts and event handler attributes', () => {
    const { container } = render(
      <Text html={'<script>alert(1)</script><span onclick="alert(2)" title="kept">Safe</span>'} />
    );
    const span = container.querySelector('span')!;

    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toBe('Safe');
    expect(container.textContent).not.toContain('alert(1)');
    expect(span.hasAttribute('onclick')).toBe(false);
    expect(span.getAttribute('title')).toBe('kept');
  });

  it('drops javascript: links but keeps their labels', () => {
    const { container } = render(
      <Text html={'<a href="javascript:alert(1)">Nope</a> <a href="/docs">Docs</a>'} />
    );

    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
    expect(container.textContent).toContain('Nope');
    expect(container.querySelector('a[href="/docs"]')).toBeTruthy();
  });

  it('renders the server tokenizer without DOMParser', () => {
    vi.stubGlobal('DOMParser', undefined);
    const { container } = render(
      <Text
        html={'<u>Under</u> &amp; <a href="javascript:alert(1)">bad</a> <a href="mailto:a@b.c">mail</a>'}
      />
    );

    expect(container.querySelector('u')?.textContent).toBe('Under');
    expect(container.textContent).toContain('&');
    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
    expect(container.querySelector('a[href^="mailto"]')).toBeTruthy();
  });

  it('never renders dangerously unsanitized HTML', () => {
    const { container } = render(
      <Text html={'<img src=x onerror="alert(1)"><style>body{display:none}</style>Visible'} />
    );

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('style')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.textContent).toBe('Visible');
  });
});

describe('Text — Markdown', () => {
  it('renders bold, italic, strike, code and links', () => {
    const { container } = render(
      <Text markdown={'**bold** *italic* ~~gone~~ `npm test` [Docs](/docs)'} />
    );

    expect(container.querySelector('strong')?.textContent).toBe('bold');
    expect(container.querySelector('em')?.textContent).toBe('italic');
    expect(container.querySelector('s')?.textContent).toBe('gone');
    expect(container.querySelector('code')?.textContent).toBe('npm test');
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/docs');
  });

  it('renders paragraphs, bullet lists, ordered lists and quotes as prose blocks', () => {
    const { container } = render(
      <Text markdown={'First paragraph.\n\nSecond paragraph.\n\n- One\n- Two\n\n1. First\n2. Second\n\n> Quoted'} />
    );
    const root = container.querySelector('.fkc-text--prose')!;

    expect(root.tagName).toBe('DIV');
    expect(container.querySelectorAll('p').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll('ul > li').length).toBe(2);
    expect(container.querySelectorAll('ol > li').length).toBe(2);
    expect(container.querySelector('blockquote')?.textContent).toBe('Quoted');
  });

  it('renders task items as read-only checkmarks', () => {
    const { container } = render(<Text markdown={'- [ ] Todo\n- [x] Done'} />);
    const items = container.querySelectorAll('ul[data-fkc-task-list] > li');
    const boxes = container.querySelectorAll('input[type="checkbox"]') as NodeListOf<HTMLInputElement>;

    expect(items.length).toBe(2);
    expect(boxes.length).toBe(2);
    expect(boxes[0]!.checked).toBe(false);
    expect(boxes[1]!.checked).toBe(true);
    expect(boxes[0]!.disabled).toBe(true);
    expect(items[1]!.getAttribute('data-fkc-checked')).toBe('true');
  });

  it('renders headings with the library Heading component', () => {
    const { container } = render(<Text markdown={'# One\n\n## Two\n\n### Three'} />);

    expect(container.querySelector('h1')?.className).toContain('fkc-heading');
    expect(container.querySelector('h2')?.className).toContain('fkc-heading');
    expect(container.querySelector('h3')?.className).toContain('fkc-heading');
    expect(container.querySelector('h1')?.textContent).toBe('One');
  });

  it('turns two trailing spaces into a line break', () => {
    const { container } = render(<Text markdown={'line one  \nline two'} />);

    expect(container.querySelector('br')).toBeTruthy();
    expect(container.textContent).toContain('line one');
    expect(container.textContent).toContain('line two');
  });

  it.each(['snake_case_name', '2*3*4', '2 * 3 * 4', 'a _ b _ c'])('keeps %s as written', (source) => {
    const { container } = render(<Text markdown={source} />);
    expect(container.querySelector('em')).toBeNull();
    expect(container.textContent).toBe(source);
  });

  it('still emphasises whole words next to punctuation, with a marker inside', () => {
    const { container } = render(<Text markdown={'(_snake_case_), *one two*.'} />);
    expect([...container.querySelectorAll('em')].map((em) => em.textContent)).toEqual(['snake_case', 'one two']);
  });

  it('drops unsafe Markdown links and keeps the label', () => {
    const { container } = render(<Text markdown={'[bad](javascript:alert(1)) [good](https://example.com)'} />);

    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
    expect(container.textContent).toContain('bad');
    expect(container.querySelector('a[href="https://example.com"]')).toBeTruthy();
  });
});

describe('Text — compatibility and SSR', () => {
  it('keeps rendering children when there is no rich content', () => {
    const { container } = render(<Text>Plain copy</Text>);

    expect(container.querySelector('.fkc-text')?.textContent).toBe('Plain copy');
    expect(container.querySelector('.fkc-text--prose')).toBeNull();
  });

  it('rich content wins over children and warns in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(
      <Text html="<b>Rich</b>" markdown="**Also rich**">
        Child
      </Text>
    );

    expect(container.querySelector('b')?.textContent).toBe('Rich');
    expect(container.textContent).not.toContain('Child');
    expect(warn).toHaveBeenCalled();
  });

  it('renderToString does not throw for html or markdown', () => {
    expect(() => renderToString(<Text html="<u>SSR</u>" />)).not.toThrow();
    expect(() => renderToString(<Text markdown={'# Hi\n\n- [x] Task'} />)).not.toThrow();
  });

  it('prose rules live in typography.css', async () => {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'typography.css'),
      'utf8'
    );

    expect(css).toContain('.fkc-text--prose');
    expect(css).toMatch(/\.fkc-text--prose blockquote \{[^}]*border-inline-start/);
    expect(css).toMatch(/\.fkc-text--prose mark[^{]*\{[^}]*background/);
    expect(css).toMatch(/\.fkc-text--prose ul\[data-fkc-task-list\]/);
  });
});

describe('Text — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Text: { size: 'lg' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Text>Body</Text>
      </ForgeKCProvider>
    );
    expect(container.firstElementChild!.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    const other = render(
      <ForgeKCProvider config={config}>
        <Text size="xs">Body</Text>
      </ForgeKCProvider>
    );
    expect(other.container.firstElementChild!.getAttribute('data-fkc-size')).toBe('xs');
  });

  it('puts classNames.root on the root', () => {
    const { container } = render(<Text classNames={{ root: 'named-root' }}>Body</Text>);
    expect(container.firstElementChild!.className).toBe('fkc-text named-root');
  });

  it('unstyled removes the base class but keeps data attributes', () => {
    const { container } = render(<Text unstyled className="app" size="sm">Body</Text>);
    const root = container.firstElementChild!;
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-text');
    expect(root.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('forwards style to the root', () => {
    const { container } = render(<Text style={{ marginTop: 3 }}>Body</Text>);
    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe('3px');
  });

  it('feeds a custom colour to --fkc-text-fg without losing the semantic mapping', () => {
    const { container, unmount } = render(<Text color="--brand-ink">Body</Text>);
    let root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-text-fg')).toBe('var(--brand-ink)');
    expect(root.hasAttribute('data-fkc-color')).toBe(false);
    unmount();

    const semantic = render(<Text color="muted">Body</Text>);
    root = semantic.container.firstElementChild as HTMLElement;
    expect(root.getAttribute('data-fkc-color')).toBe('muted');
    expect(root.style.getPropertyValue('--fkc-text-fg')).toBe('');
  });
});
