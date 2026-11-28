import data from '@forgekc/cli/templates.json';

/** Ids that have a page under /docs/templates: the projects first, then every screen. */
export const templateIds: string[] = [...data.projects.map((item) => item.id), ...data.catalog.map((item) => item.id)];

export const templateTitle = (id: string): string | undefined =>
  [...data.projects, ...data.catalog].find((item) => item.id === id)?.title;
