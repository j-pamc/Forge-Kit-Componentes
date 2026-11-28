import { describe, expect, it } from 'vitest';
import { crc32, zip } from '../lib/zip';

describe('zip', () => {
  it('computes the standard CRC-32', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('writes a readable archive: local headers, central directory and checksums', () => {
    const files = { 'a.txt': 'hello', 'src/b.ts': 'export const b = 1;' };
    const bytes = zip(files);
    const view = new DataView(bytes.buffer);
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const end = bytes.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);

    let at = view.getUint32(end + 16, true);
    const names: string[] = [];
    for (let i = 0; i < 2; i += 1) {
      expect(view.getUint32(at, true)).toBe(0x02014b50);
      const nameLength = view.getUint16(at + 28, true);
      const name = new TextDecoder().decode(bytes.slice(at + 46, at + 46 + nameLength));
      const header = view.getUint32(at + 42, true);
      const size = view.getUint32(at + 24, true);
      const body = bytes.slice(header + 30 + nameLength, header + 30 + nameLength + size);
      expect(new TextDecoder().decode(body)).toBe(files[name as keyof typeof files]);
      expect(view.getUint32(at + 16, true)).toBe(crc32(body));
      names.push(name);
      at += 46 + nameLength;
    }
    expect(names).toEqual(['a.txt', 'src/b.ts']);
  });
});
