import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { VaultError } from '../vault.ts';
import { createAiClient, toAiError } from './client.ts';
import type { AiKeyStore } from './keyStore.ts';

const emptyStore: AiKeyStore = {
  read: async () => null,
  write: async () => {},
  clear: async () => {},
};

describe('createAiClient', () => {
  it('asks for a key when the desktop key store has none', async () => {
    await expect(createAiClient(emptyStore)).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('No API key saved'),
    });
  });
});

describe('toAiError', () => {
  const headers = new Headers();

  it('maps SDK failures to statuses and messages the user can act on', () => {
    const cases: [unknown, number, string][] = [
      [new Anthropic.AuthenticationError(401, undefined, 'invalid x-api-key', headers), 401, 'rejected the API key'],
      [new Anthropic.PaymentRequiredError(402, undefined, 'no credit', headers), 402, 'out of credit'],
      [new Anthropic.RateLimitError(429, undefined, 'slow down', headers), 429, 'Wait a minute'],
      [new Anthropic.APIConnectionError({ message: 'fetch failed' }), 503, 'internet connection'],
      [new Anthropic.CredentialsError('none found'), 400, 'ANTHROPIC_API_KEY'],
      [new Anthropic.InternalServerError(500, undefined, 'boom', headers), 502, 'boom'],
    ];
    for (const [err, status, text] of cases) {
      const mapped = toAiError(err);
      expect(mapped).toBeInstanceOf(VaultError);
      expect(mapped.status).toBe(status);
      expect(mapped.message).toContain(text);
    }
  });

  it('rethrows errors that did not come from the SDK', () => {
    const bug = new TypeError('our own bug');
    expect(() => toAiError(bug)).toThrow(bug);
  });
});
