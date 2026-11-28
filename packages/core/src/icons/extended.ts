import type { IconDefinition } from '../icons';

/** Extended catalogue, drawn from primitives on a 24x24 grid. Register with `ForgeKCProvider icons={extendedIcons}`. */
const groups = {
  arrows: {
    'arrow-up': { d: 'M12 20V4M5 11l7-7 7 7' },
    'arrow-down': { d: 'M12 4v16M5 13l7 7 7-7' },
    'arrow-up-left': { d: 'M17 17L7 7M16 7H7v9' },
    'arrow-up-right': { d: 'M7 17L17 7M8 7h9v9' },
    'arrow-down-left': { d: 'M17 7L7 17M16 17H7V8' },
    'arrow-down-right': { d: 'M7 7l10 10M17 8v9H8' },
    'chevrons-left': { d: 'M11 7l-5 5 5 5M18 7l-5 5 5 5' },
    'chevrons-right': { d: 'M13 7l5 5-5 5M6 7l5 5-5 5' },
    'chevrons-up': { d: 'M7 11l5-5 5 5M7 18l5-5 5 5' },
    'chevrons-down': { d: 'M7 6l5 5 5-5M7 13l5 5 5-5' },
    move: { d: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3' },
    'corner-up-left': { d: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 6 6v5' },
    'rotate-cw': { d: 'M20 12a8 8 0 1 1-2.35-5.65M17.66 2.7v3.64h-3.64' },
    'rotate-ccw': { d: 'M4 12a8 8 0 1 0 2.35-5.65M6.34 2.7v3.64h3.64' }
  },
  actions: {
    paste: { d: 'M9 4h6v3H9zM8 5H5v16h14V5h-3M9 12h6M9 16h6' },
    cut: { d: 'M5.5 7a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M5.5 17a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M10 8.5L20 19M10 15.5L20 5' },
    save: { d: 'M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6' },
    share: { d: 'M3.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M15.5 6a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M15.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M8.5 10.8L15.5 6.8M8.5 13.2L15.5 17.2' },
    print: { d: 'M7 9V3h10v6M6 18H4V9h16v9h-2M7 14h10v7H7z' },
    archive: { d: 'M3 4h18v5H3zM5 9v11h14V9M9 13h6' },
    pin: { d: 'M9 3h6l-1 6 3 3H7l3-3zM12 12v9' },
    unlink: { d: 'M9 15l-2 2a3 3 0 0 1-4.2-4.2l2-2M15 9l2-2a3 3 0 0 1 4.2 4.2l-2 2M3 3l18 18' },
    replace: { d: 'M4 8h13l-3-3M20 16H7l3 3' },
    bookmark: { d: 'M7 3h10v18l-5-4-5 4z' },
    crop: { d: 'M6 2v16h16M2 6h16v16' },
    wand: { d: 'M4 20L14 10M15 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 12h.01' }
  },
  files: {
    'folder-open': { d: 'M3 6h6l2 2h10v4M3 19l3-8h16l-3 8z' },
    'folder-plus': { d: 'M3 6h6l2 2h10v11H3zM12 11v6M9 14h6' },
    'folder-minus': { d: 'M3 6h6l2 2h10v11H3zM9 14h6' },
    'file-text': { d: 'M6 3h8l4 4v14H6zM9 12h6M9 16h6' },
    'file-plus': { d: 'M6 3h8l4 4v14H6zM12 11v6M9 14h6' },
    'file-code': { d: 'M6 3h8l4 4v14H6zM10 12l-2 2 2 2M14 12l2 2-2 2' },
    paperclip: { d: 'M16 8l-6.5 6.5a2 2 0 0 0 2.8 2.8L19 10.8a4 4 0 0 0-5.7-5.7L6.8 11.6a6 6 0 0 0 8.5 8.5L20 15' }
  },
  communication: {
    chat: { d: 'M4 5h16v11H9l-5 4v-4H4z' },
    send: { d: 'M21 3L10 14M21 3l-7 18-4-7-7-4z' },
    at: { d: 'M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1' },
    inbox: { d: 'M3 13l3-8h12l3 8v7H3zM3 13h5l1 2h6l1-2h5' },
    megaphone: { d: 'M4 10v4h3l9 4V6L7 10zM19 9a3 3 0 0 1 0 6M7 14l1.5 5h2.5l-1-5' },
    'bell-off': { d: 'M9 17H5.5l1.5-2.5V10a4.5 4.5 0 0 1 .5-2M12 5.5a4.5 4.5 0 0 1 4.5 4.5v4.5M10 19a2 2 0 0 0 4 0M3 3l18 18' },
    'phone-call': { d: 'M14 4a6 6 0 0 1 6 6M14 8a2 2 0 0 1 2 2M5 3h4l2 5-2.5 2.5a11 11 0 0 0 5 5L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z' }
  },
  data: {
    'bar-chart': { d: 'M4 20h16M7 17v-6M12 17V7M17 17v-9' },
    'line-chart': { d: 'M4 4v16h16M7 15l4-4 3 3 6-6' },
    'pie-chart': { d: 'M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.5 9H15z' },
    table: { d: 'M3 4h18v16H3zM3 9h18M3 14h18M9 4v16' },
    database: { d: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3v12c0 1.7-3.6 3-8 3s-8-1.3-8-3zM4 6c0 1.7 3.6 3 8 3s8-1.3 8-3M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3' },
    server: { d: 'M3 4h18v7H3zM3 13h18v7H3zM7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6' },
    cloud: { d: 'M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10a4 4 0 0 1 .5 8z' },
    'cloud-off': { d: 'M3 3l18 18M7 18h10a4 4 0 0 0 .9-7.9A6 6 0 0 0 8.4 8.6' },
    activity: { d: 'M3 12h4l3-8 4 16 3-8h4' },
    layers: { d: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5' },
    'hard-drive': { d: 'M3 13l2.5-7h13L21 13v5H3zM3 13h18M7 16h.01M11 16h.01' },
    cpu: { d: 'M8 8h8v8H8zM10 3v3M14 3v3M10 18v3M14 18v3M3 10h3M3 14h3M18 10h3M18 14h3' },
    gauge: { d: 'M4 16a8 8 0 1 1 16 0M12 16l4-5' },
    hash: { d: 'M9 3L7 21M17 3l-2 18M4 9h17M3 15h17' }
  },
  media: {
    stop: { d: 'M6 6h12v12H6z' },
    'skip-back': { d: 'M5 5v14M19 5L9 12l10 7z' },
    'skip-forward': { d: 'M19 5v14M5 5l10 7-10 7z' },
    volume: { d: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11' },
    mute: { d: 'M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6' },
    mic: { d: 'M9 4a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3' },
    'mic-off': { d: 'M9 4a3 3 0 0 1 6 0v4M15 12a3 3 0 0 1-5.5 1.5M5 11a7 7 0 0 0 11.3 5.5M12 18v3M3 3l18 18' },
    camera: { d: 'M3 7h4l2-3h6l2 3h4v13H3zM12 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' },
    video: { d: 'M3 7h12v10H3zM15 11l6-4v10l-6-4z' },
    music: { d: 'M9 18V5l11-2v13M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z' },
    repeat: { d: 'M4 12V9a2 2 0 0 1 2-2h13l-3-3M20 12v3a2 2 0 0 1-2 2H5l3 3' },
    shuffle: { d: 'M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4l3 3-3 3M18 14l3 3-3 3' },
    headphones: { d: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM17 15h3v5h-3z' }
  },
  status: {
    'help-circle': { d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7V14M12 17.5h.01' },
    loader: { d: 'M12 3v4M12 17v4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M3 12h4M17 12h4M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8' },
    'alert-octagon': { d: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 8v5M12 16h.01' },
    'check-square': { d: 'M4 4h16v16H4zM8 12l3 3 5-6' },
    shield: { d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' },
    'shield-check': { d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5' },
    timer: { d: 'M12 6a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 14l2.5-2.5M9 2h6' },
    hourglass: { d: 'M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9M17 3c0 5-5 5-5 9s5 4 5 9' },
    wifi: { d: 'M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0M12 20h.01' },
    'wifi-off': { d: 'M3 3l18 18M8.5 16a5 5 0 0 1 4.6-1.3M2.5 9a14 14 0 0 1 4.2-2.6M14.6 5.4A14 14 0 0 1 21.5 9M5.5 12.5a9.5 9.5 0 0 1 4.4-2.6M12 20h.01' },
    battery: { d: 'M3 8h15v8H3zM18 10.5v3M6 11h8' },
    signal: { d: 'M4 20v-3M9 20v-7M14 20v-11M19 20V4' }
  },
  people: {
    users: { d: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.8M18 14a6 6 0 0 1 3 6' },
    'user-minus': { d: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 9h6' },
    'user-check': { d: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 10l2 2 4-4' },
    'user-x': { d: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 7l5 5M21 7l-5 5' },
    team: { d: 'M5 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM19 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 12.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20a3.5 3.5 0 0 1 6 0M16 20a3.5 3.5 0 0 1 6 0M8 20a4 4 0 0 1 8 0' },
    'id-card': { d: 'M3 5h18v14H3zM7 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 16a3 3 0 0 1 4-2.8M14 9h4M14 13h4' }
  },
  commerce: {
    cart: { d: 'M3 4h2.5l2.2 10.5h10.6L20.5 7H6.3M9 18.5h.01M17 18.5h.01' },
    bag: { d: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2' },
    tag: { d: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01' },
    'credit-card': { d: 'M3 6h18v12H3zM3 10h18M6 15h4' },
    receipt: { d: 'M5 3h14v18l-3-2-2.5 2-2.5-2-2.5 2-3-2zM9 8h6M9 12h6' },
    wallet: { d: 'M3 7h16v12H3zM3 7l13-3v3M15 13h6v3h-6z' },
    gift: { d: 'M4 9h16v4H4zM5 13v8h14v-8M12 9v12M12 9c-2-4-6-4-6-1.5S10 9 12 9zM12 9c2-4 6-4 6-1.5S14 9 12 9z' },
    package: { d: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10' },
    truck: { d: 'M2 6h12v11H2zM14 10h4l3 4v3h-7zM6 19.5h.01M18 19.5h.01' }
  },
  devices: {
    laptop: { d: 'M5 6h14v10H5zM2 19h20' },
    tablet: { d: 'M5 3h14v18H5zM11 18h2' },
    'phone-device': { d: 'M7 2h10v20H7zM11 18h2' },
    keyboard: { d: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10' },
    mouse: { d: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 3v6M5 9h14' },
    watch: { d: 'M8 6l1-4h6l1 4M8 18l1 4h6l1-4M7 8h10v8H7zM12 10v2.5l1.5 1' },
    speaker: { d: 'M7 2h10v20H7zM9.5 8.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M8.5 16.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0' }
  },
  editor: {
    'align-justify': { d: 'M4 6h16M4 10h16M4 14h16M4 18h16' },
    indent: { d: 'M10 6h10M10 12h10M10 18h10M4 9l3 3-3 3' },
    outdent: { d: 'M10 6h10M10 12h10M10 18h10M7 9l-3 3 3 3' },
    superscript: { d: 'M4 19l6-7M10 19l-6-7M15 11h3.5l-3.5 4h3.5' },
    subscript: { d: 'M4 8l6 7M10 8l-6 7M15 15h3.5l-3.5 4h3.5' },
    highlight: { d: 'M4 20h16M7 16l7-9 3 3-7 9zM14 7l2-3 3 3-2 3' },
    paragraph: { d: 'M10 20v-8a5 5 0 0 1 0-10h7M14 2v18' },
    type: { d: 'M5 6V4h14v2M12 4v16M9 20h6' },
    'table-merge': { d: 'M3 4h18v16H3zM3 12h18M12 7v3M9.5 8.5L12 11l2.5-2.5' },
    'table-split': { d: 'M3 4h18v16H3zM12 4v16' }
  },
  places: {
    'map-pin': { d: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' },
    map: { d: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v16M15 6v16' },
    building: { d: 'M5 3h10v18H5zM15 9h4v12h-4zM8 7h4M8 11h4M8 15h4' },
    flag: { d: 'M5 21V4M5 4h12l-2 4 2 4H5' },
    compass: { d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M15.5 8.5l-2 5-5 2 2-5z' },
    navigation: { d: 'M12 3l7 18-7-4-7 4z' },
    store: { d: 'M3 9l2-5h14l2 5v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 11v10h14V11' },
    car: { d: 'M3 13l2-6h14l2 6v5H3zM3 13h18M6 18h.01M18 18h.01' }
  }
} satisfies Record<string, Record<string, IconDefinition>>;

export type IconCategory = keyof typeof groups;

export type ExtendedIconName = {
  [C in IconCategory]: keyof (typeof groups)[C];
}[IconCategory];

/** The extended drawings, by name. */
export const extendedIcons = Object.assign({}, ...Object.values(groups)) as Record<
  ExtendedIconName,
  IconDefinition
>;

/** Category of every extended icon. */
export const iconCategories = Object.fromEntries(
  (Object.keys(groups) as IconCategory[]).flatMap((category) =>
    Object.keys(groups[category]).map((name) => [name, category])
  )
) as Record<ExtendedIconName, IconCategory>;

export const extendedCategories = Object.keys(groups) as IconCategory[];
