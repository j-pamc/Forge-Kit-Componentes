/**
 * Spec tests — filter model (spec/components/FilterBar.md, section 5)
 */
import { describe, it, expect } from 'vitest';
import {
  applyFilters,
  describeFilter,
  filterOperatorLabel,
  type FilterField,
  type FilterState,
  type FilterValue
} from '../src';

interface Task {
  id: number;
  name: string;
  status: string;
  age: number;
  due?: string | null;
  active: boolean;
}

const rows: Task[] = [
  { id: 1, name: 'Café', status: 'done', age: 30, due: '2026-01-05', active: true },
  { id: 2, name: 'Tea', status: 'todo', age: 20, due: '2026-02-10', active: false },
  { id: 3, name: 'Coffee beans', status: 'blocked', age: 40, due: null, active: true }
];

const fields: FilterField[] = [
  { id: 'name', label: 'Name', type: 'text' },
  { id: 'status', label: 'Status', type: 'select', options: [
    { value: 'done', label: 'Done' },
    { value: 'todo', label: 'To do' },
    { value: 'blocked', label: 'Blocked' }
  ] },
  { id: 'age', label: 'Age', type: 'number' },
  { id: 'due', label: 'Due', type: 'date' },
  { id: 'active', label: 'Active', type: 'boolean' }
];

const state = (filters: FilterValue[], search?: string): FilterState => ({ search, filters });
const ids = (rowsIn: Task[]) => rowsIn.map((row) => row.id);

describe('filter — applyFilters operators', () => {
  it('is / is-not (select, number, date, boolean)', () => {
    expect(ids(applyFilters(rows, fields, state([{ field: 'status', operator: 'is', value: 'done' }])))).toEqual([1]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'status', operator: 'is-not', value: 'done' }])))).toEqual([2, 3]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'age', operator: 'is', value: 20 }])))).toEqual([2]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'due', operator: 'is', value: '2026-01-05T10:00:00Z' }])))).toEqual([1]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'active', operator: 'is', value: false }])))).toEqual([2]);
  });

  it('contains / starts-with are case and accent insensitive', () => {
    expect(ids(applyFilters(rows, fields, state([{ field: 'name', operator: 'contains', value: 'cafe' }])))).toEqual([1]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'name', operator: 'contains', value: 'CAFÉ' }])))).toEqual([1]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'name', operator: 'starts-with', value: 'cof' }])))).toEqual([3]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'name', operator: 'starts-with', value: 'coffee' }])))).toEqual([3]);
  });

  it('gt / gte / lt / lte compare numbers and dates', () => {
    expect(ids(applyFilters(rows, fields, state([{ field: 'age', operator: 'gt', value: 30 }])))).toEqual([3]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'age', operator: 'gte', value: 30 }])))).toEqual([1, 3]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'age', operator: 'lt', value: 30 }])))).toEqual([2]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'age', operator: 'lte', value: 20 }])))).toEqual([2]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'due', operator: 'gt', value: '2026-01-31' }])))).toEqual([2]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'due', operator: 'lte', value: '2026-01-05' }])))).toEqual([1]);
  });

  it('between is inclusive (dates compare by ISO day)', () => {
    expect(
      ids(applyFilters(rows, fields, state([
        { field: 'due', operator: 'between', value: ['2026-01-01', '2026-01-31'] }
      ])))
    ).toEqual([1]);
    expect(
      ids(applyFilters(rows, fields, state([
        { field: 'age', operator: 'between', value: [20, 30] }
      ])))
    ).toEqual([1, 2]);
  });

  it('in matches any member and empty/not-empty cover null, undefined and blank text', () => {
    expect(
      ids(applyFilters(rows, fields, state([
        { field: 'status', operator: 'in', value: ['todo', 'blocked'] }
      ])))
    ).toEqual([2, 3]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'due', operator: 'empty' }])))).toEqual([3]);
    expect(ids(applyFilters(rows, fields, state([{ field: 'due', operator: 'not-empty' }])))).toEqual([1, 2]);
    expect(applyFilters([{ id: 1, name: '  ' }], [{ id: 'name', label: 'Name', type: 'text' }], state([
      { field: 'name', operator: 'empty' }
    ]))).toHaveLength(1);
  });

  it('supports a custom get() accessor and combines filters with AND', () => {
    const custom: FilterField[] = [
      { id: 'label', label: 'Label', type: 'text', get: (row: Task) => row.name.toUpperCase() },
      { id: 'status', label: 'Status', type: 'select', options: [
        { value: 'done', label: 'Done' },
        { value: 'todo', label: 'To do' }
      ] }
    ];
    expect(
      ids(applyFilters(rows, custom, state([
        { field: 'label', operator: 'contains', value: 'cafe' },
        { field: 'status', operator: 'is', value: 'done' }
      ])))
    ).toEqual([1]);
  });
});

describe('filter — incomplete filters', () => {
  const rows = [{ due: '2026-11-03' }, { due: '2026-11-20' }];
  const fields: FilterField[] = [{ id: 'due', label: 'Due', type: 'date' }];

  it('ignores a filter that has no value yet instead of hiding every row', () => {
    const state = { search: '', filters: [{ field: 'due', operator: 'is' as const, value: undefined }] };
    expect(applyFilters(rows, fields, state)).toBe(rows);
  });

  it('ignores a between filter until both ends are set', () => {
    const half = { search: '', filters: [{ field: 'due', operator: 'between' as const, value: ['2026-11-01', undefined] }] };
    expect(applyFilters(rows, fields, half)).toBe(rows);
    const full = { search: '', filters: [{ field: 'due', operator: 'between' as const, value: ['2026-11-01', '2026-11-10'] }] };
    expect(applyFilters(rows, fields, full)).toEqual([rows[0]]);
  });

  it('empty and not-empty never need a value', () => {
    const state = { search: '', filters: [{ field: 'due', operator: 'not-empty' as const }] };
    expect(applyFilters(rows, fields, state)).toHaveLength(2);
  });
});

describe('filter — search', () => {
  it('matches any text/select field, case and accent insensitive', () => {
    expect(ids(applyFilters(rows, fields, state([], 'cafe')))).toEqual([1]);
    expect(ids(applyFilters(rows, fields, state([], 'CAFÉ')))).toEqual([1]);
    expect(ids(applyFilters(rows, fields, state([], 'to do')))).toEqual([2]);
    expect(ids(applyFilters(rows, fields, state([], 'blocked')))).toEqual([3]);
  });

  it('matches select option labels and ignores number/date/boolean values', () => {
    expect(ids(applyFilters(rows, fields, state([], 'Done')))).toEqual([1]);
    expect(applyFilters(rows, fields, state([], '30'))).toEqual([]);
    expect(applyFilters(rows, fields, state([], '2026'))).toEqual([]);
  });

  it('returns the original array when the state is empty', () => {
    expect(applyFilters(rows, fields, state([]))).toBe(rows);
    expect(applyFilters(rows, fields, state([], '   '))).toBe(rows);
  });
});

describe('filter — describeFilter', () => {
  it('describes the common operators', () => {
    expect(describeFilter(fields[1]!, { field: 'status', operator: 'is', value: 'done' })).toBe('Status is Done');
    expect(describeFilter(fields[1]!, { field: 'status', operator: 'is-not', value: 'todo' })).toBe('Status is not To do');
    expect(describeFilter(fields[0]!, { field: 'name', operator: 'contains', value: 'cafe' })).toBe('Name contains cafe');
    expect(describeFilter(fields[0]!, { field: 'name', operator: 'starts-with', value: 'ca' })).toBe('Name starts with ca');
  });

  it('describes between, in, empty and boolean values', () => {
    expect(
      describeFilter(fields[3]!, { field: 'due', operator: 'between', value: ['2026-01-01', '2026-01-31'] })
    ).toBe('Due is between 2026-01-01 and 2026-01-31');
    expect(
      describeFilter(fields[1]!, { field: 'status', operator: 'in', value: ['done', 'todo'] })
    ).toBe('Status is one of Done, To do');
    expect(describeFilter(fields[3]!, { field: 'due', operator: 'empty' })).toBe('Due is empty');
    expect(describeFilter(fields[4]!, { field: 'active', operator: 'is', value: true })).toBe('Active is Yes');
  });

  it('localises the operator and the date from the locale', () => {
    expect(filterOperatorLabel('is-not', 'pt-AO')).toBe('não é');
    expect(
      describeFilter(fields[1]!, { field: 'status', operator: 'is-not', value: 'todo' }, 'pt-AO')
    ).toBe('Status não é To do');
    expect(
      describeFilter(fields[3]!, { field: 'due', operator: 'is', value: '2026-01-05' }, 'en-GB')
    ).toContain('2026');
  });
});
