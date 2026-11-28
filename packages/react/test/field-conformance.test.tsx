// @vitest-environment jsdom
// Every form control must offer the same help, error and required props.
import { describe, it, expect, afterEach } from 'vitest';
import type { ReactElement } from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';
import {
  Checkbox,
  CheckboxGroup,
  ColorPicker,
  Combobox,
  DatePicker,
  DateRangePicker,
  FileUpload,
  MaskedInput,
  MultiSelect,
  NumberInput,
  OTPInput,
  PasswordInput,
  RadioGroup,
  Rating,
  Select,
  Slider,
  Switch,
  TagsInput,
  TimePicker,
  TransferList
} from '../src';

afterEach(cleanup);

const noop = () => {};

/** Minimal valid render of each control; `p` carries the props under test. */
const CASES: Record<string, (p: Record<string, unknown>) => ReactElement> = {
  DatePicker: (p) => <DatePicker label="Date" value={null} onChange={noop} {...p} />,
  DateRangePicker: (p) => (
    <DateRangePicker label="Range" value={{ start: null, end: null }} onChange={noop} {...p} />
  ),
  TimePicker: (p) => <TimePicker label="Time" {...p} />,
  Slider: (p) => <Slider label="Volume" {...p} />,
  Switch: (p) => <Switch label="Alerts" {...p} />,
  Checkbox: (p) => <Checkbox label="Agree" {...p} />,
  RadioGroup: (p) => (
    <RadioGroup label="Plan" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} {...p} />
  ),
  CheckboxGroup: (p) => (
    <CheckboxGroup label="Tags" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} {...p} />
  ),
  TransferList: (p) => (
    <TransferList label="Roles" defaultValue={["a"]} items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]} {...p} />
  ),
  OTPInput: (p) => <OTPInput label="Code" {...p} />,
  TagsInput: (p) => <TagsInput label="Tags" {...p} />,
  MultiSelect: (p) => (
    <MultiSelect label="Pick" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} {...p} />
  ),
  PasswordInput: (p) => <PasswordInput label="Password" {...p} />,
  MaskedInput: (p) => <MaskedInput label="Phone" mask="999-999" {...p} />,
  NumberInput: (p) => <NumberInput label="Amount" {...p} />,
  FileUpload: (p) => <FileUpload label="Files" {...p} />,
  Rating: (p) => <Rating label="Score" {...p} />,
  ColorPicker: (p) => <ColorPicker label="Colour" {...p} />,
  Select: (p) => (
    <Select label="Pick" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} {...p} />
  ),
  Combobox: (p) => (
    <Combobox label="Find" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} {...p} />
  )
};

/** Which shared props each control must support (the gaps found in the 2026-11-15 audit). */
const EXPECT: Record<string, string[]> = {
  DatePicker: ['hint', 'required', 'name', 'readOnly'],
  DateRangePicker: ['hint', 'error', 'required', 'name', 'readOnly'],
  TimePicker: ['fullWidth', 'readOnly'],
  Slider: ['hint', 'error', 'fullWidth'],
  Switch: ['hint', 'error', 'size'],
  Checkbox: ['hint', 'size'],
  RadioGroup: ['hint', 'required', 'size'],
  CheckboxGroup: ['hint', 'required', 'size'],
  TransferList: ['hint', 'error', 'required', 'disabled', 'name'],
  OTPInput: ['hint', 'required', 'fullWidth'],
  TagsInput: ['required', 'fullWidth', 'readOnly'],
  MultiSelect: ['fullWidth', 'readOnly'],
  PasswordInput: ['fullWidth', 'readOnly'],
  MaskedInput: ['fullWidth', 'readOnly'],
  NumberInput: ['fullWidth'],
  FileUpload: ['required'],
  Rating: ['hint', 'error'],
  ColorPicker: ['hint', 'required', 'size'],
  Select: ['readOnly'],
  Combobox: ['readOnly']
};

const describedTargets = (container: HTMLElement, id: string) =>
  [...container.querySelectorAll('[aria-describedby]')].filter((el) =>
    (el.getAttribute('aria-describedby') ?? '').split(/\s+/).includes(id)
  );

const CHECKS: Record<string, (container: HTMLElement, name: string) => void> = {
  hint: (container, name) => {
    const hint = [...container.querySelectorAll('[id]')].find((el) => el.textContent === 'Help text');
    expect(hint, `${name}: the hint text is rendered with an id`).toBeTruthy();
    expect(describedTargets(container, hint!.id).length, `${name}: something is described by the hint`).toBeGreaterThan(0);
  },
  error: (container, name) => {
    const message = [...container.querySelectorAll('[id]')].find((el) => el.textContent === 'Bad value');
    expect(message, `${name}: the error text is rendered with an id`).toBeTruthy();
    expect(describedTargets(container, message!.id).length, `${name}: something is described by the error`).toBeGreaterThan(0);
    expect(container.querySelector('[aria-invalid="true"]'), `${name}: aria-invalid is set`).toBeTruthy();
  },
  required: (container, name) => {
    // ARIA allows aria-required only on some roles (not on group or fieldset); groups spell it out for screen readers.
    const spelled = [...container.querySelectorAll('.fkc-visually-hidden')].some((el) => /required/.test(el.textContent ?? ''));
    expect(
      container.querySelector('[required], [aria-required="true"]') !== null || spelled,
      `${name}: required, aria-required or the hidden "(required)" text is present`
    ).toBe(true);
  },
  name: (container, name) => {
    expect(container.querySelector('[name="field-x"]'), `${name}: an element carries name="field-x"`).toBeTruthy();
  },
  readOnly: (container, name) => {
    expect(
      container.querySelector('input[readonly], textarea[readonly], [aria-readonly="true"], [data-fkc-readonly]'),
      `${name}: readonly state is exposed`
    ).toBeTruthy();
  },
  fullWidth: (container, name) => {
    expect(container.querySelector('[data-fkc-full]'), `${name}: data-fkc-full is set`).toBeTruthy();
  },
  size: (container, name) => {
    expect(container.querySelector('[data-fkc-size="lg"]'), `${name}: data-fkc-size="lg" is set`).toBeTruthy();
  },
  disabled: (container, name) => {
    expect(
      container.querySelector('[disabled], [aria-disabled="true"], [data-fkc-disabled]'),
      `${name}: disabled state is exposed`
    ).toBeTruthy();
  }
};

const VALUES: Record<string, Record<string, unknown>> = {
  hint: { hint: 'Help text' },
  error: { errorMessage: 'Bad value' },
  required: { required: true },
  name: { name: 'field-x' },
  readOnly: { readOnly: true },
  fullWidth: { fullWidth: true },
  size: { size: 'lg' },
  disabled: { disabled: true }
};

describe('form control prop conformance', () => {
  for (const [component, props] of Object.entries(EXPECT)) {
    describe(component, () => {
      for (const prop of props) {
        it(`supports ${prop}`, () => {
          const { container } = render(CASES[component]!(VALUES[prop]!));
          CHECKS[prop]!(container, component);
        });
      }
    });
  }
});

describe('readOnly keeps the value and blocks every change', () => {
  for (const name of ['Select', 'Combobox']) {
    it(`${name}: the list does not open and the value does not change`, () => {
      const changes: unknown[] = [];
      const { container } = render(
        CASES[name]!({ readOnly: true, defaultValue: 'a', onChange: (value: unknown) => changes.push(value) })
      );
      const control = container.querySelector('[role="combobox"], button, input') as HTMLElement;
      fireEvent.click(control);
      fireEvent.keyDown(control, { key: 'ArrowDown' });
      fireEvent.keyDown(control, { key: 'Enter' });
      expect(document.querySelector('[role="listbox"]'), `${name}: the list stays closed`).toBeNull();
      expect(changes).toEqual([]);
    });
  }
});
