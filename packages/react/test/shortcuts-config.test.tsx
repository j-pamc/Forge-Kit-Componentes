import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ForgeKCProvider } from '../src';
import {
  useComponentShortcuts,
  useShortcutList,
  type ComponentShortcutAction,
  type ComponentShortcutsProp
} from '../src/shared/shortcuts';

afterEach(cleanup);

type Actions = Record<string, ComponentShortcutAction>;

function Harness({
  component = 'DataTable',
  actions,
  shortcuts
}: {
  component?: string;
  actions: Actions;
  shortcuts?: ComponentShortcutsProp;
}) {
  const { active, conflicts } = useComponentShortcuts(component, actions, shortcuts);
  return (
    <>
      <div className="fkc-data-table" data-testid="scope" tabIndex={0}>
        <button type="button" data-testid="inside">
          inside
        </button>
      </div>
      <button type="button" data-testid="outside">
        outside
      </button>
      <span data-testid="state">
        {active ? 'active' : 'inactive'}|{conflicts.length}
      </span>
    </>
  );
}

const renderHarness = (
  actions: Actions,
  config?: Record<string, unknown>,
  shortcuts?: ComponentShortcutsProp,
  component?: string
) =>
  render(
    <ForgeKCProvider config={config}>
      <Harness component={component} actions={actions} shortcuts={shortcuts} />
    </ForgeKCProvider>
  );

describe('useComponentShortcuts', () => {
  it('registers actions as <Component>.<action> with their default keys', () => {
    const run = vi.fn();
    renderHarness({ selectAll: { keys: 'Mod+A', handler: run } });
    expect(screen.getByTestId('state').textContent).toBe('active|0');
    fireEvent.keyDown(screen.getByTestId('inside'), { key: 'a', ctrlKey: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('uses config.shortcuts.overrides by full id', () => {
    const run = vi.fn();
    renderHarness(
      { selectAll: { keys: 'Mod+A', handler: run } },
      { shortcuts: { overrides: { 'DataTable.selectAll': ['Mod+Shift+A'] } } }
    );
    fireEvent.keyDown(screen.getByTestId('inside'), { key: 'a', ctrlKey: true });
    expect(run).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByTestId('inside'), {
      key: 'a',
      ctrlKey: true,
      shiftKey: true
    });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('gives the instance shortcuts prop precedence over config', () => {
    const run = vi.fn();
    renderHarness(
      { selectAll: { keys: 'Mod+A', handler: run } },
      { shortcuts: { overrides: { 'DataTable.selectAll': ['Mod+Shift+A'] } } },
      { selectAll: 'Mod+Enter' }
    );
    fireEvent.keyDown(screen.getByTestId('inside'), { key: 'a', ctrlKey: true });
    expect(run).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByTestId('inside'), { key: 'Enter', ctrlKey: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('disables with false on the instance and with config.shortcuts.disabled', () => {
    const run = vi.fn();
    const actions: Actions = { selectAll: { keys: 'Mod+A', handler: run } };
    const first = renderHarness(actions, undefined, { selectAll: false });
    fireEvent.keyDown(screen.getByTestId('inside'), { key: 'a', ctrlKey: true });
    expect(run).not.toHaveBeenCalled();
    expect(first.container.querySelector('.fkc-data-table')).toBeTruthy();
    cleanup();

    renderHarness(actions, { shortcuts: { disabled: ['DataTable.selectAll'] } });
    fireEvent.keyDown(screen.getByTestId('inside'), { key: 'a', ctrlKey: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('runs focus-scoped actions only while focus is inside the component', () => {
    const focused = vi.fn();
    const global = vi.fn();
    renderHarness({
      selectAll: { keys: 'Mod+A', handler: focused },
      export: { keys: 'Mod+Shift+E', handler: global, scope: 'global' }
    });
    fireEvent.keyDown(screen.getByTestId('outside'), { key: 'a', ctrlKey: true });
    expect(focused).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByTestId('inside'), { key: 'a', ctrlKey: true });
    expect(focused).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByTestId('outside'), {
      key: 'e',
      ctrlKey: true,
      shiftKey: true
    });
    expect(global).toHaveBeenCalledTimes(1);
  });

  it('reports conflicting actions inside one component and across instances', () => {
    const run = vi.fn();
    renderHarness({
      today: { keys: 'Mod+Shift+T', handler: run },
      again: { keys: ['Mod+Shift+T'], handler: run }
    });
    expect(screen.getByTestId('state').textContent).toBe('active|1');
    cleanup();

    render(
      <ForgeKCProvider>
        <Harness component="Gantt" actions={{ today: { keys: 'Mod+Shift+G', handler: run } }} />
        <Harness component="Scheduler" actions={{ today: { keys: 'Mod+Shift+G', handler: run } }} />
      </ForgeKCProvider>
    );
    expect(screen.getAllByTestId('state').map((node) => node.textContent)).toEqual([
      'active|0',
      'active|1'
    ]);
  });

  it('lists every registered action with its effective keys, including disabled ones', () => {
    const run = vi.fn();
    function List() {
      const list = useShortcutList();
      return (
        <ul data-testid="list">
          {list
            .filter((item) => item.component === 'DataTable')
            .map((item) => (
              <li key={item.id}>
                {item.id}={item.keys.join(',')}:{item.enabled ? 'on' : 'off'}
              </li>
            ))}
        </ul>
      );
    }
    render(
      <ForgeKCProvider config={{ shortcuts: { overrides: { 'DataTable.export': ['Mod+E'] } } }}>
        <Harness
          actions={{
            selectAll: { keys: 'Mod+A', handler: run },
            export: { keys: 'Mod+Shift+E', handler: run, scope: 'global' }
          }}
          shortcuts={{ selectAll: false }}
        />
        <List />
      </ForgeKCProvider>
    );
    const text = screen.getByTestId('list').textContent ?? '';
    expect(text).toContain('DataTable.selectAll=Mod+A:off');
    expect(text).toContain('DataTable.export=Mod+E:on');
  });
});
