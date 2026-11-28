/** Small formatting helpers shared by the data and planning components. */

export const mergeClass = (...values: Array<string | false | null | undefined>): string =>
  values.filter(Boolean).join(' ');

/** Replace `{name}` placeholders; unknown keys are left untouched. */
export const fillTemplate = (
  template: string,
  values: Record<string, string | number>
): string =>
  template.replace(/\{([a-zA-Z]+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );

/** At most two initials of a person's name. */
export const initials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();
