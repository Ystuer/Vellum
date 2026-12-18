// The vault picker in the sidebar header: shows the active vault and, on click,
// a dropdown of every vault plus "New vault…". Switching is handled by App
// (flush save → set active server-side → reload), since the whole workspace is
// per-vault.

import { useEffect, useRef, useState } from 'react';
import * as api from '../../lib/api';
import { CheckIcon, ChevronDownIcon, PlusIcon } from '../../ui/icons';

interface VaultSwitcherProps {
  activeName: string;
  onSwitch: (name: string) => void;
  onNewVault: () => void;
}

export function VaultSwitcher({ activeName, onSwitch, onNewVault }: VaultSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [vaults, setVaults] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  // Load the list lazily when the menu opens — it's cheap and always fresh.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api
      .fetchVaults()
      .then(({ vaults: found }) => {
        if (!cancelled) setVaults(found);
      })
      .catch(() => {
        if (!cancelled) setVaults([activeName]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, activeName]);

  // Dismiss on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const initial = activeName.charAt(0).toUpperCase() || 'V';

  return (
    <div className="vault-switcher" ref={ref}>
      <button
        className="vault-switcher-trigger"
        title="Switch vault"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="vault-badge">{initial}</span>
        <span className="vault-name">{activeName}</span>
        <span className="vault-chevron">
          <ChevronDownIcon />
        </span>
      </button>

      {open && (
        <div className="vault-menu">
          {vaults.map((name) => (
            <button
              key={name}
              className={name === activeName ? 'vault-menu-item active' : 'vault-menu-item'}
              onClick={() => {
                setOpen(false);
                if (name !== activeName) onSwitch(name);
              }}
            >
              <span className="vault-menu-name">{name}</span>
              {name === activeName && (
                <span className="vault-menu-check">
                  <CheckIcon />
                </span>
              )}
            </button>
          ))}
          <div className="vault-menu-sep" />
          <button
            className="vault-menu-item vault-menu-new"
            onClick={() => {
              setOpen(false);
              onNewVault();
            }}
          >
            <PlusIcon />
            <span className="vault-menu-name">New vault…</span>
          </button>
        </div>
      )}
    </div>
  );
}
