import { readdirSync } from 'node:fs';

/**
 * Directory entries in one fixed order. The order of `readdirSync` depends on the file system, and it
 * reaches the generated files (which example or default comes first, how TypeScript prints a union).
 */
export function listDir(dir) {
  return readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
