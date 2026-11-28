import { describe, expect, it } from 'vitest';
import { CHARTS_BUDGET_BYTES, DATA_TABLE_BUDGET_BYTES, PLANNING_BUDGET_BYTES, DIAGRAMS_BUDGET_BYTES, FLOW_EDITOR_BUDGET_BYTES, measureFlowEditor, measureCharts, measureDataTable, measurePlanning, measureDiagrams } from '../scripts/check-budget.mjs';

describe('T7.12 — bundle budget', () => {
  it('keeps the DataTable closure inside 50 KB gzip', async () => {
    const { gzip } = await measureDataTable();
    expect(gzip).toBeLessThanOrEqual(DATA_TABLE_BUDGET_BYTES);
  });

  it('keeps the charts entry (Charts and Sparkline) inside 12 KB gzip', async () => {
    const { gzip } = await measureCharts();
    expect(gzip).toBeLessThanOrEqual(CHARTS_BUDGET_BYTES);
  });

  it('keeps the planning entry (Kanban and Gantt) inside 16 KB gzip', async () => {
    const { gzip } = await measurePlanning();
    expect(gzip).toBeLessThanOrEqual(PLANNING_BUDGET_BYTES);
  });

  it('keeps the diagrams entry (Diagram, OrgChart, MindMap, Pipeline, Flowchart and Bpmn) inside 16 KB gzip', async () => {
    const { gzip } = await measureDiagrams();
    expect(gzip).toBeLessThanOrEqual(DIAGRAMS_BUDGET_BYTES);
  });

  it('keeps the flow-editor entry (FlowEditor with the Diagram, Input and Select it uses) inside 20 KB gzip', async () => {
    const { gzip } = await measureFlowEditor();
    expect(gzip).toBeLessThanOrEqual(FLOW_EDITOR_BUDGET_BYTES);
  });
});
