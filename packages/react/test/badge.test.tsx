/**
 * Spec tests — Badge (spec/components/Badge.md; contract: src/Badge/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { useState } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Badge } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'badge.css'),
  'utf8'
);

describe('Badge — render and attributes', () => {
  it('span with class fkc-badge, tone neutral and size md by default', () => {
    render(<Badge>New</Badge>);
    const el = screen.getByText('New').closest('.fkc-badge')!;
    expect(el.tagName).toBe('SPAN');
    expect(el.className).toContain('fkc-badge');
    expect(el.getAttribute('data-fkc-tone')).toBe('neutral');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
    // the label part wraps the text
    expect(screen.getByText('New').className).toContain('fkc-badge__label');
  });

  it('tones and sizes reflect in the attributes', () => {
    const { rerender } = render(<Badge tone="warning" size="sm">Warning</Badge>);
    let el = screen.getByText('Warning').closest('.fkc-badge')!;
    expect(el.getAttribute('data-fkc-tone')).toBe('warning');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
    rerender(<Badge tone="info">info</Badge>);
    el = screen.getByText('info').closest('.fkc-badge')!;
    expect(el.getAttribute('data-fkc-tone')).toBe('info');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
  });

  it('dot: decorative aria-hidden part', () => {
    render(<Badge dot>Active</Badge>);
    expect(document.querySelector('.fkc-badge__dot')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('count renders numbers and max caps them as "99+"', () => {
    const { rerender } = render(<Badge count={5} />);
    expect(screen.getByRole('status').textContent).toBe('5');
    rerender(<Badge count={120} />);
    expect(screen.getByRole('status').textContent).toBe('99+');
    rerender(<Badge count={12} max={9} />);
    expect(screen.getByRole('status').textContent).toBe('9+');
    rerender(<Badge count={0} />);
    expect(screen.getByRole('status').textContent).toBe('0');
  });
});

describe('Badge — no text is a dev error (never color alone)', () => {
  it('no children or aria-label → console.error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Badge />);
    expect(spy.mock.calls.flat().join(' ')).toContain('[ForgeKC]');
    expect(spy.mock.calls.flat().join(' ')).toContain('Never color alone');
  });

  it('with aria-label → no error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Badge aria-label="Status: active" dot />);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('Badge — empty label is a dev error (spec rule 1)', () => {
  it('empty string and whitespace count as missing text', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(<Badge>{''}</Badge>);
    expect(spy.mock.calls.flat().join(' ')).toContain('Never color alone');
    unmount();
    render(<Badge>{'   '}</Badge>);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe('Badge — removable (spec section 4)', () => {
  it('remove button with accessible name, click called and no bubbling', () => {
    const onRemove = vi.fn();
    const onParentClick = vi.fn();
    render(
      <span onClick={onParentClick}>
        <Badge removable onRemove={onRemove}>
          Filter
        </Badge>
      </span>
    );
    const btn = screen.getByRole('button', { name: 'Remove' });
    expect(btn.className).toContain('fkc-badge__remove');
    expect(btn.getAttribute('type')).toBe('button');
    fireEvent.click(btn);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onParentClick).not.toHaveBeenCalled();
  });

  it('does not render a dead button when onRemove is missing', () => {
    render(<Badge removable>Static</Badge>);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('moves focus to the next control before the badge leaves the document', () => {
    const Wrapper = () => {
      const [shown, setShown] = useState(true);
      return (
        <div>
          {shown ? (
            <Badge removable onRemove={() => setShown(false)}>
              Filter
            </Badge>
          ) : null}
          <button type="button">After</button>
        </div>
      );
    };
    render(<Wrapper />);
    const remove = screen.getByRole('button', { name: 'Remove' });
    remove.focus();
    fireEvent.click(remove);
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it('finds the next focus target through the DOM tree without a global query', () => {
    const querySelectorAll = vi.spyOn(document, 'querySelectorAll');
    render(
      <div>
        <Badge removable onRemove={() => {}}>
          Filter
        </Badge>
        <button type="button">After</button>
      </div>
    );
    querySelectorAll.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(querySelectorAll).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
  });

  it('texts: badge.remove via prop and via the provider context', () => {
    const { unmount } = render(
      <Badge removable onRemove={() => {}} texts={{ remove: 'Remove filter' }}>
        A
      </Badge>
    );
    expect(screen.getByRole('button', { name: 'Remove filter' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'badge.remove': 'From provider' }}>
        <Badge removable onRemove={() => {}}>B</Badge>
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'From provider' })).toBeTruthy();
  });
});

describe('Badge — color and background props', () => {
  it('token and CSS color feed the fg and bg custom properties', () => {
    render(
      <Badge color="--brand-ink" background="#0b5fff">
        Custom
      </Badge>
    );
    const el = screen.getByText('Custom').closest('.fkc-badge') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-badge-fg')).toBe('var(--brand-ink)');
    expect(el.style.getPropertyValue('--fkc-badge-bg')).toBe('#0b5fff');
  });

  it('without the props there is no inline custom property', () => {
    render(<Badge>Plain</Badge>);
    const el = screen.getByText('Plain').closest('.fkc-badge') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-badge-fg')).toBe('');
    expect(el.style.getPropertyValue('--fkc-badge-bg')).toBe('');
  });

  it('keeps the caller style', () => {
    render(
      <Badge color="#123456" style={{ fontSize: 12 }}>
        Styled
      </Badge>
    );
    const el = screen.getByText('Styled').closest('.fkc-badge') as HTMLElement;
    expect(el.style.fontSize).toBe('12px');
    expect(el.style.getPropertyValue('--fkc-badge-fg')).toBe('#123456');
  });
});

describe('Badge — root semantics (spec rules 4 and 5)', () => {
  it('exposes a status role so a changing count is announced', () => {
    render(<Badge>3 items</Badge>);
    const el = screen.getByRole('status');
    expect(el.className).toContain('fkc-badge');
    expect(el.textContent).toContain('3 items');
  });

  it('a badge with onClick is a keyboard button', () => {
    const onClick = vi.fn();
    render(<Badge onClick={onClick}>Filter</Badge>);
    const el = screen.getByRole('button', { name: 'Filter' });
    expect(el.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(el, { key: 'Enter' });
    fireEvent.keyDown(el, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('clickable + removable keeps the two actions as siblings', () => {
    const onClick = vi.fn();
    const onRemove = vi.fn();
    render(
      <Badge onClick={onClick} removable onRemove={onRemove}>
        Filter
      </Badge>
    );

    const label = screen.getByRole('button', { name: 'Filter' });
    expect(label.closest('[role="group"]')).toBeTruthy();
    expect(label.querySelector('button')).toBeNull();

    const remove = screen.getByRole('button', { name: 'Remove' });
    expect(remove.parentElement).toBe(label.parentElement);

    fireEvent.keyDown(label, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(1);

    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Badge — CSS contracts (spec rules 6-8)', () => {
  it('sizes the dot from a token', () => {
    const rule = css.slice(css.indexOf('.fkc-badge__dot {'));
    expect(rule).toContain('inline-size: var(--fkc-size-8)');
    expect(rule).toContain('block-size: var(--fkc-size-8)');
    expect(css).not.toContain('0.5rem');
  });

  it('keeps the remove target inside the badge height budget', () => {
    const rule = css.slice(css.indexOf('.fkc-badge__remove {'));
    expect(rule).toContain('inline-size: var(--fkc-hit-min)');
    expect(rule).toContain('block-size: var(--fkc-badge-min-h)');
    expect(rule).not.toContain('block-size: var(--fkc-hit-min)');
  });

  it('draws a focus ring on a clickable root', () => {
    expect(css).toContain('.fkc-badge[data-fkc-clickable="true"]:focus-visible');
    const rule = css.slice(css.indexOf('.fkc-badge[data-fkc-clickable="true"]:focus-visible'));
    expect(rule).toContain('box-shadow: var(--fkc-focus-ring)');
  });

  it('keeps the dot visible in forced-colors mode', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.fkc-badge__dot');
    expect(forced).toContain('background: CanvasText');
  });
});

describe('Badge — customization contract', () => {
  it('applies tone and size from the provider defaults, and a prop overrides them', () => {
    const config = {
      components: { defaults: { Badge: { tone: 'success', size: 'sm' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Badge>New</Badge>
      </ForgeKCProvider>
    );
    let el = screen.getByText('New').closest('.fkc-badge')!;
    expect(el.getAttribute('data-fkc-tone')).toBe('success');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Badge tone="danger" size="md">
          New
        </Badge>
      </ForgeKCProvider>
    );
    el = screen.getByText('New').closest('.fkc-badge')!;
    expect(el.getAttribute('data-fkc-tone')).toBe('danger');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts classNames.label on the label part', () => {
    render(<Badge classNames={{ label: 'label-class' }}>New</Badge>);
    expect(screen.getByText('New').className).toBe('fkc-badge__label label-class');
  });

  it('unstyled removes the fkc-badge classes but keeps data attributes and consumer classes', () => {
    render(
      <Badge unstyled className="app-badge">
        New
      </Badge>
    );
    const el = document.querySelector('[data-fkc-size]') as HTMLElement;
    expect(el.className).toBe('app-badge');
    expect(el.getAttribute('data-fkc-tone')).toBe('neutral');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
    expect(document.querySelector('.fkc-badge')).toBeNull();
    expect(document.querySelector('.fkc-badge__label')).toBeNull();
  });

  it('puts style on the root', () => {
    render(<Badge style={{ fontSize: 12 }}>New</Badge>);
    const el = screen.getByText('New').closest('.fkc-badge') as HTMLElement;
    expect(el.style.fontSize).toBe('12px');
  });
});
