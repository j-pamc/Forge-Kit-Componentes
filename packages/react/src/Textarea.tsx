'use client';

import { forwardRef, type CSSProperties, type Ref } from 'react';
import { Input, type InputProps, type InputSize } from './Input';
import { useDefaults, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type TextareaSize = InputSize;
export type TextareaPart = 'label' | 'field' | 'count' | 'hint' | 'error';
type TextareaPartsProps = PartsProps<TextareaPart>;

/**
 * @deprecated Use `<Input multiline />` instead. This component is now a thin
 * wrapper around `Input`: it keeps the `fkc-textarea` class on the root for
 * styling compatibility and forwards the ref to the `<textarea>` inside the
 * Input frame.
 */
export interface TextareaProps
  extends Omit<
      InputProps,
      'type' | 'multiline' | 'texts' | 'size' | 'mask' | 'unmask' | 'classNames' | 'styles'
    >,
    TextareaPartsProps {
  /** Control height token. */
  size?: TextareaSize;
  /** Counter template, as in the old Textarea. */
  texts?: { count?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** Once per process: a deprecated name in a long list must not flood the console. */
const warned = new Set<string>();

// The alias has no parts of its own; useParts is not called because Input owns every part.
/**
 * @deprecated Use `<Input multiline />` instead.
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  inputProps,
  ref
) {
  const props = useDefaults('Textarea', inputProps);
  if (process.env.NODE_ENV !== 'production' && !warned.has('Textarea')) {
    warned.add('Textarea');
    console.warn('[ForgeKC] <Textarea> is deprecated; use <Input multiline /> instead.');
  }

  const { color: _color, background: _background,  className, texts, unstyled, classNames, style: restStyle, ...rest } = props;
  const mergedClassNames = {
    ...classNames,
    field: [unstyled ? null : 'fkc-textarea__field', classNames?.field]
      .filter(Boolean)
      .join(' ') || undefined
  };

  return (
    <Input
      {...rest}
      color={props.color}
      background={props.background}
      style={
        {
          ...restStyle,
          ...colorStyle('textarea', props.color, props.background)
        } as CSSProperties
      }
      ref={ref as unknown as Ref<HTMLInputElement>}
      multiline
      unstyled={unstyled}
      texts={{ count: texts?.count }}
      classNames={mergedClassNames}
      className={
        unstyled
          ? className
          : ['fkc-textarea', className].filter(Boolean).join(' ')
      }
    />
  );
});

Textarea.displayName = 'Textarea';
