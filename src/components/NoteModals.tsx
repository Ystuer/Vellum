import { useEffect, useState, type FormEvent } from 'react';
import * as api from '../lib/api';
import { toFolderPath, toNotePath } from '../lib/vaultTree';

interface NoteNameModalProps {
  title: string;
  submitLabel: string;
  initialValue: string;
  /** Offered when creating (not renaming); 'empty' is always first. */
  templates?: { id: string; name: string }[];
  onSubmit: (path: string, templateId: string) => Promise<void>;
  onClose: () => void;
}

/** Name dialog for creating and renaming notes. Server errors show inline. */
export function NoteNameModal({
  title,
  submitLabel,
  initialValue,
  templates,
  onSubmit,
  onClose,
}: NoteNameModalProps) {
  const [value, setValue] = useState(initialValue);
  const [templateId, setTemplateId] = useState('empty');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const path = toNotePath(value);
    if (path === '') {
      setError('Enter a name for the note.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit(path, templateId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-title">{title}</div>
        <input
          className="modal-input"
          value={value}
          placeholder="Note name"
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          ref={(el) => el?.focus()}
        />
        <div className="modal-hint">
          Use / to file the note in a folder — e.g. 01 Characters/Wren Tallow
        </div>
        {templates !== undefined && (
          <label className="modal-field">
            <span className="modal-field-label">Template</span>
            <select
              className="modal-select"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              <option value="empty">Empty note</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {error !== null && <div className="modal-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="modal-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="modal-btn primary" disabled={busy}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

interface FolderNameModalProps {
  initialValue: string;
  onSubmit: (path: string) => Promise<void>;
  onClose: () => void;
}

/** Name dialog for creating a folder. Server errors show inline. */
export function FolderNameModal({ initialValue, onSubmit, onClose }: FolderNameModalProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const path = toFolderPath(value);
    if (path === '') {
      setError('Enter a name for the folder.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit(path);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-title">New folder</div>
        <input
          className="modal-input"
          value={value}
          placeholder="Folder name"
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          ref={(el) => el?.focus()}
        />
        <div className="modal-hint">Use / for nested folders — e.g. Campaign/NPCs</div>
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

interface FolderDeleteModalProps {
  path: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Confirm deleting a folder. The server only removes empty folders and says
 *  so inline if the folder still holds notes. */
export function FolderDeleteModal({ path, onConfirm, onClose }: FolderDeleteModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">Delete folder</div>
        <p className="modal-text">
          Delete the folder “{path}”? Only empty folders can be removed — move or delete its
          notes first.
        </p>
        {error !== null && <div className="modal-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="modal-btn" onClick={onClose} ref={(el) => el?.focus()}>
            Cancel
          </button>
          <button type="button" className="modal-btn danger" disabled={busy} onClick={confirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmDeleteModalProps {
  path: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmDeleteModal({ path, onConfirm, onClose }: ConfirmDeleteModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkedFrom, setLinkedFrom] = useState(0);

  // Warn when other notes still link here (their wikilinks would break).
  useEffect(() => {
    let cancelled = false;
    api
      .fetchBacklinks(path)
      .then(({ backlinks }) => {
        if (!cancelled) setLinkedFrom(backlinks.length);
      })
      .catch(() => {
        // The warning is best-effort; deleting still works without it.
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">Delete note</div>
        <p className="modal-text">
          Delete “{path}”? The file is removed from the vault folder.
        </p>
        {linkedFrom > 0 && (
          <div className="modal-error">
            {linkedFrom === 1 ? '1 note links' : `${linkedFrom} notes link`} to this note —
            those wikilinks will break.
          </div>
        )}
        {error !== null && <div className="modal-error">{error}</div>}
        <div className="modal-actions">
          <button
            type="button"
            className="modal-btn"
            onClick={onClose}
            ref={(el) => el?.focus()}
          >
            Cancel
          </button>
          <button type="button" className="modal-btn danger" disabled={busy} onClick={confirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
