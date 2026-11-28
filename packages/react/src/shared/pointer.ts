/** Pointer-capture plumbing shared by the planning drags (Gantt and Kanban). */

/** Capture is a progressive enhancement; browsers may refuse it for an ended pointer. */
export function capturePointer(
  element: HTMLElement,
  pointerId: number
): void {
  try {
    element.setPointerCapture?.(pointerId);
  } catch {
    /* pointer capture is optional */
  }
}

export function releasePointer(
  element: HTMLElement,
  pointerId: number
): void {
  try {
    element.releasePointerCapture?.(pointerId);
  } catch {
    /* capture may not have been acquired */
  }
}

/** A gesture that ends outside the widget must not leave a stale capture behind. */
export function releasePointerRef(
  ref: { current: { element: HTMLElement; pointerId: number } | null }
): void {
  const capture = ref.current;
  ref.current = null;
  if (capture) releasePointer(capture.element, capture.pointerId);
}
