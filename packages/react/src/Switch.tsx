'use client';

import { forwardRef, useId, useRef, useState, type HTMLAttributes } from 'react';
import { defaultMessages } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useForgeKC } from './context';
import { FieldMessages, useFieldMeta } from './field-meta';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type SwitchPart = 'field' | 'thumb' | 'spinner' | 'label' | 'state';
type SwitchPartsProps = PartsProps<SwitchPart>;

/** ARIA props stay on the switch `<button>`; every other DOM prop goes to the root. */
function splitRest(rest: Record<string, unknown>) {
  const control: Record<string, unknown> = {};
  const root: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (key.startsWith('aria-')) control[key] = value;
    else root[key] = value;
  }
  return { control, root };
}

/**
 * A switch that applies its change immediately. `className` and `style` apply to the root;
 * `classNames`/`styles` target the field, thumb, spinner, label and state parts; `unstyled`
 * drops the `fkc-*` classes. Every other DOM prop lands on the root, while `id`, `aria-*` (a
 * consumer `aria-describedby` is merged with the hint and error ids) and `aria-busy` stay on the
 * switch `<button>` (the ref points at that button); `name` becomes the hidden input.
 */
export interface SwitchProps
  extends Omit<
      HTMLAttributes<HTMLSpanElement>,
      'onChange' | 'defaultValue' | 'children' | 'onToggle' | 'color'
    >,
    SwitchPartsProps {
  /** Text color for the label: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color for the track: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** On state (controlled). */
  checked?: boolean;
  /** Initial on state (uncontrolled). */
  defaultChecked?: boolean;
  /** Receives the boolean — immediate effect. */
  onChange?: (checked: boolean) => void;
  /** Label describes the EFFECT, not the state (e.g. "Notifications"). */
  label?: string;
  /** Text shown beside the switch when on. */
  onLabel?: string;
  /** Text shown beside the switch when off. */
  offLabel?: string;
  disabled?: boolean;
  /** Form field name. */
  name?: string;
  /** Id of the control. */
  id?: string;
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the visible error message. */
  error?: boolean | string;
  /** Visible error message; marks the field invalid when not empty. */
  errorMessage?: string;
  /** Control size, exposed as `data-fkc-size` on the root. */
  size?: 'sm' | 'md' | 'lg';
  /** Shows a spinner in the thumb and blocks toggling while the change is pending. */
  loading?: boolean;
  /** Overrides for the text announced while `loading`. */
  texts?: { loading?: string };
}

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  inputProps,
  ref
) {
  const props = useDefaults('Switch', inputProps);
  const part = useParts<SwitchPart>('switch', props);
  const {
    checked,
    defaultChecked = false,
    onChange,
    label,
    onLabel,
    offLabel,
    disabled,
    name,
    id,
    hint,
    error,
    errorMessage,
    size = 'md',
    loading = false,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    ...rest
  } = props;
  const { control: controlRest, root: rootRest } = splitRest(
    rest as Record<string, unknown>
  );
  const { texts: ctxTexts } = useForgeKC();
  const reactId = useId();
  const switchId = id ?? `${reactId}-switch`;
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const meta = useFieldMeta({ hint, error, errorMessage });
  const describedBy =
    [controlRest['aria-describedby'] as string | undefined, meta.describedBy]
      .filter(Boolean)
      .join(' ') || undefined;
  useContrastWarning('Switch', rootRef, color, background);

  const isControlled = checked !== undefined;
  const [inner, setInner] = useState(defaultChecked);
  const on = isControlled ? checked : inner;
  const loadingText =
    texts?.loading ?? ctxTexts?.['switch.loading'] ?? defaultMessages['switch.loading'];

  const toggle = () => {
    if (disabled || loading) return;
    const next = !on;
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const stateText = on ? onLabel : offLabel;

  const setRootRef = (node: HTMLSpanElement | null) => {
    rootRef.current = node;
  };

  const setButtonRef = (node: HTMLButtonElement | null) => {
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const rootPart = part('root', { style: colorStyle('switch', color, background) });
  const fieldPart = part('field');
  const thumbPart = part('thumb');
  const spinnerPart = part('spinner');
  const labelPart = part('label');
  const statePart = part('state');

  return withTooltip(
    <span
      {...(rootRest as HTMLAttributes<HTMLSpanElement>)}
      ref={setRootRef}
      className={rootPart.className}
      style={rootPart.style}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-invalid={meta.invalid ? '' : undefined}
      data-fkc-loading={loading ? '' : undefined}
      data-fkc-size={size}
    >
      <button
        {...(controlRest as HTMLAttributes<HTMLButtonElement>)}
        ref={setButtonRef}
        type="button"
        role="switch"
        id={switchId}
        className={fieldPart.className}
        style={fieldPart.style}
        aria-checked={on}
        aria-busy={loading ? true : undefined}
        aria-invalid={meta.invalid ? true : undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={toggle}
      >
        <span className={thumbPart.className} style={thumbPart.style} aria-hidden="true">
          {loading ? (
            <span className={spinnerPart.className} style={spinnerPart.style} />
          ) : null}
        </span>
      </button>
      {label ? (
        <label className={labelPart.className} style={labelPart.style} htmlFor={switchId}>
          {label}
        </label>
      ) : null}
      {stateText ? (
        <span className={statePart.className} style={statePart.style} aria-hidden="true">
          {stateText}
        </span>
      ) : null}
      {loading ? (
        <span className={unstyled ? undefined : 'fkc-visually-hidden'} role="status">
          {loadingText}
        </span>
      ) : null}
      <FieldMessages meta={meta} hint={hint} />
      {name ? <input type="hidden" name={name} value={on ? 'on' : 'off'} disabled={disabled} /> : null}
    </span>,
    tooltip
  );
});

Switch.displayName = 'Switch';
