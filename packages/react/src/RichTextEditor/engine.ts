/**
 * Small editing engine helpers for RichTextEditor.
 *
 * `run` is the single call site for `document.execCommand`, so a future engine
 * only has to replace this function. The remaining helpers keep task-list
 * markup and reading the current selection out of the component.
 */

/** Runs one editing command. Returns false when the browser has no execCommand. */
export const run = (command: string, value?: string): boolean => {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
    return false;
  }
  try {
    return value === undefined
      ? document.execCommand(command)
      : document.execCommand(command, false, value);
  } catch {
    // Unsupported commands keep their previous formatting.
    return false;
  }
};

/** Reads an on/off command state without throwing outside editable content. */
export const commandState = (command: string): boolean | undefined => {
  if (typeof document.queryCommandState !== 'function') return undefined;
  try {
    return document.queryCommandState(command);
  } catch {
    return undefined;
  }
};

/** Reads the current block tag (`formatBlock`), normalised to lower case. */
export const currentBlock = (): string | undefined => {
  if (typeof document.queryCommandValue !== 'function') return undefined;
  try {
    const value = document.queryCommandValue('formatBlock');
    if (typeof value !== 'string' || !value) return undefined;
    return value.replace(/[<>]/g, '').toLowerCase();
  } catch {
    return undefined;
  }
};

/** The element containing the focus, only when it belongs to `root`. */
export const selectionElement = (root: HTMLElement | null): HTMLElement | null => {
  if (!root || typeof document.getSelection !== 'function') return null;
  const selection = document.getSelection();
  const node = selection?.anchorNode;
  if (!node || !root.contains(node)) return null;
  return node.nodeType === 1 ? (node as HTMLElement) : node.parentElement;
};

export interface SelectionState {
  pressed: Record<string, boolean>;
  heading?: string;
}

/** Reads every toggle command and the current block for the toolbar. */
export const readSelectionState = (
  root: HTMLElement | null,
  commands: Record<string, string>
): SelectionState | null => {
  if (!root) return null;
  const anchor = selectionElement(root);
  if (!anchor) return null;

  const pressed: Record<string, boolean> = {};
  for (const [id, command] of Object.entries(commands)) {
    const state = commandState(command);
    if (state !== undefined) pressed[id] = state;
  }

  const block = currentBlock();
  // formatBlock is one command with many values; expose the block as a toggle.
  pressed.code = block === 'pre';
  pressed.quote = block === 'blockquote';
  pressed['task-list'] = Boolean(anchor.closest('ul[data-task-list]'));

  const heading = block && ['p', 'h1', 'h2', 'h3', 'blockquote', 'pre'].includes(block) ? block : undefined;
  return { pressed, heading };
};

/* -------------------------------------------------------------------------- */
/* Task lists                                                                  */
/* -------------------------------------------------------------------------- */

export const createTaskItemHtml = (checked = false): string =>
  `<li data-checked="${checked ? 'true' : 'false'}">` +
  `<span data-task-checkbox="" contenteditable="false" role="checkbox" aria-checked="${
    checked ? 'true' : 'false'
  }"></span>&nbsp;</li>`;

export const createTaskListHtml = (): string =>
  `<ul data-task-list="">${createTaskItemHtml()}${createTaskItemHtml()}</ul><p><br></p>`;

/** Adds the checkbox marker and state attribute to an existing list. */
const markTaskList = (list: HTMLElement): void => {
  list.setAttribute('data-task-list', '');
  for (const item of Array.from(list.querySelectorAll('li'))) {
    if (!item.querySelector(':scope > [data-task-checkbox]')) {
      const checkbox = document.createElement('span');
      checkbox.setAttribute('data-task-checkbox', '');
      checkbox.setAttribute('contenteditable', 'false');
      checkbox.setAttribute('role', 'checkbox');
      checkbox.setAttribute('aria-checked', item.getAttribute('data-checked') === 'true' ? 'true' : 'false');
      item.insertBefore(checkbox, item.firstChild);
    }
    if (!['true', 'false'].includes(item.getAttribute('data-checked') ?? '')) {
      item.setAttribute('data-checked', 'false');
    }
  }
};

/**
 * Names every task checkbox after its text (`fallback` while the item is empty). The names live only
 * in the rendered DOM: the sanitizer drops them, so the saved HTML does not carry a stale copy.
 */
export const nameTaskCheckboxes = (root: ParentNode, fallback: string): void => {
  for (const checkbox of Array.from(root.querySelectorAll('[data-task-checkbox]'))) {
    const name = checkbox.closest('li')?.textContent?.replace(/\s+/g, ' ').trim() || fallback;
    if (checkbox.getAttribute('aria-label') !== name) checkbox.setAttribute('aria-label', name);
  }
};

/** Removes the task-list markers, leaving a regular bullet list. */
const unmarkTaskList = (list: HTMLElement): void => {
  for (const item of Array.from(list.querySelectorAll('li'))) {
    item.querySelector(':scope > [data-task-checkbox]')?.remove();
    item.removeAttribute('data-checked');
  }
  list.removeAttribute('data-task-list');
};

/** Toggles the task-list state around the selection. */
export const toggleTaskList = (root: HTMLElement | null): boolean => {
  if (!root) return false;
  const anchor = selectionElement(root);
  const list = anchor?.closest('ul, ol') as HTMLElement | null;

  if (list?.hasAttribute('data-task-list')) {
    unmarkTaskList(list);
    return true;
  }
  if (list) {
    markTaskList(list);
    return true;
  }
  return run('insertHTML', createTaskListHtml());
};

/** Flips one task item; returns true when the click hit a checkbox. */
export const toggleTaskItem = (target: HTMLElement): boolean => {
  const checkbox = target.closest('[data-task-checkbox]') as HTMLElement | null;
  if (!checkbox) return false;
  const item = checkbox.closest('li');
  if (!item) return false;
  const checked = item.getAttribute('data-checked') === 'true';
  item.setAttribute('data-checked', checked ? 'false' : 'true');
  checkbox.setAttribute('aria-checked', checked ? 'false' : 'true');
  return true;
};

/** Creates a new task item after `item` and moves the caret inside it. */
export const insertTaskItemAfter = (item: HTMLLIElement): HTMLLIElement => {
  const next = document.createElement('li');
  next.setAttribute('data-checked', 'false');
  const checkbox = document.createElement('span');
  checkbox.setAttribute('data-task-checkbox', '');
  checkbox.setAttribute('contenteditable', 'false');
  checkbox.setAttribute('role', 'checkbox');
  checkbox.setAttribute('aria-checked', 'false');
  next.appendChild(checkbox);
  next.appendChild(document.createTextNode('\u00a0'));
  item.insertAdjacentElement('afterend', next);
  const range = document.createRange();
  range.selectNodeContents(next);
  range.collapse(false);
  const selection = document.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  return next;
};
