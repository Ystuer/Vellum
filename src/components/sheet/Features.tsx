import { features, type TrackerKey } from '../../content/exampleSheetData';
import { Panel } from './Panel';
import { UseToggle } from './toggles';

interface FeaturesProps {
  trackers: Record<TrackerKey, boolean[]>;
  onToggle: (key: TrackerKey, index: number) => void;
}

export function Features({ trackers, onToggle }: FeaturesProps) {
  return (
    <Panel title="Features & traits">
      {features.map((feature) => (
        <div key={feature.name} className="feature-row">
          <span className="feature-name">{feature.name}</span>
          <span className="feature-desc">{feature.desc}</span>
          {feature.usesKey && (
            <span className="feature-uses">
              {trackers[feature.usesKey].map((used, i) => (
                <UseToggle
                  key={i}
                  used={used}
                  label={`${feature.name} use ${i + 1}`}
                  onToggle={() => onToggle(feature.usesKey!, i)}
                />
              ))}
            </span>
          )}
        </div>
      ))}
    </Panel>
  );
}
