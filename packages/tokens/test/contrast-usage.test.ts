import { describe, expect, it } from 'vitest';
// @ts-expect-error plain ESM script without types
import { checkSource, literalProp, openingTags } from '../scripts/check-contrast-usage.mjs';

describe('forgekc-contrast checker', () => {
  it('warns when a token pair is below 4.5:1 in a mode', () => {
    const out = checkSource('<Button color="--fkc-color-primary-text" background="--fkc-color-primary" />', 'a.tsx');
    expect(out.length).toBeGreaterThan(0);
  });

  it('accepts a readable pair in every mode', () => {
    const out = checkSource('<Badge color="--fkc-color-on-primary" background="--fkc-color-primary" />');
    expect(out).toEqual([]);
  });

  it('checks hex colours, props in any order and several lines', () => {
    const out = checkSource(`const x = (
  <Alert
    background={'#777777'}
    onClick={() => run(a > b)}
    color="#888888"
  />
);`, 'b.tsx');
    expect(out).toHaveLength(1);
    expect(out[0]).toMatch(/^b\.tsx:2: color #888888 on background #777777 is 1\.3:1 in every mode/);
  });

  it('ignores elements with only one literal prop or dynamic values', () => {
    expect(checkSource('<A color="#000" />')).toEqual([]);
    expect(checkSource('<A color={fg} background="#fff" />')).toEqual([]);
  });

  it('reads literal props and tags', () => {
    expect(literalProp(' color="red" size="sm"', 'color')).toBe('red');
    expect(literalProp(" background={'#fff'}", 'background')).toBe('#fff');
    expect([...openingTags('<A x={() => 1}><B /></A>')].map((t) => t.name)).toEqual(['A', 'B']);
  });
});
