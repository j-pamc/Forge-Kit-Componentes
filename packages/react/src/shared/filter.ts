/** The initial filter value of a field, shared by FilterBar and the DataTable engine. */
import type { FilterField, FilterOperator, FilterValue } from '@forgekc/behaviors';

export function defaultFilterFor(field: FilterField): FilterValue {
  if (field.type === 'select') {
    return { field: field.id, operator: 'is', value: field.options?.[0]?.value };
  }
  if (field.type === 'boolean') {
    return { field: field.id, operator: 'is', value: true };
  }
  const operator: FilterOperator = field.type === 'text' ? 'contains' : 'is';
  return { field: field.id, operator, value: undefined };
}
