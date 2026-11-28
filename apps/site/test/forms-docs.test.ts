import { describe, expect, it } from 'vitest';
import { page } from '../lib/docs-pages/forms';

describe('Forms guide', () => {
  it('opens with the three-line Form vs FormField answer', () => {
    const lines = page.intro.split('\n').filter(Boolean);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('Form = the whole form');
    expect(lines[0]).toContain('collects values by');
    expect(lines[1]).toContain('FormField = the label/hint/error frame around ONE control');
    expect(lines[2]).toContain('FormField to wrap a control of your own');
  });

  it('has a live demo with matching TSX for each of the two questions', () => {
    const collect = page.sections.find((section) => section.id === 'collect');
    const custom = page.sections.find((section) => section.id === 'custom');

    expect(collect?.code).toContain('name="name"');
    expect(collect?.code).toContain('name="contact.email"');
    expect(collect?.code).toContain('name="role"');
    expect(collect?.code).toContain('name="skills"');
    expect(collect?.code).toContain("name: 'experience'");
    expect(collect?.code).toContain('helpersRef.current?.reset()');
    expect(collect?.code).toContain('JSON.stringify(submitted');

    expect(custom?.code).toContain("name: 'rating'");
    expect(custom?.code).toContain('<FormField label="Rating"');
  });
});
