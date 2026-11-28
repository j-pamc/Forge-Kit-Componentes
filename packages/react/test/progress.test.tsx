/**
 * Spec tests — Progress (spec/components/Progress.md)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Progress } from '../src';

afterEach(cleanup);

describe('Progress (spec sections 3-4)', () => {
  it('determinate: progressbar ARIA trio, percent and fill width', () => {
    const { container } = render(<Progress value={40} />);
    const bar = screen.getByRole('progressbar');
    expect(bar.className).toContain('fkc-progress');
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect(bar.getAttribute('data-fkc-percent')).toBe('40');
    expect(bar.hasAttribute('data-fkc-state')).toBe(false);
    const fill = container.querySelector('.fkc-progress__fill') as HTMLElement;
    expect(fill.style.inlineSize).toBe('40%');
  });

  it('clamps the value below 0 and above max (aria and fill)', () => {
    const { container, rerender } = render(<Progress value={-5} />);
    let bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('0');
    expect((container.querySelector('.fkc-progress__fill') as HTMLElement).style.inlineSize).toBe('0%');

    rerender(<Progress value={150} max={100} />);
    bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('100');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect((container.querySelector('.fkc-progress__fill') as HTMLElement).style.inlineSize).toBe('100%');
  });

  it('indeterminate omits aria-valuenow and flags the state', () => {
    render(<Progress indeterminate />);
    const bar = screen.getByRole('progressbar');
    expect(bar.hasAttribute('aria-valuenow')).toBe(false);
    expect(bar.getAttribute('data-fkc-state')).toBe('indeterminate');
  });

  it('indeterminate bar keeps the fill element and drops the inline size', () => {
    const { container, rerender } = render(<Progress indeterminate />);
    const fill = container.querySelector('.fkc-progress__fill') as HTMLElement;
    expect(fill).toBeTruthy();
    expect(fill.getAttribute('style')).toBeNull(); // CSS owns the sliding segment

    rerender(<Progress value={65} />);
    expect((container.querySelector('.fkc-progress__fill') as HTMLElement).style.inlineSize).toBe(
      '65%'
    );
  });

  it('showValue renders the percent text (context template overrides)', () => {
    const { unmount } = render(<Progress value={40} showValue />);
    expect(screen.getByText('40%').className).toContain('fkc-progress__value');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'progress.value': '{percent} done' }}>
        <Progress value={39.6} showValue />
      </ForgeKCProvider>
    );
    expect(screen.getByText('40 done')).toBeTruthy(); // rounded to integer
  });

  it('shape circle renders the svg with the same parts', () => {
    const { container } = render(<Progress value={25} shape="circle" />);
    const root = container.querySelector('.fkc-progress')!;
    expect(root.getAttribute('data-fkc-shape')).toBe('circle');
    expect(container.querySelector('svg')).toBeTruthy();
    expect(container.querySelector('.fkc-progress__track')).toBeTruthy();
    expect(container.querySelector('.fkc-progress__fill')).toBeTruthy();
    expect(root.getAttribute('data-fkc-percent')).toBe('25');
  });

  it('variant and accessible label', () => {
    render(<Progress value={10} variant="danger" label="Upload progress" />);
    const bar = screen.getByRole('progressbar', { name: 'Upload progress' });
    expect(bar.getAttribute('data-fkc-variant')).toBe('danger');
    expect(bar.getAttribute('data-fkc-shape')).toBe('bar'); // default
  });

  it('orientation vertical sets the data and aria attributes', () => {
    const { container } = render(<Progress value={40} orientation="vertical" />);
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(bar.hasAttribute('aria-orientation')).toBe(false); // not allowed on progressbar (axe aria-allowed-attr)
    const fill = container.querySelector('.fkc-progress__fill') as HTMLElement;
    expect(fill.style.blockSize).toBe('40%');
  });

  it('default orientation has no vertical attribute', () => {
    render(<Progress value={40} />);
    const bar = screen.getByRole('progressbar');
    expect(bar.hasAttribute('data-fkc-orientation')).toBe(false);
    expect(bar.hasAttribute('aria-orientation')).toBe(false);
  });
});

describe('Progress — audit fixes', () => {
  it('NaN reads as 0 instead of writing aria-valuenow="NaN"', () => {
    render(<Progress label="Upload" value={Number.NaN} />);
    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    expect(bar.getAttribute('aria-valuenow')).toBe('0');
  });
});

describe('Progress — merged Spinner mode (shape="spinner")', () => {
  it('renders a busy status with the default label and a hidden ring', () => {
    const { container } = render(<Progress shape="spinner" />);
    const root = screen.getByRole('status');
    expect(root.className).toContain('fkc-progress');
    expect(root.getAttribute('aria-label')).toBe('Loading…');
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
    expect(root.hasAttribute('aria-valuenow')).toBe(false);
    const ring = container.querySelector('.fkc-progress__circle');
    expect(ring).toBeTruthy();
    expect(ring!.getAttribute('aria-hidden')).toBe('true');
  });

  it('name precedence is label > texts.label > context spinner.label > default', () => {
    const { unmount } = render(
      <ForgeKCProvider texts={{ 'spinner.label': 'Working…' }}>
        <Progress shape="spinner" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Working…');
    unmount();

    const { unmount: unmountTexts } = render(
      <Progress shape="spinner" texts={{ label: 'From texts' }} />
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('From texts');
    unmountTexts();

    render(
      <ForgeKCProvider texts={{ 'spinner.label': 'Working…' }}>
        <Progress shape="spinner" label="Saving" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Saving');
  });

  it('maps the spinner sizes to data-fkc-size', () => {
    const { unmount } = render(<Progress shape="spinner" size="sm" />);
    expect(screen.getByRole('status').getAttribute('data-fkc-size')).toBe('sm');
    unmount();
    render(<Progress shape="spinner" size="lg" />);
    expect(screen.getByRole('status').getAttribute('data-fkc-size')).toBe('lg');
  });
});

describe('Progress — ring shape', () => {
  it('ring draws the same svg parts as circle and keeps its data attribute', () => {
    const { container } = render(<Progress value={25} shape="ring" />);
    const root = container.querySelector('.fkc-progress')!;
    expect(root.getAttribute('data-fkc-shape')).toBe('ring');
    expect(container.querySelector('svg.fkc-progress__track')).toBeTruthy();
    expect(container.querySelector('.fkc-progress__fill')).toBeTruthy();
    expect(root.getAttribute('data-fkc-percent')).toBe('25');
  });
});

describe('Progress — customization contract', () => {
  it('applies the shape from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Progress: { shape: 'circle' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Progress value={40} />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-progress')!.getAttribute('data-fkc-shape')).toBe('circle');
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Progress value={40} shape="bar" />
      </ForgeKCProvider>
    );
    expect(second.querySelector('.fkc-progress')!.getAttribute('data-fkc-shape')).toBe('bar');
  });

  it('puts classNames.track and styles.track on the track part', () => {
    const { container } = render(
      <Progress value={40} classNames={{ track: 'track-class' }} styles={{ track: { opacity: 0.5 } }} />
    );
    const track = container.querySelector('.fkc-progress__track') as HTMLElement;
    expect(track.className).toBe('fkc-progress__track track-class');
    expect(track.style.opacity).toBe('0.5');
  });

  it('unstyled removes the fkc-progress classes but keeps data attributes and ARIA', () => {
    const { container } = render(<Progress unstyled className="app-progress" value={40} showValue />);
    const root = container.querySelector('[data-fkc-shape]') as HTMLElement;
    expect(root.className).toBe('app-progress');
    expect(root.getAttribute('role')).toBe('progressbar');
    expect(root.getAttribute('data-fkc-percent')).toBe('40');
    expect(container.querySelector('.fkc-progress')).toBeNull();
    expect(container.querySelector('.fkc-progress__track')).toBeNull();
    expect(container.querySelector('.fkc-progress__value')).toBeNull();
  });

  it('puts style on the root and color/background on the component tokens', () => {
    const { container } = render(
      <Progress value={40} style={{ marginTop: 4 }} color="--brand-ink" background="#0b5fff" />
    );
    const root = container.querySelector('.fkc-progress') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-progress-fg')).toBe('var(--brand-ink)');
    expect(root.style.getPropertyValue('--fkc-progress-bg')).toBe('#0b5fff');
  });
});
