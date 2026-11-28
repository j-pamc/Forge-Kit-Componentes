'use client';

/**
 * Optional export surface of Charts. Kept in its own module so the budgeted charts entry
 * does not carry the download helpers, the icon or the menu when nobody asks for exports.
 * Pass it as `<Charts export exportable={ChartsExporter} />`.
 */
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject
} from 'react';
import { Icon } from '../Icon';
import { downloadText, serializeSvg, slug } from '../shared/export';
import { finite, type ChartDatum, type ChartExportFormat, type ResolvedSeries } from './data';

const needsQuotes = /[",\r\n]/;

/** One CSV cell; text that a spreadsheet could read as a formula gets a leading quote. */
const csvCell = (value: unknown): string => {
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return needsQuotes.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** One CSV file with a header of series labels. */
const csvOf = (rows: ChartDatum[], x: string, series: ResolvedSeries[]): string => {
  const header = [x, ...series.map((item) => item.label)].map(csvCell);
  const lines = rows.map((row) => [csvCell(row[x]), ...series.map((item) => csvCell(finite(row[item.key])))].join(','));
  return [header.join(','), ...lines].map((line) => `${line}\r\n`).join('');
};

export interface ChartsExportProps {
  /** Formats requested by the `export` prop of Charts. */
  formats: ChartExportFormat[];
  title: string;
  rows: ChartDatum[];
  x: string;
  series: ResolvedSeries[];
  svgRef: RefObject<SVGSVGElement | null>;
  texts: { export: string; exportCsv: string; exportSvg: string };
  className?: string;
  style?: CSSProperties;
}

/** Icon menu with CSV and SVG downloads, composed into Charts only when supplied. */
export const ChartsExporter = forwardRef<HTMLDivElement, ChartsExportProps>(function ChartsExporter(
  { formats, title, rows, x, series, svgRef, texts, className, style },
  _ref
) {
  const [menuOpen, setMenuOpen] = useState(false);
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const menuId = `fkc-charts-menu-${reactId}`;
  const hostRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  /* Escape and an outside press close the menu and focus returns to the trigger. */
  useEffect(() => {
    if (!menuOpen) return;
    hostRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      buttonRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!hostRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  const download = (kind: ChartExportFormat) => {
    if (kind === 'csv') downloadText(`${slug(title)}.csv`, csvOf(rows, x, series), 'text/csv;charset=utf-8');
    else if (svgRef.current) downloadText(`${slug(title)}.svg`, serializeSvg(svgRef.current), 'image/svg+xml');
  };

  const items = formats.map((kind) => ({
    id: kind,
    label: kind === 'csv' ? texts.exportCsv : texts.exportSvg,
    onSelect: () => download(kind)
  }));

  return (
    <div className={className} style={style} role="group" aria-label={texts.export} ref={hostRef}>
      {/* Same markup as <Button variant="ghost" size="sm" iconOnly> without pulling Button
          (and its contract/contrast helpers) into the budgeted charts entry. */}
      <button
        ref={buttonRef}
        type="button"
        className="fkc-button"
        data-fkc-variant="ghost"
        data-fkc-size="sm"
        aria-label={texts.export}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? menuId : undefined}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <Icon name="more-horizontal" />
      </button>
      {menuOpen ? (
        <div
          className="fkc-charts__menu"
          id={menuId}
          role="menu"
          aria-label={texts.export}
          onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => {
            if (event.key === 'Tab') {
              setMenuOpen(false);
              return;
            }
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
            const index = buttons.indexOf(document.activeElement as HTMLElement);
            const next = (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
            buttons[next]?.focus();
          }}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="fkc-charts__menu-item"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                item.onSelect();
                buttonRef.current?.focus();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
});
ChartsExporter.displayName = 'ChartsExporter';
