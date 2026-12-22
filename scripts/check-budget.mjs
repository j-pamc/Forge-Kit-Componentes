/**
 * T7.12 — data (DataTable) bundle budget: up to 50 KB gzip.
 *
 * Bundles only the DataTable entry with esbuild (minified), keeping the host
 * framework and the separately budgeted behaviors/core packages external.
 * Run: pnpm check:budget
 */
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_TABLE_BUDGET_BYTES = 50 * 1024;
/** The @forgekc/react/charts entry (ADR-0006): Charts with Button. */
export const CHARTS_BUDGET_BYTES = 12 * 1024;
/**
 * The @forgekc/react/planning entry (ADR-0006): Kanban and Gantt with DropdownMenu, Popover,
 * Resizable and the Select used to pick a dependency target in the task details.
 */
export const PLANNING_BUDGET_BYTES = 30 * 1024;
/** The @forgekc/react/diagrams entry (ADR-0006): Diagram, Hierarchy, Flow and Pipeline. */
export const DIAGRAMS_BUDGET_BYTES = 16 * 1024;
/** The @forgekc/react/flow-editor entry (ADR-0006): the Flow editor view with the Diagram, Input and Select it uses. */
export const FLOW_EDITOR_BUDGET_BYTES = 22 * 1024;
const EXTERNAL = [
  'react',
  'react-dom',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  '@forgekc/behaviors',
  '@forgekc/core'
];

async function measureEntry(contents, sourcefile) {
  const result = await build({
    stdin: {
      contents,
      resolveDir: root,
      sourcefile,
      loader: 'ts'
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    legalComments: 'none',
    external: EXTERNAL
  });
  const code = result.outputFiles[0].contents;
  const gzip = gzipSync(code).length;
  return { bytes: code.length, gzip };
}

export const measureDataTable = () =>
  measureEntry("export { DataTable } from './packages/react/src/index.ts';", 'data-table-budget.ts');

export const measureDiagrams = () =>
  measureEntry("export { Diagram, Hierarchy, Pipeline, Flow } from './packages/react/src/entries/diagrams.ts';", 'diagrams-budget.ts');

export const measureFlowEditor = () =>
  measureEntry("export { FlowEditorView } from './packages/react/src/entries/flow-editor.ts';", 'flow-editor-budget.ts');

export const measurePlanning = () =>
  measureEntry("export { Kanban, Gantt } from './packages/react/src/entries/planning.ts';", 'planning-budget.ts');

export const measureCharts = () =>
  measureEntry("export { Charts } from './packages/react/src/entries/charts.ts';", 'charts-budget.ts');

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const { gzip } = await measureDataTable();
  const kb = gzip / 1024;
  if (gzip > DATA_TABLE_BUDGET_BYTES) {
    console.error(
      `[budget] data (DataTable) ${kb.toFixed(1)} KB gzip exceeds the 50 KB budget`
    );
    process.exit(1);
  }
  console.log(`[budget] data (DataTable) ${kb.toFixed(1)} KB gzip (limit 50 KB)`);
  const charts = await measureCharts();
  if (charts.gzip > CHARTS_BUDGET_BYTES) {
    console.error(`[budget] charts entry ${(charts.gzip / 1024).toFixed(1)} KB gzip exceeds the 12 KB budget`);
    process.exit(1);
  }
  console.log(`[budget] charts entry ${(charts.gzip / 1024).toFixed(1)} KB gzip (limit 12 KB)`);
  const planning = await measurePlanning();
  if (planning.gzip > PLANNING_BUDGET_BYTES) {
    console.error(`[budget] planning entry ${(planning.gzip / 1024).toFixed(1)} KB gzip exceeds the 30 KB budget`);
    process.exit(1);
  }
  console.log(`[budget] planning entry ${(planning.gzip / 1024).toFixed(1)} KB gzip (limit 30 KB)`);
  const diagrams = await measureDiagrams();
  if (diagrams.gzip > DIAGRAMS_BUDGET_BYTES) {
    console.error(`[budget] diagrams entry ${(diagrams.gzip / 1024).toFixed(1)} KB gzip exceeds the 16 KB budget`);
    process.exit(1);
  }
  console.log(`[budget] diagrams entry ${(diagrams.gzip / 1024).toFixed(1)} KB gzip (limit 16 KB)`);
  const flowEditor = await measureFlowEditor();
  if (flowEditor.gzip > FLOW_EDITOR_BUDGET_BYTES) {
    console.error(`[budget] flow-editor entry ${(flowEditor.gzip / 1024).toFixed(1)} KB gzip exceeds the 22 KB budget`);
    process.exit(1);
  }
  console.log(`[budget] flow-editor entry ${(flowEditor.gzip / 1024).toFixed(1)} KB gzip (limit 22 KB)`);
}
