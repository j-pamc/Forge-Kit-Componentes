'use client';

/**
 * Optional export surface of the diagram engine. Kept out of Diagram/core so the
 * flow-editor entry (and readers that never download a diagram) carries no export code.
 * Pass it as `<Diagram export exportable={DiagramExporter} />`.
 */
import { forwardRef, type RefObject } from 'react';
import { downloadBlob, downloadText, rasterizeSvg, serializeSvg, slug } from '../shared/export';
import type { DiagramEdge, DiagramNode, Point } from './layout';

export type DiagramExportProps = {
  formats: Array<'svg' | 'png' | 'json'>;
  label: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  positions: Record<string, Point>;
  svgRef: RefObject<SVGSVGElement | null>;
  texts: { export: string; exportSvg: string; exportPng: string; exportJson: string };
};

/** Buttons that download the drawing, its data or a bitmap of it. */
export const DiagramExporter = forwardRef<HTMLDivElement, DiagramExportProps>(function DiagramExporter(
  { formats, label, nodes, edges, positions, svgRef, texts },
  ref
) {
  const exportFile = async (kind: 'svg' | 'png' | 'json') => {
    const base = slug(label);
    if (kind === 'json') {
      downloadText(`${base}.json`, JSON.stringify({ nodes, edges, positions }, null, 2), 'application/json');
    } else if (kind === 'svg' && svgRef.current) {
      downloadText(`${base}.svg`, serializeSvg(svgRef.current), 'image/svg+xml');
    } else if (kind === 'png' && svgRef.current) {
      const blob = await rasterizeSvg(svgRef.current);
      if (blob) downloadBlob(`${base}.png`, blob);
    }
  };

  return (
    <div className="fkc-diagram__toolbar" role="group" aria-label={texts.export} ref={ref}>
      {formats.map((kind) => (
        <button
          key={kind}
          type="button"
          className="fkc-button"
          data-fkc-variant="outline"
          data-fkc-size="sm"
          onClick={() => void exportFile(kind)}
        >
          <span className="fkc-button__label">
            {kind === 'svg' ? texts.exportSvg : kind === 'png' ? texts.exportPng : texts.exportJson}
          </span>
        </button>
      ))}
    </div>
  );
});
DiagramExporter.displayName = 'DiagramExporter';
