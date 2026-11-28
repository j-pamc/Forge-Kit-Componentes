# @forgekc/styles

Layered CSS for ForgeKC: generated tokens, reset/base/print, themes and one
`@layer fkc.components` file per component. Everything under `dist/` is built
from `src/` — do not edit it by hand.

The default entry still ships every component:

```ts
import '@forgekc/styles'; // equivalent to '@forgekc/styles/forgekc.css'
```

## Import only what you use

Import the base entry once, then only the components you render. Base carries the layer order, tokens, reset, shared utilities and the popover/menu/select surface that several overlays depend on:

```ts
import '@forgekc/styles/base.css';
import '@forgekc/styles/components/button.css';
import '@forgekc/styles/components/card.css';
```

Each component file contains only its own rules. When it references another component's classes, that dependency is listed in `dist/components/manifest.json` under `dependsOn`; import those entries too:

```json
{
  "button-group": { "file": "./components/button-group.css", "dependsOn": ["button"] }
}
```
