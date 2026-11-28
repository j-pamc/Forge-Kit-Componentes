/**
 * Mask helpers for `<Input mask="…" />`: `9` digit, `a` letter, `*` letter or
 * digit, every other character literal. Pure and only imported by Input.
 */

const SLOT = /[9a*]/u;
const MATCH: Record<string, RegExp> = {
  '9': /\d/u,
  a: /\p{L}/u,
  '*': /[\p{L}\d]/u
};

/** Keeps only the characters accepted by the pattern, in slot order. */
export const extractMaskRaw = (text: string, mask: string): string => {
  let raw = '';
  let pattern = 0;
  for (const char of text) {
    while (pattern < mask.length) {
      const token = mask.charAt(pattern++);
      if (SLOT.test(token)) {
        if (MATCH[token]!.test(char)) raw += char;
        else pattern -= 1;
        break;
      }
      if (char === token) break;
    }
  }
  return raw;
};

/** Formats the raw characters with the pattern, stopping after the last filled slot. */
export const applyMask = (raw: string, mask: string): string => {
  let output = '';
  let index = 0;
  for (const token of mask) {
    if (index >= raw.length) break;
    output += SLOT.test(token) ? raw.charAt(index++) : token;
  }
  return output;
};
