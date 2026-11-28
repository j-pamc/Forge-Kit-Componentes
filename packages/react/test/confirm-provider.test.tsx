/**
 * Spec tests — ConfirmProvider (spec/components/ConfirmProvider.md)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { ConfirmProvider, useConfirm, type ConfirmOptions } from '../src';

afterEach(cleanup);

function Harness({ results, options }: { results: string[]; options?: Omit<ConfirmOptions, 'message'> }) {
  const confirm = useConfirm();
  const ask = (label: string) =>
    void confirm({ message: `${label}?`, ...options }).then((answer) => results.push(`${label}:${answer}`));
  return (
    <>
      <button type="button" onClick={() => ask('first')}>
        first
      </button>
      <button type="button" onClick={() => ask('second')}>
        second
      </button>
    </>
  );
}

describe('ConfirmProvider — concurrent calls (spec rule 4)', () => {
  it('queues a second call instead of replacing the first and settles both', async () => {
    const results: string[] = [];
    render(
      <ConfirmProvider>
        <Harness results={results} />
      </ConfirmProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'first' }));
    expect(screen.getByText('first?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'second' }));
    expect(screen.getByText('first?')).toBeTruthy();
    expect(screen.queryByText('second?')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.getByText('second?')).toBeTruthy());
    expect(results).toEqual(['first:false']);

    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    await waitFor(() => expect(results).toEqual(['first:false', 'second:true']));
  });
});

describe('ConfirmProvider — settle exactly once (spec rule 1)', () => {
  it('keeps the queued call open when the confirmed one closes', async () => {
    const results: string[] = [];
    render(
      <ConfirmProvider>
        <Harness results={results} />
      </ConfirmProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'first' }));
    fireEvent.click(screen.getByRole('button', { name: 'second' }));

    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    await waitFor(() => expect(screen.getByText('second?')).toBeTruthy());
    expect(results).toEqual(['first:true']);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(results).toEqual(['first:true', 'second:false']));
  });
});

describe('ConfirmProvider — unmount (spec rule 5)', () => {
  it('settles the open and the queued confirmation with false', async () => {
    const results: string[] = [];
    const { unmount } = render(
      <ConfirmProvider>
        <Harness results={results} />
      </ConfirmProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'first' }));
    fireEvent.click(screen.getByRole('button', { name: 'second' }));
    expect(screen.getByRole('alertdialog')).toBeTruthy();

    unmount();

    await waitFor(() => expect(results.sort()).toEqual(['first:false', 'second:false']));
  });
});

describe('ConfirmProvider — tone (spec rule 2)', () => {
  it('uses the danger tone by default (spec rule 2)', () => {
    render(
      <ConfirmProvider>
        <Harness results={[]} />
      </ConfirmProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'first' }));

    expect(screen.getByRole('alertdialog').getAttribute('data-fkc-tone')).toBe('danger');
    expect(screen.getByRole('button', { name: 'OK' }).getAttribute('data-fkc-tone')).toBe('danger');
  });

  it('passes the danger tone through when a call asks for it', () => {
    render(
      <ConfirmProvider>
        <Harness results={[]} options={{ tone: 'danger' }} />
      </ConfirmProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'first' }));

    expect(screen.getByRole('alertdialog').getAttribute('data-fkc-tone')).toBe('danger');
    expect(screen.getByRole('button', { name: 'OK' }).getAttribute('data-fkc-tone')).toBe('danger');
  });
});
