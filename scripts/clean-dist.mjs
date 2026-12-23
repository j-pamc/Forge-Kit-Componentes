import { rmSync } from 'node:fs';

// Run from a package folder before `tsc`, which never deletes the output of a source file that is gone.
rmSync('dist', { recursive: true, force: true });
