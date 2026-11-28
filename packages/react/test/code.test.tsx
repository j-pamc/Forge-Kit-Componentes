/**
 * Spec tests — Code (spec/components/Code.md; contract: src/Code/component.json)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { icons } from '@forgekc/core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Code } from '../src';

afterEach(() => {
  cleanup();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
});

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'typography.css'),
  'utf8'
);

const blockCss = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'code.css'),
  'utf8'
);

/** The full text of one flat rule, from the selector to its closing brace. */
function rule(selector: string): string {
  const start = css.indexOf(selector);
  if (start < 0) return '';
  return css.slice(start, css.indexOf('}', start) + 1);
}

describe('Code — element and props', () => {
  it('renders inline code with its class and children', () => {
    const { container } = render(<Code>npm run build</Code>);
    const el = container.querySelector('.fkc-code')!;
    expect(el.tagName).toBe('CODE');
    expect(el.textContent).toBe('npm run build');
  });

  it('appends a consumer class after the component class', () => {
    const { container } = render(<Code className="sample">npm</Code>);
    const el = container.querySelector('.fkc-code')!;
    expect(el.className).toBe('fkc-code sample');
  });

  it('forwards native attributes to the code element', () => {
    render(
      <Code
        id="install"
        lang="sh"
        dir="rtl"
        title="Install command"
        aria-label="Install command"
        data-testid="command"
      >
        npm run build
      </Code>
    );
    const el = screen.getByTestId('command');
    expect(el.tagName).toBe('CODE');
    expect(el.id).toBe('install');
    expect(el.getAttribute('lang')).toBe('sh');
    expect(el.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('title')).toBe('Install command');
    expect(el.getAttribute('aria-label')).toBe('Install command');
  });
});

describe('Code — CSS contracts (spec rules 2-5)', () => {
  it('sizes the sample from the text scale instead of a relative em', () => {
    const body = rule('.fkc-code {');
    expect(body).toContain('font-size: var(--fkc-text-sm)');
    expect(body).not.toMatch(/font-size:\s*[\d.]+em/);
  });

  it('pads with space tokens', () => {
    const body = rule('.fkc-code {');
    expect(body).toContain('padding-inline: var(--fkc-space-1)');
    expect(body).toContain('padding-block: var(--fkc-space-1)');
    expect(body).not.toMatch(/padding-(?:inline|block):\s*[\d.]+em/);
  });

  it('wraps a long token inside a narrow column', () => {
    expect(rule('.fkc-code {')).toContain('overflow-wrap: anywhere');
  });

  it('drops the surface and padding inside a preformatted block', () => {
    const nested = rule('pre .fkc-code {');
    expect(nested).toContain('background: none');
    expect(nested).toContain('padding: 0');
  });

  it('keeps the sample distinguishable in forced-colors mode', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.fkc-code');
    expect(forced).toContain('CanvasText');
    expect(forced).toContain('background: Canvas');
  });

  it('draws a focus ring when a consumer makes it focusable', () => {
    expect(css).toContain('.fkc-code:focus-visible');
    expect(rule('.fkc-code:focus-visible {')).toContain('box-shadow: var(--fkc-focus-ring)');
  });
});

const TSX = [
  "import { Button } from '@forgekc/react';",
  '',
  'export function App() {',
  '  return <Button variant="primary">Save</Button>;',
  '}'
].join('\n');

const mockClipboard = () => {
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText }
  });
  return writeText;
};

describe('Code — block variant', () => {
  it('renders a figure with a header and a pre/code body', () => {
    const { container } = render(
      <Code block language="tsx" title="App.tsx" copy>
        {TSX}
      </Code>
    );
    const figure = container.querySelector('figure.fkc-code.fkc-code--block')!;
    expect(figure.getAttribute('data-fkc-block')).toBe('');
    expect(figure.querySelector('.fkc-code__header')).toBeTruthy();
    expect(figure.querySelector('.fkc-code__title')!.textContent).toBe('App.tsx');
    expect(figure.querySelector('pre > code')).toBeTruthy();
    expect(figure.querySelectorAll('.fkc-code__line')).toHaveLength(5);
  });

  it('falls back to the language label when there is no title', () => {
    render(
      <Code block language="css" copy>
        {'.a { color: red; }'}
      </Code>
    );
    expect(screen.getByText('CSS')).toBeTruthy();
  });

  it('colours TSX keywords, strings, tags and attributes with tokens', () => {
    const { container } = render(
      <Code block language="tsx">
        {TSX}
      </Code>
    );
    expect(container.querySelector('.fkc-code__token--keyword')!.textContent).toBe('import');
    expect(container.querySelector('.fkc-code__token--string')!.textContent).toBe(
      "'@forgekc/react'"
    );
    expect(container.querySelector('.fkc-code__token--tag')!.textContent).toBe('Button');
    expect(container.querySelector('.fkc-code__token--attr')!.textContent).toBe('variant');
  });

  it('copy writes the source to the clipboard and announces Copied', async () => {
    const writeText = mockClipboard();
    render(
      <Code block language="tsx" copy>
        {TSX}
      </Code>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(TSX));
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Copied'));
  });

  it('copies the source without the generated line numbers', async () => {
    const writeText = mockClipboard();
    const { container } = render(
      <Code block language="tsx" copy lineNumbers>
        {TSX}
      </Code>
    );
    expect(container.querySelector('.fkc-code__body')!.getAttribute('data-fkc-line-numbers')).toBe('');
    expect(container.querySelector('.fkc-code__body')!.textContent).not.toMatch(/^\s*1\s/);

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(TSX));
  });

  it('highlights the listed 1-based lines only', () => {
    const { container } = render(
      <Code block language="tsx" lineNumbers highlight={[2, 4]}>
        {TSX}
      </Code>
    );
    const lines = Array.from(container.querySelectorAll('.fkc-code__line'));
    expect(lines.map((line) => line.hasAttribute('data-fkc-highlight'))).toEqual([
      false,
      true,
      false,
      true,
      false
    ]);
  });

  it('wraps long lines when wrap is set', () => {
    const { container } = render(
      <Code block language="css" wrap>
        {'.a { color: red; }'}
      </Code>
    );
    expect(container.querySelector('.fkc-code__body')!.hasAttribute('data-fkc-wrap')).toBe(true);
  });

  it('switches snippets with the library Tabs look', async () => {
    const { container } = render(
      <Code
        block
        copy
        tabs={[
          { label: 'TSX', language: 'tsx', title: 'App.tsx', code: TSX },
          { label: 'CSS', language: 'css', title: 'app.css', code: '.app { display: grid; }' }
        ]}
      />
    );

    const tsxTab = screen.getByRole('tab', { name: 'TSX' });
    expect(tsxTab.getAttribute('aria-selected')).toBe('true');
    expect(container.textContent).toContain('export function App');

    fireEvent.click(screen.getByRole('tab', { name: 'CSS' }));
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'CSS' }).getAttribute('aria-selected')).toBe('true')
    );
    expect(container.textContent).toContain('.app { display: grid; }');
    expect(container.textContent).not.toContain('export function App');
  });

  it('renders unknown languages as plain text', () => {
    const { container } = render(
      <Code block language="python">
        {'print("hello")'}
      </Code>
    );
    expect(container.querySelectorAll('.fkc-code__token')).toHaveLength(0);
    expect(container.textContent).toContain('print("hello")');
  });
});

describe('Code — window frame', () => {
  it('adds a decorative three-dot top bar with the title and Copy', () => {
    const { container } = render(
      <Code block frame="window" language="tsx" title="app/layout.tsx" copy>
        {TSX}
      </Code>
    );
    const figure = container.querySelector('figure.fkc-code--block')!;
    const header = figure.querySelector('.fkc-code__header')!;
    expect(header.classList.contains('fkc-code__header--window')).toBe(true);
    const dots = header.querySelector('.fkc-code__frame-dots')!;
    expect(dots.getAttribute('aria-hidden')).toBe('true');
    expect(dots.querySelectorAll('.fkc-code__frame-dot')).toHaveLength(3);
    expect(header.querySelector('.fkc-code__title')!.textContent).toBe('app/layout.tsx');
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
  });

  it('keeps the bar with a language label when title and Copy are absent', () => {
    const { container } = render(
      <Code block frame="window" language="css">
        {'.a { color: red; }'}
      </Code>
    );
    const figure = container.querySelector('figure.fkc-code--block')!;
    expect(figure.querySelector('.fkc-code__header')).toBeTruthy();
    expect(
      figure.querySelector('.fkc-code__frame-dots')!.querySelectorAll('.fkc-code__frame-dot')
    ).toHaveLength(3);
    expect(screen.getByText('CSS')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
  });

  it('leaves plain blocks unframed by default', () => {
    const { container } = render(
      <Code block language="tsx">
        {TSX}
      </Code>
    );
    const figure = container.querySelector('figure.fkc-code--block')!;
    expect(figure.querySelector('.fkc-code__frame-dots')).toBeNull();
  });

  it('colours the frame with tokens and keeps it visible in forced colors', () => {
    expect(blockCss).toContain('background: var(--fkc-code-frame-bg, var(--_frame-bg))');
    expect(blockCss).toContain('background: var(--fkc-code-frame-dot, var(--_frame-dot))');
    const dots = blockCss.slice(blockCss.indexOf('.fkc-code__frame-dot {'));
    expect(dots).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    const forced = blockCss.slice(blockCss.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('--_frame-bg: Canvas');
    expect(forced).toContain('--_frame-dot: CanvasText');
  });
});

describe('Code — copy feedback', () => {
  it('shows a check icon and Copied for about 1.5 s, then resets', async () => {
    vi.useFakeTimers();
    try {
      const writeText = mockClipboard();
      render(
        <Code block language="tsx" copy>
          {TSX}
        </Code>
      );

      const copyButton = screen.getByRole('button', { name: 'Copy' });
      expect(copyButton.querySelector('svg path')!.getAttribute('d')).toBe(icons.copy.d);
      fireEvent.click(copyButton);
      await act(async () => {
        await Promise.resolve();
      });
      expect(writeText).toHaveBeenCalledWith(TSX);

      const copiedButton = screen.getByRole('button', { name: 'Copied' });
      expect(copiedButton.textContent).toContain('Copied');
      expect(copiedButton.querySelector('svg path')!.getAttribute('d')).toBe(icons.check.d);
      expect(copiedButton.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
      expect(screen.getByRole('status').textContent).toBe('Copied');

      act(() => {
        vi.advanceTimersByTime(1499);
      });
      expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
      expect(screen.getByRole('status').textContent).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });
});
