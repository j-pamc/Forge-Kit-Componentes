/** Text helpers shared by the flow views and the editor. */
export const fill = (template: string, values: Record<string, string | undefined>) =>
  template.replace(/\{([a-zA-Z]+)\}/g, (match, key: string) => values[key] ?? match);

export const pascal = (value: string) => value.replace(/(^|-)([a-z])/g, (_, __, letter: string) => letter.toUpperCase());
