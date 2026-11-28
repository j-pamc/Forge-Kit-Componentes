/**
 * Table helpers for RichTextEditor.
 *
 * The built-in engine inserts and edits tables directly in the editable DOM:
 * the browser's `execCommand` has no reliable table model, so every operation
 * here works on `HTMLTableElement` nodes and leaves the component to sanitize
 * and emit the result.
 */

export type RichTextEditorTableOperation =
  | 'row-before'
  | 'row-after'
  | 'row-delete'
  | 'column-before'
  | 'column-after'
  | 'column-delete'
  | 'delete';

export interface RichTextEditorTableResult {
  /** Cell that should receive the caret after the operation. */
  cell: HTMLTableCellElement | null;
  /** True when the operation removed the whole table. */
  removed: boolean;
  /** Element that receives the caret when the table is gone. */
  focus?: HTMLElement | null;
}

const CELL_SELECTOR = 'th,td';

const directCells = (row: HTMLTableRowElement): HTMLTableCellElement[] =>
  Array.from(row.querySelectorAll<HTMLTableCellElement>(CELL_SELECTOR));

const cellTag = (reference: HTMLTableCellElement): 'th' | 'td' =>
  reference.tagName.toLowerCase() === 'th' ? 'th' : 'td';

const emptyCell = (tag: 'th' | 'td'): HTMLTableCellElement => {
  const cell = document.createElement(tag);
  cell.innerHTML = '&nbsp;';
  return cell;
};

/** A fresh 3×3 table: a header row plus two body rows. */
export const createTableHtml = (rows = 3, columns = 3): string => {
  const safeRows = Math.max(1, Math.floor(rows));
  const safeColumns = Math.max(1, Math.floor(columns));
  const header = `<tr>${Array.from({ length: safeColumns }, () => '<th>&nbsp;</th>').join('')}</tr>`;
  const body = Array.from(
    { length: Math.max(0, safeRows - 1) },
    () => `<tr>${Array.from({ length: safeColumns }, () => '<td>&nbsp;</td>').join('')}</tr>`
  ).join('');
  return `<table><thead>${header}</thead>${body ? `<tbody>${body}</tbody>` : ''}</table><p><br></p>`;
};

/** The cell under a selection anchor (or a supplied node), inside `root`. */
export const tableCellFrom = (
  root: HTMLElement | null,
  node?: Node | null
): HTMLTableCellElement | null => {
  if (typeof document === 'undefined') return null;
  const selection = typeof document.getSelection === 'function' ? document.getSelection() : null;
  const candidate = node ?? selection?.anchorNode ?? null;
  if (!candidate) return null;
  const element =
    candidate.nodeType === 1 ? (candidate as Element) : candidate.parentElement;
  if (!element) return null;
  if (root && !root.contains(element)) return null;
  return element.closest(CELL_SELECTOR) as HTMLTableCellElement | null;
};

export const tableCells = (table: HTMLTableElement): HTMLTableCellElement[] =>
  Array.from(table.querySelectorAll<HTMLTableCellElement>(CELL_SELECTOR));

const removeTable = (table: HTMLTableElement): HTMLElement => {
  const paragraph = document.createElement('p');
  paragraph.appendChild(document.createElement('br'));
  table.insertAdjacentElement('afterend', paragraph);
  table.remove();
  return paragraph;
};

/**
 * Runs one table operation around `cell` and returns the cell that should get
 * the caret next. The component emits the sanitized HTML afterwards.
 */
export const runTableOperation = (
  operation: RichTextEditorTableOperation,
  cell: HTMLTableCellElement
): RichTextEditorTableResult => {
  const table = cell.closest('table') as HTMLTableElement | null;
  const row = cell.closest('tr') as HTMLTableRowElement | null;
  if (!table || !row) return { cell: null, removed: false };

  const rowCells = directCells(row);
  const columnIndex = rowCells.indexOf(cell);
  const rows = Array.from(table.querySelectorAll('tr'));

  switch (operation) {
    case 'row-before':
    case 'row-after': {
      const newRow = document.createElement('tr');
      const inHead = Boolean(row.closest('thead'));
      rowCells.forEach((reference) => {
        newRow.appendChild(emptyCell(inHead ? 'th' : cellTag(reference)));
      });
      row.insertAdjacentElement(operation === 'row-before' ? 'beforebegin' : 'afterend', newRow);
      return {
        cell: (newRow.children[Math.max(0, columnIndex)] as HTMLTableCellElement | undefined) ?? null,
        removed: false
      };
    }

    case 'row-delete': {
      const body = row.closest('tbody');
      row.remove();
      if (body && !body.querySelector('tr')) body.remove();
      if (!table.querySelector('tr')) {
        return { cell: null, removed: true, focus: removeTable(table) };
      }
      const nextRow = table.querySelector('tr');
      return {
        cell: (nextRow?.querySelector(CELL_SELECTOR) as HTMLTableCellElement | null) ?? null,
        removed: false
      };
    }

    case 'column-before':
    case 'column-after': {
      rows.forEach((currentRow) => {
        const cells = directCells(currentRow);
        const reference = cells[columnIndex];
        if (!reference) return;
        reference.insertAdjacentElement(
          operation === 'column-before' ? 'beforebegin' : 'afterend',
          emptyCell(cellTag(reference))
        );
      });
      const cells = directCells(row);
      return {
        cell:
          (cells[operation === 'column-before' ? Math.max(0, columnIndex) : columnIndex + 1] as
            | HTMLTableCellElement
            | undefined) ?? null,
        removed: false
      };
    }

    case 'column-delete': {
      if (rowCells.length <= 1) return { cell, removed: false };
      rows.forEach((currentRow) => {
        directCells(currentRow)[columnIndex]?.remove();
      });
      const cells = directCells(row);
      return {
        cell: (cells[Math.min(columnIndex, cells.length - 1)] as HTMLTableCellElement | undefined) ?? null,
        removed: false
      };
    }

    case 'delete':
    default:
      return { cell: null, removed: true, focus: removeTable(table) };
  }
};

/** Adds a row after `cell` and returns the first cell of the new row (Tab in the last cell). */
export const addRowAfter = (cell: HTMLTableCellElement): HTMLTableCellElement | null => {
  const result = runTableOperation('row-after', cell);
  return (result.cell?.closest('tr')?.querySelector(CELL_SELECTOR) as HTMLTableCellElement | null) ?? null;
};
