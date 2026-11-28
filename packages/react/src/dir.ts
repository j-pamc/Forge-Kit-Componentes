/** Text direction at an element: the nearest [dir] ancestor, then the document (same rule as @forgekc/behaviors). */
export function isRtl(element?: Element | null): boolean {
  if (typeof document === 'undefined') return false;
  const attr = element?.closest('[dir]')?.getAttribute('dir') ?? document.documentElement.getAttribute('dir');
  return attr === 'rtl';
}
