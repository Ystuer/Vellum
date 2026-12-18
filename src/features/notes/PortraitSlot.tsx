import { useRef, useState, type DragEvent } from 'react';
import * as api from '../../lib/api';

interface PortraitSlotProps {
  /** Attachment file name from the `portrait` property; '' when unset. */
  fileName: string;
  onChange: (fileName: string) => void;
}

/** Portrait box next to the property panel, backed by the `portrait` property. */
export function PortraitSlot({ fileName, onChange }: PortraitSlotProps) {
  const [dragover, setDragover] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setError(null);
    try {
      const uploaded = await api.uploadAttachment(file.name, await api.fileToBase64(file));
      onChange(uploaded.fileName);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragover(false);
    void upload(e.dataTransfer.files[0]);
  };

  return (
    <button
      className={dragover ? 'portrait dragover' : 'portrait'}
      title={fileName === '' ? 'Set portrait' : 'Replace portrait'}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragover(true);
      }}
      onDragLeave={() => setDragover(false)}
      onDrop={onDrop}
    >
      {error !== null ? (
        <span className="portrait-error">{error}</span>
      ) : fileName !== '' ? (
        <img src={`/api/attachment/${encodeURIComponent(fileName)}`} alt="Portrait" />
      ) : (
        'Drop a portrait'
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => void upload(e.target.files?.[0])}
      />
    </button>
  );
}
