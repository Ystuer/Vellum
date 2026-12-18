import { CheckIcon } from '../../ui/icons';

interface ToggleProps {
  used: boolean;
  onToggle: () => void;
  label: string;
}

/** 22px square check — spell slots and hit dice. */
export function SlotBox({ used, onToggle, label }: ToggleProps) {
  return (
    <button className="slot-box" aria-label={label} aria-pressed={used} onClick={onToggle}>
      {used && <CheckIcon />}
    </button>
  );
}

/** 18px circle — death saves. */
export function CircleToggle({
  used,
  onToggle,
  label,
  kind,
}: ToggleProps & { kind: 'success' | 'failure' }) {
  return (
    <button className="circle-toggle" aria-label={label} aria-pressed={used} onClick={onToggle}>
      {used && <span className={`circle-fill ${kind}`} />}
    </button>
  );
}

/** 16px square — limited-use features. */
export function UseToggle({ used, onToggle, label }: ToggleProps) {
  return (
    <button className="use-toggle" aria-label={label} aria-pressed={used} onClick={onToggle}>
      {used && <span className="use-fill" />}
    </button>
  );
}
