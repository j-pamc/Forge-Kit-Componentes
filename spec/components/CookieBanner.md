# Spec: CookieBanner

- Tier: A (Core) · configKey: `components.defaults.CookieBanner`
- Spec source: WAI-ARIA region landmark; WCAG 2.4.3; GDPR Art. 7
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/CookieBanner/component.json`

## 1. Purpose

Asks for cookie consent with accepting and rejecting equally easy, and lets the visitor choose optional categories before saving.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| categories | Array<{ id, label, description?, required? }> | — | **Required**; required categories can never be refused |
| onConsent | (accepted: string[]) => void | — | **Required**; receives the accepted ids on every choice, and once on mount when an answer is already stored |
| storageKey | string | `fkc-consent` | localStorage key that holds the saved answer |
| title | string | `cookieBanner.title` | Visible heading and accessible name of the region |
| description | string | `cookieBanner.description` | Supporting text under the title |
| position | `bottom` \| `top` | `bottom` | `data-fkc-position` on the root |
| texts | { acceptAll?, rejectAll?, customize?, save? } | registry | Overrides for the visible action texts |

## 3. Behaviour

1. Renders `role="region"` with `aria-label` from the title, plus Accept all, Reject all and Customize buttons sharing one class (same size and visual weight). Optional categories start unchecked.
2. Customize reveals a fieldset of checkboxes: required categories are checked and disabled, optional ones start unchecked. Save calls `onConsent` with the checked ids and always includes the required ones.
3. The accepted ids and every id that was asked about are stored as JSON (`{ accepted, asked }`) under `storageKey`. A returning visitor does not see the banner; `onConsent` is called once after mount with the stored choice, limited to the current categories and with the required ones. An optional category that was not asked about shows the banner again, with the earlier choices ticked. The answer is read in an effect (so server and first client render match) and the banner renders nothing once an answer exists. `localStorage` failures are swallowed.
4. No focus trap, backdrop or automatic focus. The region is not given a tabindex, so its place in the tab order follows its DOM position — first only when the consumer renders it first, as with `position="top"`.
5. Only a stored `{ accepted, asked }` pair of id lists counts as an answer (any other value shows the banner again), and changing `storageKey` re-reads the answer. The region name defaults to the title and a consumer `aria-label` wins. Ticks of categories that were removed are forgotten. The Customize button points to the categories fieldset with `aria-controls` while it is open.
6. The banner is centred with a gutter on both sides, never taller than the viewport (it scrolls inside), wraps long words and keeps visible borders and focus rings in forced-colors mode.

## 4. A11y

- The banner is a named region landmark; every action is a native button and the customise choices are native checkboxes in a fieldset with a legend.
- Accept and reject are equally prominent; rejecting never needs extra steps.
- Focus stays on the page: no modal dialog, inert content, focus sentinel or forced focus, and the page remains scrollable and operable.
- Focus rings and hit areas use the shared tokens.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/",
    "https://gdpr-info.eu/art-7-gdpr/"
  ]
}
```
