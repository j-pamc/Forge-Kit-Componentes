'use client';

import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { createPositioner, type Placement } from '@forgekc/behaviors';

/** Shared option model used by Select (and, later, Combobox/MultiSelect). */
export interface ListOption<V = string> {
  value: V;
  label: string;
  description?: ReactNode;
  icon?: ReactNode;
  group?: string;
  disabled?: boolean;
  keywords?: string[];
}

export interface OptionListboxProps {
  /** Component prefix of the class: `select`, `combobox` or `multi-select`. */
  prefix: string;
  /** Element the list is placed against. */
  anchor: HTMLElement | null;
  listRef: RefObject<HTMLDivElement | null>;
  listId: string;
  ariaLabel?: string;
  /** Sets aria-multiselectable. */
  multiple?: boolean;
  readOnly?: boolean;
  /** Sets data-fkc-state (`loading`, `empty`). */
  state?: 'loading' | 'empty';
  /** The list is animating out; the exit state wins over `state`. */
  closing?: boolean;
  /** The options are windowed: the list scrolls and reports it through `onScroll`. */
  virtual?: boolean;
  padStart?: number;
  padEnd?: number;
  /** Wrap the children in the padded box of a windowed list; set false when the caller already does (default true). */
  padWrap?: boolean;
  onScroll?: () => void;
  /** Content kept above the options (Select's search field). */
  header?: ReactNode;
  /** Receives the list node alongside `listRef` (presence/animation tracking). */
  onNode?: (node: HTMLDivElement | null) => void;
  children?: ReactNode;
}

/**
 * The popup list shared by Select, Combobox and MultiSelect. It positions itself against the anchor
 * (P7) and keeps focus on the control, because options are click targets and not focus stops.
 */
export function OptionListbox({
  prefix,
  anchor,
  listRef,
  listId,
  ariaLabel,
  multiple,
  readOnly,
  state,
  closing = false,
  virtual,
  padStart,
  padEnd,
  padWrap = true,
  onScroll,
  header,
  onNode,
  children
}: OptionListboxProps) {
  // The effective side after the flip drives the shared entry/exit animation (base.css).
  const [placement, setPlacement] = useState<Placement>('bottom-start');

  useEffect(() => {
    const node = listRef.current;
    if (!node || !anchor) return;
    const positioner = createPositioner(anchor, node, {
      placement: 'bottom-start',
      offset: 4,
      matchAnchorWidth: true,
      onUpdate: (position) => setPlacement(position.placement)
    });
    setPlacement(positioner.placement());
    return () => positioner.destroy();
  }, [anchor, listRef]);

  return (
    <div
      ref={(node) => {
        listRef.current = node;
        onNode?.(node);
      }}
      className={`fkc-${prefix}__list`}
      role="listbox"
      id={listId}
      aria-label={ariaLabel}
      aria-multiselectable={multiple ? true : undefined}
      aria-readonly={readOnly ? true : undefined}
      data-fkc-state={closing ? 'closing' : state}
      data-fkc-placement={placement}
      data-fkc-virtual={virtual ? '' : undefined}
      onScroll={virtual ? onScroll : undefined}
      onMouseDown={(event) => event.preventDefault()}
    >
      {header}
      {virtual && padWrap ? (
        <div style={{ paddingBlockStart: padStart, paddingBlockEnd: padEnd }}>{children}</div>
      ) : (
        children
      )}
    </div>
  );
}
