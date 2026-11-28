import { describe, expect, it } from 'vitest';
import { componentNameFromSlug, componentNames, componentSlug } from '../lib/catalog';
import { docsPage } from '../lib/docs';

/** Copy inputs the docs pages render as library components and real links. */
describe('docs pages built with the library', () => {
  it.each(['Breadcrumb', 'Scrollspy', 'Code', 'Tabs', 'Sidebar', 'Navbar', 'Command'])(
    '%s has a component page for the "built with" credit',
    (name) => {
      expect(componentNames).toContain(name);
      expect(componentNameFromSlug(componentSlug(name))).toBe(name);
    }
  );

  it('the providers guide links to the Scrollspy component page by path', () => {
    const section = docsPage('providers')?.sections.find((item) => item.id === 'scrollspy');
    expect(section?.body).toContain('/docs/components/scrollspy');
  });
});
