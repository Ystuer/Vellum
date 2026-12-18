// The only module that talks to Anthropic. Keeping every API call here means a
// second provider (a local model) later changes this file, not the routes or UI.

import Anthropic from '@anthropic-ai/sdk';
import { VaultError } from '../vault.ts';
import type { AiKeyStore } from './keyStore.ts';

export const AI_MODEL = 'claude-opus-5-5';

const CONSOLE_URL = 'console.anthropic.com';

/**
 * With a key store (desktop app) the saved key is used; without one
 * (`npm run dev`) the SDK reads ANTHROPIC_API_KEY or an `ant auth login`
 * sign-in from this computer.
 */
export async function createAiClient(keyStore: AiKeyStore | undefined): Promise<Anthropic> {
  if (keyStore === undefined) return new Anthropic();
  const apiKey = await keyStore.read();
  if (apiKey === null) {
    throw new VaultError(400, 'No API key saved yet. Paste one in Settings first.');
  }
  return new Anthropic({ apiKey });
}

/** Look up the model: proves the key works and can use it, without spending tokens. */
export async function checkConnection(client: Anthropic): Promise<string> {
  // A settings check should answer quickly, not sit through retries.
  const model = await client.models.retrieve(AI_MODEL, null, { timeout: 15_000, maxRetries: 0 });
  return model.display_name;
}

/**
 * Turn an SDK failure into a message the user can act on. Anything that isn't
 * an SDK error is a bug on our side and is rethrown unchanged.
 */
export function toAiError(err: unknown): VaultError {
  if (err instanceof Anthropic.CredentialsError) {
    return new VaultError(
      400,
      'No API key found. Set ANTHROPIC_API_KEY or run `ant auth login`, then restart `npm run dev`.',
    );
  }
  if (err instanceof Anthropic.AuthenticationError) {
    return new VaultError(
      401,
      `Anthropic rejected the API key. Check that you pasted all of it, or create a new one at ${CONSOLE_URL}.`,
    );
  }
  if (err instanceof Anthropic.PaymentRequiredError) {
    return new VaultError(402, `The Anthropic account is out of credit. Add credit at ${CONSOLE_URL} under Billing.`);
  }
  if (err instanceof Anthropic.PermissionDeniedError || err instanceof Anthropic.NotFoundError) {
    return new VaultError(403, `This API key can’t use ${AI_MODEL}. Check the key’s workspace settings at ${CONSOLE_URL}.`);
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new VaultError(429, 'Too many AI requests in a short time. Wait a minute and try again.');
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return new VaultError(503, 'Can’t reach Anthropic. Check your internet connection and try again.');
  }
  if (err instanceof Anthropic.APIError) {
    return new VaultError(502, `Anthropic returned an error (${err.status ?? 'no status'}): ${err.message}`);
  }
  throw err;
}
