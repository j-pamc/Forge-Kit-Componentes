import { describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { defaultMessages, messagesFor } from '../src';

const root = path.join(__dirname, '..', '..', '..');

describe('default messages (T3.5)', () => {
  it('the generated registry matches spec/messages.en.json', () => {
    expect(() => execSync('node scripts/gen-messages.mjs --check', { cwd: root, stdio: 'pipe' })).not.toThrow();
  });

  it('messagesFor returns one namespace without its prefix', () => {
    const combobox = messagesFor('combobox');
    expect(combobox.empty).toBe('No matches');
    expect(combobox.loading).toBe('Loading…');
    expect(Object.keys(combobox).every((key) => !key.includes('.'))).toBe(true);
  });

  it('supports nested namespaces', () => {
    expect(messagesFor('avatar.status').online).toBe('Online');
  });

  it('every message is a non-empty string', () => {
    for (const [key, value] of Object.entries(defaultMessages)) {
      expect(typeof value, key).toBe('string');
      expect(value.length, key).toBeGreaterThan(0);
    }
  });
});
