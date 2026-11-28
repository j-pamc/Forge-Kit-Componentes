import { describe, expect, it } from 'vitest';
import {
  defaultFramework,
  frameworkFromCookie,
  frameworkFromSearch,
  frameworkStatus,
  isFramework,
  searchWithFramework
} from '../lib/frameworks';

describe('framework selector (ADR-0009)', () => {
  it('only React is stable; Angular and Blazor say they are under construction', () => {
    expect(frameworkStatus).toEqual({ react: 'stable', angular: 'building', blazor: 'building' });
    expect(defaultFramework).toBe('react');
  });

  it('reads the fw parameter and ignores unknown values', () => {
    expect(frameworkFromSearch('?fw=angular')).toBe('angular');
    expect(frameworkFromSearch('?a=1&fw=blazor')).toBe('blazor');
    expect(frameworkFromSearch('?fw=vue')).toBeUndefined();
    expect(frameworkFromSearch('')).toBeUndefined();
    expect(isFramework('react')).toBe(true);
    expect(isFramework('vue')).toBe(false);
  });

  it('reads the cookie', () => {
    expect(frameworkFromCookie('a=1; fkc-fw=angular; b=2')).toBe('angular');
    expect(frameworkFromCookie('fkc-fw=nope')).toBeUndefined();
    expect(frameworkFromCookie('')).toBeUndefined();
  });

  it('writes the parameter, keeps the others and drops it for React', () => {
    expect(searchWithFramework('', 'angular')).toBe('?fw=angular');
    expect(searchWithFramework('?q=button', 'blazor')).toBe('?q=button&fw=blazor');
    expect(searchWithFramework('?fw=angular&q=x', 'react')).toBe('?q=x');
    expect(searchWithFramework('?fw=angular', 'react')).toBe('');
  });
});
