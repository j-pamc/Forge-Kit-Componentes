/**
 * TASK-053: `items` is the canonical collection prop; the old names remain aliases.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Gantt, Kanban } from '../src/entries/planning';
import { Menubar, Scheduler, Tree } from '../src';

afterEach(cleanup);

describe('canonical items prop', () => {
  it('Tree renders a hierarchy passed as items', () => {
    render(<Tree label="Files" items={[{ id: 'a', label: 'Alpha' }]} />);
    expect(screen.getByRole('treeitem', { name: 'Alpha' })).toBeTruthy();
  });

  it('Scheduler renders events passed as items', () => {
    render(
      <Scheduler
        label="Calendar"
        defaultDate="2026-11-12"
        defaultView="day"
        items={[{ id: 'e', title: 'Planning', start: '2026-11-12T09:00', end: '2026-11-12T10:00' }]}
      />
    );
    expect(screen.getByRole('grid')).toBeTruthy();
    expect(screen.getByText('Planning')).toBeTruthy();
  });

  it('Gantt renders tasks passed as items', () => {
    render(
      <Gantt
        items={[{ id: 'a', name: 'Design', start: '2026-11-02', end: '2026-11-06' }]}
      />
    );
    expect(screen.getByRole('region', { name: 'Project timeline' })).toBeTruthy();
    expect(screen.getByText('Design')).toBeTruthy();
  });

  it('Kanban renders cards passed as items', () => {
    render(
      <Kanban
        label="Sprint board"
        columns={[{ id: 'todo', title: 'To do' }]}
        items={[{ id: 'a', columnId: 'todo', title: 'Write spec' }]}
      />
    );
    expect(screen.getByRole('region', { name: 'Sprint board' })).toBeTruthy();
    expect(screen.getByText('Write spec')).toBeTruthy();
  });

  it('Menubar renders menus passed as items', () => {
    render(
      <Menubar
        label="Main"
        items={[{ id: 'file', label: 'File', items: [{ id: 'new', label: 'New' }] }]}
      />
    );
    expect(screen.getByRole('menubar')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'File' })).toBeTruthy();
  });
});
