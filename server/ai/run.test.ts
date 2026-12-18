import Anthropic from '@anthropic-ai/sdk';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiStreamEvent } from '../../shared/types.ts';
import { createApp } from '../app.ts';
import { initVaults } from '../vaultRegistry.ts';
import { streamAnswer } from './client.ts';
import { writeAiSettings } from './settings.ts';

// Replace the two functions that would reach Anthropic; error mapping stays real.
vi.mock('./client.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./client.ts')>()),
  createAiClient: vi.fn(async () => ({})),
  streamAnswer: vi.fn(),
}));

/** A stand-in for the SDK's message stream: yields text pieces, then ends. */
function fakeAnswer(pieces: string[], stopReason: string, failWith?: Error) {
  return {
    async *[Symbol.asyncIterator]() {
      for (const text of pieces) {
        yield { type: 'content_block_delta', delta: { type: 'text_delta', text } };
      }
      if (failWith) throw failWith;
    },
    finalMessage: async () => ({ stop_reason: stopReason }),
    abort: () => {},
  };
}

async function runEvents(body: unknown): Promise<AiStreamEvent[]> {
  const res = await createApp().request('/api/ai/run', {
    method: 'POST',
    headers: { 'x-vault-app': '1', 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  expect(res.headers.get('content-type')).toContain('text/event-stream');
  return (await res.text())
    .split('\n')
    .filter((line) => line.startsWith('data: '))
    .map((line) => JSON.parse(line.slice('data: '.length)) as AiStreamEvent);
}

const summarize = { action: 'summarize', noteName: 'Cells', note: 'Cells are small.' };

describe('POST /api/ai/run', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'ai-run-test-'));
    await initVaults(root);
    await writeAiSettings(root, { enabled: true });
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
    vi.mocked(streamAnswer).mockReset();
  });

  it('streams the answer in pieces, then says it is done', async () => {
    vi.mocked(streamAnswer).mockReturnValue(fakeAnswer(['Cells are ', 'tiny.'], 'end_turn') as never);
    expect(await runEvents(summarize)).toEqual([
      { type: 'text', text: 'Cells are ' },
      { type: 'text', text: 'tiny.' },
      { type: 'done', truncated: false },
    ]);
  });

  it('flags an answer cut off at the length limit', async () => {
    vi.mocked(streamAnswer).mockReturnValue(fakeAnswer(['Long'], 'max_tokens') as never);
    expect((await runEvents(summarize)).at(-1)).toEqual({ type: 'done', truncated: true });
  });

  it('ends with an error event when Claude declines, so the UI drops the partial text', async () => {
    vi.mocked(streamAnswer).mockReturnValue(fakeAnswer(['Par'], 'refusal') as never);
    expect((await runEvents(summarize)).at(-1)).toEqual({
      type: 'error',
      message: expect.stringContaining('declined'),
    });
  });

  it('turns a dropped connection into a readable error event', async () => {
    const dropped = new Anthropic.APIConnectionError({ message: 'socket hang up' });
    vi.mocked(streamAnswer).mockReturnValue(fakeAnswer(['Cells'], 'end_turn', dropped) as never);
    expect((await runEvents(summarize)).at(-1)).toEqual({
      type: 'error',
      message: expect.stringContaining('internet connection'),
    });
  });

  it('refuses before streaming when the assistant is off or the request is invalid', async () => {
    const post = (body: unknown) =>
      createApp().request('/api/ai/run', {
        method: 'POST',
        headers: { 'x-vault-app': '1', 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

    expect((await post({ action: 'rewrite', note: 'x' })).status).toBe(400);
    await writeAiSettings(root, { enabled: false });
    expect((await post(summarize)).status).toBe(403);
    expect(streamAnswer).not.toHaveBeenCalled();
  });
});
