import { Panel } from './Panel';

export interface ProfRow {
  name: string;
  mod: string;
  proficient: boolean;
  ability?: string;
}

interface ProficiencyPanelProps {
  title: string;
  rows: ProfRow[];
  compact?: boolean;
}

// Shared list layout for saving throws and skills; the proficiency dot
// and accent modifier mark trained entries.
export function ProficiencyPanel({ title, rows, compact }: ProficiencyPanelProps) {
  return (
    <Panel title={title}>
      <div className="prof-list">
        {rows.map((row) => (
          <div
            key={row.name}
            className={[
              'prof-row',
              compact ? 'compact' : '',
              row.proficient ? 'proficient' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className="prof-dot" />
            <span className="prof-name">{row.name}</span>
            {row.ability && <span className="prof-abil">{row.ability}</span>}
            <span className="prof-mod">{row.mod}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
