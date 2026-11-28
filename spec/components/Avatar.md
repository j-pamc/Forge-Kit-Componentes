# Spec: Avatar

- Tier: A (Core) · configKey: `components.defaults.Avatar`
- Spec source: WAI-ARIA (role/img with name); own conventions
- Status: approved for implementation (2026-11-07)
- Machine contract: `packages/react/src/Avatar/component.json`

## 1. Purpose

Represents a person or entity. Typographic fallback when there is no image (or it fails).

## 2. DOM structure and classes

- Root: `<span class="fkc-avatar" role="img" aria-label=…>`, the single accessible object of the avatar; `aria-hidden="true"` (no role) when `alt=""` marks it decorative.
- With image: `<img class="fkc-avatar__img" alt=…>` inside the root.
- Without image: `<span class="fkc-avatar__fallback">AS</span>` inside the root (the initials are presentational; the root carries the name).
- Parts: `root`, `img`, `fallback`, `status`.
- Attributes: `data-fkc-size`, `data-fkc-shape`, `data-fkc-status` (when applicable).

## 3. Props (Avatar)

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| src | string | — | Missing or error → fallback |
| alt | string | — | Required (or `name` to generate) — dev error if both are missing; `alt=""` marks it decorative |
| name | string | — | Initials (up to 2 letters) for the fallback; `alt` is used when it is absent |
| size | sm \| md \| lg | md | |
| shape | circle \| square | circle | |
| status | online \| offline \| busy \| away | — | `aria-hidden` dot + sr-only text (`avatar.status.<value>`) |

## 4. Behavior

1. Image `onError` → switches to the fallback (internal state, no reload). A new `src` on the mounted avatar clears the failure and renders the image again.
2. Initials: first letter of each word, up to 2, uppercased, taken from `name` or, when it is absent, from `alt`; neither → `?`.
3. Missing `alt`/`name` → `console.error('[ForgeKC] <Avatar> missing alt. Add alt or name.')` (dev). `alt=""` is a decorative marker and does not warn.
4. Decorative (`alt=""`): the root is `aria-hidden="true"` and has no role, so the avatar is skipped by assistive technology.
5. Status: the visually-hidden text is referenced by the root through `aria-describedby`, so it is announced as a description of the avatar rather than as stray text.

## 5. Group (AvatarGroup)

- `max`: when exceeded → `+N` chip with `aria-label` from the `avatar.more` text (`{count}` substituted).
- Accessible list: each avatar in the group keeps its own `alt` (own name).

## 6. A11y

- Root: `role="img"` + `aria-label` from `alt` or `name`; the inner image keeps its `alt` and the fallback is presentational.
- Status never color alone: corresponding visually-hidden text, attached with `aria-describedby`.
- Focus: `.fkc-avatar:focus-visible` (and an avatar directly inside a focused link or button) shows the focus ring.
- Forced colors: the status dot keeps a visible shape with `CanvasText`/`Canvas`; the meaning is also in the visually-hidden text.
- Minimum size: non-interactive targets — no target requirement (they are not clickable; if the app makes them clickable, the target size belongs to the app).

## 7. Required tests

Img with alt, fallback on missing src, fallback on error and recovery when a new `src` arrives, initials from `name` and from `alt`, shape/size attributes, root `role="img"` with one accessible object, status with sr-only text and `aria-describedby`, dev error without alt, decorative `alt=""` without error, group with accessible `+N`, focus ring and forced-colors rules in the stylesheet.

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
