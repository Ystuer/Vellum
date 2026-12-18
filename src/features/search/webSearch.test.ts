import { describe, expect, it } from 'vitest';
import { googleSearchUrl, webSearchTerm } from './webSearch';

describe('webSearchTerm', () => {
  it('takes the text after ! as the term, keeping its case', () => {
    expect(webSearchTerm('!Photosynthesis')).toBe('Photosynthesis');
    expect(webSearchTerm('  !  light reactions  ')).toBe('light reactions');
  });

  it('offers a plain name search as a web search too', () => {
    expect(webSearchTerm('Calvin cycle')).toBe('Calvin cycle');
  });

  it('offers nothing for an empty query, a bare !, or tag and content searches', () => {
    expect(webSearchTerm('')).toBeNull();
    expect(webSearchTerm('   ')).toBeNull();
    expect(webSearchTerm('!')).toBeNull();
    expect(webSearchTerm('!   ')).toBeNull();
    expect(webSearchTerm('#npc')).toBeNull();
    expect(webSearchTerm('?sunken archive')).toBeNull();
  });
});

describe('googleSearchUrl', () => {
  it('encodes the term so spaces and symbols survive', () => {
    expect(googleSearchUrl('C# & .NET?')).toBe(
      'https://www.google.com/search?q=C%23%20%26%20.NET%3F',
    );
    expect(googleSearchUrl('façade')).toBe('https://www.google.com/search?q=fa%C3%A7ade');
  });
});
