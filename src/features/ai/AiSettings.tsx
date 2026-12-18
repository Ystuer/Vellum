import { useEffect, useState, type FormEvent } from 'react';
import type { AiSettingsInfo } from '../../../shared/types';
import * as api from '../../lib/api';

type Status =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'ok'; text: string }
  | { kind: 'error'; text: string };

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));

interface AiSettingsProps {
  /** Told about every settings change, so the assistant tab can appear or go. */
  onChange: (info: AiSettingsInfo) => void;
}

/** Opt-in switch, API key and connection check for the AI assistant. */
export function AiSettings({ onChange }: AiSettingsProps) {
  const [info, setInfoState] = useState<AiSettingsInfo | null>(null);
  const setInfo = (next: AiSettingsInfo) => {
    setInfoState(next);
    onChange(next);
  };
  const [loadError, setLoadError] = useState<string | null>(null);
  const [keyDraft, setKeyDraft] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const busy = status.kind === 'busy';

  useEffect(() => {
    api.fetchAiSettings().then(setInfoState, (err: unknown) => setLoadError(errorText(err)));
  }, []);

  // Every change goes through the server, which answers with the new state.
  const update = async (action: () => Promise<AiSettingsInfo>, doneText?: string) => {
    setStatus({ kind: 'busy' });
    try {
      setInfo(await action());
      setStatus(doneText === undefined ? { kind: 'idle' } : { kind: 'ok', text: doneText });
    } catch (err) {
      setStatus({ kind: 'error', text: errorText(err) });
    }
  };

  const saveKey = (e: FormEvent) => {
    e.preventDefault();
    void update(async () => {
      const next = await api.saveAiKey(keyDraft);
      setKeyDraft('');
      return next;
    }, 'Key saved. Use “Check connection” to test it.');
  };

  const check = async () => {
    setStatus({ kind: 'busy' });
    try {
      const result = await api.checkAiConnection();
      setStatus({ kind: 'ok', text: `Connected. Your key can use ${result.model}.` });
    } catch (err) {
      setStatus({ kind: 'error', text: errorText(err) });
    }
  };

  if (loadError !== null) {
    return <p className="settings-msg settings-msg-error">Couldn’t load the AI settings: {loadError}</p>;
  }
  if (info === null) return null;

  return (
    <>
      <label className="settings-switch">
        <input
          type="checkbox"
          checked={info.enabled}
          disabled={busy}
          onChange={(e) => void update(() => api.setAiEnabled(e.target.checked))}
        />
        Turn on the AI assistant
      </label>

      <div className="settings-notice">
        <p>
          The assistant uses Claude, made by Anthropic. When you ask it something, the text of
          the note you are working on is sent to Anthropic to write the answer. Nothing is sent in
          the background, and nothing is sent while the assistant is off.
        </p>
        <p>
          It needs your own Anthropic API key. Anthropic charges the key’s account per use; a
          typical request costs a few cents.
        </p>
      </div>

      {info.enabled && info.keyStorage === 'app' && (
        <div className="settings-group">
          <h3>API key</h3>
          {info.hasSavedKey ? (
            <div className="settings-row">
              <span>A key is saved, encrypted, on this computer.</span>
              <button
                className="ghost-btn"
                disabled={busy}
                onClick={() => void update(api.removeAiKey, 'Key removed.')}
              >
                Remove key
              </button>
            </div>
          ) : (
            <form className="settings-row" onSubmit={saveKey}>
              <input
                className="settings-input"
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="sk-ant-…"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
              />
              <button className="primary-btn" type="submit" disabled={busy || keyDraft.trim() === ''}>
                Save key
              </button>
            </form>
          )}
          <p className="settings-hint">
            Create a key at{' '}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">
              console.anthropic.com
            </a>
            . It is stored encrypted with your Windows account and never inside a vault.
          </p>
        </div>
      )}

      {info.enabled && info.keyStorage === 'environment' && (
        <div className="settings-group">
          <h3>API key</h3>
          <p className="settings-hint">
            This copy of Vellum can’t store a key (it is running from <code>npm run dev</code>, or
            the system has no secure storage). It uses the key from this computer instead: set{' '}
            <code>ANTHROPIC_API_KEY</code> or run <code>ant auth login</code>, then restart it.
          </p>
        </div>
      )}

      {!info.enabled && info.hasSavedKey && (
        <div className="settings-row">
          <span className="settings-hint">An API key is still saved on this computer.</span>
          <button
            className="ghost-btn"
            disabled={busy}
            onClick={() => void update(api.removeAiKey, 'Key removed.')}
          >
            Remove key
          </button>
        </div>
      )}

      {info.enabled && (
        <div className="settings-row">
          <button className="ghost-btn" disabled={busy} onClick={() => void check()}>
            Check connection
          </button>
        </div>
      )}

      {(status.kind === 'ok' || status.kind === 'error') && (
        <p
          role="status"
          className={status.kind === 'error' ? 'settings-msg settings-msg-error' : 'settings-msg'}
        >
          {status.text}
        </p>
      )}
    </>
  );
}
