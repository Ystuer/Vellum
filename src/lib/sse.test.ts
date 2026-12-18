import { describe, expect, it } from 'vitest';
import { createSseParser } from './sse';

const collect = (chunks: string[]) => {
  const events: string[] = [];
  const push = createSseParser((data) => events.push(data));
  for (const chunk of chunks) push(chunk);
  return events;
};

describe('createSseParser', () => {
  it('reads complete events and ignores the event field', () => {
    expect(collect(['event: text\ndata: {"a":1}\n\nevent: done\ndata: {"b":2}\n\n'])).toEqual([
      '{"a":1}',
      '{"b":2}',
    ]);
  });

  it('joins events split across chunks at any point', () => {
    const stream = 'event: text\ndata: hello\n\ndata: world\n\n';
    for (let cut = 1; cut < stream.length; cut++) {
      expect(collect([stream.slice(0, cut), stream.slice(cut)])).toEqual(['hello', 'world']);
    }
  });

  it('joins multi-line data with newlines and handles CRLF', () => {
    expect(collect(['data: line one\r\ndata: line two\r', '\n\r\n'])).toEqual([
      'line one\nline two',
    ]);
  });

  it('skips comments and waits for the blank line before emitting', () => {
    expect(collect([': keep-alive\n', 'data: partial\n'])).toEqual([]);
  });
});
