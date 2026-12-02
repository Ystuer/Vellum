import type { TrackerKey } from '../../content/exampleSheetData';
import { Panel } from './Panel';
import { CircleToggle, SlotBox } from './toggles';

interface TrackersProps {
  trackers: Record<TrackerKey, boolean[]>;
  onToggle: (key: TrackerKey, index: number) => void;
}

export function Trackers({ trackers, onToggle }: TrackersProps) {
  return (
    <div className="tracker-grid">
      <Panel title="Death saves">
        <div className="death-saves">
          <div className="death-row">
            <span className="death-label">Successes</span>
            <div className="circle-row">
              {trackers.ds.map((used, i) => (
                <CircleToggle
                  key={i}
                  used={used}
                  kind="success"
                  label={`Death save success ${i + 1}`}
                  onToggle={() => onToggle('ds', i)}
                />
              ))}
            </div>
          </div>
          <div className="death-row">
            <span className="death-label">Failures</span>
            <div className="circle-row">
              {trackers.df.map((used, i) => (
                <CircleToggle
                  key={i}
                  used={used}
                  kind="failure"
                  label={`Death save failure ${i + 1}`}
                  onToggle={() => onToggle('df', i)}
                />
              ))}
            </div>
          </div>
        </div>
      </Panel>
      <Panel title="Hit dice" meta="5d10">
        <div className="hit-dice">
          {trackers.hd.map((used, i) => (
            <SlotBox
              key={i}
              used={used}
              label={`Hit die ${i + 1}`}
              onToggle={() => onToggle('hd', i)}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}
