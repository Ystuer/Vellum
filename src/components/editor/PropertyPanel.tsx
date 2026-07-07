import { useState, type KeyboardEvent } from 'react';
import { parseProperties, type Properties } from '../../markdown/frontmatter';
import { CloseIcon } from '../icons';

interface PropertyPanelProps {
  /** Raw YAML between the fences. */
  raw: string;
  onCommit: (data: Properties) => void;
}

const blurOnEnter = (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter') e.currentTarget.blur();
};

// Values round-trip as text: lists join on comma, numbers/booleans are
// recognized on the way back in, nested objects stay read-only.
const isScalarList = (value: unknown): value is unknown[] =>
  Array.isArray(value) && value.every((item) => typeof item !== 'object' || item === null);

function toInputText(value: unknown): string {
  if (isScalarList(value)) return value.map(String).join(', ');
  if (value === null || value === undefined) return '';
  return String(value);
}

function fromInputText(text: string, previous: unknown): unknown {
  if (isScalarList(previous)) {
    return text
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item !== '')
      .map(parseScalar);
  }
  return parseScalar(text);
}

function parseScalar(text: string): unknown {
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (text !== '' && !Number.isNaN(Number(text))) return Number(text);
  return text;
}

const isEditable = (value: unknown) =>
  typeof value !== 'object' || value === null || isScalarList(value);

/** Frontmatter rendered as an editable property card (PROJECT.md §4). */
export function PropertyPanel({ raw, onCommit }: PropertyPanelProps) {
  const data = parseProperties(raw);
  // Track the entry being renamed so the key input doesn't remount mid-edit.
  const [, forceRender] = useState(0);

  if (data === null) {
    return (
      <div className="props-invalid">
        Properties couldn’t be read — fix the frontmatter between the --- fences in the editor.
      </div>
    );
  }

  const entries = Object.entries(data);

  const rename = (oldKey: string, newKey: string) => {
    const key = newKey.trim();
    if (key === oldKey) return;
    if (key === '' || (key in data && key !== oldKey)) {
      forceRender((n) => n + 1); // reset the input back to the real key
      return;
    }
    // Rebuild in order so renaming doesn't shuffle the block.
    onCommit(Object.fromEntries(entries.map(([k, v]) => (k === oldKey ? [key, v] : [k, v]))));
  };

  const setValue = (key: string, text: string) => {
    const next = fromInputText(text, data[key]);
    if (next === data[key]) return;
    onCommit({ ...data, [key]: next });
  };

  const remove = (key: string) => {
    const next = { ...data };
    delete next[key];
    onCommit(next);
  };

  const addProperty = () => {
    let key = 'property';
    for (let i = 2; key in data; i++) key = `property ${i}`;
    onCommit({ ...data, [key]: '' });
  };

  return (
    <div className="props">
      {entries.map(([key, value]) => (
        <div key={key} className="prop-row">
          <input
            className="prop-key"
            defaultValue={key}
            onBlur={(e) => rename(key, e.target.value)}
            onKeyDown={blurOnEnter}
          />
          {typeof value === 'boolean' ? (
            <div className="prop-bool">
              <input
                type="checkbox"
                checked={value}
                onChange={(e) => onCommit({ ...data, [key]: e.target.checked })}
              />
            </div>
          ) : isEditable(value) ? (
            <input
              className="prop-val"
              key={toInputText(value)}
              defaultValue={toInputText(value)}
              onBlur={(e) => setValue(key, e.target.value)}
              onKeyDown={blurOnEnter}
            />
          ) : (
            <span className="prop-val readonly" title="Edit this value in the editor">
              {JSON.stringify(value)}
            </span>
          )}
          <button className="prop-del" title="Remove property" onClick={() => remove(key)}>
            <CloseIcon size={9} />
          </button>
        </div>
      ))}
      <button className="prop-add-row" onClick={addProperty}>
        + Add property
      </button>
    </div>
  );
}
