import type { DocsPageDef } from '../docs';
import { ptGettingStarted } from './pt-getting-started';
import { ptGuides } from './pt-guides';
import { ptPatterns } from './pt-patterns';

/** TASK-064: Portuguese body for every published guide page. */
export const ptPages: Record<string, DocsPageDef> = Object.fromEntries(
  [...ptGettingStarted, ...ptGuides, ...ptPatterns].map((page) => [page.slug, page])
);
