import { useRef, useState, type DragEvent } from 'react';

interface ImageSlotProps {
  placeholder: string;
}

// Portrait drop zone. Accepts a dropped or picked image and previews it;
// persistence to the vault's attachments/ folder comes with the file server.
export function ImageSlot({ placeholder }: ImageSlotProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [dragover, setDragover] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const show = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setSrc((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragover(false);
    show(e.dataTransfer.files[0]);
  };

  return (
    <button
      className={dragover ? 'portrait dragover' : 'portrait'}
      title="Set portrait"
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragover(true);
      }}
      onDragLeave={() => setDragover(false)}
      onDrop={onDrop}
    >
      {src ? <img src={src} alt="Character portrait" /> : placeholder}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => show(e.target.files?.[0])}
      />
    </button>
  );
}
