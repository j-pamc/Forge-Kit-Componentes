/**
 * Spec tests — TagsInput (spec/components/TagsInput.md; contract: src/TagsInput/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, TagsInput } from '../src';

afterEach(cleanup);

const inputOf = (label = 'Labels') => screen.getByLabelText(label) as HTMLInputElement;

describe('TagsInput — chips and removal', () => {
  it('renders the chips in a list before the input, each with a named remove button', () => {
    render(<TagsInput label="Labels" defaultValue={['design', 'api']} />);
    const input = inputOf();
    const control = input.closest('.fkc-tags-input__control');
    expect(control).toBeTruthy();

    const list = control?.firstElementChild as HTMLElement;
    expect(list.tagName).toBe('UL');
    expect(list.className).toContain('fkc-tags-input__list');
    expect(list.children).toHaveLength(2);

    const remove = screen.getByRole('button', { name: 'Remove design' });
    expect(remove.className).toContain('fkc-tags-input__remove');
    expect(remove.getAttribute('type')).toBe('button');
    expect(screen.getByRole('button', { name: 'Remove api' })).toBeTruthy();
  });

  it('texts.remove changes the accessible name of the remove button', () => {
    render(
      <TagsInput label="Labels" defaultValue={['design']} texts={{ remove: 'Delete' }} />
    );
    expect(screen.getByRole('button', { name: 'Delete design' })).toBeTruthy();
  });

  it('Backspace in an empty input removes the last chip', () => {
    const onChange = vi.fn();
    render(
      <TagsInput label="Labels" defaultValue={['design', 'api']} onChange={onChange} />
    );
    fireEvent.keyDown(inputOf(), { key: 'Backspace' });
    expect(onChange).toHaveBeenLastCalledWith(['design']);
  });

  it('Enter or Space on a focused remove button removes the chip and focuses the input', () => {
    const onChange = vi.fn();
    render(
      <TagsInput label="Labels" defaultValue={['design', 'api']} onChange={onChange} />
    );
    const input = inputOf();
    const button = screen.getByRole('button', { name: 'Remove design' });
    button.focus();
    fireEvent.keyDown(button, { key: 'Enter' });

    expect(onChange).toHaveBeenLastCalledWith(['api']);
    expect(document.activeElement).toBe(input);
  });
});

describe('TagsInput — adding tags', () => {
  it('adds the trimmed text on a separator or Enter', () => {
    const onChange = vi.fn();
    render(<TagsInput label="Labels" defaultValue={[]} onChange={onChange} />);
    const input = inputOf();

    fireEvent.change(input, { target: { value: '  design ,' } });
    expect(onChange).toHaveBeenLastCalledWith(['design']);

    fireEvent.change(input, { target: { value: 'api' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['design', 'api']);
  });

  it('rejects empty, duplicate and invalid tags, keeps the text and shows the reason', () => {
    const onChange = vi.fn();
    render(
      <TagsInput
        label="Labels"
        defaultValue={['design']}
        onChange={onChange}
        validate={(tag) => (tag === 'bad' ? 'Not allowed here' : true)}
        texts={{ duplicate: 'Duplicate tag' }}
      />
    );
    const input = inputOf();
    const error = () => document.querySelector('.fkc-tags-input__error')?.textContent;

    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('');

    fireEvent.change(input, { target: { value: 'design' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('design');
    expect(error()).toBe('Duplicate tag');

    fireEvent.change(input, { target: { value: 'bad' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('bad');
    expect(error()).toBe('Not allowed here');
  });

  it('stops at maxTags and uses texts.limit', () => {
    const onChange = vi.fn();
    render(
      <TagsInput
        label="Labels"
        defaultValue={['design', 'api']}
        maxTags={2}
        onChange={onChange}
        texts={{ limit: 'No more tags' }}
      />
    );
    const input = inputOf();

    fireEvent.change(input, { target: { value: 'docs' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('docs');
    expect(document.querySelector('.fkc-tags-input__error')?.textContent).toBe('No more tags');
  });

  it('allowDuplicates adds the same tag twice', () => {
    const onChange = vi.fn();
    render(
      <TagsInput
        label="Labels"
        defaultValue={['design']}
        allowDuplicates
        onChange={onChange}
      />
    );

    fireEvent.change(inputOf(), { target: { value: 'design' } });
    fireEvent.keyDown(inputOf(), { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['design', 'design']);
  });

  it('supports a controlled value', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <TagsInput label="Labels" value={['design']} onChange={onChange} />
    );

    fireEvent.change(inputOf(), { target: { value: 'api,' } });
    expect(onChange).toHaveBeenLastCalledWith(['design', 'api']);
    expect(screen.queryByRole('button', { name: 'Remove api' })).toBeNull();

    rerender(<TagsInput label="Labels" value={['design', 'api']} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Remove api' })).toBeTruthy();
  });

  it('pastes several tags at once', () => {
    const onChange = vi.fn();
    render(<TagsInput label="Labels" defaultValue={[]} onChange={onChange} />);

    fireEvent.paste(inputOf(), {
      clipboardData: { getData: () => 'design, api, docs' }
    });

    expect(onChange).toHaveBeenLastCalledWith(['design', 'api', 'docs']);
  });

  it('honours custom separators', () => {
    const onChange = vi.fn();
    render(
      <TagsInput
        label="Labels"
        defaultValue={[]}
        separators={[';', 'Enter']}
        onChange={onChange}
      />
    );
    const input = inputOf();

    fireEvent.change(input, { target: { value: 'design;' } });
    expect(onChange).toHaveBeenLastCalledWith(['design']);
  });
});

describe('TagsInput — live region', () => {
  it('announces additions and removals politely', () => {
    const onChange = vi.fn();
    render(<TagsInput label="Labels" defaultValue={[]} onChange={onChange} />);
    const input = inputOf();

    fireEvent.change(input, { target: { value: 'design,' } });
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('aria-atomic')).toBe('true');
    expect(status.textContent).toBe('Added design');

    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(status.textContent).toBe('Removed design');
  });

  it('uses texts.added and texts.removed, and the provider texts', () => {
    render(
      <ForgeKCProvider texts={{ 'tagsInput.added': 'Novo {tag}' }}>
        <TagsInput
          label="Labels"
          defaultValue={['design']}
          texts={{ removed: '{tag} foi removido' }}
        />
      </ForgeKCProvider>
    );
    const input = inputOf();

    fireEvent.change(input, { target: { value: 'api,' } });
    expect(screen.getByRole('status').textContent).toBe('Novo api');

    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(screen.getByRole('status').textContent).toBe('api foi removido');
  });
});

describe('TagsInput — suggestions', () => {
  it('shows a listbox and picks with ArrowDown/ArrowUp and Enter, without network', () => {
    const onChange = vi.fn();
    render(
      <TagsInput
        label="Labels"
        suggestions={['design', 'api', 'docs']}
        onChange={onChange}
      />
    );
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);

    const list = screen.getByRole('listbox');
    expect(list.className).toContain('fkc-tags-input__suggestions');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const active = input.getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    expect(document.getElementById(active as string)?.textContent).toBe('api');

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(document.getElementById(input.getAttribute('aria-activedescendant') as string)?.textContent).toBe(
      'design'
    );

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(['api']);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('filters the suggestions by the typed text and hides already selected tags', () => {
    render(
      <TagsInput
        label="Labels"
        defaultValue={['design']}
        suggestions={['design', 'frontend', 'api', 'docs']}
      />
    );
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'do' } });

    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['docs']);
  });
});

describe('TagsInput — field conventions', () => {
  it('links the label, hint and error, and sets aria-invalid', () => {
    render(<TagsInput label="Labels" hint="Use commas" error="Required" />);
    const input = inputOf();
    expect(input.getAttribute('aria-invalid')).toBe('true');

    const ids = (input.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids).toHaveLength(2);
    expect(document.getElementById(ids[0] as string)?.textContent).toBe('Use commas');
    expect(document.getElementById(ids[1] as string)?.textContent).toBe('Required');
  });

  it('size and disabled reach the root attributes', () => {
    const { container } = render(
      <TagsInput label="Labels" size="lg" disabled defaultValue={['design']} />
    );
    const root = container.querySelector('.fkc-tags-input') as HTMLElement;
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    expect(root.hasAttribute('data-fkc-disabled')).toBe(true);
    expect((screen.getByRole('button', { name: 'Remove design' }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });

  it('name renders a hidden input with the joined tags', () => {
    const { container } = render(
      <TagsInput label="Labels" name="labels" defaultValue={['design', 'api']} />
    );
    expect(container.querySelector('input[type="hidden"]')?.getAttribute('value')).toBe(
      'design,api'
    );
  });
});

describe('TagsInput — audit fixes', () => {
  it('disabling closes the suggestions and re-enabling does not reopen them', () => {
    const { rerender } = render(<TagsInput label="Labels" suggestions={['alpha', 'beta']} />);
    const field = screen.getByRole('combobox');
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: 'a' } });
    rerender(<TagsInput label="Labels" suggestions={['alpha', 'beta']} disabled />);
    rerender(<TagsInput label="Labels" suggestions={['alpha', 'beta']} />);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('does not commit Enter or a separator while an IME composition is active', () => {
    const onChange = vi.fn();
    render(<TagsInput label="Labels" onChange={onChange} />);
    const field = inputOf();

    fireEvent.compositionStart(field);
    fireEvent.change(field, { target: { value: 'pte' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.change(field, { target: { value: 'pt,' } });
    fireEvent.keyDown(field, { key: ',' });
    expect(onChange).not.toHaveBeenCalled();
    expect(field.value).toBe('pt,');

    fireEvent.compositionEnd(field);
    fireEvent.change(field, { target: { value: 'pt' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(['pt']);
  });

  it('honours the native isComposing flag and keyCode 229 on key events', () => {
    const onChange = vi.fn();
    render(<TagsInput label="Labels" onChange={onChange} />);
    const field = inputOf();
    fireEvent.change(field, { target: { value: 'design' } });

    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(['design']);
  });

  it('uses texts.invalid and still shows the local reason when error is true', () => {
    const onChange = vi.fn();
    render(
      <ForgeKCProvider texts={{ 'tagsInput.invalid': 'Provider invalid' }}>
        <TagsInput
          label="Labels"
          validate={() => false}
          texts={{ invalid: 'No thanks' }}
          error
          onChange={onChange}
        />
      </ForgeKCProvider>
    );
    const field = inputOf();
    fireEvent.change(field, { target: { value: 'design' } });
    fireEvent.keyDown(field, { key: 'Enter' });

    expect(onChange).not.toHaveBeenCalled();
    expect(document.querySelector('.fkc-tags-input__error')?.textContent).toBe('No thanks');
    expect(field.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('TagsInput — customization contract', () => {
  it('applies config defaults and lets an explicit prop win', () => {
    const config = { components: { defaults: { TagsInput: { size: 'lg' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <TagsInput label="Labels" />
      </ForgeKCProvider>
    );
    expect(container.firstElementChild!.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    const { container: next } = render(
      <ForgeKCProvider config={config}>
        <TagsInput label="Labels" size="sm" />
      </ForgeKCProvider>
    );
    expect(next.firstElementChild!.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.chip on a chip and styles.input on the text input', () => {
    const { container } = render(
      <TagsInput
        label="Labels"
        defaultValue={['design']}
        classNames={{ chip: 'named-chip' }}
        styles={{ input: { width: '8rem' } }}
      />
    );
    expect((container.querySelector('.fkc-tags-input__chip') as HTMLElement).className).toBe(
      'fkc-tags-input__chip named-chip'
    );
    expect(inputOf().style.width).toBe('8rem');
  });

  it('unstyled removes the fkc-* classes but keeps data attributes and consumer classes', () => {
    const { container } = render(<TagsInput unstyled className="app-tags" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('app-tags');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    expect(container.querySelector('.fkc-tags-input__control')).toBeNull();
  });

  it('puts style and the remaining DOM props on the root', () => {
    const { container } = render(
      <TagsInput label="Labels" data-testid="tags-root" style={{ width: '12rem' }} />
    );
    const root = container.querySelector('[data-testid="tags-root"]') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(root.className).toContain('fkc-tags-input');
  });
});
