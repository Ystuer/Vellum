import { describe, expect, it } from 'vitest';
import { noteBaseName, uniqueNotePath, zipMemberName } from './importExport';

describe('noteBaseName', () => {
  it('drops folders and the extension', () => {
    expect(noteBaseName('01 Characters/Kaelith Vane.md')).toBe('Kaelith Vane');
    expect(noteBaseName('Thornwick.md')).toBe('Thornwick');
  });
});

describe('zipMemberName', () => {
  it('numbers members to preserve order, padded to the count width', () => {
    expect(zipMemberName('a/One.md', 0, 5)).toBe('1-One.md');
    expect(zipMemberName('a/Two.md', 1, 5)).toBe('2-Two.md');
  });

  it('zero-pads once the count reaches double digits', () => {
    expect(zipMemberName('One.md', 0, 12)).toBe('01-One.md');
    expect(zipMemberName('Ten.md', 9, 12)).toBe('10-Ten.md');
  });
});

describe('uniqueNotePath', () => {
  it('keeps a free name as-is and adds .md', () => {
    expect(uniqueNotePath(new Set(), 'Notes.md')).toBe('Notes.md');
  });

  it('suffixes on collision, case-insensitively, and reserves each result', () => {
    const taken = new Set(['notes.md']);
    expect(uniqueNotePath(taken, 'Notes.md')).toBe('Notes (2).md');
    // The batch just added "Notes (2).md" — the next duplicate skips to (3),
    // matching case-insensitively while keeping the input's own casing.
    expect(uniqueNotePath(taken, 'Notes.markdown')).toBe('Notes (3).md');
  });

  it('strips a directory prefix, an export order prefix, and invalid characters', () => {
    expect(uniqueNotePath(new Set(), 'export/03-Emerald Vale.md')).toBe('Emerald Vale.md');
    expect(uniqueNotePath(new Set(), 'a:b?c.md')).toBe('abc.md');
  });

  it('falls back to a default name when nothing usable remains', () => {
    expect(uniqueNotePath(new Set(), '.md')).toBe('Imported note.md');
  });
});
