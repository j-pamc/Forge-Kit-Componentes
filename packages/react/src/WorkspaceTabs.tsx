'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { Tabs, type TabsTexts } from './Tabs';

export interface WorkspaceTab {
  /** Stable id used by active, defaultActive and the callbacks. */
  id: string;
  /** Visible tab name. */
  label: string;
  /** Shows a close control and enables Delete and Ctrl+W. */
  closable?: boolean;
  /** Marks the tab as unsaved with a text marker. */
  dirty?: boolean;
}

/**
 * @deprecated Use `<Tabs variant="document" items={…} />` instead with `closable`, `dirty`,
 * `onClose`, `onAdd` and `onReorder`. This wrapper only maps the old props and will be removed
 * in the next major version.
 */
export interface WorkspaceTabsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Tabs shown in the strip, in order. */
  tabs: WorkspaceTab[];
  /** Controlled id of the active tab. */
  active?: string;
  /** Initial active tab id when the component is uncontrolled. */
  defaultActive?: string;
  /** Called with the tab id when the active tab changes. */
  onActiveChange?: (id: string) => void;
  /** Called with the tab id when the user closes a closable tab. */
  onClose?: (id: string) => void;
  /** Called with the ordered ids after a keyboard reorder. */
  onReorder?: (ids: string[]) => void;
  /** Shows an add control and is called when it is pressed. */
  onAdd?: () => void;
  /** Accessible name of the tab list. */
  label?: string;
  /** Overrides for the close, add, move and unsaved texts. */
  texts?: TabsTexts;
}

/**
 * @deprecated Use `<Tabs variant="document" …>` instead; this wrapper keeps the old prop names
 * and renders Tabs with the document style.
 */
export const WorkspaceTabs = forwardRef<HTMLDivElement, WorkspaceTabsProps>(function WorkspaceTabs(
  {
    tabs,
    active,
    defaultActive,
    onActiveChange,
    onClose,
    onReorder,
    onAdd,
    label,
    texts,
    ...rest
  },
  ref
) {
  return (
    <Tabs
      {...rest}
      ref={ref}
      variant="document"
      items={tabs}
      value={active}
      defaultValue={defaultActive}
      onChange={onActiveChange}
      onClose={onClose}
      onReorder={onReorder}
      onAdd={onAdd}
      label={label}
      texts={texts}
    />
  );
});

WorkspaceTabs.displayName = 'WorkspaceTabs';
