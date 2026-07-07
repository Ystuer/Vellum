import { describe, expect, it } from 'vitest';
import { remarkWikilinks, splitWikilinks, type MdNode } from './remarkWikilinks';

describe('splitWikilinks', () => {
  it('returns null for text without wikilinks', () => {
    expect(splitWikilinks('plain text')).toBeNull();
    expect(splitWikilinks('a non-image ![[embed]] stays text')).toBeNull();
  });

  it('turns image embeds into image nodes', () => {
    expect(splitWikilinks('![[20260707-101500.png]]')).toEqual([
      {
        type: 'image',
        url: 'attachment:20260707-101500.png',
        alt: '20260707-101500.png',
      },
    ]);
  });

  it('splits text around links, keeping surrounding text', () => {
    expect(splitWikilinks('Ask [[Kaelith Vane]] about it.')).toEqual([
      { type: 'text', value: 'Ask ' },
      {
        type: 'link',
        url: 'wikilink:Kaelith%20Vane',
        children: [{ type: 'text', value: 'Kaelith Vane' }],
      },
      { type: 'text', value: ' about it.' },
    ]);
  });

  it('uses the alias as label and strips anchors from the target', () => {
    const [link] = splitWikilinks('[[Kaelith Vane|the ranger]]') ?? [];
    expect(link).toMatchObject({
      url: 'wikilink:Kaelith%20Vane',
      children: [{ type: 'text', value: 'the ranger' }],
    });
    const [anchored] = splitWikilinks('[[Kaelith Vane#Backstory]]') ?? [];
    expect(anchored).toMatchObject({ url: 'wikilink:Kaelith%20Vane' });
  });
});

describe('remarkWikilinks', () => {
  it('rewrites text nodes across the tree but not inside links', () => {
    const tree: MdNode = {
      type: 'root',
      children: [
        {
          type: 'paragraph',
          children: [
            { type: 'text', value: 'See [[Thornwick]].' },
            {
              type: 'link',
              url: 'https://example.com',
              children: [{ type: 'text', value: 'not [[a link]]' }],
            },
          ],
        },
      ],
    };
    remarkWikilinks()(tree);
    const para = tree.children?.[0];
    expect(para?.children?.map((n) => n.type)).toEqual(['text', 'link', 'text', 'link']);
    expect(para?.children?.[1]?.url).toBe('wikilink:Thornwick');
    expect(para?.children?.[3]?.children?.[0]?.value).toBe('not [[a link]]');
  });
});
