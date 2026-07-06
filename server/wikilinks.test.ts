import { describe, expect, it } from 'vitest';
import { rewriteWikilinks } from './wikilinks.ts';

const rename = (content: string) =>
  rewriteWikilinks(content, '01 Characters/Kaelith Vane.md', '02 World/Kae.md');

describe('rewriteWikilinks', () => {
  it('rewrites name-style links to the new name', () => {
    expect(rename('Ask [[Kaelith Vane]] about it.')).toBe('Ask [[Kae]] about it.');
  });

  it('rewrites path-style links to the new path', () => {
    expect(rename('See [[01 Characters/Kaelith Vane]].')).toBe('See [[02 World/Kae]].');
  });

  it('preserves aliases, anchors, and embeds', () => {
    expect(rename('[[Kaelith Vane|the ranger]]')).toBe('[[Kae|the ranger]]');
    expect(rename('[[Kaelith Vane#Backstory]]')).toBe('[[Kae#Backstory]]');
    expect(rename('[[Kaelith Vane#Backstory|early years]]')).toBe('[[Kae#Backstory|early years]]');
    expect(rename('![[Kaelith Vane]]')).toBe('![[Kae]]');
  });

  it('matches case-insensitively (vault sits on a case-insensitive fs)', () => {
    expect(rename('[[kaelith vane]]')).toBe('[[Kae]]');
  });

  it('returns null when nothing points at the renamed note', () => {
    expect(rename('No links here.')).toBeNull();
    expect(rename('[[Kaelith Vane II]] is someone else.')).toBeNull();
    expect(rename('[[Wren Tallow|Kaelith Vane]]')).toBeNull(); // alias text is not a target
  });

  it('handles several links in one note', () => {
    expect(rename('[[Kaelith Vane]] and [[Wren Tallow]] and [[Kaelith Vane|Kael]]')).toBe(
      '[[Kae]] and [[Wren Tallow]] and [[Kae|Kael]]',
    );
  });

  it('keeps name-style links name-style on a folder move (same name)', () => {
    const moved = rewriteWikilinks(
      'See [[Kaelith Vane]] and [[01 Characters/Kaelith Vane]].',
      '01 Characters/Kaelith Vane.md',
      '02 World/Kaelith Vane.md',
    );
    expect(moved).toBe('See [[Kaelith Vane]] and [[02 World/Kaelith Vane]].');
  });
});
