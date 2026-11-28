'use client';

import { createElement, useState } from 'react';
import { Button, ErrorBoundary, Heading, Text } from '@forgekc/react';
import { useLazyComponent } from '@/lib/component-loaders';
import { groupId, matrixCode, type ExampleArgs } from '@/lib/example-code';
import { CodeBlock } from './code-block';

export interface MatrixGroup {
  group: string;
  prop: string;
  values: Array<{ label: string; args: ExampleArgs }>;
}

/** An icon-only control has no visible text, so each matrix cell is named by its value. */
const named = (args: ExampleArgs, label: string): ExampleArgs =>
  args.iconOnly && !args['aria-label'] && !args['aria-labelledby'] ? { ...args, 'aria-label': label } : args;

/** Components that open over the page: shown as a button that opens the configuration. */
const OVERLAYS = new Set(['Dialog', 'AlertDialog', 'Drawer']);

/** Components too wide to sit side by side: one card per value, stacked one above the other. */
const STACKED = new Set(['Accordion', 'Tabs', 'Navbar', 'Sidebar', 'Calendar', 'Resizable', 'Alert', 'Progress', 'EmptyState', 'Pagination', 'Breadcrumb', 'AutoBreadcrumb', 'DataTable', 'Card', 'DatePicker', 'DateRangePicker', 'Charts', 'Menubar', 'Tree', 'NotificationCenter', 'Timeline', 'FileUpload', 'Stepper', 'Carousel', 'Toolbar', 'CookieBanner', 'AnnouncementBar', 'ListGroup', 'Collapse', 'ScrollArea', 'Gantt', 'Scheduler', 'RichTextEditor', 'Kanban', 'TreeTable', 'FileExplorer', 'OrgChart', 'TransferList', 'Galleria', 'ColorPicker', 'VirtualList', 'WorkspaceTabs', 'Scrollspy', 'Nav']);

/** Wide or block-level components keep one card per value; everything else shares a single row. */
const BLOCK_LEVEL = new Set([
  'Accordion',
  'Tabs',
  'Navbar',
  'Sidebar',
  'Calendar',
  'Resizable',
  'Alert',
  'Progress',
  'EmptyState',
  'Pagination',
  'Breadcrumb',
  'Combobox',
  'Select',
  'Input',
  'Textarea',
  'DatePicker',
  'DateRangePicker',
  'CheckboxGroup',
  'RadioGroup',
  'Container',
  'Stack',
  'Grid',
  'GridItem',
  'Divider',
  'Text',
  'Heading',
  'Charts',
  'Menubar',
  'Tree',
  'NotificationCenter',
  'Timeline',
  'FileUpload',
  'Stepper',
  'Carousel',
  'Toolbar',
  'CookieBanner',
  'AnnouncementBar',
  'ListGroup',
  'Collapse',
  'ScrollArea',
  'MultiSelect',
  'TagsInput',
  'Gantt',
  'Scheduler',
  'RichTextEditor',
  'Kanban',
  'TreeTable',
  'FileExplorer',
  'OrgChart',
  'TransferList',
  'Galleria',
  'ColorPicker',
  'VirtualList',
  'WorkspaceTabs',
  'Scrollspy',
  'Nav'
]);

function OverlayCell({ component, label, args }: { component: string; label: string; args: ExampleArgs }) {
  const [open, setOpen] = useState(false);
  const Component = useLazyComponent(component);
  if (!Component) return null;
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {createElement(Component, { ...args, open, onOpenChange: setOpen })}
    </>
  );
}

/** One JSX comment line per value, so a single code block tells the variations apart. */
function rowCode(component: string, group: MatrixGroup, base: ExampleArgs): string {
  return group.values
    .map((value) => `{/* ${group.prop ? `${group.prop}="${value.label}"` : value.label} */}\n${matrixCode(component, value.args, base)}`)
    .join('\n');
}

/** Every configuration of the component taken from its props; compact components share one row. */
export function ComponentMatrix({
  component,
  groups,
  base
}: {
  component: string;
  groups: MatrixGroup[];
  base: ExampleArgs;
}) {
  const Component = useLazyComponent(component);
  if (!Component || groups.length === 0) return null;
  const overlay = OVERLAYS.has(component);
  const row = overlay || !BLOCK_LEVEL.has(component);

  return (
    <>
      {groups.map((group) => (
        <section key={group.group} id={groupId(group.group)} className="site-docs-section">
          <Heading level={2}>{group.group}</Heading>
          <Text color="muted">
            {group.prop
              ? `All values of \`${group.prop}\`${row ? ', side by side' : ''}.`
              : 'Every state and option the component supports.'}
          </Text>
          {row ? (
            <div className="site-example">
              <div className="site-example__preview site-example__row">
                {group.values.map((value) => (
                  <span key={value.label} className="site-example__item" title={value.label}>
                    <ErrorBoundary>
                      {overlay ? (
                        <OverlayCell component={component} label={value.label} args={value.args} />
                      ) : (
                        createElement(Component, named(value.args, value.label))
                      )}
                    </ErrorBoundary>
                  </span>
                ))}
              </div>
              <CodeBlock code={rowCode(component, group, base)} />
            </div>
          ) : (
            <div className={STACKED.has(component) ? 'site-matrix site-matrix--stack' : 'site-matrix'}>
              {group.values.map((value) => (
                <article key={value.label} className="site-example">
                  <Heading level={3} size="sm">
                    {value.label}
                  </Heading>
                  <div className="site-example__preview">
                    <ErrorBoundary>{createElement(Component, named(value.args, value.label))}</ErrorBoundary>
                  </div>
                  <CodeBlock code={matrixCode(component, value.args, base)} />
                </article>
              ))}
            </div>
          )}
        </section>
      ))}
    </>
  );
}
