// @vitest-environment jsdom
import { createRequire } from 'node:module';
import fs from 'node:fs';
import Module from 'node:module';
import path from 'node:path';
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const siteDir = path.join(__dirname, '..');
const req = createRequire(import.meta.url);

/**
 * The site tsconfig keeps JSX for Next, so the test compiles the two TSX
 * modules it renders with the same SWC the site build uses.
 */
const swc = req('next/dist/build/swc') as {
  transformSync: (source: string, options: Record<string, unknown>) => { code: string };
};

const compile = (mod: NodeModule, filename: string) => {
  const { code } = swc.transformSync(fs.readFileSync(filename, 'utf8'), {
    filename,
    jsc: {
      parser: { syntax: 'typescript', tsx: filename.endsWith('.tsx') },
      transform: { react: { runtime: 'automatic' } },
      target: 'es2022'
    },
    module: { type: 'commonjs' }
  });
  (mod as NodeModule & { _compile: (source: string, file: string) => void })._compile(code, filename);
};

beforeAll(() => {
  req.extensions['.tsx'] = compile;
  req.extensions['.ts'] = compile;
  req.extensions['.css'] = (mod: NodeModule) => {
    mod.exports = {};
  };
  const moduleWithResolve = Module as unknown as {
    _resolveFilename: (request: string, parent: NodeModule, ...rest: unknown[]) => string;
  };
  const originalResolve = moduleWithResolve._resolveFilename;
  moduleWithResolve._resolveFilename = function (request: string, parent: NodeModule, ...rest: unknown[]) {
    return originalResolve.call(
      this,
      request.startsWith('@/') ? path.join(siteDir, request.slice(2)) : request,
      parent,
      ...rest
    );
  };
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

interface Embedding {
  callback: IntersectionObserverCallback;
  options?: IntersectionObserverInit;
  element?: Element;
  disconnected: boolean;
  trigger?: () => void;
}

const embeddings: Embedding[] = [];

class MockIntersectionObserver {
  readonly root = null;
  readonly rootMargin: string;
  readonly thresholds: number[] = [];
  private readonly entry: Embedding;

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.rootMargin = options?.rootMargin ?? '0px';
    this.entry = { callback, options, disconnected: false };
    this.entry.trigger = () => this.intersect();
    embeddings.push(this.entry);
  }

  observe(element: Element) {
    this.entry.element = element;
  }

  unobserve() {}

  disconnect() {
    this.entry.disconnected = true;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  intersect() {
    this.entry.callback(
      [{ isIntersecting: true, target: this.entry.element } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    );
  }
}

afterEach(() => {
  embeddings.length = 0;
  vi.unstubAllGlobals();
});

/** Render the real index page with a stubbed preview, so mounts are observable. */
async function renderIndex(): Promise<{ host: HTMLElement; root: Root }> {
  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
  const previewPath = req.resolve(path.join(siteDir, 'components/component-preview.tsx'));
  req.cache[previewPath] = {
    id: previewPath,
    filename: previewPath,
    loaded: true,
    exports: {
      ComponentPreview: ({ name }: { name: string }) =>
        createElement('span', { 'data-preview': name }, 'live preview')
    },
    children: [],
    paths: []
  } as unknown as NodeModule;

  const { ComponentIndex } = req(path.join(siteDir, 'components/component-index.tsx')) as {
    ComponentIndex: (props: { locale: 'en' }) => ReactElement;
  };
  const { SiteChromeContext } = req(path.join(siteDir, 'lib/site-chrome-context.tsx')) as {
    SiteChromeContext: React.Context<unknown>;
  };
  const { componentCount } = req(path.join(siteDir, 'lib/component-list.ts')) as {
    componentCount: number;
  };

  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(
      createElement(
        SiteChromeContext.Provider,
        { value: { locale: 'en', t: {}, base: '', nav: [], groups: [], componentCount } },
        createElement(ComponentIndex, { locale: 'en' })
      )
    );
  });
  expect(host.querySelectorAll('.site-component-list > li')).toHaveLength(componentCount);
  return { host, root };
}

describe('component index thumbnails', () => {
  // The suite renders the full ~105-card catalogue in jsdom (seconds under CPU contention).
  it('renders exactly one link per card and a quiet, accessible thumb', async () => {
    const { host, root } = await renderIndex();
    try {
      const cards = [...host.querySelectorAll<HTMLElement>('.site-component-list > li')];
      expect(cards.length).toBeGreaterThan(70);
      for (const card of cards) {
        expect(card.querySelectorAll('a')).toHaveLength(1);
        expect(card.querySelector('a')?.textContent).toContain('Open the ');
        expect(card.querySelector('.site-component-list__arrow')).toBeTruthy();
        const thumb = card.querySelector<HTMLElement>('.site-component-thumb');
        expect(thumb).toBeTruthy();
        expect(thumb?.hasAttribute('inert')).toBe(true);
        expect(thumb?.getAttribute('aria-hidden')).toBe('true');
        expect(thumb?.querySelector('.site-component-thumb__placeholder')).toBeTruthy();
      }
      // The link is a sibling of the thumb, never its parent.
      expect(host.querySelector('.site-component-thumb a')).toBeNull();
    } finally {
      root.unmount();
      host.remove();
    }
  }, 60_000);

  it('does not mount a preview until its thumb intersects', async () => {
    const { host, root } = await renderIndex();
    try {
      expect(host.querySelectorAll('[data-preview]')).toHaveLength(0);
      const thumbs = host.querySelectorAll('.site-component-thumb');
      const thumbObservers = embeddings.filter((entry) =>
        entry.element?.classList.contains('site-component-thumb')
      );
      expect(thumbObservers).toHaveLength(thumbs.length);

      const first = thumbObservers[0];
      expect(first).toBeTruthy();
      await act(async () => {
        first!.trigger?.();
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      });

      const mounted = host.querySelectorAll('[data-preview]');
      expect(mounted).toHaveLength(1);
      expect(mounted[0]?.getAttribute('data-preview')).toBeTruthy();
      expect(first!.disconnected).toBe(true);
      expect(thumbObservers.filter((entry) => entry.disconnected)).toHaveLength(1);
      expect(host.querySelector('.site-component-card .site-component-thumb__placeholder')).toBeTruthy();
    } finally {
      root.unmount();
      host.remove();
    }
  }, 60_000);
});
