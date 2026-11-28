'use client';

import { colorStyle } from './color-props';
import { Progress } from './Progress';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type SpinnerPart = 'circle';
type SpinnerPartsProps = PartsProps<SpinnerPart>;

export interface SpinnerProps extends SpinnerPartsProps {
  /** Diameter token. */
  size?: 'sm' | 'md' | 'lg';
  /** Accessible name (label > context spinner.label > default). */
  label?: string;
  texts?: { label?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/**
 * @deprecated Use `<Progress shape="spinner" … />` instead. This is a thin wrapper that maps
 * `size` and the status label to Progress; the old `fkc-spinner` classes stay on the root and ring
 * as aliases for one major version. `color`/`background` are forwarded to Progress, which owns the
 * rendered element and therefore performs the contrast check, while the same values also feed
 * `--fkc-spinner-fg` / `--fkc-spinner-bg` for the legacy aliases.
 */
export function Spinner(inputProps: SpinnerProps) {
  const props = useDefaults('Spinner', inputProps);
  const part = useParts<SpinnerPart>('spinner', props);
  const {
    size = 'md',
    label,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM props passed to Progress.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    ...rest
  } = props;
  const root = part('root', { style: colorStyle('spinner', color, background) });
  const circle = part('circle');

  return withTooltip(
    <Progress
      {...rest}
      shape="spinner"
      size={size}
      label={label}
      texts={{ label: texts?.label }}
      color={color}
      background={background}
      className={root.className}
      style={root.style}
      classNames={{ circle: circle.className }}
      styles={{ circle: circle.style }}
      unstyled={unstyled}
    />,
    tooltip
  );
}

Spinner.displayName = 'Spinner';
