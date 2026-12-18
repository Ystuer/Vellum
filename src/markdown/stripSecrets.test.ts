import { describe, expect, it } from 'vitest';
import { stripSecrets } from './stripSecrets';

describe('stripSecrets', () => {
  it('removes secret blocks and keeps everything around them', () => {
    const note = 'Before\n\n```secret\nThe butler did it.\n```\n\nAfter\n';
    expect(stripSecrets(note)).toBe('Before\n\n\n\nAfter\n');
  });

  it('returns the note unchanged when it has no secrets', () => {
    const note = '# Title\n\n```js\nconst secret = 1;\n```\n';
    expect(stripSecrets(note)).toBe(note);
  });

  it('removes several blocks, including empty ones and longer fences', () => {
    const note = 'A\n```secret\n```\nB\n````secret\n```secret\nnested\n```\n````\nC';
    const stripped = stripSecrets(note);
    expect(stripped).not.toContain('nested');
    expect(stripped.replace(/\n/g, '')).toBe('ABC');
  });

  it('removes a secret block inside a list item', () => {
    const note = '- Clue\n\n  ```secret\n  Hidden door behind the shelf\n  ```\n- Next clue\n';
    const stripped = stripSecrets(note);
    expect(stripped).not.toContain('Hidden door');
    expect(stripped).toContain('Next clue');
  });

  it('leaves frontmatter alone and finds secrets after it', () => {
    const note = '---\ntitle: secret\n---\n```secret\nx\n```\nVisible';
    expect(stripSecrets(note)).toBe('---\ntitle: secret\n---\n\nVisible');
  });

  it('keeps a fence that only mentions secret in its text', () => {
    const note = '```text\nsecret\n```\n';
    expect(stripSecrets(note)).toBe(note);
  });
});
