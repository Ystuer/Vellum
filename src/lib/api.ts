// Typed client for the vault file server (routes in server/app.ts).

import type {
  AiCheckResult,
  AiRunRequest,
  AiSettingsInfo,
  AiStreamEvent,
  ApiErrorBody,
  Backlink,
  GraphData,
  NoteContent,
  SaveResult,
  SearchResult,
  TagInfo,
  VaultConfig,
  VaultInfo,
  VaultsInfo,
} from '../../shared/types';
import { createSseParser } from './sse';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function send(url: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    // The custom header marks requests as coming from the app; cross-site
    // pages can't add it without a CORS preflight the server never grants.
    res = await fetch(url, { ...init, headers: { 'x-vault-app': '1', ...init?.headers } });
  } catch (err) {
    if (init?.signal?.aborted === true) throw err;
    throw new ApiError(0, 'Can’t reach the vault server. Start the app with `npm run dev`.');
  }
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    try {
      message = ((await res.json()) as ApiErrorBody).error ?? message;
    } catch {
      // Non-JSON error body — keep the generic message.
    }
    throw new ApiError(res.status, message);
  }
  return res;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  return (await (await send(url, init)).json()) as T;
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export const fetchVault = () => request<VaultInfo>('/api/vault');

export const fetchVaults = () => request<VaultsInfo>('/api/vaults');

export const createVault = (name: string) =>
  request<{ ok: true }>('/api/vaults', json({ name }));

export const setActiveVault = (name: string) =>
  request<{ ok: true }>('/api/vaults/active', { ...json({ name }), method: 'PUT' });

export const fetchNote = (path: string) =>
  request<NoteContent>(`/api/note?path=${encodeURIComponent(path)}`);

export const saveNote = (path: string, content: string, baseMtimeMs?: number) =>
  request<SaveResult>('/api/note', {
    ...json({ path, content, baseMtimeMs }),
    method: 'PUT',
  });

export const createNote = (path: string, content = '') =>
  request<{ ok: true }>('/api/note', json({ path, content }));

export const createFolder = (path: string) =>
  request<{ ok: true }>('/api/folder', json({ path }));

export const deleteFolder = (path: string) =>
  request<{ ok: true }>(`/api/folder?path=${encodeURIComponent(path)}`, { method: 'DELETE' });

export const renameNote = (path: string, newPath: string) =>
  request<{ ok: true; linksUpdated: number }>('/api/rename', json({ path, newPath }));

export const deleteNote = (path: string) =>
  request<{ ok: true }>(`/api/note?path=${encodeURIComponent(path)}`, { method: 'DELETE' });

export const fetchBacklinks = (path: string) =>
  request<{ backlinks: Backlink[] }>(`/api/backlinks?path=${encodeURIComponent(path)}`);

export const fetchConfig = () => request<VaultConfig>('/api/config');

export const saveConfig = (config: VaultConfig) =>
  request<{ ok: true }>('/api/config', { ...json(config), method: 'PUT' });

export const fetchTags = () => request<{ tags: TagInfo[] }>('/api/tags');

export const searchVault = (query: string) =>
  request<{ results: SearchResult[] }>(`/api/search?q=${encodeURIComponent(query)}`);

export const fetchGraph = () => request<GraphData>('/api/graph');

export const uploadAttachment = (name: string, dataBase64: string) =>
  request<{ fileName: string }>('/api/attachment', json({ name, dataBase64 }));

export const fetchAiSettings = () => request<AiSettingsInfo>('/api/ai/settings');

export const setAiEnabled = (enabled: boolean) =>
  request<AiSettingsInfo>('/api/ai/settings', { ...json({ enabled }), method: 'PUT' });

export const saveAiKey = (key: string) =>
  request<AiSettingsInfo>('/api/ai/key', { ...json({ key }), method: 'PUT' });

export const removeAiKey = () => request<AiSettingsInfo>('/api/ai/key', { method: 'DELETE' });

export const checkAiConnection = () =>
  request<AiCheckResult>('/api/ai/check', { method: 'POST' });

/**
 * Ask the assistant; `onEvent` gets the answer as it streams. Resolves after
 * the final 'done' or 'error' event. Problems found before streaming starts
 * (assistant off, invalid request) reject with an ApiError instead. Aborting
 * `signal` cancels the request, which also stops generation on the server.
 */
export async function runAi(
  body: AiRunRequest,
  onEvent: (event: AiStreamEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const res = await send('/api/ai/run', { ...json(body), signal });
  if (res.body === null) throw new ApiError(res.status, 'The assistant sent an empty response.');

  let finished = false;
  const push = createSseParser((data) => {
    const event = JSON.parse(data) as AiStreamEvent;
    if (event.type !== 'text') finished = true;
    onEvent(event);
  });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    push(value);
  }
  // The server always ends with done or error; anything else means the
  // connection was cut (server stopped, sleep, proxy timeout).
  if (!finished) {
    onEvent({ type: 'error', message: 'The answer stopped unexpectedly. Try again.' });
  }
}

export const fileToBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] ?? '');
    reader.onerror = () => reject(reader.error ?? new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });
