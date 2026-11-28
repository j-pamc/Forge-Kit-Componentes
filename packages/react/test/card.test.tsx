/**
 * Spec tests — Card (spec/components/Card.md; contract: src/Card/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Card, ForgeKCProvider } from '../src';

afterEach(cleanup);

const css = () =>
  readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'card.css'), 'utf8').replace(/\r\n/g, '\n');

const rule = (selector: string) => {
  const styles = css();
  const start = styles.indexOf(`${selector} {`);
  expect(start).toBeGreaterThan(-1);
  return styles.slice(start);
};

describe('Card — render and attributes (behaviour 1)', () => {
  it('div with class fkc-card, variant outlined and padding md by default', () => {
    render(<Card>Body</Card>);
    const el = screen.getByText('Body').closest('.fkc-card')!;
    expect(el.tagName).toBe('DIV');
    expect(el.className).toContain('fkc-card');
    expect(el.getAttribute('data-fkc-variant')).toBe('outlined');
    expect(el.getAttribute('data-fkc-padding')).toBe('md');
    expect(screen.getByText('Body').className).toContain('fkc-card__body');
  });

  it('renders header, body and footer parts when given', () => {
    render(
      <Card header="Header" footer="Footer">
        Body
      </Card>
    );
    expect(document.querySelector('.fkc-card__header')?.textContent).toBe('Header');
    expect(document.querySelector('.fkc-card__body')?.textContent).toBe('Body');
    expect(document.querySelector('.fkc-card__footer')?.textContent).toBe('Footer');
  });

  it('renders a part only when it is given', () => {
    const { unmount } = render(<Card>Body</Card>);
    expect(document.querySelector('.fkc-card__header')).toBeNull();
    expect(document.querySelector('.fkc-card__footer')).toBeNull();
    unmount();

    render(<Card header="Header" />);
    expect(document.querySelector('.fkc-card__header')).not.toBeNull();
    expect(document.querySelector('.fkc-card__body')).toBeNull();
    expect(document.querySelector('.fkc-card__footer')).toBeNull();
  });

  it('variants and paddings reflect in the attributes', () => {
    const { rerender } = render(
      <Card variant="elevated" padding="lg">
        Body
      </Card>
    );
    let el = screen.getByText('Body').closest('.fkc-card')!;
    expect(el.getAttribute('data-fkc-variant')).toBe('elevated');
    expect(el.getAttribute('data-fkc-padding')).toBe('lg');

    rerender(
      <Card variant="filled" padding="none">
        Body
      </Card>
    );
    el = screen.getByText('Body').closest('.fkc-card')!;
    expect(el.getAttribute('data-fkc-variant')).toBe('filled');
    expect(el.getAttribute('data-fkc-padding')).toBe('none');
  });

  it('appends className to the root class', () => {
    render(<Card className="custom">Body</Card>);
    expect(screen.getByText('Body').closest('.fkc-card')!.className).toBe('fkc-card custom');
  });

  it('renders the media and actions parts and forwards the ref', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Card
        ref={ref}
        media={<img alt="Cover" src="/cover.png" />}
        actions={<button type="button">Open</button>}
      >
        Body
      </Card>
    );
    expect(document.querySelector('.fkc-card__media')?.textContent).toBe('');
    expect(document.querySelector('.fkc-card__media img')).toBeTruthy();
    expect(document.querySelector('.fkc-card__actions button')?.textContent).toBe('Open');
    expect(ref.current).toBe(screen.getByText('Body').closest('.fkc-card'));
  });

  it('a clickable card lifts on hover with the shadow and a small translate', () => {
    const styles = css();
    const hover = styles.slice(
      styles.indexOf('.fkc-card[data-fkc-clickable="true"]:hover')
    );
    expect(hover).toContain('--fkc-card-shadow: var(--fkc-shadow-md)');
    expect(hover).toContain('transform: translateY(-2px)');
  });
});

describe('Card — fluid width (behaviour 2)', () => {
  it('fills the container and lets its content shrink', () => {
    const styles = css();
    expect(styles).toContain('@layer fkc.components');
    expect(styles).toContain('inline-size: 100%');
    expect(styles).toContain('min-inline-size: 0');
    expect(styles).not.toMatch(/(^|[^-])width\s*:/);
    expect(styles).not.toContain('inline-size: var(--fkc-size-');
  });
});

describe('Card — variants use surface tokens (behaviour 3)', () => {
  it('outlined uses the border token, elevated the shadow token, filled the sunken surface', () => {
    const styles = css();
    expect(styles).toContain(
      '.fkc-card[data-fkc-variant="outlined"] {\n    --fkc-card-border: var(--fkc-stroke-1) solid var(--fkc-color-border);'
    );
    expect(styles).toContain(
      '.fkc-card[data-fkc-variant="elevated"] {\n    --fkc-card-bg: var(--fkc-color-surface-raised);\n    --fkc-card-shadow: var(--fkc-shadow-md);'
    );
    expect(styles).toContain(
      '.fkc-card[data-fkc-variant="filled"] {\n    --fkc-card-bg: var(--fkc-color-surface-sunken);'
    );
  });
});

describe('Card — color and background props', () => {
  it('feeds color and background into the component tokens', () => {
    render(
      <Card color="--brand-ink" background="#0b5fff">
        Body
      </Card>
    );
    const el = screen.getByText('Body').closest('.fkc-card') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-card-fg')).toBe('var(--brand-ink)');
    expect(el.style.getPropertyValue('--fkc-card-bg')).toBe('#0b5fff');
  });

  it('sets no inline custom property without the props', () => {
    render(<Card>Body</Card>);
    const el = screen.getByText('Body').closest('.fkc-card') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-card-fg')).toBe('');
    expect(el.style.getPropertyValue('--fkc-card-bg')).toBe('');
  });

  it('keeps the caller style alongside the color props', () => {
    render(
      <Card color="--brand-ink" style={{ marginTop: 4 }}>
        Body
      </Card>
    );
    const el = screen.getByText('Body').closest('.fkc-card') as HTMLElement;
    expect(el.style.marginTop).toBe('4px');
    expect(el.style.getPropertyValue('--fkc-card-fg')).toBe('var(--brand-ink)');
  });
});

describe('Card — no role (behaviour 4)', () => {
  it('adds no role by default and renders the element chosen with as', () => {
    const { unmount } = render(<Card>Body</Card>);
    const defaultEl = screen.getByText('Body').closest('.fkc-card')!;
    expect(defaultEl.tagName).toBe('DIV');
    expect(defaultEl.hasAttribute('role')).toBe(false);
    unmount();

    render(<Card as="article">Body</Card>);
    const article = screen.getByText('Body').closest('.fkc-card')!;
    expect(article.tagName).toBe('ARTICLE');
    expect(article.hasAttribute('role')).toBe(false);
  });

  it('passes through a role chosen by the consumer', () => {
    render(
      <Card as="section" role="region" aria-label="Summary">
        Body
      </Card>
    );
    expect(screen.getByRole('region', { name: 'Summary' })).toBeTruthy();
  });
});

describe('Card — the footer follows the text color', () => {
  it('mutes the footer by default through its own token', () => {
    expect(css()).toContain('--fkc-card-footer-fg: var(--fkc-color-text-muted);');
    expect(rule('.fkc-card__footer')).toContain('color: var(--fkc-card-footer-fg);');
  });

  it('feeds the color prop into the footer token', () => {
    render(
      <Card color="--brand-ink" footer="Footer">
        Body
      </Card>
    );
    const el = screen.getByText('Body').closest('.fkc-card') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-card-fg')).toBe('var(--brand-ink)');
    expect(el.style.getPropertyValue('--fkc-card-footer-fg')).toBe('var(--brand-ink)');
  });
});

describe('Card — padding none removes the inset but keeps the part gap', () => {
  it('uses the zero space token and leaves the root gap in place', () => {
    expect(rule('.fkc-card')).toContain('--fkc-card-gap: var(--fkc-space-3);');
    const none = css().slice(css().indexOf('.fkc-card[data-fkc-padding="none"]'));
    const block = none.slice(0, none.indexOf('}'));
    expect(block).toContain('--fkc-card-padding: var(--fkc-space-0);');
    expect(block).not.toContain('--fkc-card-gap');
  });
});

describe('Card — long content stays inside the card', () => {
  it('wraps unbroken strings and lets every part shrink', () => {
    expect(rule('.fkc-card')).toContain('overflow-wrap: anywhere;');
    expect(rule('.fkc-card__header')).toContain('min-inline-size: 0;');
    expect(rule('.fkc-card__footer')).toContain('min-inline-size: 0;');
  });
});

describe('Card — empty parts are absent', () => {
  it('does not render header, body or footer for empty strings', () => {
    render(
      <Card header="" footer="   ">
        {''}
      </Card>
    );
    expect(document.querySelector('.fkc-card__header')).toBeNull();
    expect(document.querySelector('.fkc-card__body')).toBeNull();
    expect(document.querySelector('.fkc-card__footer')).toBeNull();
  });

  it('still renders a part with meaningful content', () => {
    render(
      <Card header="Header" footer={0}>
        Body
      </Card>
    );
    expect(document.querySelector('.fkc-card__header')?.textContent).toBe('Header');
    expect(document.querySelector('.fkc-card__footer')?.textContent).toBe('0');
  });
});

describe('Card — a clickable card is keyboard operable', () => {
  it('becomes a focusable button and fires the click on Enter and Space', () => {
    const onClick = vi.fn();
    render(<Card onClick={onClick}>Body</Card>);
    const el = screen.getByRole('button');
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.getAttribute('data-fkc-clickable')).toBe('true');
    fireEvent.keyDown(el, { key: 'Enter' });
    fireEvent.keyDown(el, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('keeps an explicit role and tabIndex', () => {
    render(
      <Card role="link" tabIndex={-1} onClick={() => {}}>
        Body
      </Card>
    );
    const el = screen.getByText('Body').closest('.fkc-card')!;
    expect(el.getAttribute('role')).toBe('link');
    expect(el.getAttribute('tabindex')).toBe('-1');
  });

  it('adds no button role or tab stop without onClick', () => {
    render(<Card>Body</Card>);
    const el = screen.getByText('Body').closest('.fkc-card')!;
    expect(el.hasAttribute('role')).toBe(false);
    expect(el.hasAttribute('tabindex')).toBe(false);
  });

  it('draws a focus ring on a clickable root', () => {
    const styles = css();
    const selector = '.fkc-card[data-fkc-clickable="true"]:focus-visible';
    expect(styles).toContain(selector);
    const focus = styles.slice(styles.indexOf(selector));
    expect(focus).toContain('box-shadow: var(--fkc-focus-ring);');
  });
});

describe('Card — forced colors keeps the surface visible', () => {
  it('adds a system border when the shadow and surface colours disappear', () => {
    const forced = css().slice(css().indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.fkc-card[data-fkc-variant="elevated"]');
    expect(forced).toContain('.fkc-card[data-fkc-variant="filled"]');
    expect(forced).toContain('border: var(--fkc-stroke-1) solid CanvasText;');
  });

  it('turns the focus ring into an outline', () => {
    const forced = css().slice(css().indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.fkc-card[data-fkc-clickable="true"]:focus-visible');
    expect(forced).toContain('outline: var(--fkc-stroke-2) solid Highlight;');
  });
});

describe('Card — customization contract', () => {
  it('applies variant and padding from the provider defaults, and a prop overrides them', () => {
    const config = {
      components: { defaults: { Card: { variant: 'elevated', padding: 'lg' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Card>Body</Card>
      </ForgeKCProvider>
    );
    let el = screen.getByText('Body').closest('.fkc-card')!;
    expect(el.getAttribute('data-fkc-variant')).toBe('elevated');
    expect(el.getAttribute('data-fkc-padding')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Card variant="filled" padding="none">
          Body
        </Card>
      </ForgeKCProvider>
    );
    el = screen.getByText('Body').closest('.fkc-card')!;
    expect(el.getAttribute('data-fkc-variant')).toBe('filled');
    expect(el.getAttribute('data-fkc-padding')).toBe('none');
  });

  it('puts classNames.body on the body part', () => {
    render(<Card classNames={{ body: 'body-class' }}>Body</Card>);
    expect(document.querySelector('.fkc-card__body')!.className).toBe(
      'fkc-card__body body-class'
    );
  });

  it('unstyled removes the fkc-card classes but keeps data attributes and consumer classes', () => {
    render(
      <Card unstyled className="app-card">
        Body
      </Card>
    );
    const el = document.querySelector('[data-fkc-padding]') as HTMLElement;
    expect(el.className).toBe('app-card');
    expect(el.getAttribute('data-fkc-variant')).toBe('outlined');
    expect(el.getAttribute('data-fkc-padding')).toBe('md');
    expect(document.querySelector('.fkc-card')).toBeNull();
    expect(document.querySelector('.fkc-card__body')).toBeNull();
  });

  it('puts style on the root', () => {
    render(<Card style={{ marginTop: 4 }}>Body</Card>);
    const el = screen.getByText('Body').closest('.fkc-card') as HTMLElement;
    expect(el.style.marginTop).toBe('4px');
  });
});
