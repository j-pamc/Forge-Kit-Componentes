/**
 * Spec tests — AnnouncementBar (spec/components/AnnouncementBar.md; contract: src/AnnouncementBar/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, AnnouncementBar } from '../src';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

const ICON = { info: 'i', success: '', warning: '!', danger: '!!' } as const;

const componentSource = readFileSync(
  path.join(__dirname, '..', 'src', 'AnnouncementBar.tsx'),
  'utf8'
);
const css = readFileSync(
  path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'announcement-bar.css'),
  'utf8'
);

describe('AnnouncementBar — region and variant', () => {
  it('renders a region with the default accessible name and info variant', () => {
    render(<AnnouncementBar>Version 2 is available.</AnnouncementBar>);
    const region = screen.getByRole('region', { name: 'Announcement' });
    expect(region.className).toContain('fkc-announcement-bar');
    expect(region.getAttribute('data-fkc-variant')).toBe('info');
    expect(screen.getByText('Version 2 is available.').className).toContain(
      'fkc-announcement-bar__content'
    );
  });

  it('label sets the accessible name of the region', () => {
    render(<AnnouncementBar label="Release notice">News</AnnouncementBar>);
    expect(screen.getByRole('region', { name: 'Release notice' })).toBeTruthy();
  });

  it('each variant sets data-fkc-variant and a text-based icon, never color alone', () => {
    const { rerender } = render(<AnnouncementBar variant="info">Message</AnnouncementBar>);
    for (const variant of ['info', 'success', 'warning', 'danger'] as const) {
      rerender(<AnnouncementBar variant={variant}>Message</AnnouncementBar>);
      const region = screen.getByRole('region');
      expect(region.getAttribute('data-fkc-variant')).toBe(variant);
      const icon = document.querySelector('.fkc-announcement-bar__icon')!;
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(icon.textContent).toBe(ICON[variant]);
      if (variant === 'success') {
        expect(icon.querySelector('.fkc-icon')).toBeTruthy();
      }
    }
  });

  it('renders the action slot', () => {
    render(
      <AnnouncementBar action={<button type="button">See what changed</button>}>News</AnnouncementBar>
    );
    expect(screen.getByRole('button', { name: 'See what changed' }).parentElement?.className).toContain(
      'fkc-announcement-bar__action'
    );
  });
});

describe('AnnouncementBar — dismissible (spec rule 2)', () => {
  it('no dismiss button by default', () => {
    render(<AnnouncementBar>Message</AnnouncementBar>);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('dismiss button uses the default accessible name and hides the bar', () => {
    const onDismiss = vi.fn();
    render(
      <AnnouncementBar dismissible onDismiss={onDismiss}>
        Message
      </AnnouncementBar>
    );
    const button = screen.getByRole('button', { name: 'Dismiss' });
    expect(button.className).toContain('fkc-announcement-bar__dismiss');
    expect(button.getAttribute('type')).toBe('button');
    fireEvent.click(button);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('texts: announcementBar.dismiss via prop and via the provider context', () => {
    const { unmount } = render(
      <AnnouncementBar dismissible texts={{ dismiss: 'Hide notice' }}>
        A
      </AnnouncementBar>
    );
    expect(screen.getByRole('button', { name: 'Hide notice' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'announcementBar.dismiss': 'From provider' }}>
        <AnnouncementBar dismissible>B</AnnouncementBar>
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'From provider' })).toBeTruthy();
  });

  it('stores the dismissal under fkc-announcement:<storageKey>', () => {
    render(
      <AnnouncementBar dismissible storageKey="release-2">
        Message
      </AnnouncementBar>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(window.localStorage.getItem('fkc-announcement:release-2')).toBe('true');
  });
});

describe('AnnouncementBar — persistence (spec rule 3)', () => {
  it('a stored dismissal keeps the bar hidden on the next mount', () => {
    window.localStorage.setItem('fkc-announcement:release-2', 'true');
    render(
      <AnnouncementBar dismissible storageKey="release-2">
        Message
      </AnnouncementBar>
    );
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('reads storage after mount so the first render matches the server', () => {
    window.localStorage.setItem('fkc-announcement:release-2', 'true');
    const { container } = render(
      <AnnouncementBar dismissible storageKey="release-2">
        Message
      </AnnouncementBar>
    );
    expect(container.innerHTML).toBe('');
  });

  it('a failing localStorage never throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const onDismiss = vi.fn();
    render(
      <AnnouncementBar dismissible storageKey="release-2" onDismiss={onDismiss}>
        Message
      </AnnouncementBar>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region')).toBeNull();
  });
});

describe('AnnouncementBar — storage key changes (regression)', () => {
  it('a stored dismissal only applies to a dismissible bar', () => {
    window.localStorage.setItem('fkc-announcement:release-2', 'true');
    render(<AnnouncementBar storageKey="release-2">Message</AnnouncementBar>);
    expect(screen.getByRole('region')).toBeTruthy();
  });

  it('switching storageKey to an unused key shows the bar again', () => {
    window.localStorage.setItem('fkc-announcement:release-2', 'true');
    const { rerender } = render(
      <AnnouncementBar dismissible storageKey="release-2">
        Message
      </AnnouncementBar>
    );
    expect(screen.queryByRole('region')).toBeNull();
    rerender(
      <AnnouncementBar dismissible storageKey="release-3">
        Message
      </AnnouncementBar>
    );
    expect(screen.getByRole('region')).toBeTruthy();
  });

  it('reads the stored dismissal in a layout effect so the hidden state lands before the first paint', () => {
    expect(componentSource).toContain('useIsomorphicLayoutEffect');
  });
});

describe('AnnouncementBar — dismissal focus (regression)', () => {
  it('moves focus to the next focusable control when the bar leaves the document', () => {
    render(
      <div>
        <a href="#before">Before</a>
        <AnnouncementBar dismissible>Message</AnnouncementBar>
        <a href="#after">After</a>
      </div>
    );
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    dismiss.focus();
    expect(document.activeElement).toBe(dismiss);
    fireEvent.click(dismiss);
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'After' }));
  });

  it('falls back to the previous focusable control when nothing follows the bar', () => {
    render(
      <div>
        <a href="#before">Before</a>
        <AnnouncementBar dismissible>Message</AnnouncementBar>
      </div>
    );
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    dismiss.focus();
    fireEvent.click(dismiss);
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Before' }));
  });
});

describe('AnnouncementBar — root attributes (regression)', () => {
  it('uses a native aria-label when label is absent, and the label prop wins over it', () => {
    const { unmount } = render(
      <AnnouncementBar aria-label="Service status" data-testid="bar">
        Message
      </AnnouncementBar>
    );
    const region = screen.getByRole('region', { name: 'Service status' });
    expect(region.getAttribute('data-testid')).toBe('bar');
    unmount();

    render(
      <AnnouncementBar label="Release notice" aria-label="Ignored">
        Message
      </AnnouncementBar>
    );
    expect(screen.getByRole('region', { name: 'Release notice' })).toBeTruthy();
  });
});

describe('AnnouncementBar — severity marks (regression)', () => {
  it('the danger mark is not the same glyph as the dismiss control', () => {
    render(
      <AnnouncementBar variant="danger" dismissible>
        Message
      </AnnouncementBar>
    );
    const icon = document.querySelector('.fkc-announcement-bar__icon')!;
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    expect(icon.textContent).toBe('!!');
    expect(icon.textContent).not.toBe(dismiss.textContent);
  });
});

describe('AnnouncementBar — CSS contracts', () => {
  it('wraps long content instead of pushing the action out', () => {
    expect(css).toContain('overflow-wrap: anywhere;');
  });

  it('draws both borders with tokens, never a literal size', () => {
    expect(css).toContain(
      'border-block-end: var(--fkc-stroke-1) solid var(--fkc-announcement-bar-border-color, var(--_border-color));'
    );
    expect(css).toContain('border: var(--fkc-stroke-1) solid currentColor;');
    expect(css).not.toMatch(/\b1px\b/);
  });

  it('keeps the border and the focus ring visible in forced-colors mode', () => {
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('outline: var(--fkc-stroke-2) solid Highlight;');
  });
});

describe('AnnouncementBar — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider
        config={{ components: { defaults: { AnnouncementBar: { label: 'From config' } } } }}
      >
        <AnnouncementBar>News</AnnouncementBar>
      </ForgeKCProvider>
    );
    expect(screen.getByRole('region', { name: 'From config' })).toBeTruthy();
  });

  it('classNames.content lands on the content, style lands on the root, colour feeds its tokens', () => {
    render(
      <AnnouncementBar
        classNames={{ content: 'my-content' }}
        style={{ marginTop: 4 }}
        color="#111"
        background="--brand-bg"
      >
        News
      </AnnouncementBar>
    );
    const root = document.querySelector('.fkc-announcement-bar') as HTMLElement;
    expect(root.querySelector('.my-content')).toBeTruthy();
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-announcement-bar-fg')).toBe('#111');
    expect(root.style.getPropertyValue('--fkc-announcement-bar-bg')).toBe('var(--brand-bg)');
  });

  it('unstyled drops the fkc announcement classes but keeps data-* and ARIA', () => {
    render(<AnnouncementBar unstyled className="app-bar">News</AnnouncementBar>);
    const root = screen.getByRole('region');
    expect(root.className.split(' ')).not.toContain('fkc-announcement-bar');
    expect(root.className).toContain('app-bar');
    expect(root.getAttribute('data-fkc-variant')).toBe('info');
  });
});
