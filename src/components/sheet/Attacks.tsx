import { attacks, formatMod, type Attack } from '../../content/exampleSheetData';
import { roll } from '../../lib/dice';
import { Panel } from './Panel';

interface AttacksProps {
  rolls: Record<string, number>;
  onRoll: (id: string, result: number) => void;
}

export function Attacks({ rolls, onRoll }: AttacksProps) {
  const rollHit = (attack: Attack) => onRoll(attack.id + ':hit', roll(1, 20, attack.hitMod));
  const rollDmg = (attack: Attack) =>
    onRoll(
      attack.id + ':dmg',
      roll(attack.damage.count, attack.damage.die, attack.damage.bonus),
    );

  return (
    <Panel title="Attacks">
      {attacks.map((attack) => (
        <div key={attack.id} className="attack-row">
          <span className="attack-name">{attack.name}</span>
          <button className="roll-btn" title="Roll to hit" onClick={() => rollHit(attack)}>
            {formatMod(attack.hitMod)}
            {rolls[attack.id + ':hit'] != null && (
              <span className="roll-result">→{rolls[attack.id + ':hit']}</span>
            )}
          </button>
          <button className="roll-btn" title="Roll damage" onClick={() => rollDmg(attack)}>
            {attack.damageLabel}
            {rolls[attack.id + ':dmg'] != null && (
              <span className="roll-result">→{rolls[attack.id + ':dmg']}</span>
            )}
          </button>
          <span className="attack-note">{attack.note}</span>
        </div>
      ))}
    </Panel>
  );
}
