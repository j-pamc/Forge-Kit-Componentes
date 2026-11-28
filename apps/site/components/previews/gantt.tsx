'use client';

import { useRef, useState } from 'react';
import { FilterBar, useFilteredData } from '@forgekc/react';
import type { FilterState } from '@forgekc/react';
import { Gantt } from '@forgekc/react/planning';
import type { GanttTask } from '@forgekc/react/planning';
import { Preview, type PreviewProps } from './shell';
import { options } from './data/options';
import { GANTT_PROJECT, GANTT_FILTER_FIELDS, GANTT_FILTERS } from './data/gantt';

function GanttPreview() {
  const [tasks, setTasks] = useState<GanttTask[]>(GANTT_PROJECT);
  const [scale, setScale] = useState<'day' | 'week' | 'month' | 'quarter' | 'year'>('week');
  const [showTable, setShowTable] = useState(true);
  const [filters, setFilters] = useState<FilterState>(GANTT_FILTERS);
  const nextId = useRef(1);
  const visibleTasks = useFilteredData(tasks, GANTT_FILTER_FIELDS, filters);

  const changeTask = (id: string, start: string, end: string, dependencies?: string[]) =>
    setTasks((current) =>
      current.map((task) =>
        task.id === id
          ? { ...task, start, end, ...(dependencies ? { dependsOn: dependencies } : null) }
          : task
      )
    );

  const addDependency = ({ from, to }: { from: string; to: string }) =>
    setTasks((current) =>
      current.map((task) => {
        if (task.id !== to || (task.dependsOn ?? []).includes(from)) return task;
        return { ...task, dependsOn: [...(task.dependsOn ?? []), from] };
      })
    );

  const createTask = (draft?: { start: string; end: string }) => {
    const id = `new-${nextId.current}`;
    nextId.current += 1;
    setTasks((current) => [
      ...current,
      {
        id,
        name: 'New task',
        group: 'Delivery',
        start: draft?.start ?? '2026-11-27',
        end: draft?.end ?? draft?.start ?? '2026-11-27',
        progress: 0,
        color: 1,
        assignee: 'Maya Chen'
      }
    ]);
  };

  return (
    <Gantt
      label="Apollo release plan"
      tasks={visibleTasks}
      scale={scale}
      onScaleChange={setScale}
      showTable={showTable}
      onShowTableChange={setShowTable}
      showProgress
      showCritical
      today="2026-11-27"
      maxHeight={460}
      onTaskChange={changeTask}
      onDependencyCreate={addDependency}
      onTaskCreate={createTask}
      filterBar={
        <FilterBar
          aria-label="Filter tasks"
          fields={GANTT_FILTER_FIELDS}
          value={filters}
          onChange={setFilters}
          count={visibleTasks.length}
        />
      }
    />
  );
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <GanttPreview />
        </Preview>
      );
}
