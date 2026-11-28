/**
 * The text of the generated API reaches the public site, so it must not point at the repository's own working documents
 * (file numbers, decision records, task ids, spec rule numbers). Specs and JSDoc keep those references for maintainers;
 * this removes them on the way out.
 */

/** A parenthetical that names a working document, a decision record, a task or a rule number. */
const PARENTHETICAL =
  /\s*\([^()]*(?:docs\/|spec\/|ADR-\d+|\bT\d+\.\d+|\brules? \d+|spec rule|\bfiles? \d+|sections? \d+|\bA\d+\b|\bP\d+\b|ready-when|TODO|clean-room|\bspec of\b)[^()]*\)/gi;

export function publicText(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(PARENTHETICAL, '')
    .replace(/\s+(?:validated|tested|checked)\s+(?:in|by)\s+T\d+\.\d+/gi, ' checked automatically')
    .replace(/\s+until\s+T\d+\.\d+(?:\/P\d+)?/gi, '')
    .replace(/\s*(?:in|see)\s+T\d+\.\d+(?:\/P\d+)?/gi, '')
    .replace(/\s*[;,]?\s*\b(?:see|from)\s+(?:file|section) \d+(?:, section \d+)?/gi, '')
    .replace(/\s*\bSpec section \d+\.?/gi, '')
    .replace(/^\[[ xX]\]\s+/, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
}
