import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { extendedIcons } from '@forgekc/core/icons/extended';
import { ForgeKCProvider, Icon } from '../src';

afterEach(cleanup);

const pathOf = (container: HTMLElement) => container.querySelector('.fkc-icon path')!.getAttribute('d');

describe('Icon — aliases and extended set', () => {
  it('an old camelCase name renders the same path as the kebab-case name', () => {
    const alias = render(<Icon name="tableRowAbove" />);
    const canonical = render(<Icon name="table-row-above" />);
    expect(pathOf(alias.container)).toBeTruthy();
    expect(pathOf(alias.container)).toBe(pathOf(canonical.container));
  });

  it('every table alias renders a drawing', () => {
    for (const name of ['tableRowBelow', 'tableColumnLeft', 'tableColumnRight', 'tableRowDelete', 'tableColumnDelete', 'tableDelete']) {
      const { container, unmount } = render(<Icon name={name} />);
      expect(container.querySelector('.fkc-icon'), name).toBeTruthy();
      unmount();
    }
  });

  it('an app-registered icon with the alias name overrides the alias', () => {
    const { container } = render(
      <ForgeKCProvider icons={{ tableRowAbove: { d: 'M4 4h16' } }}>
        <Icon name="tableRowAbove" />
      </ForgeKCProvider>
    );
    expect(pathOf(container)).toBe('M4 4h16');
  });

  it('a registered extended icon renders through the provider', () => {
    const { container } = render(
      <ForgeKCProvider icons={extendedIcons}>
        <Icon name="cloud" label="Cloud" />
      </ForgeKCProvider>
    );
    expect(pathOf(container)).toBe(extendedIcons.cloud.d);
    expect(container.querySelector('.fkc-icon')!.getAttribute('role')).toBe('img');
  });
});
