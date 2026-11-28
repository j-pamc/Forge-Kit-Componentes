# Spec: FileUpload

- Tier: B · configKey: `components.defaults.FileUpload`
- Spec source: HTML `input type="file"`; WAI-ARIA group and status semantics
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/FileUpload/component.json`

## 1. Purpose

A file picker with drag and drop that validates type, size and count on the client and lists the chosen files.

## 2. Structure DOM

```html
<div class="fkc-file-upload" data-fkc-size="md">
  <label class="fkc-file-upload__label" id="upload-label" for="upload-input">Attachments</label>
  <div class="fkc-file-upload__zone" role="group" aria-labelledby="upload-label" aria-describedby="upload-hint">
    <span class="fkc-file-upload__prompt">Drag and drop files here</span>
    <button type="button" class="fkc-file-upload__browse">Choose files</button>
    <input id="upload-input" class="fkc-file-upload__input fkc-visually-hidden" type="file" tabindex="-1" />
  </div>
  <ul class="fkc-file-upload__list">
    <li class="fkc-file-upload__item">
      <span class="fkc-file-upload__name">report.pdf</span>
      <span class="fkc-file-upload__size">5 B</span>
      <span class="fkc-file-upload__progress" role="progressbar" aria-valuenow="40">
        <span class="fkc-file-upload__fill"></span>
      </span>
      <button type="button" class="fkc-file-upload__remove" aria-label="Remove report.pdf">×</button>
    </li>
  </ul>
  <ul class="fkc-file-upload__rejections">
    <li class="fkc-file-upload__rejection">notes.txt rejected: File type not allowed</li>
  </ul>
  <span class="fkc-file-upload__hint" id="upload-hint"></span>
  <span class="fkc-file-upload__error" id="upload-error"></span>
  <span class="fkc-file-upload__live fkc-visually-hidden" role="status" aria-live="polite"></span>
</div>
```

Parts: `root`, `label`, `zone`, `input`, `browse`, `prompt`, `list`, `item`, `name`, `size`, `progress`, `fill`, `remove`, `rejections`, `rejection`, `hint`, `error`, `live`. Attributes: `data-fkc-size`, `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-dragging`.

## 3. Props

`value?: File[]` · `defaultValue?: File[]` · `onChange?: (files: File[]) => void` · `accept?: string` · `maxSize?: number` (bytes per file) · `maxFiles?: number` · `multiple?: boolean` (false) · `label?: string` · `hint?: string` · `error?: boolean | string` · `errorMessage?: string` · `disabled?: boolean` · `name?: string` · `onReject?: (rejections: Array<{ file: File; reason: 'type' | 'size' | 'count' }>) => void` · `progress?: Record<string, number>` (0–100 by file name) · `size?: 'sm' | 'md' | 'lg'` (md).

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| required | boolean | false | Native `required` on the file input and the shared `*` marker on the label |

Every visible built-in text comes from the `fileUpload.*` namespace in the message registry (`spec/messages.en.json`), with translations in `pt-AO`, `fr` and `es`.

## 4. Behaviour (testable rules)

1. Renders a drop zone containing a real visually-hidden file input plus a visible button that opens it; the drop zone has an accessible name from `label` and the hint is linked with `aria-describedby`; keyboard users reach the button with Tab and activate it with Enter or Space.
2. Dropping or choosing files validates each against `accept`, `maxSize` and `maxFiles`; valid files are added (replacing the list unless `multiple`), invalid ones are rejected, reported through `onReject` and listed with a reason text from the message registry; drag over sets `data-fkc-dragging` and never relies on color alone.
3. Each chosen file is a list item with its name, human readable size and a remove button named `Remove <name>`; with `progress` a progressbar (`aria-valuenow`) is shown per file.
4. A polite live region announces additions, removals and rejections.
5. Only client-side checks are performed (the type check uses the file type and extension); the component never uploads anything.
6. Dragging across the prompt or the browse button keeps the dragging state (only leaving the zone clears it); removing the last file clears the rejection notices of its batch. Long names wrap, both lists scroll inside a capped height, the zone transition stops under reduced motion and the border stays visible in forced-colors mode.

## 5. A11y

The real file input stays in the DOM and is visually hidden, never `display: none`; the visible button is a native button with a 44 px hit target and a focus ring. The drop zone is a named `group` (`aria-labelledby`), and keyboard users do not need the pointer: Tab reaches the button, Enter or Space opens the picker. The hint and the error use the same `aria-describedby` convention as Input. The file list is semantic (`ul`/`li`), each remove control is a real button with the accessible name `Remove <name>`, and progress is exposed with `role="progressbar"` and `aria-valuenow`. Drag over changes both the border style and the surface, so the state is not conveyed by color alone. Additions, removals and rejections are announced once through a visually-hidden polite status region.

## 6. Required tests

Drop zone name, hidden input, hint link and keyboard activation; extension-only type check; acceptance of valid files; type, size and count rejection with reason text and `onReject`; replace versus merge by `multiple`; `data-fkc-dragging` on drag over and drop processing; list name, human-readable size and named remove button; per-file progressbar with `aria-valuenow`; polite live region for additions, removals and rejections; no network call after choosing a file.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/",
    "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/file"
  ],
  "assistedBy": null
}
```
