/**
 * Conformance tests — T4.3
 *
 * Each component must meet the contract:
 *  required fields, complete provenance, existing spec, tokens and
 *  parts present in the CSS bundle, selectable dataAttributes, texts
 *  registered in spec/messages.en.json, correct configKey.
 *
 * The validator is also tested against violations — it must not be empty.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  checkComponentContract,
  isDeprecatedAlias,
  readComponentContracts
} from './conformance-contract';
// @ts-expect-error — ESM module without its own types
import { checkPackage, checkContract, REQUIRED } from '../scripts/conformance.mjs';

// cwd = packages/react (pnpm run); import.meta.url is not file: in a jsdom/vite environment
const schemaPath = path.resolve(process.cwd(), '..', '..', 'spec', 'component.schema.json');

describe('T4.3 — conformance of @forgekc/react (runs in CI)', () => {
  it('all components pass (contracts, spec, tokens, parts, texts)', () => {
    const problems: string[] = checkPackage().map(
      (p: { file: string; message: string }) => `${p.file}: ${p.message}`
    );
    expect(problems).toEqual([]);
  });

  it('the schema exists and is in sync with the validator (T4.1)', () => {
    const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
    expect(schema['$schema']).toContain('json-schema.org');
    expect(schema.required).toEqual(REQUIRED);
    expect(schema.properties.tier.enum).toEqual(['A', 'B', 'C']);
    expect(schema.properties.provenance.required).toEqual([
      'authors',
      'date',
      'declaration',
      'referencesConsulted',
      'assistedBy'
    ]);
  });
});

/**
 * The customisation contract checked in the component sources.
 *
 * Components that do not comply YET. This list must only shrink: fix a component,
 * remove its name here, and the count in the test name follows. Never add a name
 * without an explicit decision, because a new component must be born conformant.
 */
const CONTRACT_PENDING: readonly string[] = [];

describe('customisation contract — code (useDefaults, useParts, PartsProps)', () => {
  const srcDir = path.resolve(process.cwd(), 'src');

  it('the pending allowlist is sorted and explicit', () => {
    expect(CONTRACT_PENDING).toEqual([...CONTRACT_PENDING].sort());
    expect(new Set(CONTRACT_PENDING).size).toBe(CONTRACT_PENDING.length);
  });

  it(`contract: ${CONTRACT_PENDING.length} pending`, () => {
    const components = readComponentContracts(srcDir);
    expect(components.length).toBeGreaterThan(0);
    const pending = new Set(CONTRACT_PENDING);
    const problems: string[] = [];

    for (const name of CONTRACT_PENDING) {
      if (!components.some((component) => component.name === name)) {
        problems.push(`${name}: in CONTRACT_PENDING but has no public component source`);
      }
    }

    for (const component of components) {
      const listed = pending.has(component.name);
      if (component.problems.length === 0 && listed) {
        problems.push(
          `${component.name} (${component.file}): in CONTRACT_PENDING but already complies — remove it from the list`
        );
      }
      if (component.problems.length > 0 && !listed) {
        problems.push(`${component.name} (${component.file}): ${component.problems.join('; ')}`);
      }
    }

    expect(problems).toEqual([]);
  });
});

describe('customisation contract — deprecated aliases are exempt', () => {
  const srcDir = path.resolve(process.cwd(), 'src');

  it('the listed aliases forward to another component and need no contract of their own', () => {
    const aliases = [
      'AlertDialog',
      'AutoBreadcrumb',
      'Bpmn',
      'Diagram',
      'FlowEditor',
      'Flowchart',
      'ImageIcon',
      'Logo',
      'MaskedInput',
      'MindMap',
      'OrgChart',
      'PasswordInput',
      'WorkspaceTabs'
    ];
    for (const name of aliases) {
      const file = readdirSync(srcDir).find((candidate) => candidate === `${name}.tsx`)!;
      const source = readFileSync(path.join(srcDir, file), 'utf8');
      expect(isDeprecatedAlias(name, source), `${name} should be exempt`).toBe(true);
      expect(checkComponentContract(name, source), `${name} should have no contract problems`).toEqual([]);
    }
  });

  it('does not exempt a non-deprecated component that renders another component', () => {
    const source = `import { Other } from './Other';
export interface DemoProps { className?: string }
export function Demo(props: DemoProps) {
  return <Other {...props} />;
}`;
    expect(isDeprecatedAlias('Demo', source)).toBe(false);
    expect(checkComponentContract('Demo', source).length).toBeGreaterThan(0);
  });

  it('does not exempt a deprecated component that renders no other component', () => {
    const source = `/** @deprecated Use Something else. */
export interface DemoProps { className?: string }
/** @deprecated Use Something else. */
export function Demo(props: DemoProps) {
  return <div {...props} />;
}`;
    expect(isDeprecatedAlias('Demo', source)).toBe(false);
  });
});

const baseCtx = {
  css: '.fkc-demo[data-fkc-size="md"] { --fkc-demo-token: 0; } .fkc-demo__part { color: var(--fkc-demo-token); }',
  messages: { 'demo.text': 'x', 'demo.close': 'y' },
  specExists: (p: string) => p === 'spec/components/Demo.md'
};

const goodContract = {
  name: 'Demo',
  tier: 'A',
  element: 'span',
  parts: ['root', 'part'],
  variants: [],
  sizes: ['md'],
  states: [],
  dataAttributes: ['data-fkc-size'],
  tokens: ['--fkc-demo-token'],
  texts: ['demo.text'],
  shortcuts: [],
  primitives: [],
  configKey: 'components.defaults.Demo',
  specSources: ['W3C: example'],
  spec: 'spec/components/Demo.md',
  provenance: {
    authors: ['test'],
    date: '2026-11-07',
    declaration: 'No third-party source code consulted or copied',
    referencesConsulted: ['https://www.w3.org/'],
    assistedBy: null
  }
};

describe('T4.3 — the validator catches violations (it is not empty)', () => {
  it('correct contract passes', () => {
    expect(checkContract(goodContract, baseCtx)).toEqual([]);
  });

  it('required field missing', () => {
    const { provenance: _p, ...rest } = goodContract;
    const problems = checkContract(rest, baseCtx);
    expect(problems.join()).toContain('provenance');
  });

  it('incomplete provenance', () => {
    const problems = checkContract(
      { ...goodContract, provenance: { ...goodContract.provenance, referencesConsulted: [] } },
      baseCtx
    );
    expect(problems.join()).toContain('referencesConsulted');
  });

  it('declared token that does not exist in the CSS', () => {
    const problems = checkContract({ ...goodContract, tokens: ['--fkc-unexpected'] }, baseCtx);
    expect(problems.join()).toContain('--fkc-unexpected');
  });

  it('declared part without a class in the CSS', () => {
    const problems = checkContract({ ...goodContract, parts: ['root', 'ghost'] }, baseCtx);
    expect(problems.join()).toContain('fkc-demo__ghost');
  });

  it('text outside messages.en.json', () => {
    const problems = checkContract({ ...goodContract, texts: ['demo.missing.key'] }, baseCtx);
    expect(problems.join()).toContain('demo.missing.key');
  });

  it('spec missing', () => {
    const problems = checkContract({ ...goodContract, spec: 'spec/components/Missing.md' }, baseCtx);
    expect(problems.join()).toContain('spec');
  });

  it('wrong configKey', () => {
    const problems = checkContract({ ...goodContract, configKey: 'components.defaults.Other' }, baseCtx);
    expect(problems.join()).toContain('configKey');
  });

  it('dataAttribute outside the data-fkc-* pattern', () => {
    const problems = checkContract({ ...goodContract, dataAttributes: ['data-state'] }, baseCtx);
    expect(problems.join()).toContain('data-state');
  });

  it('selectable dataAttribute missing from the CSS', () => {
    const problems = checkContract({ ...goodContract, dataAttributes: ['data-fkc-invisible'] }, baseCtx);
    expect(problems.join()).toContain('data-fkc-invisible');
  });

  it('invalid tier', () => {
    const problems = checkContract({ ...goodContract, tier: 'S' }, baseCtx);
    expect(problems.join()).toContain('tier');
  });
});
