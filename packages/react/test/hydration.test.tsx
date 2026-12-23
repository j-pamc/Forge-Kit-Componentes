/**
 * Server render + hydration: components that read the browser (media queries, storage)
 * must hydrate without a mismatch, then switch to the real value.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { Carousel, CookieBanner, Navbar, Resizable } from '../src';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const original = window.matchMedia;

afterEach(() => {
  window.matchMedia = original;
  window.localStorage.clear();
  document.body.innerHTML = '';
});

/** A wide desktop with reduced motion: every media query the components ask answers as a desktop would. */
function desktop() {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false
  })) as unknown as typeof window.matchMedia;
}

/** Renders like a server (no media queries, empty storage), then sets up the browser and hydrates. */
async function hydrate(element: ReactElement, browser: () => void) {
  window.matchMedia = undefined as unknown as typeof window.matchMedia;
  window.localStorage.clear();
  const container = document.createElement('div');
  container.innerHTML = renderToString(element);
  browser();
  document.body.append(container);
  const errors: unknown[] = [];
  const spy = vi.spyOn(console, 'error').mockImplementation((...args) => errors.push(args));
  await act(async () => {
    hydrateRoot(container, element, { onRecoverableError: (error) => errors.push(error) });
  });
  spy.mockRestore();
  return { container, errors };
}

const messages = (errors: unknown[]) => errors.map((e) => String(Array.isArray(e) ? e[0] : e).slice(0, 160));

describe('hydration', () => {
  it('Navbar on a desktop hydrates the server markup, then drops the phone drawer', async () => {
    const { container, errors } = await hydrate(
      <Navbar brand="Apollo" items={[{ id: 'a', label: 'Projects', href: '/projects' }]} />,
      desktop
    );
    expect(messages(errors)).toEqual([]);
    expect(container.querySelector('.fkc-drawer')).toBeNull();
  });

  it('a stored cookie answer hydrates, then hides the banner', async () => {
    const { container, errors } = await hydrate(
      <CookieBanner storageKey="fkc-consent" categories={[{ id: 'necessary', label: 'Necessary', required: true }]} onConsent={() => {}} />,
      () => window.localStorage.setItem('fkc-consent', JSON.stringify({ accepted: ['necessary'], asked: ['necessary'] }))
    );
    expect(messages(errors)).toEqual([]);
    expect(container.querySelector('.fkc-cookie-banner')).toBeNull();
  });

  it('a stored Resizable size hydrates, then applies', async () => {
    const { container, errors } = await hydrate(<Resizable persist="split" start={<p>A</p>} end={<p>B</p>} />, () =>
      window.localStorage.setItem('fkc-resizable:split', '30')
    );
    expect(messages(errors)).toEqual([]);
    expect((container.querySelector('.fkc-resizable') as HTMLElement).getAttribute('style')).toContain('30');
  });

  it('Carousel with reduced motion hydrates', async () => {
    const { errors } = await hydrate(
      <Carousel label="Photos" slides={[{ id: '1', content: <p>One</p> }, { id: '2', content: <p>Two</p> }]} />,
      desktop
    );
    expect(messages(errors)).toEqual([]);
  });
});
