/**
 * ForgeKC core icon set: original simple geometry on a 24x24 grid, stroked by the component.
 * Style guide and naming rules: spec/components/Icon.md. Legal: legal/clean-room.md 10.4.
 */

export interface IconDefinition {
  /** SVG path data for a 0 0 24 24 viewBox, stroked by the component. */
  readonly d: string;
  /** Fill the shape instead of stroking it. */
  readonly fill?: boolean;
}

const drawings = {
  'chevron-down': { d: 'M6 9l6 6 6-6' },
  'chevron-up': { d: 'M6 15l6-6 6 6' },
  'chevron-left': { d: 'M15 6l-6 6 6 6' },
  'chevron-right': { d: 'M9 6l6 6-6 6' },
  check: { d: 'M4 12.5l5 5L20 6.5' },
  x: { d: 'M6 6l12 12M18 6L6 18' },
  plus: { d: 'M12 5v14M5 12h14' },
  minus: { d: 'M5 12h14' },
  search: { d: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM21 21l-4.2-4.2' },
  calendar: { d: 'M5 5h14v15H5zM5 9h14M8 3v4M16 3v4' },
  menu: { d: 'M4 7h16M4 12h16M4 17h16' },
  info: { d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01' },
  alert: { d: 'M12 4L2.5 20.5h19zM12 10v5M12 17.5h.01' },
  'arrow-right': { d: 'M4 12h16M14 6l6 6-6 6' },
  'arrow-left': { d: 'M20 12H4M10 6l-6 6 6 6' },
  trash: { d: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6' },
  home: { d: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6' },
  user: { d: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0' },
  globe: {
    d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.4 2.4 3.6 5.4 3.6 9s-1.2 6.6-3.6 9c-2.4-2.4-3.6-5.4-3.6-9s1.2-6.6 3.6-9z'
  },
  copy: { d: 'M9 9h11v11H9zM4 4h11v3M4 4v11h3' },
  sun: {
    d: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'
  },
  moon: { d: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z' },
  monitor: { d: 'M4 5h16v11H4zM12 16v4M8 20h8' },
  eye: {
    d: 'M3 12C6 7 9 6 12 6C15 6 18 7 21 12C18 17 15 18 12 18C9 18 6 17 3 12zM9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0'
  },
  'eye-off': {
    d: 'M3 12C6 7 9 6 12 6C15 6 18 7 21 12C18 17 15 18 12 18C9 18 6 17 3 12zM9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M4 4l16 16'
  },
  filter: { d: 'M3 4h18l-7 8v9h-4v-9z' },
  sort: { d: 'M8 20V5M4 9l4-4 4 4M16 4v15M12 15l4 4 4-4' },
  'more-horizontal': {
    d: 'M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'
  },
  'more-vertical': {
    d: 'M11 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'
  },
  upload: { d: 'M4 17v4h16v-4M12 16V4M7 9l5-5 5 5' },
  download: { d: 'M4 17v4h16v-4M12 4v12M7 11l5 5 5-5' },
  'external-link': { d: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6' },
  settings: {
    d: 'M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0M18 12h2M6 12H4M12 18v2M12 6V4M16 16l1.4 1.4M8 16l-1.4 1.4M8 8L6.6 6.6M16 8l1.4-1.4'
  },
  grip: {
    d: 'M7 8a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M15 8a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M7 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M15 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M7 16a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M15 16a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'
  },
  play: { d: 'M7 4l12 8-12 8z' },
  pause: { d: 'M9 5v14M15 5v14' },
  maximize: { d: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' },
  minimize: { d: 'M9 4v4H5M15 4v4h4M9 20v-4H5M15 20v-4h4' },
  'zoom-in': {
    d: 'M4 10a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M15 15l5 5M10 7v6M7 10h6'
  },
  'zoom-out': {
    d: 'M4 10a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M15 15l5 5M7 10h6'
  },
  refresh: {
    d: 'M4 12a8 8 0 0 1 13.7-5.7M20 12a8 8 0 0 1 -13.7 5.7M18 3v4h-4M6 21v-4h4'
  },
  edit: { d: 'M4 20l1-4L16 5l3 3L8 19zM13 8l3 3' },
  link: {
    d: 'M9 15l6-6M12 8l1-1a3 3 0 0 1 4.2 4.2l-1 1M12 16l-1 1a3 3 0 0 1 -4.2-4.2l1-1'
  },
  image: {
    d: 'M4 5h16v14H4zM8.5 10a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0M4 17l5-5 4 4 3-3 4 4'
  },
  file: { d: 'M6 3h8l4 4v14H6zM14 3v4h4' },
  folder: { d: 'M3 6h6l2 2h10v11H3z' },
  star: {
    d: 'M12 3.5L14.06 9.17L20.08 9.37L15.33 13.08L17 18.88L12 15.5L7 18.88L8.67 13.08L3.92 9.37L9.94 9.17Z'
  },
  heart: {
    d: 'M12 20C8 17 4 13.5 4 9.5C4 7 6 5 8.5 5C10 5 11.2 5.8 12 7c.8-1.2 2-2 3.5-2C18 5 20 7 20 9.5c0 4-4 7.5-8 10.5z'
  },
  bell: {
    d: 'M6 17h12l-1.5-2.5V10a4.5 4.5 0 0 0 -9 0v4.5zM11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'
  },
  clock: { d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 7v5l3.5 2' },
  gear: {
    d: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0 -7M12 2.5l1.6 2.2 2.6-.8.2 2.7 2.5 1.2-1.6 2.2 1.6 2.2-2.5 1.2-.2 2.7-2.6-.8L12 21.5l-1.6-2.2-2.6.8-.2-2.7-2.5-1.2 1.6-2.2-1.6-2.2 2.5-1.2.2-2.7 2.6.8z'
  },
  script: { d: 'M7 4h8a2 2 0 0 1 2 2v1H7zM7 7h10v10a3 3 0 0 1-3 3H8a1 1 0 0 1-1-1zM9 11h6M9 14h6' },
  envelope: { d: 'M3 5h18v14H3zM3 6l9 7 9-7' },
  'envelope-open': { d: 'M3 10l9-6 9 6v9H3zM3 10l9 6 9-6M3 19l6-5M21 19l-6-5' },
  'check-circle': { d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M8 12l3 3 5-6' },
  'x-circle': { d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M9 9l6 6M15 9l-6 6' },
  'x-circle-thin': { d: 'M5 12a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M9.5 9.5l5 5M14.5 9.5l-5 5' },
  'alert-triangle': { d: 'M12 4L3 20h18zM12 10v4M12 17h.01' },
  'user-plus': { d: 'M6 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M3 20a7 7 0 0 1 14 0M17 8h4M19 6v4' },
  'log-out': { d: 'M10 4H4v16h6M10 12h10M17 8l4 4-4 4' },
  mail: { d: 'M3 6h18v12H3zM3 7l9 6 9-6' },
  phone: {
    d: 'M5 4a1 1 0 0 0 -1 1c0 8.3 6.7 15 15 15a1 1 0 0 0 1-1v-3a1 1 0 0 0 -.7-1l-4-1a1 1 0 0 0 -1 .4l-1.5 2A14 14 0 0 1 8 10.5l2-1.5a1 1 0 0 0 .4-1l-1-4A1 1 0 0 0 8.5 3z'
  },
  lock: { d: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5zM12 14v3' },
  unlock: { d: 'M7 11V8a5 5 0 0 1 10 0M5 11h14v9H5zM12 14v3' },
  list: { d: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01' },
  grid: { d: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
  columns: { d: 'M4 4h6v16H4zM14 4h6v16h-6z' },
  sidebar: { d: 'M3 5h18v14H3zM9 5v14' },
  // Table edits: a light 2x2 table with a plus where a row or column is added,
  // and the band with a small x beside it for deletions.
  'table-row-above': { d: 'M4 11h16v10H4zM4 16h16M12 11v10M12 2v6M9 5h6' },
  'table-row-below': { d: 'M4 3h16v10H4zM4 8h16M12 3v10M12 16v6M9 19h6' },
  'table-column-left': { d: 'M11 4h10v16H11zM16 4v16M11 12h10M2 12h6M5 9v6' },
  'table-column-right': { d: 'M3 4h10v16H3zM8 4v16M3 12h10M16 12h6M19 9v6' },
  'table-row-delete': { d: 'M2 8h13v8H2zM8.5 8v8M15.5 9.5l5 5M20.5 9.5l-5 5' },
  'table-column-delete': { d: 'M8 2h8v12H8zM8 8h8M9.5 16.5l5 5M14.5 16.5l-5 5' },
  'table-delete': { d: 'M2 2h13v13H2zM2 8.5h13M8.5 2v13M16 16l5 5M21 16l-5 5' },
  bold: { d: 'M7 5h5.5a3.5 3.5 0 0 1 0 7H7zM7 12h6.5a3.5 3.5 0 0 1 0 7H7zM7 5v14' },
  italic: { d: 'M10 5h8M6 19h8M14 5l-4 14' },
  underline: { d: 'M7 4v7a5 5 0 0 0 10 0V4M5 20h14' },
  strikethrough: {
    d: 'M5 12h14M8 7.5c1-1.8 2.3-2.5 4-2.5 2.4 0 3.8 1.3 4 3M16 16.5c-1 1.8-2.3 2.5-4 2.5-2.4 0-3.8-1.3-4-3'
  },
  'list-bullet': {
    d: 'M4 5.5l1 1-1 1-1-1zM4 11.5l1 1-1 1-1-1zM4 17.5l1 1-1 1-1-1zM9 6h11M9 12h11M9 18h11'
  },
  'list-ordered': {
    d: 'M10 6h10M10 12h10M10 18h10M4.5 4l2-1v5M4 11a1.5 1.5 0 0 1 2.5 1L4.5 14H7M4.5 17h2a1.2 1.2 0 0 1 0 2.4h-2a1.2 1.2 0 0 1 0 2.4h2'
  },
  'align-left': { d: 'M4 6h16M4 10h10M4 14h16M4 18h10' },
  'align-center': { d: 'M4 6h16M7 10h10M4 14h16M7 18h10' },
  'align-right': { d: 'M4 6h16M10 10h10M4 14h16M10 18h10' },
  quote: { d: 'M9 6c-3 1-4 3-4 6h4v6H4v-6M19 6c-3 1-4 3-4 6h4v6h-5v-6' },
  code: { d: 'M9 8l-4 4 4 4M15 8l4 4-4 4M13 5l-2 14' },
  heading: { d: 'M7 5v14M17 5v14M7 12h10' },
  eraser: { d: 'M9 6l9 9-5 5H8l-4-4zM13 20h8' },
  undo: { d: 'M9 8H4V3M4 8a8 8 0 1 1 0 8' },
  redo: { d: 'M15 8h5V3M20 8a8 8 0 1 0 0 8' },
  palette: {
    d: 'M12 3a9 9 0 0 0 0 18c1.2 0 2-.9 2-1.8 0-.7-.4-1.2-.4-1.8 0-.9.7-1.6 1.6-1.6H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3zM7 9h.01M10 6h.01M15 7h.01M8 14h.01'
  }
} as const satisfies Record<string, IconDefinition>;

export type IconName = keyof typeof drawings;

export const iconNames = Object.keys(drawings) as IconName[];

/** Former camelCase names. Each resolves to the kebab-case icon and shares its drawing. */
export const iconAliases = {
  tableRowAbove: 'table-row-above',
  tableRowBelow: 'table-row-below',
  tableColumnLeft: 'table-column-left',
  tableColumnRight: 'table-column-right',
  tableRowDelete: 'table-row-delete',
  tableColumnDelete: 'table-column-delete',
  tableDelete: 'table-delete'
} as const satisfies Record<string, IconName>;

export type IconAliasName = keyof typeof iconAliases;

/** Canonical name for a core icon or an alias; unknown names are returned unchanged. */
export function resolveIconName(name: string): string {
  return (iconAliases as Record<string, string>)[name] ?? name;
}

/** Lookup by canonical name or alias. `iconNames` lists the canonical names only. */
export const icons = {
  ...drawings,
  tableRowAbove: drawings['table-row-above'],
  tableRowBelow: drawings['table-row-below'],
  tableColumnLeft: drawings['table-column-left'],
  tableColumnRight: drawings['table-column-right'],
  tableRowDelete: drawings['table-row-delete'],
  tableColumnDelete: drawings['table-column-delete'],
  tableDelete: drawings['table-delete']
} as const satisfies Record<string, IconDefinition>;
