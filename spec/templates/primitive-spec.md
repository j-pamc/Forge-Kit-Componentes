# Spec: <Name> (P<n>)

- Layer: L2 `@forgekc/behaviors` · Tier: primitive (pure TypeScript — <DOMless data | DOM controller>, no framework imports)
- Spec source: <APG <pattern>; W3C/WHATWG spec — allowed sources only>
- Status: <draft | approved for implementation (YYYY-MM-DD)>
- Consumers: <components that will compose it, or "none yet — first consumer planned in W<n>">

## 1. Purpose

<One paragraph: the single behaviour this primitive owns and the contract it must not leak.>

## 2. API

```ts
interface <Name>Options { … }
interface <Name> { … }
create<Name>(options?: <Name>Options): <Name>
```

## 3. Behaviour (testable rules)

1. <Registration/lifecycle: what happens on create, and exactly what destroy() removes.>
2. <The main algorithm, deterministic and DOM-free where possible.>
3. <Edge cases: empty lists, disabled items, RTL, values out of range.>
4. <Failure paths never mutate state and never call listeners.>

## 4. A11y

- <Which WCAG/APG clause the primitive implements and for which consumers.>

## 5. Required tests

<One bullet per rule in section 3; name the edge-case matrix explicitly.>

## 6. Provenance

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

Checklist: no framework imports; no global singletons unless specified; a single listener pair
when the primitive installs listeners; destroy() idempotent; every rule in section 3 covered by a
test in section 5.
