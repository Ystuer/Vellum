import { spells, type TrackerKey } from '../../content/exampleSheetData';
import { Panel } from './Panel';
import { SlotBox } from './toggles';

interface SpellcastingProps {
  trackers: Record<TrackerKey, boolean[]>;
  onToggle: (key: TrackerKey, index: number) => void;
}

const slotGroups: { label: string; key: TrackerKey }[] = [
  { label: 'Level 1', key: 'l1' },
  { label: 'Level 2', key: 'l2' },
];

export function Spellcasting({ trackers, onToggle }: SpellcastingProps) {
  return (
    <Panel title="Spellcasting" meta="save DC 13 · atk +5">
      <div className="slot-groups">
        {slotGroups.map((group) => (
          <div key={group.key} className="slot-group">
            <div className="pane-title">{group.label}</div>
            <div className="slot-row">
              {trackers[group.key].map((used, i) => (
                <SlotBox
                  key={i}
                  used={used}
                  label={`${group.label} slot ${i + 1}`}
                  onToggle={() => onToggle(group.key, i)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="spell-chips">
        {spells.map((spell) => (
          <span key={spell.name} className="spell-chip">
            {spell.name}
            <span className="spell-lvl">{spell.lvl}</span>
          </span>
        ))}
      </div>
    </Panel>
  );
}
