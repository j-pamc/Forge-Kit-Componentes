/**
 * Fails when a tracked file carries a path of the machine that generated it, or when the build
 * left generated files different from the committed ones. Run after `pnpm build`.
 */
import { spawnSync } from 'node:child_process';

const GENERATED = ['apps/site/lib', 'packages/core/src', 'packages/cli/data'];
const git = (...args) => {
  const result = spawnSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.error || result.status > 1) {
    console.error(`[generated] git ${args[0]} failed: ${result.error?.message ?? result.stderr}`);
    process.exit(1);
  }
  return result.stdout.trimEnd();
};

// Any home folder or CI workspace, in an import() type or as a plain path.
const localPaths = git('grep', '-lIE', "import\\(.([A-Za-z]:)?/|[A-Za-z]:[/\\\\]+Users[/\\\\]|/home/runner/", '--', ...GENERATED, 'packages');
const stale = git('status', '--porcelain', '--', ...GENERATED);

if (localPaths) console.error(`[generated] files with a local path:\n${localPaths}`);
if (stale) console.error(`[generated] run \`pnpm build\` and commit the result:\n${stale}`);
if (localPaths || stale) process.exit(1);
console.log('[generated] committed files match the build and carry no local path.');
