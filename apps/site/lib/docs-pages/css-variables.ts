import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'css-variables',
  title: 'CSS variables',
  intro:
    'Every visual decision in ForgeKC is a custom property on :root, grouped by tier and prefixed with --fkc-. This page lists the groups, shows how to override them, and explains why unlayered CSS wins without !important.',
  sections: [
    {
      id: 'token-tiers',
      title: 'Three tiers',
      body: 'Tokens follow a three-tier hierarchy. A component reads tier 2 tokens and defines its own tier 3 tokens; it never references a tier 1 primitive directly. Changing a theme means redefining tier 2.',
      bullets: [
        'Tier 1, primitive: --fkc-p-* (for example --fkc-p-brand-600). Consumed only by tier 2.',
        'Tier 2, semantic: --fkc-color-*, --fkc-space-*, --fkc-radius-*, --fkc-text-* and the other groups below. Consumed by components and by you.',
        'Tier 3, component: --fkc-<component>[-<part>]-<property>[-<state>] (for example --fkc-button-bg or --fkc-data-table-row-bg-selected). Consumed by that component only.'
      ],
      code: '.fkc-button {\n  --fkc-button-bg: var(--fkc-color-primary);\n  --fkc-button-min-h: var(--fkc-control-h-md);\n  background: var(--fkc-button-bg);\n  min-block-size: max(var(--fkc-button-min-h), var(--fkc-hit-min));\n}'
    },
    {
      id: 'token-groups',
      title: 'Groups that exist',
      body: 'The values are generated from packages/tokens/src/tokens.json into packages/tokens/dist/tokens.css, inside @layer fkc.tokens.',
      bullets: [
        'Colors: --fkc-p-{brand,neutral,green,amber,red,blue}-<step> for primitives, then --fkc-color-{primary,secondary,success,warning,danger,info,bg,surface,text,border,focus,...} with -hover, -active, -subtle, -text and -on- variants.',
        'Space: --fkc-space-0, -1, -2, -3, -4, -5, -6, -8, -10, -12, -16, from 0 to 4rem.',
        'Text: --fkc-text-xs to --fkc-text-5xl, plus --fkc-font-sans, --fkc-font-mono, --fkc-leading-tight, --fkc-leading-normal and --fkc-weight-regular to --fkc-weight-bold.',
        'Radius: --fkc-radius-base is the single control; --fkc-radius-sm, -md, -lg and -xl are calc() over it, and --fkc-radius-full is 9999px.',
        'Size: --fkc-size-<px> such as --fkc-size-16 or --fkc-size-512. The name is the pixel size at a 16px root; the value is written in rem.',
        'Stroke: --fkc-stroke-1 (1px) and --fkc-stroke-2 (2px) for rings and strokes that are not a plain border.',
        'Field: --fkc-field-w-sm (8rem), --fkc-field-w-md (14rem), --fkc-field-w-lg (24rem) and --fkc-field-max-w (32rem).',
        'Duration: --fkc-duration-fast (150ms), -normal (250ms) and -slow (400ms), with --fkc-ease-standard, -out and -in.'
      ]
    },
    {
      id: 'overriding-tokens',
      title: 'Override at :root or on a subtree',
      body: 'Set the same custom property on a selector. Because custom properties inherit, an override on a wrapper applies to everything inside it. Start from a tier 2 token so dark mode and the other axes keep working; hard-code a primitive only when the value must not follow the theme.',
      code: '/* whole document */\n:root {\n  --fkc-color-primary: var(--fkc-p-brand-700);\n  --fkc-radius-base: .25rem;\n}\n\n/* one panel, or one component instance */\n.promo {\n  --fkc-color-primary: var(--fkc-p-blue-600);\n  --fkc-color-on-primary: var(--fkc-p-neutral-0);\n}\n\n/* tier 3 token on a single element */\n.fkc-button[data-fkc-variant="danger"] {\n  --fkc-button-radius: var(--fkc-radius-full);\n}'
    },
    {
      id: 'mode-and-density',
      title: 'data-mode and data-density',
      body: 'The theme axes are attributes, not separate stylesheets. data-mode selects light or dark; :root without the attribute follows prefers-color-scheme. The dark block also matches a wrapper, so a scoped demo can show dark next to light.',
      bullets: [
        'data-mode="light" or data-mode="dark". Example: <html data-mode="dark">, or <section data-mode="dark"> for a subtree.',
        'data-density="compact" lowers --fkc-control-h-sm, -md and -lg to 1.5rem, 2rem and 2.5rem. It is generated for :root only, not for subtrees.',
        'data-contrast="high" and data-theme="high-contrast" switch to the high-contrast color set; they combine with data-mode.',
        '@media (pointer: coarse) raises --fkc-hit-min from 1.5rem to 2.75rem.',
        '@media (prefers-reduced-motion: reduce) sets all three --fkc-duration-* tokens to 1ms, so animations do not need their own media query.'
      ],
      code: ':root[data-density="compact"] {\n  --fkc-control-h-sm: 1.5rem;\n  --fkc-control-h-md: 2rem;\n  --fkc-control-h-lg: 2.5rem;\n}'
    },
    {
      id: 'layer-order',
      title: 'Layer order and why !important is unnecessary',
      body: 'All library CSS lives in named layers. The order is declared once, before any @layer rule, in packages/styles/src/layers.css. Declarations outside a layer always beat layered declarations, so plain user CSS wins even against a component rule with the same specificity.',
      code: '@layer fkc.reset, fkc.tokens, fkc.base, fkc.components, fkc.states;\n\n/* unlayered, so this wins over anything above */\n.fkc-button {\n  background: var(--fkc-color-secondary);\n}',
      bullets: [
        'Order: fkc.reset, then fkc.tokens, then fkc.base, then fkc.components, then fkc.states. Later layers win inside the layered set.',
        'The real focus rule sits in fkc.states so it beats components that set outline: none, without !important.',
        'With Tailwind v4, declare the ForgeKC layers before Tailwind\'s own layer statement.',
        'The layer statement must come before any @layer block; if it is missing, the first @layer block defines the order instead.'
      ]
    },
    {
      id: 'generated-values',
      title: 'Where the values come from',
      body: 'Token files are generated; do not edit the built CSS. packages/tokens/src/tokens.json is the DTCG source and packages/tokens/dist/tokens.css is the emitted output. Component CSS may only reference tokens: packages/styles/scripts/lint.mjs rejects a literal size in a --fkc-* property under components/, with 1px allowed as a border width.',
      code: '@layer fkc.tokens {\n  :root {\n    --fkc-radius-base: .5rem;\n    --fkc-radius-md: var(--fkc-radius-base);\n    --fkc-radius-lg: calc(var(--fkc-radius-base)*1.5);\n    --fkc-stroke-1: 1px;\n    --fkc-field-max-w: 32rem;\n  }\n}'
    }
  ]
};
