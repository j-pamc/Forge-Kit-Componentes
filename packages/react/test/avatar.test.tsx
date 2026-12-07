/**
 * Spec tests — Avatar (spec/components/Avatar.md; contract: src/Avatar/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Avatar, AvatarGroup } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'avatar.css'),
  'utf8'
);

describe('Avatar — image and fallback', () => {
  it('with src: the library Image renders the photo and the root keeps the name', () => {
    render(<Avatar src="/a.png" alt="Anna Smith" />);
    const img = document.querySelector('.fkc-avatar__img .fkc-image__img') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute('alt')).toBe('');
    expect(document.querySelector('.fkc-avatar')!.getAttribute('aria-label')).toBe('Anna Smith');
  });

  it('without src: one role=img root with the accessible name and initials', () => {
    render(<Avatar name="Anna Smith" alt="Anna Smith" />);
    const root = document.querySelector('.fkc-avatar')!;
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('Anna Smith');
    const fb = document.querySelector('.fkc-avatar__fallback')!;
    expect(fb.getAttribute('role')).toBeNull();
    expect(fb.textContent).toBe('AS');
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });

  it('image error → switches to fallback (internal state, no reload)', () => {
    render(<Avatar src="/broken.png" name="John Smith" alt="John Smith" />);
    fireEvent.error(document.querySelector('.fkc-avatar__img .fkc-image__img')!);
    expect(document.querySelector('.fkc-avatar__fallback')?.textContent).toBe('JS');
    expect(document.querySelector('.fkc-avatar__img .fkc-image__img')).toBeNull();
  });

  it('a new src after a failure renders the image again', () => {
    const { rerender } = render(<Avatar src="/broken.png" name="John Smith" alt="John Smith" />);
    fireEvent.error(document.querySelector('.fkc-avatar__img .fkc-image__img')!);
    expect(document.querySelector('.fkc-avatar__fallback')?.textContent).toBe('JS');

    rerender(<Avatar src="/fixed.png" name="John Smith" alt="John Smith" />);
    const img = document.querySelector('.fkc-avatar__img .fkc-image__img') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toBe('/fixed.png');
    expect(document.querySelector('.fkc-avatar__fallback')).toBeNull();
  });

  it('initials: only the 1st word when it is a single name', () => {
    render(<Avatar name="cher" alt="cher" />);
    expect(document.querySelector('.fkc-avatar__fallback')?.textContent).toBe('C');
  });

  it('initials come from alt when name is missing', () => {
    render(<Avatar alt="Anna Smith" />);
    expect(document.querySelector('.fkc-avatar__fallback')?.textContent).toBe('AS');
  });

  it('shape and size in the attributes', () => {
    render(<Avatar src="/a.png" alt="A" size="lg" shape="square" />);
    const root = document.querySelector('.fkc-avatar')!;
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    expect(root.getAttribute('data-fkc-shape')).toBe('square');
  });

  it('picks a deterministic chart token from the name and a readable foreground', () => {
    const { rerender } = render(<Avatar name="Anna Smith" />);
    const root = document.querySelector('.fkc-avatar') as HTMLElement;
    const background = root.style.getPropertyValue('--fkc-avatar-bg');
    expect(background).toMatch(/^var\(--fkc-chart-[1-8]\)$/);
    expect(root.getAttribute('data-fkc-tone')).toMatch(/^[1-8]$/);
    // The initials colour comes from the stylesheet, per tone and per mode, not from an inline value.
    expect(root.style.getPropertyValue('--fkc-avatar-fg')).toBe('');

    rerender(<Avatar name="Anna Smith" />);
    expect((document.querySelector('.fkc-avatar') as HTMLElement).style.getPropertyValue('--fkc-avatar-bg')).toBe(
      background
    );
  });
});

describe('Avatar — a11y', () => {
  it('no alt or name → dev console.error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Avatar src="/a.png" />);
    expect(spy.mock.calls.flat().join(' ')).toContain('[ForgeKC]');
    expect(spy.mock.calls.flat().join(' ')).toContain('alt');
    spy.mockRestore();
  });

  it('decorative alt="" is valid and does not log an error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Avatar alt="" />);
    expect(spy).not.toHaveBeenCalled();
    expect(document.querySelector('.fkc-avatar')?.getAttribute('aria-hidden')).toBe('true');
    spy.mockRestore();
  });

  it('status: dot + visually-hidden text (never color alone) and state attribute', () => {
    render(
      <ForgeKCProvider texts={{ 'avatar.status.online': 'Online' }}>
        <Avatar src="/a.png" alt="A" status="online" />
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-avatar')!;
    expect(root.getAttribute('data-fkc-status')).toBe('online');
    expect(document.querySelector('.fkc-avatar__status')?.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.fkc-visually-hidden')?.textContent).toBe('Online');
  });

  it('status text is linked to the avatar with aria-describedby', () => {
    render(<Avatar src="/a.png" alt="A" status="online" />);
    const root = document.querySelector('.fkc-avatar')!;
    const describedBy = root.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const description = document.getElementById(describedBy!);
    expect(description?.textContent).toBe('Online');
  });
});

describe('Avatar — CSS contract', () => {
  const block = (selector: string) =>
    css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[^}]*\\}`, 's'))?.[0] ?? '';

  it('the root border and the status dot use tokens, not literal sizes', () => {
    expect(block('.fkc-avatar')).toContain('border: var(--fkc-stroke-1)');
    const status = block('.fkc-avatar__status');
    expect(status).toContain('inline-size: var(--fkc-size-11)');
    expect(status).toContain('block-size: var(--fkc-size-11)');
    expect(status).toContain('border: var(--fkc-stroke-2)');
  });

  it('clips the image instead of the root so the corner dot is visible', () => {
    expect(block('.fkc-avatar')).not.toContain('overflow: hidden');
    expect(block('.fkc-avatar__img')).toContain('overflow: hidden');
    expect(block('.fkc-avatar__img')).toContain('border-radius: inherit');
  });

  it('scales the initials and the overflow chip with tokens', () => {
    expect(css).toMatch(
      /\[data-fkc-size="sm"\]\s*\{[^}]*--fkc-avatar-font-size:\s*var\(--fkc-size-11\)/s
    );
    const group = block('.fkc-avatar-group');
    expect(group).toContain('--fkc-avatar-size: var(--fkc-size-40)');
    const chip = block('.fkc-avatar-group__overflow');
    expect(chip).toContain('inline-size: var(--fkc-avatar-size)');
    expect(chip).toContain('block-size: var(--fkc-avatar-size)');
    expect(chip).toContain('font-size: var(--fkc-avatar-font-size)');
  });

  it('overlaps the stack with a logical negative margin and wraps in a narrow parent', () => {
    const group = block('.fkc-avatar-group');
    expect(group).not.toContain('gap:');
    expect(group).toContain('flex-wrap: wrap');
    expect(group).toContain('min-inline-size: 0');
    expect(css).toContain('margin-inline-end: var(--fkc-avatar-overlap)');
    expect(css).toMatch(
      /--fkc-avatar-overlap:\s*calc\(var\(--fkc-avatar-size\)\s*\*\s*-0\.25\)/
    );
  });

  it('gives the overflow chip a focus ring and a forced-colors border', () => {
    expect(css).toContain('.fkc-avatar-group__overflow:focus-visible');
    expect(css).toMatch(
      /@media \(forced-colors: active\)\s*\{[\s\S]*\.fkc-avatar-group__overflow/
    );
  });

  it('shows a focus ring and keeps the status dot visible in forced colors', () => {
    expect(css).toContain('.fkc-avatar:focus-visible');
    expect(css).toContain('outline: var(--fkc-stroke-2) solid var(--fkc-color-focus)');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toMatch(/@media \(forced-colors: active\)\s*\{[\s\S]*\.fkc-avatar__status/);
    expect(css).toContain('background: CanvasText');
    expect(css).not.toContain('forced-color-adjust: none');
  });
});

describe('AvatarGroup (spec section 5)', () => {
  it('max: exceeding shows +N with aria-label from avatar.more', () => {
    render(
      <ForgeKCProvider texts={{ 'avatar.more': '{count} more' }}>
        <AvatarGroup max={2}>
          <Avatar src="/1.png" alt="One" />
          <Avatar src="/2.png" alt="Two" />
          <Avatar src="/3.png" alt="Three" />
          <Avatar src="/4.png" alt="Four" />
        </AvatarGroup>
      </ForgeKCProvider>
    );
    const overflow = screen.getByLabelText('2 more');
    expect(overflow.className).toContain('fkc-avatar-group__overflow');
    // each visible avatar keeps its accessible name
    expect(screen.getByRole('img', { name: 'One' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Two' })).toBeTruthy();
    expect(screen.queryByRole('img', { name: 'Three' })).toBeNull();
  });

  it('without exceeding max there is no overflow', () => {
    render(
      <AvatarGroup max={5}>
        <Avatar src="/1.png" alt="One" />
      </AvatarGroup>
    );
    expect(document.querySelector('.fkc-avatar-group__overflow')).toBeNull();
  });

  it('max={0} hides every avatar and reports the whole count', () => {
    render(
      <AvatarGroup max={0}>
        <Avatar src="/1.png" alt="One" />
        <Avatar src="/2.png" alt="Two" />
      </AvatarGroup>
    );
    expect(document.querySelectorAll('.fkc-avatar')).toHaveLength(0);
    expect(screen.getByLabelText('2 more').textContent).toBe('+2');
  });

  it('a negative max is clamped instead of slicing from the end', () => {
    render(
      <AvatarGroup max={-1}>
        <Avatar src="/1.png" alt="One" />
        <Avatar src="/2.png" alt="Two" />
        <Avatar src="/3.png" alt="Three" />
      </AvatarGroup>
    );
    expect(document.querySelectorAll('.fkc-avatar')).toHaveLength(0);
    expect(screen.getByLabelText('3 more').textContent).toBe('+3');
  });

  it('more text without {count} keeps the hidden count in the accessible name', () => {
    render(
      <AvatarGroup max={1} texts={{ more: 'Show all' }}>
        <Avatar src="/1.png" alt="One" />
        <Avatar src="/2.png" alt="Two" />
        <Avatar src="/3.png" alt="Three" />
      </AvatarGroup>
    );
    expect(screen.getByLabelText('Show all (2)')).toBeTruthy();
  });
});

describe('Avatar — customization contract', () => {
  it('applies props from components.defaults.Avatar and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Avatar: { size: 'lg', shape: 'square' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Avatar alt="A" />
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-avatar') as HTMLElement;
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    expect(root.getAttribute('data-fkc-shape')).toBe('square');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Avatar alt="A" size="sm" shape="circle" />
      </ForgeKCProvider>
    );
    const explicit = document.querySelector('.fkc-avatar') as HTMLElement;
    expect(explicit.getAttribute('data-fkc-size')).toBe('sm');
    expect(explicit.getAttribute('data-fkc-shape')).toBe('circle');
  });

  it('puts classNames.root on the root and classNames.<part> on the part', () => {
    render(
      <Avatar
        src="/a.png"
        alt="A"
        className="root-class"
        classNames={{ root: 'named-root', img: 'img-class' }}
      />
    );
    const root = document.querySelector('.fkc-avatar') as HTMLElement;
    expect(root.className).toBe('fkc-avatar named-root root-class');
    expect((document.querySelector('.fkc-avatar__img') as HTMLElement).className).toContain(
      'fkc-avatar__img img-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(<Avatar src="/a.png" alt="A" unstyled className="app-avatar" />);
    const root = document.querySelector('span.app-avatar') as HTMLElement;
    expect(root.className).toBe('app-avatar');
    expect(root.getAttribute('role')).toBe('img');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    expect(document.querySelector('.fkc-avatar__img')).toBeNull();
    expect(document.querySelector('.fkc-avatar__fallback')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Avatar
        alt="A"
        data-testid="avatar-root"
        style={{ width: '4rem' }}
        styles={{ fallback: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('avatar-root') as HTMLElement;
    expect(root.tagName).toBe('SPAN');
    expect(root.style.width).toBe('4rem');
    expect((document.querySelector('.fkc-avatar__fallback') as HTMLElement).style.color).toBe('red');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Avatar alt="A" color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-avatar') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-avatar-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-avatar-bg')).toBe('var(--brand-bg)');
  });

  it('a custom background without a colour gets a readable black or white', () => {
    render(<Avatar alt="A" background="#111111" />);
    const root = document.querySelector('.fkc-avatar') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-avatar-fg')).toBe('#ffffff');
    expect(root.hasAttribute('data-fkc-tone')).toBe(false);
  });

  it('the stylesheet gives every chart tone readable initials in light and dark', () => {
    const css = readFileSync(path.join(__dirname, '../../styles/src/components/avatar.css'), 'utf8');
    expect(css).toMatch(/\.fkc-avatar\[data-fkc-tone\] \{\s*--_fg: #000000;/);
    expect(css).toMatch(/\[data-fkc-tone="2"\], \[data-fkc-tone="4"\], \[data-fkc-tone="7"\], \[data-fkc-tone="8"\]\) \{\s*--_fg: #ffffff;/);
    expect(css).toMatch(/\[data-mode="dark"\] \.fkc-avatar\[data-fkc-tone\] \{\s*--_fg: #000000;/);
  });
});
