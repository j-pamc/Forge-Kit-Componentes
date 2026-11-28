/**
 * T3A0 — `color` / `background` on every component with a surface or text colour.
 *
 * Two guards: a static conformance check over the public component sources, and a
 * rendering check that the props of ten newly covered components really land as
 * inline custom properties on the component root.
 */
import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { render } from '@testing-library/react';
import { cloneElement, type ReactElement } from 'react';
import {
  COLOR_PROPS_EXEMPT,
  COLOR_PROPS_TEXT_ONLY,
  readColorPropsContracts
} from './conformance-contract';
import {
  CloseButton,
  Code,
  Combobox,
  FileExplorer,
  InplaceEdit,
  Pagination,
  SplitButton,
  ThemeSwitcher,
  Toggler,
  TransferList
} from '../src';
import { Pipeline, type PipelineStage } from '../src/entries/diagrams';

const srcDir = path.resolve(process.cwd(), 'src');

describe('T3A0 — color/background prop coverage', () => {
  it('the exemption lists are sorted, unique, disjoint and all public', () => {
    for (const [label, list] of [
      ['exempt', COLOR_PROPS_EXEMPT],
      ['text-only', COLOR_PROPS_TEXT_ONLY]
    ] as const) {
      const values = [...list];
      expect(values, `${label} list sorted`).toEqual([...values].sort());
      expect(new Set(values).size, `${label} list unique`).toBe(values.length);
    }
    for (const name of COLOR_PROPS_EXEMPT) {
      expect(COLOR_PROPS_TEXT_ONLY.has(name), `${name} in both lists`).toBe(false);
    }
    const names = new Set(readColorPropsContracts(srcDir).map((contract) => contract.name));
    for (const name of [...COLOR_PROPS_EXEMPT, ...COLOR_PROPS_TEXT_ONLY]) {
      expect(names.has(name), `${name} is not a public component`).toBe(true);
    }
  });

  it('every non-exempt public component declares color (and background for surfaces)', () => {
    const contracts = readColorPropsContracts(srcDir);
    expect(contracts.length).toBeGreaterThan(0);
    expect(contracts.some((contract) => contract.needsBackground)).toBe(true);
    const problems = contracts.flatMap((contract) =>
      contract.problems.map((problem) => `${contract.name} (${contract.file}): ${problem}`)
    );
    expect(problems).toEqual([]);
  });
});

/** Ten components that gained the props in T3A0, one surface per component. */
const stages: PipelineStage[] = [
  { id: 'build', label: 'Build', status: 'success' }
];

type ColorProps = { color?: string; background?: string };
const SAMPLE: Array<{ name: string; element: ReactElement<ColorProps> }> = [
  { name: 'close-button', element: <CloseButton /> },
  { name: 'code', element: <Code>npm run build</Code> },
  { name: 'transfer-list', element: <TransferList label="Team" items={[]} /> },
  { name: 'file-explorer', element: <FileExplorer label="Files" items={[]} /> },
  { name: 'inplace-edit', element: <InplaceEdit label="Name" defaultValue="Apollo" /> },
  { name: 'pagination', element: <Pagination total={100} pageSize={10} page={5} /> },
  { name: 'pipeline', element: <Pipeline stages={stages} /> },
  { name: 'split-button', element: <SplitButton label="Save" items={[]} /> },
  { name: 'theme-switcher', element: <ThemeSwitcher /> },
  { name: 'toggler', element: <Toggler>Bold</Toggler> }
];

describe('T3A0 — inline tokens on newly covered roots', () => {
  it.each(SAMPLE)('$name feeds color and background into its own tokens', ({ name, element }) => {
    const { container } = render(
      <div data-testid="wrapper">
        {cloneElement(element, {
          color: '--fkc-color-danger',
          background: '#123456'
        })}
      </div>
    );
    const root = container.querySelector<HTMLElement>(`.fkc-${name}`);
    expect(root, `missing .fkc-${name} root`).not.toBeNull();
    expect(root!.style.getPropertyValue(`--fkc-${name}-fg`)).toBe('var(--fkc-color-danger)');
    expect(root!.style.getPropertyValue(`--fkc-${name}-bg`)).toBe('#123456');
  });

  it('samples every component with both props', () => {
    expect(SAMPLE).toHaveLength(10);
    const contracts = readColorPropsContracts(srcDir);
    for (const { name } of SAMPLE) {
      const component = name
        .split('-')
        .map((part) => part[0]!.toUpperCase() + part.slice(1))
        .join('');
      expect(
        contracts.find((contract) => contract.name === component)?.needsBackground,
        `${component} should need background`
      ).toBe(true);
    }
  });
});
