import { describe, expect, it } from 'vitest';
import {
  componentGroups,
  guideAliases,
  isRetired,
  pageNames
} from '../lib/catalog';
import { componentDoc } from '../lib/component-docs';
import { page } from '../lib/docs-pages/providers';

/** Scrollspy is the "On this page" index, not a utility hidden on the providers guide. */
describe('Scrollspy — back in the catalog', () => {
  it('is a Navigation page and no longer a retired guide alias', () => {
    const navigation = componentGroups.find((group) => group.id === 'navigation');
    expect(navigation?.items).toContain('Scrollspy');
    expect(pageNames).toContain('Scrollspy');
    expect(isRetired('Scrollspy')).toBe(false);
    expect(guideAliases.Scrollspy).toBeUndefined();
  });

  it('describes the component as on-this-page navigation', () => {
    expect(componentDoc('Scrollspy').description).toBe(
      'On this page navigation (table of contents) that highlights the section in view.'
    );
  });

  it('points the providers guide at the component page instead of duplicating the guide', () => {
    const section = page.sections.find((item) => item.id === 'scrollspy');
    expect(section?.body).toContain('/docs/components/scrollspy');
    expect(section?.bullets).toBeUndefined();
    expect(section?.code).toBeUndefined();
  });
});
