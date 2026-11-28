/**
 * Gate for a component story file: node scripts/check-story.mjs <Name>
 * The file must exist, import the component, export at least two stories and pass tsc.
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2];
const file = path.join(root, 'packages/react/src', `${name}.stories.tsx`);
const problems = [];
if (!existsSync(file)) problems.push(`missing packages/react/src/${name}.stories.tsx`);
else {
  const text = readFileSync(file, 'utf8');
  if (!new RegExp(`from '\./(${name}|[A-Za-z]+)'`).test(text)) problems.push('does not import a component from ./');
  if ((text.match(/^export const [A-Z]\w* *(:|=)/gm) ?? []).length < 2) problems.push('needs at least two exported stories');
  if (!/export default meta/.test(text)) problems.push('needs `export default meta`');
}
if (problems.length === 0) {
  const result = spawnSync('npx tsc -p . --noEmit', { cwd: path.join(root, 'packages/react'), shell: true, encoding: 'utf8' });
  if (result.status !== 0) problems.push(`tsc failed:\n${(result.stdout + result.stderr).slice(-1200)}`);
}
if (problems.length > 0) {
  console.log(problems.join('\n'));
  process.exit(1);
}
console.log('ok');
