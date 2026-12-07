/**
 * Filter model — framework-free filtering shared by every data component.
 *
 * `FilterField` describes one filterable column/property; `FilterState` is the search plus the
 * active filters. `applyFilters` is a pure function (no DOM, no framework) and `describeFilter`
 * turns a filter into the text shown on a chip ("Status is Done").
 */

export type FilterOperator =
  | 'is'
  | 'is-not'
  | 'contains'
  | 'starts-with'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'
  | 'empty'
  | 'not-empty';

export interface FilterField {
  id: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'boolean';
  options?: { value: string; label: string }[];
  /** Value of one row. Defaults to `row[field.id]`. */
  get?: (row: any) => unknown;
}

export interface FilterValue {
  field: string;
  operator: FilterOperator;
  value?: unknown;
}

export interface FilterState {
  search?: string;
  filters: FilterValue[];
}

/** Lowercase and strip accents so "Café" matches "cafe". */
const normalizeText = (value: unknown): string =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const valueOf = (field: FilterField, row: unknown): unknown => {
  if (row === null || row === undefined) return undefined;
  if (field.get) return field.get(row);
  if (typeof row === 'object') return (row as Record<string, unknown>)[field.id];
  return undefined;
};

const isEmpty = (value: unknown): boolean => {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

/** ISO day, or the original text when it is not an ISO-like date. */
const isoDay = (value: unknown): string => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const text = String(value).trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : text;
};

const optionLabel = (field: FilterField, value: unknown): string => {
  const option = field.options?.find((candidate) => String(candidate.value) === String(value));
  return option?.label ?? String(value);
};

const sameText = (left: unknown, right: unknown): boolean =>
  normalizeText(left) === normalizeText(right);

/** Every textual representation of a row value (a select matches its value and its label). */
const textCandidates = (field: FilterField, raw: unknown): string[] => {
  if (Array.isArray(raw)) return raw.flatMap((item) => textCandidates(field, item));
  const values = [String(raw)];
  if (field.type === 'select' && field.options) values.push(optionLabel(field, raw));
  return values;
};

const equals = (field: FilterField, raw: unknown, expected: unknown): boolean => {
  switch (field.type) {
    case 'number': {
      const a = Number(raw);
      const b = Number(expected);
      return Number.isFinite(a) && Number.isFinite(b) && a === b;
    }
    case 'date':
      return isoDay(raw) === isoDay(expected);
    case 'boolean':
      return Boolean(raw) === Boolean(expected);
    default:
      return textCandidates(field, raw).some((candidate) => sameText(candidate, expected));
  }
};

const compare = (field: FilterField, raw: unknown, expected: unknown): number | null => {
  if (field.type === 'number') {
    const a = Number(raw);
    const b = Number(expected);
    return Number.isFinite(a) && Number.isFinite(b) ? a - b : null;
  }
  if (field.type === 'date') {
    if (isEmpty(raw) || isEmpty(expected)) return null;
    const a = isoDay(raw);
    const b = isoDay(expected);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return null;
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (field.type === 'boolean') return null;
  const a = normalizeText(raw);
  const b = normalizeText(expected);
  return a < b ? -1 : a > b ? 1 : 0;
};

const matches = (field: FilterField, filter: FilterValue, row: unknown): boolean => {
  const raw = valueOf(field, row);
  const expected = filter.value;

  switch (filter.operator) {
    case 'empty':
      return isEmpty(raw);
    case 'not-empty':
      return !isEmpty(raw);
    case 'is':
      return equals(field, raw, expected);
    case 'is-not':
      return !equals(field, raw, expected);
    case 'contains':
      return textCandidates(field, raw).some((candidate) =>
        normalizeText(candidate).includes(normalizeText(expected))
      );
    case 'starts-with':
      return textCandidates(field, raw).some((candidate) =>
        normalizeText(candidate).startsWith(normalizeText(expected))
      );
    case 'gt': {
      const result = compare(field, raw, expected);
      return result !== null && result > 0;
    }
    case 'gte': {
      const result = compare(field, raw, expected);
      return result !== null && result >= 0;
    }
    case 'lt': {
      const result = compare(field, raw, expected);
      return result !== null && result < 0;
    }
    case 'lte': {
      const result = compare(field, raw, expected);
      return result !== null && result <= 0;
    }
    case 'between': {
      if (!Array.isArray(expected) || expected.length < 2) return false;
      const lower = compare(field, raw, expected[0]);
      const upper = compare(field, raw, expected[1]);
      return lower !== null && upper !== null && lower >= 0 && upper <= 0;
    }
    case 'in':
      if (!Array.isArray(expected)) return false;
      return expected.some((item) => equals(field, raw, item));
    default:
      return true;
  }
};

const matchesSearch = (fields: FilterField[], row: unknown, search: string): boolean => {
  if (!search) return true;
  const needle = normalizeText(search.trim());
  if (!needle) return true;
  return fields.some((field) => {
    if (field.type !== 'text' && field.type !== 'select') return false;
    return textCandidates(field, valueOf(field, row)).some((candidate) =>
      normalizeText(candidate).includes(needle)
    );
  });
};

/**
 * A filter that still lacks its value ("Due is …" just after it was added) is not active yet:
 * it must not hide every row. `empty`/`not-empty` need no value, a boolean always has one and
 * `between` needs both ends.
 */
const isComplete = (field: FilterField, filter: FilterValue): boolean => {
  if (filter.operator === 'empty' || filter.operator === 'not-empty') return true;
  if (field.type === 'boolean') return true;
  const value = filter.value;
  if (filter.operator === 'between') {
    return Array.isArray(value) && value.length >= 2 && !isEmpty(value[0]) && !isEmpty(value[1]);
  }
  return !isEmpty(value);
};

/**
 * Applies the free-text search and every active filter (AND). Unknown fields and filters that
 * still lack their value are ignored, and an empty state returns the original array untouched.
 */
export function applyFilters<T>(rows: T[], fields: FilterField[], state: FilterState): T[] {
  const search = state.search?.trim() ?? '';
  const filters = state.filters.filter((filter) => {
    const field = fields.find((candidate) => candidate.id === filter.field);
    return field !== undefined && isComplete(field, filter);
  });
  if (!search && filters.length === 0) return rows;

  return rows.filter((row) => {
    if (!matchesSearch(fields, row, search)) return false;
    return filters.every((filter) => {
      const field = fields.find((candidate) => candidate.id === filter.field);
      return field ? matches(field, filter, row) : true;
    });
  });
}

type OperatorWords = Record<FilterOperator, string> & {
  and: string;
  yes: string;
  no: string;
};

const ENGLISH: OperatorWords = {
  is: 'is',
  'is-not': 'is not',
  contains: 'contains',
  'starts-with': 'starts with',
  gt: 'is greater than',
  gte: 'is greater than or equal to',
  lt: 'is less than',
  lte: 'is less than or equal to',
  between: 'is between',
  in: 'is one of',
  empty: 'is empty',
  'not-empty': 'is not empty',
  and: 'and',
  yes: 'Yes',
  no: 'No'
};

const OPERATOR_WORDS: Record<string, OperatorWords> = {
  en: ENGLISH,
  pt: {
    is: 'é',
    'is-not': 'não é',
    contains: 'contém',
    'starts-with': 'começa por',
    gt: 'é maior que',
    gte: 'é maior ou igual a',
    lt: 'é menor que',
    lte: 'é menor ou igual a',
    between: 'está entre',
    in: 'é um de',
    empty: 'está vazio',
    'not-empty': 'não está vazio',
    and: 'e',
    yes: 'Sim',
    no: 'Não'
  },
  es: {
    is: 'es',
    'is-not': 'no es',
    contains: 'contiene',
    'starts-with': 'empieza por',
    gt: 'es mayor que',
    gte: 'es mayor o igual que',
    lt: 'es menor que',
    lte: 'es menor o igual que',
    between: 'está entre',
    in: 'es uno de',
    empty: 'está vacío',
    'not-empty': 'no está vacío',
    and: 'y',
    yes: 'Sí',
    no: 'No'
  },
  fr: {
    is: 'est',
    'is-not': "n'est pas",
    contains: 'contient',
    'starts-with': 'commence par',
    gt: 'est supérieur à',
    gte: 'est supérieur ou égal à',
    lt: 'est inférieur à',
    lte: 'est inférieur ou égal à',
    between: 'est entre',
    in: 'est parmi',
    empty: 'est vide',
    'not-empty': "n'est pas vide",
    and: 'et',
    yes: 'Oui',
    no: 'Non'
  }
};

const languageOf = (locale?: string): string =>
  (locale ?? 'en').toLowerCase().split(/[-_]/)[0] ?? 'en';

const wordsFor = (locale?: string): OperatorWords =>
  OPERATOR_WORDS[languageOf(locale)] ?? ENGLISH;

/** The human word for an operator, localized from the language part of `locale`. */
export function filterOperatorLabel(operator: FilterOperator, locale?: string): string {
  return wordsFor(locale)[operator] ?? operator;
}

const formatValue = (field: FilterField, value: unknown, locale?: string): string => {
  if (value === undefined || value === null) return '';
  if (field.type === 'boolean') {
    return value ? wordsFor(locale).yes : wordsFor(locale).no;
  }
  if (field.type === 'select') return optionLabel(field, value);
  if (field.type === 'date') {
    const day = isoDay(value);
    if (!locale || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
    const parsed = new Date(`${day}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return day;
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(parsed);
  }
  if (field.type === 'number') {
    const number = Number(value);
    if (!Number.isFinite(number)) return String(value);
    return locale ? new Intl.NumberFormat(locale).format(number) : String(number);
  }
  return String(value);
};

/**
 * "Status is Done". Values use the option labels for selects and the ISO day for dates
 * (localized when a locale is passed); `between`/`in` list every value.
 */
export function describeFilter(field: FilterField, filter: FilterValue, locale?: string): string {
  const words = wordsFor(locale);
  const operator = words[filter.operator] ?? filter.operator;
  const label = field.label || field.id;

  if (filter.operator === 'empty' || filter.operator === 'not-empty') {
    return `${label} ${operator}`;
  }

  if (filter.operator === 'between' && Array.isArray(filter.value)) {
    const [from, to] = filter.value;
    return `${label} ${operator} ${formatValue(field, from, locale)} ${words.and} ${formatValue(
      field,
      to,
      locale
    )}`;
  }

  if (filter.operator === 'in' && Array.isArray(filter.value)) {
    return `${label} ${operator} ${filter.value
      .map((value) => formatValue(field, value, locale))
      .join(', ')}`;
  }

  return `${label} ${operator} ${formatValue(field, filter.value, locale)}`;
}
