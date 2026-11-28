/**
 * One task per form control that lacks shared props. node scripts/gen-field-tasks.mjs <out.json>
 * The props come from the EXPECT table of packages/react/test/field-conformance.test.tsx.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const test = readFileSync(path.join(root, 'packages/react/test/field-conformance.test.tsx'), 'utf8');
const block = test.slice(test.indexOf('const EXPECT'), test.indexOf('const describedTargets'));
const entries = [...block.matchAll(/^\s+(\w+): \[([^\]]*)\]/gm)].map((m) => [m[1], [...m[2].matchAll(/'(\w+)'/g)].map((x) => x[1])]);
const kebab = (n) => n.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

const HOW = {
  hint: 'hint (string): help text. Use useFieldMeta and FieldMessages from packages/react/src/field-meta.tsx: render <FieldMessages meta={meta} hint={hint} /> after the control and put meta.describedBy in aria-describedby of the control.',
  error: 'error (boolean | string) and errorMessage (string): same helper; set aria-invalid="true" on the control when meta.invalid. If the component already has error and errorMessage, only make sure they use the helper.',
  required: 'required (boolean): set required (native control) or aria-required="true" (composite widgets) and add the required marker the other fields use (look at packages/react/src/Input.tsx).',
  name: 'name (string): render a hidden <input type="hidden" name={name} value={...}> carrying the form value (ISO date, or the selected ids joined or repeated) so a native form submits it.',
  readOnly: 'readOnly (boolean): the value can be read, focused and copied but not changed; set readOnly on text inputs, aria-readonly="true" on composite widgets, data-fkc-readonly on the root, and skip every change handler.',
  fullWidth: 'fullWidth (boolean): set data-fkc-full on the root element (see packages/react/src/Input.tsx) and add the matching rule to the component CSS in packages/styles/src/components/' + '<css>' + ' so the control fills the inline size of its container.',
  size: 'size ("sm" | "md" | "lg", default "md"): set data-fkc-size on the root and add the matching sizes in the component CSS using existing tokens only (see how Input does it).',
  disabled: 'disabled (boolean): disable every interactive element and set data-fkc-disabled on the root.'
};

const tasks = entries.map(([name, props]) => {
  const css = `${kebab(name)}.css`;
  const list = props.map((p) => `- ${HOW[p].replace('<css>', css)}`).join('\n');
  const brief = `# Add shared form props to ${name}

Edit packages/react/src/${name}.tsx (read it first), packages/styles/src/components/${css} when a prop needs styling, packages/react/src/${name}/component.json if it lists data attributes, and spec/components/${name}.md (add a row per new prop to the props table). Add no new dependency.

Add these props with JSDoc on the props interface (inline function types, no new type aliases for callbacks):
${list}

Rules:
- Existing behaviour and existing props must not change. Do not rename anything.
- Every size in CSS comes from tokens (var(--fkc-...)); no literal px or rem in custom properties.
- Logical CSS properties only (inline-size, padding-inline, margin-block ...).
- Run: node scripts/check-field.mjs ${name}`;
  return { id: name, brief, gate: `node scripts/check-field.mjs ${name}` };
});
writeFileSync(path.resolve(process.argv[2]), JSON.stringify(tasks, null, 2));
console.log(`[field] ${tasks.length} tasks`);
