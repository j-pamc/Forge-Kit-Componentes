/**
 * Spec tests — CookieBanner (spec/components/CookieBanner.md; contract: src/CookieBanner/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { StrictMode } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, CookieBanner, type CookieBannerProps } from '../src';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

const CATEGORIES = [
  { id: 'necessary', label: 'Necessary', required: true },
  { id: 'analytics', label: 'Analytics' },
  { id: 'marketing', label: 'Marketing' }
];

const renderBanner = (props: Partial<CookieBannerProps> = {}) =>
  render(<CookieBanner categories={CATEGORIES} onConsent={() => {}} {...props} />);

describe('CookieBanner — region and equal actions (behaviour 1)', () => {
  it('renders a named region with Accept all, Reject all and Customize', () => {
    renderBanner();
    const region = screen.getByRole('region', { name: 'Cookie preferences' });
    expect(region.className).toContain('fkc-cookie-banner');
    expect(region.getAttribute('data-fkc-position')).toBe('bottom');

    const accept = screen.getByRole('button', { name: 'Accept all' });
    const reject = screen.getByRole('button', { name: 'Reject all' });
    const customize = screen.getByRole('button', { name: 'Customize' });
    for (const button of [accept, reject, customize]) {
      expect(button.getAttribute('type')).toBe('button');
      expect(button.className).toContain('fkc-cookie-banner__action');
      expect(button.className).toContain('fkc-button');
    }
  });

  it('the title names the region and is rendered as the visible heading', () => {
    renderBanner({ title: 'Privacy choices', description: 'Pick what you allow.' });
    const region = screen.getByRole('region', { name: 'Privacy choices' });
    expect(region.querySelector('.fkc-cookie-banner__title')?.textContent).toBe('Privacy choices');
    expect(region.querySelector('.fkc-cookie-banner__description')?.textContent).toBe(
      'Pick what you allow.'
    );
  });

  it('does not pre-tick optional categories', () => {
    renderBanner();
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }));
    expect(screen.getByRole('switch', { name: 'Analytics' }).getAttribute('aria-checked')).toBe(
      'false'
    );
    expect(screen.getByRole('switch', { name: 'Marketing' }).getAttribute('aria-checked')).toBe(
      'false'
    );
  });
});

describe('CookieBanner — customize and save (behaviour 2)', () => {
  it('shows a fieldset with required categories on and disabled', () => {
    renderBanner();
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }));

    const group = screen.getByRole('group', { name: 'Cookie categories' });
    expect(group.tagName).toBe('FIELDSET');

    const necessary = screen.getByRole('switch', {
      name: 'Necessary'
    }) as HTMLButtonElement;
    expect(necessary.getAttribute('aria-checked')).toBe('true');
    expect(necessary.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Save choices' })).toBeTruthy();
  });

  it('renders each category description as the Switch hint', () => {
    const categories = [
      { id: 'necessary', label: 'Necessary', description: 'Needed for the site', required: true },
      { id: 'analytics', label: 'Analytics', description: 'Helps us improve' }
    ];
    render(<CookieBanner categories={categories} onConsent={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }));

    const analytics = screen.getByRole('switch', { name: 'Analytics' });
    const hint = screen.getByText('Helps us improve');
    expect(analytics.getAttribute('aria-describedby')).toBe(hint.id);
    expect(hint.className).toContain('fkc-field-hint');
  });

  it('onConsent receives the checked ids and always includes the required ones', () => {
    const onConsent = vi.fn();
    renderBanner({ onConsent });
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Analytics' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save choices' }));
    expect(onConsent).toHaveBeenCalledWith(['necessary', 'analytics']);
  });

  it('saving without optional choices still sends the required ids', () => {
    const onConsent = vi.fn();
    renderBanner({ onConsent });
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save choices' }));
    expect(onConsent).toHaveBeenCalledWith(['necessary']);
  });

  it('Accept all sends every id and Reject all only the required ones', () => {
    const accept = vi.fn();
    const { unmount } = renderBanner({ onConsent: accept });
    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }));
    expect(accept).toHaveBeenCalledWith(['necessary', 'analytics', 'marketing']);
    unmount();
    window.localStorage.clear();

    const reject = vi.fn();
    renderBanner({ onConsent: reject });
    fireEvent.click(screen.getByRole('button', { name: 'Reject all' }));
    expect(reject).toHaveBeenCalledWith(['necessary']);
  });

  it('supports text overrides by prop and by the provider context', () => {
    const { unmount } = renderBanner({
      texts: { acceptAll: 'Allow all', rejectAll: 'Allow none', customize: 'Choose', save: 'Save' }
    });
    expect(screen.getByRole('button', { name: 'Allow all' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Allow none' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Choose' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'cookieBanner.acceptAll': 'From provider' }}>
        <CookieBanner categories={CATEGORIES} onConsent={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'From provider' })).toBeTruthy();
  });
});

const store = (key: string, accepted: string[], asked = CATEGORIES.map((category) => category.id)) =>
  window.localStorage.setItem(key, JSON.stringify({ accepted, asked }));

describe('CookieBanner — returning visitors (behaviour 3)', () => {
  it('reports the stored choice once on mount, without showing the banner', () => {
    store('fkc-consent', ['necessary', 'analytics']);
    const onConsent = vi.fn();
    const ui = (
      <StrictMode>
        <CookieBanner categories={CATEGORIES} onConsent={onConsent} />
      </StrictMode>
    );
    const { rerender } = render(ui);
    rerender(ui);
    expect(screen.queryByRole('region')).toBeNull();
    expect(onConsent.mock.calls).toEqual([[['necessary', 'analytics']]]);
  });

  it('says nothing on mount when there is no answer yet', () => {
    const onConsent = vi.fn();
    renderBanner({ onConsent });
    expect(onConsent).not.toHaveBeenCalled();
  });

  it('asks again for a new optional category, keeping the earlier choices ticked', () => {
    store('fkc-consent', ['necessary', 'analytics'], ['necessary', 'analytics']);
    const onConsent = vi.fn();
    renderBanner({ onConsent });
    expect(onConsent).toHaveBeenLastCalledWith(['necessary', 'analytics']);
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }));
    expect(screen.getByRole('switch', { name: 'Analytics' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('switch', { name: 'Marketing' }).getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Save choices' }));
    expect(screen.queryByRole('region')).toBeNull();
    expect(onConsent).toHaveBeenCalledTimes(2);
  });

  it('does not ask again when the new category is required or one was removed', () => {
    store('fkc-consent', ['analytics', 'old'], ['analytics', 'marketing', 'old']);
    const onConsent = vi.fn();
    renderBanner({ onConsent });
    expect(screen.queryByRole('region')).toBeNull();
    expect(onConsent).toHaveBeenCalledWith(['necessary', 'analytics']);
  });
});

describe('CookieBanner — persistence (behaviour 3)', () => {
  it('stores the answer under the default key and hides the banner', () => {
    renderBanner();
    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }));
    expect(window.localStorage.getItem('fkc-consent')).toBe(
      JSON.stringify({ accepted: ['necessary', 'analytics', 'marketing'], asked: ['necessary', 'analytics', 'marketing'] })
    );
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('uses storageKey for both the saved answer and the hidden state', () => {
    const { unmount } = renderBanner({ storageKey: 'privacy-v1' });
    fireEvent.click(screen.getByRole('button', { name: 'Reject all' }));
    expect(JSON.parse(window.localStorage.getItem('privacy-v1')!).accepted).toEqual(['necessary']);
    unmount();

    renderBanner({ storageKey: 'privacy-v1' });
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('reads the stored answer synchronously on the first client render', () => {
    store('fkc-consent', ['necessary']);
    const { container } = renderBanner();
    expect(container.innerHTML).toBe('');
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('the server output still renders the banner when storage is unavailable', () => {
    const html = renderToString(
      <CookieBanner categories={CATEGORIES} onConsent={() => {}} />
    );
    expect(html).toContain('fkc-cookie-banner');
  });

  it('a failing localStorage never throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const onConsent = vi.fn();
    renderBanner({ onConsent });
    expect(screen.getByRole('region')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }));
    expect(onConsent).toHaveBeenCalledWith(['necessary', 'analytics', 'marketing']);
    expect(screen.queryByRole('region')).toBeNull();
  });
});

describe('CookieBanner — focus order and page access (behaviour 4)', () => {
  it('does not trap focus, add a backdrop or move focus on mount', () => {
    renderBanner({ position: 'top' });
    const region = screen.getByRole('region');
    expect(region.hasAttribute('tabindex')).toBe(false);
    expect(region.hasAttribute('aria-modal')).toBe(false);
    expect(document.querySelector('.fkc-cookie-banner__backdrop')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('is the first landmark when rendered at the top', () => {
    const { container } = render(
      <div>
        <CookieBanner categories={CATEGORIES} onConsent={() => {}} position="top" />
        <main>Page</main>
      </div>
    );
    const region = screen.getByRole('region');
    expect(region.getAttribute('data-fkc-position')).toBe('top');
    expect(container.querySelector('[role="region"], main')).toBe(region);
  });
});

describe('CookieBanner — audit fixes', () => {
  it('shows the banner again when the stored value is not a list of ids', () => {
    window.localStorage.setItem('fkc-consent', '');
    renderBanner();
    expect(screen.queryByRole('region')).toBeTruthy();
    cleanup();
    window.localStorage.setItem('fkc-consent', '{"broken');
    renderBanner();
    expect(screen.queryByRole('region')).toBeTruthy();
  });

  it('shows the banner for a fresh storageKey after an answered one', () => {
    store('answered', ['necessary']);
    const { rerender } = renderBanner({ storageKey: 'answered' });
    expect(screen.queryByRole('region')).toBeNull();
    rerender(<CookieBanner categories={CATEGORIES} onConsent={() => {}} storageKey="fresh" />);
    expect(screen.queryByRole('region')).toBeTruthy();
  });

  it('lets the consumer name the region', () => {
    renderBanner({ 'aria-label': 'Privacy choices' });
    expect(screen.getByRole('region', { name: 'Privacy choices' })).toBeTruthy();
  });

  it('forgets the tick of a category that was removed and added again', () => {
    const onConsent = vi.fn();
    const { rerender } = render(<CookieBanner categories={CATEGORIES} onConsent={onConsent} />);
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Analytics' }));
    rerender(<CookieBanner categories={CATEGORIES.filter((c) => c.id !== 'analytics')} onConsent={onConsent} />);
    rerender(<CookieBanner categories={CATEGORIES} onConsent={onConsent} />);
    expect(screen.getByRole('switch', { name: 'Analytics' }).getAttribute('aria-checked')).toBe(
      'false'
    );
  });

  it('links the Customize button to the categories fieldset with aria-controls', () => {
    const { container } = renderBanner();
    const toggle = screen.getByRole('button', { name: 'Customize' });
    expect(toggle.getAttribute('aria-controls')).toBeNull();
    fireEvent.click(toggle);
    const fieldset = container.querySelector('fieldset')!;
    expect(fieldset.id).toBeTruthy();
    expect(toggle.getAttribute('aria-controls')).toBe(fieldset.id);
  });

  it('centres inside the viewport, scrolls when tall and survives high contrast (css)', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'cookie-banner.css'), 'utf8');
    expect(css).toContain('inset-inline: 0;');
    expect(css).toContain('inline-size: calc(100% - var(--fkc-space-4) * 2);');
    expect(css).toContain('overflow-y: auto;');
    expect(css).toContain('max-block-size: calc(100dvh');
    expect(css).toContain('overflow-wrap: anywhere;');
    expect(css).toContain('@media (forced-colors: active)');
  });
});

describe('CookieBanner — customization contract', () => {
  it('applies position from provider defaults and lets a direct prop win', () => {
    const config = { components: { defaults: { CookieBanner: { position: 'top' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <CookieBanner categories={CATEGORIES} onConsent={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('region').getAttribute('data-fkc-position')).toBe('top');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <CookieBanner categories={CATEGORIES} onConsent={() => {}} position="bottom" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('region').getAttribute('data-fkc-position')).toBe('bottom');
  });

  it('puts classNames.title on the title paragraph', () => {
    const { container } = renderBanner({ classNames: { title: 'my-title' } });
    const title = container.querySelector('.fkc-cookie-banner__title')!;
    expect(title.className).toContain('my-title');
  });

  it('unstyled removes the base class but keeps the consumer className and data-*', () => {
    render(
      <CookieBanner
        categories={CATEGORIES}
        onConsent={() => {}}
        unstyled
        className="my-banner"
        data-testid="banner"
      />
    );
    const region = screen.getByTestId('banner');
    expect(region.className).toBe('my-banner');
    expect(region.getAttribute('data-fkc-position')).toBe('bottom');
  });

  it('puts style={{ marginTop: 4 }} on the root', () => {
    renderBanner({ style: { marginTop: 4 } });
    expect(screen.getByRole('region').style.marginTop).toBe('4px');
  });
});
