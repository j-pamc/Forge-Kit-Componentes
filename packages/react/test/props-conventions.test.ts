/**
 * Props conventions — T4.2
 *
 * The validator is tested against violations and then run over every public
 * component source; the run lives in CI through pnpm test.
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — ESM module without its own types
import { checkSource, checkPropsConventions } from '../scripts/props-conventions.mjs';

const source = (body: string) => `export interface DemoProps {\n${body}\n}`;

describe('props conventions — the validator catches violations (T4.2)', () => {
  it('onChange must receive the value, never the event', () => {
    const problems = checkSource(
      source('  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;'),
      { file: 'x.tsx' }
    );
    expect(problems.join('\n')).toContain('onChange must receive the value');
  });

  it('onX props must be inline function types', () => {
    const problems = checkSource(source('  onSelect?: SelectionHandler;'), { file: 'x.tsx' });
    expect(problems.join('\n')).toContain('onSelect must be a function type');
  });

  it('banned aliases of the fixed vocabulary are rejected', () => {
    const problems = checkSource(
      source('  isDisabled?: boolean;\n  dismissable?: boolean;\n  errorText?: string;'),
      { file: 'x.tsx' }
    );
    const text = problems.join('\n');
    expect(text).toContain('"isDisabled"');
    expect(text).toContain('"dismissable"');
    expect(text).toContain('"errorText"');
  });

  it('open requires onOpenChange; defaultOpen requires open; defaultValue requires onChange', () => {
    const openOnly = checkSource(source('  open?: boolean;'), { file: 'x.tsx' });
    expect(openOnly.join('\n')).toContain('open without onOpenChange');

    const defaultOnly = checkSource(source('  defaultOpen?: boolean;'), { file: 'x.tsx' });
    expect(defaultOnly.join('\n')).toContain('defaultOpen requires open and onOpenChange');

    const defaultValueOnly = checkSource(source('  defaultValue?: string;'), { file: 'x.tsx' });
    expect(defaultValueOnly.join('\n')).toContain('defaultValue requires onChange');
  });

  it('any is not allowed in a public props interface', () => {
    const problems = checkSource(source('  payload?: any;'), { file: 'x.tsx' });
    expect(problems.join('\n')).toContain('"any"');
  });

  it('a conforming interface produces no problems', () => {
    const problems = checkSource(
      source(
        [
          '  size?: "sm" | "md" | "lg";',
          '  variant?: "primary" | "secondary";',
          '  value?: string;',
          '  onChange?: (value: string) => void;',
          '  open?: boolean;',
          '  onOpenChange?: (open: boolean) => void;',
          '  dismissible?: boolean;',
          '  texts?: { close?: string };'
        ].join('\n')
      ),
      { file: 'x.tsx' }
    );
    expect(problems).toEqual([]);
  });
});

describe('props conventions — every public component conforms (T4.2, runs in CI)', () => {
  it('checkPropsConventions() reports no problems', () => {
    const problems = checkPropsConventions();
    expect(problems).toEqual([]);
  });
});
