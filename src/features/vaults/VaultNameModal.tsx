import { useState, type FormEvent } from 'react';

interface VaultNameModalProps {
  onSubmit: (name: string) => Promise<void>;
  onClose: () => void;
}

/** Name dialog for creating a new vault. On success the app switches to it and
 *  reloads, so this dialog just needs to surface a server error inline. */
export function VaultNameModal({ onSubmit, onClose }: VaultNameModalProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const name = value.trim();
    if (name === '') {
      setError('Enter a name for the vault.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit(name);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-title">New vault</div>
        <input
          className="modal-input"
          value={value}
          placeholder="Vault name"
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          ref={(el) => el?.focus()}
        />
        <div className="modal-hint">
          A separate folder of notes — e.g. a different campaign. The app switches to it once
          created.
        </div>
        {error !== null && <div className="modal-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="modal-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="modal-btn primary" disabled={busy}>
            Create
          </button>
        </div>
      </form>
    </div>
  );
}
