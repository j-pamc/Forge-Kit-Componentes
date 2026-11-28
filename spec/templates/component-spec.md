# Spec: <Component>

- Tier: <A|B|C> (<Núcleo|Composição|Integração>) · configKey: `components.defaults.<Component>`
- Spec source: <APG <pattern>; W3C/WHATWG/ECMA-402 — allowed sources only, no third-party library code>
- Status: <draft | approved for implementation (YYYY-MM-DD)>
- Contract: `packages/react/src/<Component>/component.json`
- Composes: <primitives P<n> and peer components, or "none">

## 1. Purpose

<One paragraph: what the component is for, who reads it, what it must never do.>

## 2. Structure DOM

```html
<div class="fkc-<kebab>" data-fkc-<state>>   <!-- root -->
  <span class="fkc-<kebab>__<part>">…</span>
</div>
```

Parts: `<root>, <part>, …` (`.fkc-<kebab>` and `.fkc-<kebab>__<part>`).
Attributes: `data-fkc-<…>` (style/state hooks that the CSS actually selects).

## 3. Props

| Prop | Type | Default |
| --- | --- | --- |
| `<prop>` | `<type>` | `<default>` |

Follow the props conventions (fixed vocabulary: size · variant · disabled · readOnly · loading · error ·
required · value/defaultValue · onChange(value) · open/defaultOpen/onOpenChange · dismissible ·
fill · persist · icon/iconEnd · asChild/unstyled · classNames · slots · texts).

## 4. Behaviour (testable rules)

1. <Rule a test can assert without reading the implementation.>
2. <Keyboard rule — keys, wrapping, disabled skipping, RTL.>
3. <Controlled and uncontrolled paths.>
4. <Failure paths: what never happens (no silent correction, no dead control).>

## 5. A11y

- <Roles, names, states, announcements; APG source of each.>
- <What is deliberately not conveyed by colour alone.>

## 6. Required tests

<Mirror section 4 one-to-one; name the keyboard matrix; list the dev-only errors if any.>

## 7. Provenance

```json
{
  "authors": ["<github-handle>"],
  "date": "<YYYY-MM-DD>",
  "declaration": "No third-party source code consulted or copied; implemented from <pattern/spec descriptions>",
  "referencesConsulted": ["<url>"],
  "assistedBy": null
}
```

---

Checklist before marking "approved for implementation": every rule in section 4 is testable and
maps to a test in section 6; every user-facing string is a `spec/messages.en.json` key; the DOM
follows the dunder part convention; the provenance block is complete and honest.
