/**
 * Spec tests — Pipeline (spec/components/Pipeline.md; contract: src/Pipeline/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider } from '../src';
import { Pipeline, type PipelineStage } from '../src/entries/diagrams';

afterEach(cleanup);

const stages: PipelineStage[] = [
  { id: 'build', label: 'Build', status: 'success' },
  { id: 'test', label: 'Test', status: 'failed', dependsOn: ['build'] },
  { id: 'lint', label: 'Lint', status: 'running', dependsOn: ['build'] },
  { id: 'ship', label: 'Ship', dependsOn: ['test', 'lint', 'ghost'] }
];

const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`)!;
const x = (id: string) => Number(/translate\(([-\d.]+) /.exec(node(id).getAttribute('transform')!)![1]);

describe('Pipeline — layout (rule 1)', () => {
  it('lays the stages left to right by dependency, with arrowheads', () => {
    const { container } = render(<Pipeline stages={stages} />);
    expect(x('test')).toBeGreaterThan(x('build'));
    expect(x('ship')).toBeGreaterThan(x('test'));
    expect(container.querySelector('path.fkc-diagram__edge')!.getAttribute('marker-end')).toMatch(/^url\(#/);
    expect(container.querySelector('.fkc-pipeline')).not.toBeNull();
  });

  it('ignores an unknown dependency and survives a dependency cycle', () => {
    const { container } = render(<Pipeline stages={stages} />);
    expect(container.querySelectorAll('path.fkc-diagram__edge')).toHaveLength(4); // ghost dropped
    cleanup();
    render(
      <Pipeline
        stages={[
          { id: 'a', label: 'A', dependsOn: ['b'] },
          { id: 'b', label: 'B', dependsOn: ['a'] }
        ]}
      />
    );
    expect(document.querySelectorAll('.fkc-diagram__node')).toHaveLength(2);
  });

  it('forwards Diagram selection and sizing without leaking props to the DOM', () => {
    const { container } = render(
      <Pipeline stages={stages} defaultSelected="test" fitKey="board" nodeWidth={210} nodeHeight={96} />
    );
    expect(node('test').getAttribute('data-fkc-selected')).toBe('');
    const root = container.querySelector('.fkc-pipeline') as HTMLElement;
    expect(root.hasAttribute('defaultselected')).toBe(false);
    expect(root.hasAttribute('fitkey')).toBe(false);
    expect(root.hasAttribute('nodewidth')).toBe(false);
  });

  it('the name falls back to the registry', () => {
    render(<Pipeline stages={stages} />);
    expect(screen.getByRole('group', { name: 'Pipeline' })).toBeTruthy();
  });
});

describe('Pipeline — status as text (rules 2 to 4)', () => {
  it('every stage shows its status as the badge text and as a tone; pending is the default', () => {
    render(<Pipeline stages={stages} />);
    expect(screen.getByRole('img', { name: 'Build. Succeeded' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Test. Failed' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Lint. Running' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Ship. Pending' })).toBeTruthy();
    expect(node('build').getAttribute('data-fkc-tone')).toBe('success');
    expect(node('test').getAttribute('data-fkc-tone')).toBe('danger');
    expect(node('lint').getAttribute('data-fkc-tone')).toBe('info');
    expect(node('ship').getAttribute('data-fkc-tone')).toBe('default');
  });

  it('skipped reads Skipped; the hidden list carries the status and the next stage', () => {
    const { container } = render(<Pipeline stages={[{ id: 'a', label: 'A', status: 'skipped' }, { id: 'b', label: 'B', dependsOn: ['a'] }]} />);
    const items = [...container.querySelectorAll('.fkc-visually-hidden li')].map((li) => li.textContent);
    expect(items[0]).toBe('A, Skipped, leads to B');
  });

  it('changing a status updates the badge and tone without moving the nodes', () => {
    const { rerender } = render(<Pipeline stages={stages} />);
    const before = x('test');
    rerender(<Pipeline stages={stages.map((stage) => (stage.id === 'test' ? { ...stage, status: 'success' as const } : stage))} />);
    expect(screen.getByRole('img', { name: 'Test. Succeeded' })).toBeTruthy();
    expect(node('test').getAttribute('data-fkc-tone')).toBe('success');
    expect(x('test')).toBe(before);
  });

  it('shows the status icon before the label, including an animated ring while running', () => {
    render(<Pipeline stages={stages} />);
    expect(node('build').querySelector('[data-fkc-icon="check-circle"]')).not.toBeNull();
    expect(node('test').querySelector('[data-fkc-icon="x-circle"]')).not.toBeNull();
    expect(node('lint').querySelector('[data-fkc-icon="ring"]')).not.toBeNull();
    expect(node('lint').querySelector('.fkc-diagram__status-ring')).not.toBeNull();
    expect(node('ship').querySelector('[data-fkc-icon="clock"]')).not.toBeNull();
    cleanup();
    render(<Pipeline stages={[{ id: 'skip', label: 'Skip', status: 'skipped' }]} />);
    expect(node('skip').querySelector('[data-fkc-icon="arrow-right"]')).not.toBeNull();
  });

  it('pending and skipped use different tones, and description and duration are drawn', () => {
    render(
      <Pipeline
        stages={[
          { id: 'a', label: 'A', status: 'pending' },
          { id: 'b', label: 'B', status: 'skipped', description: 'Not needed', duration: '2s', dependsOn: ['a'] }
        ]}
      />
    );
    expect(node('a').getAttribute('data-fkc-tone')).not.toBe(node('b').getAttribute('data-fkc-tone'));
    expect(document.querySelector('.fkc-diagram__description')!.textContent).toBe('Not needed');
    expect(document.querySelector('.fkc-diagram__duration')!.textContent).toBe('2s');
  });

  it('status texts come from the provider texts', () => {
    render(
      <ForgeKCProvider texts={{ 'pipeline.failed': 'Falhada' }}>
        <Pipeline stages={stages} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('img', { name: 'Test. Falhada' })).toBeTruthy();
  });
});

describe('Pipeline — Diagram behaviour (rule 5)', () => {
  it('onSelect makes the stages buttons', () => {
    const onSelect = vi.fn();
    render(<Pipeline stages={stages} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ship. Pending' }));
    expect(onSelect).toHaveBeenCalledWith('ship');
  });
});

/** A realistic CI run: build, then unit and end-to-end tests in parallel, then deploy. */
const ci: PipelineStage[] = [
  { id: 'build', label: 'Build', status: 'success', startedAt: '2026-11-27T09:00:00Z', endedAt: '2026-11-27T09:01:12Z', duration: '1m 12s' },
  {
    id: 'unit',
    label: 'Unit tests',
    status: 'success',
    dependsOn: ['build'],
    group: 'test',
    startedAt: '2026-11-27T09:01:12Z',
    endedAt: '2026-11-27T09:02:00Z'
  },
  {
    id: 'e2e',
    label: 'E2E tests',
    status: 'running',
    dependsOn: ['build'],
    group: 'test',
    progress: 0.4,
    elapsed: 48000
  },
  { id: 'deploy', label: 'Deploy', status: 'pending', dependsOn: ['unit', 'e2e'], group: 'release' }
];

const y = (id: string) => Number(/translate\([-\d.]+ ([-\d.]+)\)/.exec(node(id).getAttribute('transform')!)![1]);
const view = () => document.querySelector('.fkc-diagram__view')!.getAttribute('data-fkc-view')!;

describe('Pipeline — more features (PL1)', () => {
  it('shows start and end times, elapsed time and duration per stage', () => {
    render(<Pipeline stages={ci} density="detailed" />);
    expect(node('build').textContent).toContain('09:00');
    expect(node('build').textContent).toContain('09:01');
    expect(node('e2e').textContent).toContain('48s');
  });

  it('draws progress within a running stage', () => {
    render(<Pipeline stages={ci} />);
    const bar = node('e2e').querySelector('.fkc-pipeline__progress')!;
    expect(bar.getAttribute('role')).toBe('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
  });

  it('lays parallel branches out in lanes', () => {
    render(<Pipeline stages={ci} />);
    expect(x('unit')).toBe(x('e2e'));
    expect(y('unit')).not.toBe(y('e2e'));
    expect(x('deploy')).toBeGreaterThan(x('unit'));
  });

  it('collapses a group of stages into one expandable node', () => {
    render(<Pipeline stages={ci} defaultCollapsed={['test']} />);
    expect(node('unit')).toBeNull();
    expect(document.querySelector('[data-fkc-node="group:test"]')).not.toBeNull();
    expect(document.querySelector('[data-fkc-node="group:test"]')!.textContent).toContain('2 stages');
    fireEvent.click(document.querySelector('.fkc-diagram__toggle')!);
    expect(node('unit')).toBeTruthy();
  });

  it('offers retry and open log in a small per-stage menu', () => {
    const onRetry = vi.fn();
    const onOpenLog = vi.fn();
    render(<Pipeline stages={ci} onRetry={onRetry} onOpenLog={onOpenLog} />);
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Build.*Succeeded/ }));
    expect(screen.getByRole('menuitem', { name: 'Retry stage' })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Retry stage' }));
    expect(onRetry).toHaveBeenCalledWith('build');
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Build.*Succeeded/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Open log' }));
    expect(onOpenLog).toHaveBeenCalledWith('build', undefined);
  });

  it('does not open the action menu when no retry/open-log callback exists', () => {
    const onSelect = vi.fn();
    render(<Pipeline stages={ci} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: /Build.*Succeeded/ }));
    expect(onSelect).toHaveBeenCalledWith('build');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes the action menu on Escape and on an outside press', () => {
    render(<Pipeline stages={ci} onRetry={vi.fn()} onOpenLog={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Build.*Succeeded/ }));
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Build.*Succeeded/ }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('calls onOpen as well as onSelect when a stage is activated', () => {
    const onSelect = vi.fn();
    const onOpen = vi.fn();
    render(<Pipeline stages={ci} onSelect={onSelect} onOpen={onOpen} />);
    fireEvent.click(screen.getByRole('button', { name: /Build.*Succeeded/ }));
    expect(onSelect).toHaveBeenCalledWith('build');
    expect(onOpen).toHaveBeenCalledWith('build');
  });

  it('switches between compact and detailed densities', () => {
    const { container, rerender } = render(<Pipeline stages={ci} density="compact" />);
    expect(container.querySelector('.fkc-pipeline')!.getAttribute('data-fkc-density')).toBe('compact');
    expect(node('build').textContent).not.toContain('09:00');
    rerender(<Pipeline stages={ci} density="detailed" />);
    expect(container.querySelector('.fkc-pipeline')!.getAttribute('data-fkc-density')).toBe('detailed');
    expect(node('build').textContent).toContain('09:00');
  });

  it('compact density keeps only the label and the status', () => {
    render(<Pipeline stages={ci} density="compact" />);
    expect(node('build').textContent).not.toContain('09:00');
    expect(node('e2e').textContent).not.toContain('48s');
    expect(node('e2e').querySelector('.fkc-pipeline__progress')).toBeNull();
  });

  it('shows a legend of the five statuses', () => {
    render(<Pipeline stages={ci} />);
    const items = [...screen.getByRole('list', { name: 'Legend' }).querySelectorAll('li')].map((li) => li.textContent);
    expect(items).toEqual(['Pending', 'Running', 'Succeeded', 'Failed', 'Skipped']);
  });

  it('updates live without refitting or moving the stages', () => {
    const { rerender } = render(<Pipeline stages={ci} />);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const before = view();
    const beforeX = x('e2e');
    rerender(<Pipeline stages={ci.map((stage) => (stage.id === 'e2e' ? { ...stage, status: 'success' as const, progress: 0.8 } : stage))} />);
    expect(node('e2e').querySelector('.fkc-pipeline__progress')!.getAttribute('aria-valuenow')).toBe('80');
    expect(view()).toBe(before);
    expect(x('e2e')).toBe(beforeX);
  });

  it('keeps keyboard navigation and the screen reader list with the extra details', () => {
    render(<Pipeline stages={ci} onSelect={vi.fn()} />);
    act(() => node('build').focus());
    fireEvent.keyDown(node('build'), { key: 'ArrowRight' });
    expect(document.activeElement!.getAttribute('data-fkc-node')).toBe('unit');
    const items = [...document.querySelectorAll('.fkc-visually-hidden li')].map((li) => li.textContent);
    expect(items[0]).toContain('09:00');
    expect(items[0]).toContain('leads to Unit tests, E2E tests');
    expect(items[2]).toContain('40%');
  });
});

describe('Pipeline — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Pipeline: { density: 'compact' } } } }}>
        <Pipeline stages={stages} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-pipeline')!.getAttribute('data-fkc-density')).toBe('compact');
  });

  it('classNames.root and style land on the root', () => {
    const { container } = render(
      <Pipeline stages={stages} classNames={{ root: 'my-pipeline' }} style={{ marginTop: 4 }} />
    );
    const root = container.querySelector('.my-pipeline') as HTMLElement;
    expect(root.className).toContain('fkc-pipeline');
    expect(root.style.marginTop).toBe('4px');
  });

  it('unstyled drops the base class but keeps data-*', () => {
    const { container } = render(<Pipeline stages={stages} unstyled className="app-pipeline" />);
    const root = container.querySelector('.app-pipeline') as HTMLElement;
    expect(root.className).toBe('app-pipeline');
    expect(root.getAttribute('data-fkc-density')).toBe('detailed');
  });
});
