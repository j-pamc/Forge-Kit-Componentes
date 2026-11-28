import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'customize-components',
  title: 'Customizing components',
  intro:
    'ForgeKC describes nine customization surfaces, but the React Button implements only the ones on this page. Each section uses the real Button API: tokens, parts, data attributes, className, asChild and texts, followed by the surfaces that are documented but not built.',
  sections: [
    {
      id: 'tokens',
      title: '1. Tokens per component',
      body: 'The Button token block is set on .fkc-button in packages/styles/src/components/button.css, inside @layer fkc.components. The declared names are in packages/react/src/Button/component.json. Set a property on a wrapper class and the root and every part inherit it.',
      bullets: [
        'Declared in the contract: --fkc-button-bg, --fkc-button-bg-hover, --fkc-button-fg, --fkc-button-radius, --fkc-button-min-h, --fkc-button-padding-x, --fkc-button-font-size, --fkc-button-transition, --fkc-button-spinner-size.',
        'The stylesheet also uses --fkc-button-bg-active, --fkc-button-border-color and --fkc-button-lift; those three are not listed in component.json.',
        'Size selectors such as [data-fkc-size="sm"] and the variant selectors re-declare some tokens. Load your CSS after the bundle; unlayered CSS wins over the fkc layers.'
      ],
      code: `/* after @forgekc/styles */
.checkout .fkc-button {
  --fkc-button-radius: var(--fkc-radius-lg);
  --fkc-button-min-h: var(--fkc-control-h-lg);
  --fkc-button-padding-x: var(--fkc-space-6);
}`
    },
    {
      id: 'parts-and-classes',
      title: '2. Parts and classes',
      body: 'Button renders the root class fkc-button and the four parts declared in packages/react/src/Button/component.json: root, icon, label and spinner. The stylesheet has rules for .fkc-button, .fkc-button__label, .fkc-button__icon and .fkc-button__spinner.',
      bullets: [
        'fullWidth adds the modifier class fkc-button--full next to fkc-button.',
        'An end icon adds fkc-button__icon--end to the icon part; the stylesheet has no rule for that modifier.',
        'There is no classNames prop for the individual parts. Target the part class in your own CSS instead.'
      ],
      code: `.fkc-button__icon {
  inline-size: var(--fkc-size-14);
  block-size: var(--fkc-size-14);
}

.fkc-button__label {
  letter-spacing: .01em;
}`
    },
    {
      id: 'data-attributes',
      title: '3. Data attributes',
      body: 'Button writes its state as data attributes in packages/react/src/Button.tsx, so CSS can target the state without a class name. Variant and size are always present; loading and disabled are present only when true, with an empty value.',
      bullets: [
        'data-fkc-variant holds primary, secondary, outline, ghost, danger or link. data-fkc-size holds sm, md or lg.',
        'data-fkc-loading adds aria-busy="true", renders the spinner and blocks clicks.',
        'data-fkc-disabled renders the native disabled attribute by default. With focusableWhenDisabled it renders aria-disabled="true" instead and keeps focus.',
        'Button does not emit data-fkc-invalid or data-fkc-selected today.'
      ],
      code: `.fkc-button[data-fkc-variant="ghost"][data-fkc-size="sm"] {
  --fkc-button-padding-x: var(--fkc-space-2);
}

.fkc-button[data-fkc-loading] .fkc-button__label {
  letter-spacing: .04em;
}`
    },
    {
      id: 'class-name',
      title: '4. className',
      body: 'className is the per-instance class hook in ButtonProps. Button builds the string as fkc-button, then fkc-button--full when fullWidth is true, then className, so your class comes last in the DOM and can override on equal specificity.',
      bullets: [
        'The example below renders class="fkc-button fkc-button--full checkout-submit".',
        'className is applied to the root only; it is not copied to the label, icon or spinner parts.',
        'Use a descendant selector to style a part inside that instance.'
      ],
      code: `<Button className="checkout-submit" fullWidth>
  Pay
</Button>

/* .checkout-submit .fkc-button__label { ... } */`
    },
    {
      id: 'as-child',
      title: '5. asChild',
      body: 'asChild renders the single child element instead of a button, using cloneElement in packages/react/src/Button.tsx. The child keeps its own props, such as href, and receives the Button classes, data attributes and the click guard.',
      bullets: [
        'A non-element child logs "[ForgeKC] <Button asChild> requires exactly one child element." in development and renders nothing.',
        'With loading or disabled the child receives aria-disabled="true"; the child remains the interactive element.',
        'This is the supported way to use a router link with Button styling.'
      ],
      code: `import Link from 'next/link';
import { Button } from '@forgekc/react';

<Button asChild>
  <Link href="/new">New</Link>
</Button>`
    },
    {
      id: 'texts',
      title: '6. Texts',
      body: 'Button has one text, button.loading, used by the loading status region. The order in Button.tsx is the texts.loading prop, then the provider value for button.loading, then the English registry read with messagesFor("button"). The provider merges the language pack and its texts prop, so a locale pack supplies the same key.',
      bullets: [
        'The English default is "Loading.", read from the built-in message catalog.',
        'Set texts on the provider for the whole application, or on one Button instance for a single label.',
        'The loading text is rendered in a visually hidden element with role="status"; the visible label keeps the accessible name.'
      ],
      code: `<Button loading texts={{ loading: 'A guardar…' }}>
  Guardar
</Button>

<ForgeKCProvider texts={{ 'button.loading': 'A guardar…' }}>
  <App />
</ForgeKCProvider>`
    },
    {
      id: 'not-implemented',
      title: '7. What is not implemented',
      body: 'The nine surfaces are the target contract. The fields of the component schema describe the published names, not runtime props, and these surfaces are missing in the React package today.',
      bullets: [
        'classNames: no React component accepts it. Only className on the root exists.',
        'slots and unstyled: no component exposes them, so classes cannot be removed through a prop.',
        'components.variants: neither Button nor ForgeKCProvider reads it. variant is the six-value union in packages/react/src/Button.tsx; a new value needs a code and CSS change.',
        'components.defaults.Button: config reaches the provider, but only the shortcuts key is read in packages/react/src/context.tsx, so the defaults are fixed in Button.tsx.',
        'Shortcuts: Button declares shortcuts: [] in component.json, so there is nothing to remap.',
        'Responsive and persistence: Button has no persist prop and no responsive token. fullWidth is the only width control.',
        'eject: A forgekc eject command is planned, but there is no CLI package yet; packages contains behaviors, core, react, styles and tokens.'
      ]
    }
  ]
};
