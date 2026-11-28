'use client';

import { forwardRef } from 'react';
import { Input, type InputProps, type InputSize } from './Input';

export type MaskedInputSize = InputSize;

/**
 * @deprecated Use `<Input mask="…" />` instead. This component is now a thin
 * wrapper around `Input`: it forwards every native attribute and the ref to the
 * same `<input>`, keeps the `fkc-masked-input` class on the root for styling
 * compatibility, and uses the `fkc-input__*` part classes.
 */
export interface MaskedInputProps
  extends Omit<InputProps, 'type' | 'onChange' | 'size' | 'multiline'> {
  /** Format pattern: `9` digit, `a` letter, `*` letter or digit, every other character literal. */
  mask: string;
  /** Receives the masked text and the raw characters, never the event. */
  onChange?: (masked: string, raw: string) => void;
  /** Control height token. */
  size?: MaskedInputSize;
}

/** Once per process: a deprecated name in a long list must not flood the console. */
const warned = new Set<string>();

/**
 * @deprecated Use `<Input mask="…" />` instead. The old `fkc-masked-input` class
 * remains on the root and the hidden form input keeps its `fkc-masked-input__hidden`
 * class; all visible parts use the `fkc-input__*` names.
 */
export const MaskedInput = forwardRef<HTMLInputElement, MaskedInputProps>(function MaskedInput(
  { className, classNames, onChange, unmask = false, unstyled, mask, ...rest },
  ref
) {
  if (process.env.NODE_ENV !== 'production' && !warned.has('MaskedInput')) {
    warned.add('MaskedInput');
    console.warn('[ForgeKC] <MaskedInput> is deprecated; use <Input mask="…" /> instead.');
  }

  const hidden = ['fkc-masked-input__hidden', classNames?.hidden]
    .filter(Boolean)
    .join(' ');

  return (
    <Input
      {...rest}
      ref={ref}
      mask={mask}
      unmask={unmask}
      unstyled={unstyled}
      onChange={onChange as InputProps['onChange']}
      className={
        unstyled ? className : ['fkc-masked-input', className].filter(Boolean).join(' ')
      }
      classNames={{ ...classNames, hidden: hidden || undefined }}
    />
  );
});

MaskedInput.displayName = 'MaskedInput';
