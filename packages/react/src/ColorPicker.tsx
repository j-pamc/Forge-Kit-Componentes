'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent
} from 'react';
import { useForgeKC } from './context';
import { messagesFor, type MessageKey } from '@forgekc/core';
import { colorStyle, contrastRatio, parseColor, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { FieldMessages, RequiredMark, useFieldMeta } from './field-meta';
import { Input } from './Input';
import { NumberInput } from './NumberInput';
import { Popover } from './Popover';
import {
  EyedropperButton,
  SaturationArea,
  StripSlider,
  SwatchButton
} from './ColorPicker/controls';
import {
  colorToHex,
  defaultSwatches,
  fallbackSwatches,
  formatColor,
  hslToHsv,
  hsvToRgb,
  normaliseHex,
  parseColorInput,
  pushRecent,
  readRecent,
  rgbToHsl,
  rgbToHsv,
  type ColorFormat,
  type HsvColor
} from './ColorPicker/color';

export type ColorPickerPart =
  | 'label'
  | 'trigger'
  | 'panel'
  | 'area'
  | 'thumb'
  | 'strip'
  | 'eyedropper'
  | 'preview'
  | 'value'
  | 'format'
  | 'swatches'
  | 'swatch'
  | 'recent'
  | 'contrast'
  | 'chip'
  | 'hidden';
type ColorPickerPartsProps = PartsProps<ColorPickerPart>;

/** The colour in every format, passed as the second argument of `onChange`. */
export interface ColorPickerDetails {
  hex: string;
  rgb: { r: number; g: number; b: number; a: number };
  hsl: { h: number; s: number; l: number; a: number };
}

/**
 * A colour field in a root `<div>`. `className`, `style` and every other DOM prop land on the root;
 * `id`, `name`, `autoComplete`, `inputMode` and the `aria-*` attributes passed by FormField keep
 * their existing targets (root group, hidden input and value fields).
 */
export interface ColorPickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>,
    ColorPickerPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Controlled colour value: hex, rgb() or hsl(). */
  value?: string;
  /** Initial colour value when uncontrolled. */
  defaultValue?: string;
  /**
   * Called when the colour changes. `value` is a lowercase #rrggbb (or #rrggbbaa) string by default;
   * with `valueFormat="active"` it is the string of the active format, as shown. `details` carries the
   * colour in HEX, RGB and HSL.
   */
  onChange?: (value: string, details: ColorPickerDetails) => void;
  /** `hex` (default) passes the hex string to `onChange`; `active` passes the active format's string. */
  valueFormat?: 'hex' | 'active';
  /** `popover` (default) opens the panel from a field-like trigger; `inline` shows it directly. */
  variant?: 'popover' | 'inline';
  /** Initial format of the fields; the toggle cycles HEX → RGB → HSL. */
  format?: ColorFormat;
  /** Visible label for the whole group. */
  label?: string;
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Marks the value field as required (`aria-required`) and shows the shared required marker. */
  required?: boolean;
  /** Control size, exposed as `data-fkc-size` on the root. */
  size?: 'sm' | 'md' | 'lg';
  /** Disables the trigger, the panel controls and the swatches. */
  disabled?: boolean;
  /** Shows the value but prevents changes. */
  readOnly?: boolean;
  /** Name of the hidden input submitted with the form; it always carries the hex value. */
  name?: string;
  /** Marks the value fields invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Preset colours shown as swatches; defaults to the chart tokens plus black and white. */
  swatches?: string[];
  /** Reference colour for the optional contrast badge. */
  contrastWith?: string;
  /** Overrides for the visible texts. */
  texts?: Partial<Record<TextKey, string>>;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('colorPicker');
type TextKey = keyof typeof DEFAULT_TEXTS;

type Channel = 'r' | 'g' | 'b' | 'h' | 's' | 'l' | 'a';

/** The fields shown for each format; `precision` is the number of decimals kept in the display. */
const CHANNELS: Record<
  'rgb' | 'hsl',
  { key: Channel; label: string; max: number; precision: number }[]
> = {
  rgb: [
    { key: 'r', label: 'R', max: 255, precision: 0 },
    { key: 'g', label: 'G', max: 255, precision: 0 },
    { key: 'b', label: 'B', max: 255, precision: 0 },
    { key: 'a', label: 'A%', max: 100, precision: 0 }
  ],
  hsl: [
    { key: 'h', label: 'H°', max: 360, precision: 1 },
    { key: 's', label: 'S%', max: 100, precision: 1 },
    { key: 'l', label: 'L%', max: 100, precision: 1 },
    { key: 'a', label: 'A%', max: 100, precision: 0 }
  ]
};

const HEX_FIELD = /^(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const HEX_COMPLETE = /^(?:[0-9a-f]{6}|[0-9a-f]{8})$/i;
const DEFAULT_HEX = '#0b5fff';
const DEFAULT_COLOR: HsvColor = parseColorInput(DEFAULT_HEX)!;
const FORMATS: ColorFormat[] = ['hex', 'rgb', 'hsl'];
const AA_MINIMUM = 4.5;

const round1 = (value: number): number => Number(value.toFixed(1));

/** The string shown for the active format: hex in upper case, rgb() and hsl() as formatColor writes them. */
const displayOf = (color: HsvColor, format: ColorFormat): string =>
  format === 'hex' ? colorToHex(color).toUpperCase() : formatColor(color, format);

const detailsOf = (color: HsvColor): ColorPickerDetails => {
  const rgb = hsvToRgb(color);
  const hsl = rgbToHsl(rgb);
  const a = Number(color.a.toFixed(3));
  return {
    hex: colorToHex(color),
    rgb: { ...rgb, a },
    hsl: { h: round1(hsl.h), s: round1(hsl.s), l: round1(hsl.l), a }
  };
};

const normaliseSwatch = (input: string): string => {
  const parsed = parseColorInput(input);
  return parsed ? colorToHex(parsed) : input;
};

export const ColorPicker = forwardRef<HTMLDivElement, ColorPickerProps>(function ColorPicker(
  inputProps,
  ref
) {
  const props = useDefaults('ColorPicker', inputProps);
  const part = useParts<ColorPickerPart>('color-picker', props);
  const {
    value,
    defaultValue,
    onChange,
    valueFormat = 'hex',
    variant = 'popover',
    format: formatProp = 'hex',
    label,
    hint,
    required,
    size = 'md',
    disabled = false,
    readOnly = false,
    name,
    error,
    errorMessage,
    swatches,
    contrastWith,
    texts,
    color: textColor,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLDivElement | null>(null);
  useContrastWarning('ColorPicker', rootRef, textColor, background);
  const reactId = useId();
  const labelId = `${reactId}-label`;
  const triggerValueId = `${reactId}-trigger-value`;
  const unknownHintId = `${reactId}-unknown`;

  const isControlled = value !== undefined;
  const initial = parseColorInput(defaultValue) ?? DEFAULT_COLOR;
  const [innerValue, setInnerValue] = useState(() => colorToHex(initial));
  const rawValue = value ?? innerValue;
  const unsupported = !parseColorInput(rawValue);
  const color = parseColorInput(rawValue) ?? DEFAULT_COLOR;
  const colorRef = useRef(color);

  const lastCommitted = useRef(rawValue);
  const [format, setFormat] = useState<ColorFormat>(formatProp);
  const lastFormat = useRef(formatProp);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [localInvalid, setLocalInvalid] = useState(false);
  const fieldRef = useRef<HTMLInputElement | null>(null);
  const [previous, setPrevious] = useState<HsvColor | null>(null);
  // The first render matches the server; storage, theme colours and EyeDropper are read after mount.
  const [recent, setRecent] = useState<string[]>([]);
  const [builtInSwatches, setBuiltInSwatches] = useState(fallbackSwatches);
  const [supportsEyeDropper, setSupportsEyeDropper] = useState(false);
  useEffect(() => {
    setRecent(readRecent());
    setBuiltInSwatches(defaultSwatches());
  }, []);

  useEffect(() => {
    setSupportsEyeDropper(typeof window !== 'undefined' && 'EyeDropper' in window);
    if (rawValue !== lastCommitted.current) {
      // A new value arrived from outside: adopt it instead of the local edit.
      colorRef.current = parseColorInput(rawValue) ?? DEFAULT_COLOR;
      setHexDraft(null);
      setLocalInvalid(false);
    }
  }, [rawValue]);

  useEffect(() => {
    if (formatProp === lastFormat.current) return;
    lastFormat.current = formatProp;
    setFormat(formatProp);
    setHexDraft(null);
    setLocalInvalid(false);
  }, [formatProp]);

  const textOf = (key: TextKey): string =>
    (ctxTexts as Partial<Record<MessageKey, string>> | undefined)?.[
      `colorPicker.${key}` as MessageKey
    ] ?? DEFAULT_TEXTS[key];

  const text = (key: TextKey): string => texts?.[key] ?? textOf(key);

  const localError = localInvalid ? text('invalidHex') : undefined;
  const meta = useFieldMeta(
    { hint, error: localError ?? error, errorMessage },
    { alsoInvalid: localInvalid, extra: [unsupported ? unknownHintId : undefined] }
  );

  // Input owns its own aria-invalid; the shared field line lives outside the panel, so link the hex field here.
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    if (meta.describedBy) field.setAttribute('aria-describedby', meta.describedBy);
    else field.removeAttribute('aria-describedby');
    if (meta.invalid) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }, [meta.describedBy, meta.invalid, format]);

  const locked = disabled || readOnly;

  const commitColor = (next: HsvColor) => {
    if (locked || (!unsupported && colorToHex(next) === colorToHex(color))) return;
    const hex = colorToHex(next);
    const emitted = valueFormat === 'active' ? displayOf(next, format) : hex;
    setPrevious(colorRef.current);
    colorRef.current = next;
    setHexDraft(null);
    setLocalInvalid(false);
    lastCommitted.current = emitted;
    setRecent(pushRecent(hex));
    if (!isControlled) setInnerValue(emitted);
    onChange?.(emitted, detailsOf(next));
  };

  const applyString = (input: string): boolean => {
    const parsed = parseColorInput(input);
    if (!parsed) return false;
    commitColor(parsed);
    return true;
  };

  const rgbNow = hsvToRgb(color);
  const hslNow = rgbToHsl(rgbNow);
  const values: Record<Channel, number> = {
    r: rgbNow.r,
    g: rgbNow.g,
    b: rgbNow.b,
    h: hslNow.h,
    s: hslNow.s,
    l: hslNow.l,
    a: Math.round(color.a * 100)
  };

  /** Sets one channel, keeping the others from the current colour (RGB or HSL, alpha in percent). */
  const editChannel = (key: Channel, next: number) => {
    const current = colorRef.current;
    if (key === 'a') {
      commitColor({ ...current, a: next / 100 });
      return;
    }
    if (format === 'rgb') {
      commitColor({ ...rgbToHsv({ ...hsvToRgb(current), [key]: next }), a: current.a });
      return;
    }
    const hsl = rgbToHsl(hsvToRgb(current));
    const h = key === 'h' ? next : hsl.h;
    const s = key === 's' ? next : hsl.s;
    const l = key === 'l' ? next : hsl.l;
    commitColor({ ...hslToHsv(h, s, l), a: current.a });
  };

  /** Shift with an arrow key moves a channel by ten; plain arrows are handled by NumberInput in steps of one. */
  const shiftStep = (key: Channel, max: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (!event.shiftKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    const delta = event.key === 'ArrowUp' ? 10 : -10;
    editChannel(key, Math.min(max, Math.max(0, values[key] + delta)));
  };

  const handleHexChange = (next: string) => {
    const digits = next.replace(/^#/, '');
    setHexDraft(digits);
    setLocalInvalid(false);
    if (HEX_COMPLETE.test(digits)) commitColor(parseColorInput(`#${digits}`)!);
  };

  const handleHexBlur = () => {
    if (locked || hexDraft === null) return;
    if (!HEX_FIELD.test(hexDraft)) {
      setLocalInvalid(true);
      return;
    }
    setHexDraft(null);
    commitColor(parseColorInput(`#${hexDraft}`)!);
  };

  /** A colour pasted as hex or as a rgb()/hsl() formula is spread into the fields. */
  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const pasted = event.clipboardData.getData('text');
    if (!/^\s*(#|(rgba?|hsla?)\()/i.test(pasted)) return;
    const parsed = parseColorInput(pasted);
    if (!parsed) return;
    event.preventDefault();
    commitColor(parsed);
  };

  const cycleFormat = () => {
    if (locked) return;
    const next = FORMATS[(FORMATS.indexOf(format) + 1) % FORMATS.length]!;
    lastFormat.current = next;
    setFormat(next);
    setHexDraft(null);
    setLocalInvalid(false);
  };

  const valueText = `${text('saturation')} ${Math.round(color.s)}%, ${text('brightness').toLowerCase()} ${Math.round(color.v)}%`;
  const hueText = `${text('hue')} ${Math.round(color.h)}°`;
  const alphaText = `${text('alpha')} ${Math.round(color.a * 100)}%`;
  const formatKey: TextKey =
    format === 'hex' ? 'formatHex' : format === 'rgb' ? 'formatRgb' : 'formatHsl';
  const formatLabel = text(formatKey);

  const referenceHex = contrastWith ? normaliseHex(contrastWith) : null;
  const foreground = parseColor(colorToHex(color));
  const reference = referenceHex ? parseColor(referenceHex) : null;
  const ratio = foreground && reference ? contrastRatio(foreground, reference) : null;
  const passes = ratio !== null && ratio >= AA_MINIMUM;

  const previewStyle = {
    '--fkc-color-picker-current': unsupported ? 'transparent' : colorToHex(color),
    '--fkc-color-picker-previous': previous && !unsupported ? colorToHex(previous) : 'transparent',
    ...(unsupported
      ? { '--fkc-color-picker-hue': 'var(--fkc-color-surface-sunken)' }
      : {})
  } as CSSProperties;

  const swatchList = swatches ?? builtInSwatches;
  const shownValue = unsupported ? rawValue : displayOf(color, format);

  const trigger = (
    <button
      type="button"
      {...part('trigger')}
      disabled={disabled}
      aria-labelledby={label ? `${labelId} ${triggerValueId}` : undefined}
      aria-label={label ? undefined : text('choose')}
      aria-describedby={meta.describedBy}
    >
      <span
        className={[
          'fkc-color-picker__swatch',
          unsupported ? 'fkc-color-picker__swatch--unknown' : null
        ]
          .filter(Boolean)
          .join(' ')}
        style={unsupported ? undefined : { backgroundColor: colorToHex(color) }}
        aria-hidden="true"
      />
      <span className="fkc-color-picker__trigger-value" id={triggerValueId}>
        {shownValue}
      </span>
    </button>
  );

  const hueStrip = part('strip', { className: 'fkc-color-picker__strip--hue' });
  const alphaStrip = part('strip', {
    className: 'fkc-color-picker__strip--alpha',
    style: { '--fkc-color-picker-hue': colorToHex({ ...color, a: 1 }) } as CSSProperties
  });

  const fields =
    format === 'hex' ? (
      <Input
        ref={fieldRef}
        label={text('hex')}
        prefix="#"
        size="sm"
        value={hexDraft ?? colorToHex(color).slice(1).toUpperCase()}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        error={meta.invalid ? true : undefined}
        aria-required={required ? true : undefined}
        autoComplete="off"
        spellCheck={false}
        onChange={handleHexChange}
        onBlur={handleHexBlur}
      />
    ) : (
      CHANNELS[format].map(({ key, label: fieldLabel, max, precision }) => (
        <NumberInput
          key={key}
          label={fieldLabel}
          size="sm"
          showButtons={false}
          min={0}
          max={max}
          precision={precision}
          value={values[key]}
          disabled={disabled}
          readOnly={readOnly}
          error={meta.invalid ? true : undefined}
          onChange={(next) => {
            if (next !== null) editChannel(key, next);
          }}
          onKeyDown={(event) => shiftStep(key, max, event)}
        />
      ))
    );

  const panel = (
    <div {...part('panel')} data-fkc-variant={variant}>
      <SaturationArea
        color={color}
        saturationLabel={text('saturation')}
        brightnessLabel={text('brightness')}
        valueText={valueText}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(patch) => commitColor({ ...colorRef.current, ...patch })}
      />
      <StripSlider
        className={hueStrip.className ?? ''}
        style={hueStrip.style}
        label={text('hue')}
        value={Math.round(color.h)}
        max={360}
        valueText={hueText}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(h) => commitColor({ ...colorRef.current, h })}
      />
      <StripSlider
        className={alphaStrip.className ?? ''}
        style={alphaStrip.style}
        label={text('alpha')}
        value={Math.round(color.a * 100)}
        max={100}
        valueText={alphaText}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(a) => commitColor({ ...colorRef.current, a: a / 100 })}
      />
      <div className="fkc-color-picker__row">
        {supportsEyeDropper ? (
          <EyedropperButton
            label={text('eyedropper')}
            disabled={locked}
            onPick={applyString}
          />
        ) : null}
        <span {...part('preview', { style: previewStyle })} aria-hidden="true" />
        <button
          type="button"
          {...part('format')}
          aria-label={`${text('format')}: ${formatLabel}`}
          disabled={locked}
          onClick={cycleFormat}
        >
          {formatLabel}
        </button>
      </div>
      {unsupported ? null : (
        <div
          {...part('value', { className: 'fkc-color-picker__fields' })}
          role="group"
          aria-label={text('value')}
          data-fkc-format={format}
          onPaste={handlePaste}
        >
          {fields}
        </div>
      )}
      <div {...part('swatches')} role="group" aria-label={text('panel')}>
        {swatchList.map((swatch, index) => {
          const swatchHex = normaliseSwatch(swatch);
          return (
            <SwatchButton
              key={`${swatchHex}-${index}`}
              hex={swatchHex}
              label={swatch}
              selected={swatchHex === colorToHex(color)}
              disabled={locked}
              onSelect={applyString}
            />
          );
        })}
      </div>
      {recent.length > 0 ? (
        <div {...part('recent')}>
          <span className="fkc-color-picker__recent-label">{text('recent')}</span>
          <div {...part('swatches')}>
            {recent.map((hex, index) => (
              <SwatchButton
                key={`${hex}-${index}`}
                hex={hex}
                label={text('recentColour').replace('{hex}', hex)}
                selected={hex === colorToHex(color)}
                disabled={locked}
                onSelect={applyString}
              />
            ))}
          </div>
        </div>
      ) : null}
      {unsupported ? (
        <p className="fkc-color-picker__unknown" id={unknownHintId}>
          {text('unsupportedValue')}
        </p>
      ) : null}
      {contrastWith ? (
        <p {...part('contrast')} aria-live="off">
          <span>{text('contrast')}</span>
          {ratio === null ? (
            <span>{textOf('contrastUnavailable')}</span>
          ) : (
            <>
              <span>{`${ratio.toFixed(2)}:1`}</span>
              <span {...part('chip')} data-fkc-result={passes ? 'pass' : 'fail'}>
                {passes ? textOf('passAA') : textOf('failsAA')}
              </span>
            </>
          )}
        </p>
      ) : null}
    </div>
  );

  const root = part('root', { style: colorStyle('color-picker', textColor, background) });
  const setRootRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return withTooltip(
    <div
      {...rest}
      {...root}
      ref={setRootRef}
      role="group"
      aria-labelledby={label ? labelId : undefined}
      data-fkc-size={size}
      data-fkc-variant={variant}
      data-fkc-invalid={meta.invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-readonly={readOnly ? '' : undefined}
      data-fkc-unknown={unsupported ? '' : undefined}
    >
      {label ? (
        <span {...part('label')} id={labelId}>
          {label}
          {required ? <RequiredMark /> : null}
        </span>
      ) : null}
      {variant === 'popover' ? (
        <Popover
          aria-label={label ?? text('panel')}
          placement="bottom-start"
          arrow={false}
          trigger={trigger}
        >
          {panel}
        </Popover>
      ) : (
        panel
      )}
      <FieldMessages meta={meta} hint={hint} />
      {name ? (
        <input
          {...part('hidden')}
          type="hidden"
          name={name}
          value={unsupported ? rawValue : colorToHex(color)}
          readOnly
        />
      ) : null}
    </div>,
    tooltip
  );
});

ColorPicker.displayName = 'ColorPicker';
