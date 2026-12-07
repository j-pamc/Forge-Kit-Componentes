'use client';

import { createElement, useEffect, useState, type ReactNode } from 'react';
import { ErrorBoundary, Heading, Skeleton, Text } from '@forgekc/react';
import { useLazyComponent } from '@/lib/component-loaders';
import { exampleCode, exampleId, exampleTitle, isInlineExample, type ExampleArgs } from '@/lib/example-code';
import { ExampleCode } from './example-code';

/** The examples that are actually rendered (inline, at most eight). */
export function visibleExamples(
  component: string,
  examples: ComponentExample[],
  matrix: Array<{ prop: string; values: Array<{ args: ExampleArgs }> }> = [],
  viewProps: ReadonlySet<string> = new Set()
): ComponentExample[] {
  // The matrix already shows every value of every enumerated prop and every state. An example is
  // redundant when all the props it changes (compared with the first example) are matrix props.
  const base = examples[0]?.args ?? {};
  const matrixProps = new Set([...matrix.map((group) => group.prop).filter(Boolean), ...viewProps]);
  for (const group of matrix) {
    if (group.prop) continue;
    for (const value of group.values) {
      for (const key of Object.keys(value.args)) if (JSON.stringify(value.args[key]) !== JSON.stringify(base[key])) matrixProps.add(key);
    }
  }
  const redundant = (args: ExampleArgs) => {
    const changed = Object.keys({ ...base, ...args }).filter((key) => key !== 'children' && key !== 'label' && JSON.stringify(args[key]) !== JSON.stringify(base[key]));
    return changed.length > 0 && changed.every((key) => matrixProps.has(key));
  };
  return examples
    .filter((example, index) => index === 0 || !redundant(example.args))
    .filter((example) => isInlineExample(component, example.args))
    .slice(0, 8);
}

/** Components whose output is only valid inside a parent the story decorators provide. */
const exampleWrappers: Record<string, (children: ReactNode, args: Record<string, unknown>) => ReactNode> = {
  Skeleton: (children, args) =>
    args.preset === 'table-row' ? (
      <table>
        <tbody>{children}</tbody>
      </table>
    ) : (
      children
    )
};

export interface ComponentExample {
  name: string;
  args: ExampleArgs;
}

/** Variants and states taken from the component's stories (generated, not hand-written). */
export function ComponentExamples({
  component,
  examples,
  matrix,
  viewProps
}: {
  component: string;
  examples: ComponentExample[];
  matrix?: Array<{ prop: string; values: Array<{ args: ExampleArgs }> }>;
  viewProps?: ReadonlySet<string>;
}) {
  const Component = useLazyComponent(component);
  // Rows inside a <table> mount after hydration: the loading fallback of a lazy component is a <span>.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const shown = visibleExamples(component, examples, matrix, viewProps);
  if (!Component || shown.length === 0) return null;

  return (
    <section id="examples" className="site-docs-section">
      <Heading level={2}>Variants and states</Heading>
      <Text color="muted">Each example is a story of this component; the code shows exactly what is rendered.</Text>
      <div className="site-examples">
        {shown.map((example) => (
          <article key={example.name} id={exampleId(example.name)} className="site-example">
            <Heading level={3} size="sm">
              {exampleTitle(example.name)}
            </Heading>
            <div className="site-example__preview">
              <ErrorBoundary>{(exampleWrappers[component] ?? ((children: ReactNode) => children))(component === 'Skeleton' ? (mounted ? <Skeleton {...(example.args as object)} /> : null) : createElement(Component, example.args), (example.args ?? {}) as Record<string, unknown>)}</ErrorBoundary>
            </div>
            <ExampleCode component={component} code={exampleCode(component, example.args)} />
          </article>
        ))}
      </div>
    </section>
  );
}
