import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, cleanup } from '@testing-library/react';
import { Container, Grid, GridItem, Stack } from '../src';

afterEach(cleanup);

describe('T8.1 — layout primitives', () => {
  it('Stack maps direction, gap, alignment, justify, wrap and the as element', () => {
    const { container } = render(
      <Stack
        as="ul"
        aria-label="People"
        direction="row"
        gap="lg"
        align="center"
        justify="between"
        wrap
        className="extra"
      >
        <li>Ada</li>
      </Stack>
    );
    const stack = screen.getByRole('list', { name: 'People' });
    expect(stack.tagName).toBe('UL');
    expect(stack.className).toContain('fkc-stack');
    expect(stack.className).toContain('extra');
    expect(stack.getAttribute('data-fkc-direction')).toBe('row');
    expect(stack.getAttribute('data-fkc-gap')).toBe('lg');
    expect(stack.getAttribute('data-fkc-align')).toBe('center');
    expect(stack.getAttribute('data-fkc-justify')).toBe('between');
    expect(stack.hasAttribute('data-fkc-wrap')).toBe(true);
    expect(stack.hasAttribute('role')).toBe(false);
    expect(container.querySelector('li')!.textContent).toBe('Ada');
  });

  it('Grid exposes the column count and gap; GridItem exposes responsive spans', () => {
    render(
      <Grid columns={6} gap="sm" aria-label="Cards">
        <GridItem as="section" aria-label="Card" span={2} spanSm={3} spanMd={4} spanLg={5}>
          Content
        </GridItem>
      </Grid>
    );
    const grid = screen.getByLabelText('Cards');
    expect(grid.className).toContain('fkc-grid');
    expect(grid.getAttribute('data-fkc-gap')).toBe('sm');
    expect(grid.style.getPropertyValue('--fkc-grid-columns')).toBe('6');

    const item = screen.getByLabelText('Card');
    expect(item.tagName).toBe('SECTION');
    expect(item.className).toContain('fkc-grid-item');
    expect(item.style.getPropertyValue('--fkc-grid-span')).toBe('2');
    expect(item.style.getPropertyValue('--fkc-grid-span-sm')).toBe('3');
    expect(item.style.getPropertyValue('--fkc-grid-span-md')).toBe('4');
    expect(item.style.getPropertyValue('--fkc-grid-span-lg')).toBe('5');
  });

  it('clamps columns and span to at least one', () => {
    render(
      <Grid columns={0}>
        <GridItem span={0}>Content</GridItem>
      </Grid>
    );
    const grid = document.querySelector<HTMLElement>('.fkc-grid')!;
    const item = document.querySelector<HTMLElement>('.fkc-grid-item')!;
    expect(grid.style.getPropertyValue('--fkc-grid-columns')).toBe('1');
    expect(item.style.getPropertyValue('--fkc-grid-span')).toBe('1');
  });

  it('Container maps size and padding on the chosen element', () => {
    render(
      <Container as="main" aria-label="Page" size="sm" padding="none">
        Content
      </Container>
    );
    const container = screen.getByRole('main', { name: 'Page' });
    expect(container.className).toContain('fkc-container');
    expect(container.getAttribute('data-fkc-size')).toBe('sm');
    expect(container.getAttribute('data-fkc-padding')).toBe('none');
  });
});

describe('Grid and GridItem — audit fixes', () => {
  it('keeps the gap prop over a passed data attribute and rounds columns to whole tracks', () => {
    const { container } = render(<Grid columns={3.4} gap="lg" {...{ 'data-fkc-gap': 'none' }} />);
    const grid = container.firstElementChild as HTMLElement;
    expect(grid.getAttribute('data-fkc-gap')).toBe('lg');
    expect(grid.style.getPropertyValue('--fkc-grid-columns')).toBe('3');
  });

  it('clamps a span to whole numbers between 1 and 12', () => {
    const { container } = render(<GridItem span={2.5} spanSm={40} spanMd={0} />);
    const item = container.firstElementChild as HTMLElement;
    expect(item.style.getPropertyValue('--fkc-grid-span')).toBe('3');
    expect(item.style.getPropertyValue('--fkc-grid-span-sm')).toBe('12');
    expect(item.style.getPropertyValue('--fkc-grid-span-md')).toBe('1');
  });

  it('css: long words wrap in a cell and a focused cell shows the ring', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'grid.css'), 'utf8');
    expect(css).toMatch(/\.fkc-grid-item \{[^}]*overflow-wrap: anywhere/);
    expect(css).toContain('.fkc-grid-item:focus-visible');
    expect(css).toContain('spec/components/Grid.md');
  });
});

describe('Stack — audit fixes', () => {
  it('keeps the props over passed data attributes and lets children shrink', () => {
    const { container } = render(<Stack gap="lg" {...{ 'data-fkc-gap': 'none' }} />);
    expect((container.firstElementChild as HTMLElement).getAttribute('data-fkc-gap')).toBe('lg');
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'stack.css'), 'utf8');
    expect(css).toContain('.fkc-stack > *');
  });
});

describe('Layout — responsive props and refs', () => {
  it('Stack maps responsive direction, gap and align to CSS custom properties', () => {
    const { container } = render(
      <Stack
        direction={{ base: 'column', md: 'row' }}
        gap={{ base: 'sm', lg: 'xl' }}
        align={{ sm: 'center' }}
      />
    );
    const el = container.firstElementChild as HTMLElement;
    expect(el.hasAttribute('data-fkc-responsive')).toBe(true);
    expect(el.style.getPropertyValue('--fkc-stack-direction-base')).toBe('column');
    expect(el.style.getPropertyValue('--fkc-stack-direction-md')).toBe('row');
    expect(el.style.getPropertyValue('--fkc-stack-gap-base')).toBe('var(--fkc-space-2)');
    expect(el.style.getPropertyValue('--fkc-stack-gap-lg')).toBe('var(--fkc-space-6)');
    expect(el.style.getPropertyValue('--fkc-stack-align-sm')).toBe('center');
    expect(el.hasAttribute('data-fkc-direction')).toBe(false);
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'stack.css'), 'utf8');
    expect(css).toContain('@container fkc-layout');
    expect(css).toContain('--fkc-stack-direction-sm');
  });

  it('Grid maps responsive columns and gap to CSS custom properties', () => {
    const { container } = render(<Grid columns={{ base: 6, sm: 4, md: 3 }} gap={{ base: 'xs', md: 'lg' }} />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.hasAttribute('data-fkc-responsive')).toBe(true);
    expect(el.style.getPropertyValue('--fkc-grid-columns-base')).toBe('6');
    expect(el.style.getPropertyValue('--fkc-grid-columns-sm')).toBe('4');
    expect(el.style.getPropertyValue('--fkc-grid-gap-md')).toBe('var(--fkc-space-4)');
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'grid.css'), 'utf8');
    expect(css).toMatch(/@container fkc-grid \(min-width: 30rem\)/);
    expect(css).toContain('--fkc-grid-columns-sm');
  });

  it('Stack, Grid and Container forward ref, style and rest props', () => {
    const stackRef = { current: null as HTMLElement | null };
    const gridRef = { current: null as HTMLElement | null };
    const containerRef = { current: null as HTMLElement | null };
    const { container } = render(
      <Container ref={containerRef} style={{ opacity: 0.5 }} data-testid="container">
        <Stack ref={stackRef} style={{ order: 1 }} data-testid="stack" />
        <Grid ref={gridRef} style={{ order: 2 }} data-testid="grid" />
      </Container>
    );
    expect(containerRef.current).toBe(screen.getByTestId('container'));
    expect(stackRef.current).toBe(screen.getByTestId('stack'));
    expect(gridRef.current).toBe(screen.getByTestId('grid'));
    expect((container.firstElementChild as HTMLElement).style.opacity).toBe('0.5');
    expect(screen.getByTestId('stack').style.order).toBe('1');
    expect(screen.getByTestId('grid').style.order).toBe('2');
  });
});
