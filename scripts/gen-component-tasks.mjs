/**
 * Turns the queued entries of scripts/component-backlog.json into a task list.
 *   node scripts/gen-component-tasks.mjs <out-tasks.json> [Name...]
 * Run the result with: node scripts/task-runner.mjs <tasks.json> <out-dir>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const backlog = JSON.parse(readFileSync(path.join(root, 'scripts/component-backlog.json'), 'utf8'));
const out = path.resolve(process.argv[2]);
const only = process.argv.slice(3);

const tasks = backlog.components
  .filter((c) => (only.length > 0 ? only.includes(c.name) : c.status === 'queued'))
  .map((c) => {
    const kebab = c.name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    const base = c.base.split("'").join("\\'");
    return {
      id: c.name,
      gate: `node scripts/check-component.mjs ${c.name}`,
      brief: `# Task: implement the component ${c.name}

Follow the repository conventions by copying the structure of the existing component Badge (read every Badge file first) and, for field components, Input.
Never add a dependency. Use only tokens (var(--fkc-*)), logical CSS properties and @layer fkc.components. No literal colors or sizes. Every visible built-in text must come from the message registry: add the keys (namespace = the component name in camelCase, for example 'chip.remove') to spec/messages.en.json, add the translations to packages/core/src/locales/pt-AO.ts, fr.ts and es.ts (same keys, same {placeholders}), run node scripts/gen-messages.mjs, and read them with: const DEFAULT_TEXTS = messagesFor('<namespace>') imported from '@forgekc/core' (see packages/react/src/Stepper.tsx). Never write English literals as defaults inside the component.
Every prop gets a one-line JSDoc comment.

PURPOSE
${c.purpose}

PROPS
${c.props.map((p) => `- ${p}`).join('\n')}

BEHAVIOUR (each line must have a test)
${c.behavior.map((b, i) => `${i + 1}. ${b}`).join('\n')}

FILES TO CREATE (use these exact paths)
- packages/react/src/${c.name}.tsx            (set ${c.name}.displayName; export the Props type)
- packages/react/src/${c.name}/component.json (copy packages/react/src/Badge/component.json and adapt; follow spec/component.schema.json; tokens you list must be used in the css)
- packages/react/src/${c.name}.stories.tsx    (copy Badge.stories.tsx; one story per variant and state; args must be plain literals)
- packages/react/test/${kebab}.test.tsx       (copy the style of packages/react/test/badge.test.tsx)
- packages/styles/src/components/${kebab}.css
- spec/components/${c.name}.md                (same sections as spec/components/Spinner.md: Purpose, Props, Behaviour, A11y, Provenance)

FILES TO EDIT (small additions only)
- packages/react/src/index.ts       export { ${c.name} } and its Props type, next to Badge
- apps/site/lib/catalog.ts          add '${c.name}' to the group titled "${c.group}" (alphabetical)
- spec/messages.en.json, packages/core/src/locales/pt-AO.ts, fr.ts, es.ts   the new text keys (generated file packages/core/src/messages.generated.ts is produced by the script)
- apps/site/lib/component-docs.ts   add an entry { description: one sentence, code: '${base}' } in alphabetical order

DO NOT edit anything else. Do not run the whole test suite; run only the gate.`
    };
  });

writeFileSync(out, JSON.stringify(tasks, null, 2));
console.log(`[tasks] ${tasks.length} component tasks -> ${out}`);
