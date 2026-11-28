'use client';

import { forwardRef } from 'react';
import { Input, type InputProps } from './Input';

// Kept at the old import path: index.ts and consumers still get these from PasswordInput.
export { passwordStrength } from './Input';
export type { PasswordStrength } from './Input';

export type PasswordInputSize = 'sm' | 'md' | 'lg';

export interface PasswordInputTexts {
  /** Accessible name of the reveal button while the password is hidden. */
  show?: string;
  /** Accessible name of the reveal button while the password is visible. */
  hide?: string;
  /** Five labels from 'Very weak' to 'Strong'. */
  strength?: string[];
}

/**
 * @deprecated Use `<Input type="password" strength />` instead. This component is now a thin
 * wrapper that forwards every native attribute and the ref to `Input`; the reveal toggle and
 * the strength meter live there.
 */
export interface PasswordInputProps
  extends Omit<InputProps, 'type' | 'texts' | 'strength'> {
  /** Control height token. */
  size?: PasswordInputSize;
  /** Shows the strength meter and its polite label under the field. */
  strength?: boolean;
  /** Overrides for the reveal and strength labels. */
  texts?: PasswordInputTexts;
}

/**
 * @deprecated Use `<Input type="password" strength />` instead. The old `fkc-password-input`
 * class remains on the root for styling compatibility; all parts use the `fkc-input__*` names.
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    { className, autoComplete = 'new-password', strength = false, texts, ...rest },
    ref
  ) {
    return (
      <Input
        {...rest}
        ref={ref}
        type="password"
        autoComplete={autoComplete}
        strength={strength}
        className={['fkc-password-input', className].filter(Boolean).join(' ')}
        texts={{
          showPassword: texts?.show,
          hidePassword: texts?.hide,
          strength: texts?.strength
        }}
      />
    );
  }
);

PasswordInput.displayName = 'PasswordInput';
