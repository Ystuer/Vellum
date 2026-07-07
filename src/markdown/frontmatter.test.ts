import { describe, expect, it } from 'vitest';
import { parseProperties, replaceFrontmatter, splitFrontmatter } from './frontmatter';

const note = `---
hp: 38
class: Ranger
---
# Kaelith Vane

Body text.`;

describe('splitFrontmatter', () => {
  it('separates the YAML block from the body with the right offset', () => {
    const split = splitFrontmatter(note);
    expect(split.raw).toBe('hp: 38\nclass: Ranger');
    expect(split.body).toBe('# Kaelith Vane\n\nBody text.');
    expect(note.slice(split.bodyOffset)).toBe(split.body);
  });

  it('handles notes without frontmatter, CRLF fences, and frontmatter-only notes', () => {
    expect(splitFrontmatter('# Plain note')).toEqual({
      raw: null,
      body: '# Plain note',
      bodyOffset: 0,
    });
    expect(splitFrontmatter('--- \nnot frontmatter').raw).toBeNull();
    expect(splitFrontmatter('---\r\nhp: 1\r\n---\r\nbody').raw).toBe('hp: 1');
    expect(splitFrontmatter('---\nhp: 1\n---').body).toBe('');
  });

  it('ignores a fence that is not at the very start', () => {
    expect(splitFrontmatter('\n---\nhp: 1\n---\n').raw).toBeNull();
  });
});

describe('parseProperties', () => {
  it('parses mappings and returns null for anything else', () => {
    expect(parseProperties('hp: 38\ntags:\n  - pc\n  - ranger')).toEqual({
      hp: 38,
      tags: ['pc', 'ranger'],
    });
    expect(parseProperties('- just\n- a list')).toBeNull();
    expect(parseProperties('scalar')).toBeNull();
    expect(parseProperties('bad: [unclosed')).toBeNull();
  });
});

describe('replaceFrontmatter', () => {
  it('rewrites the block and round-trips through splitFrontmatter', () => {
    const updated = replaceFrontmatter(note, { hp: 31, class: 'Ranger', level: 5 });
    const { raw, body } = splitFrontmatter(updated);
    expect(parseProperties(raw ?? '')).toEqual({ hp: 31, class: 'Ranger', level: 5 });
    expect(body).toBe('# Kaelith Vane\n\nBody text.');
  });

  it('adds a block to a note without one and removes it when data is empty', () => {
    const added = replaceFrontmatter('# Plain', { hp: 1 });
    expect(added.startsWith('---\nhp: 1\n---\n# Plain')).toBe(true);
    expect(replaceFrontmatter(note, {})).toBe('# Kaelith Vane\n\nBody text.');
  });
});
