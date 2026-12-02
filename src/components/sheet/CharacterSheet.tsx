import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  abilityMod,
  abilityScores,
  characterProps,
  formatMod,
  initialTrackers,
  proficiencyBonus,
  saveProficiencies,
  skillDefs,
  skillProficiencies,
  type AbilityName,
  type TrackerKey,
} from '../../content/exampleSheetData';
import { ImageSlot } from '../ImageSlot';
import { Attacks } from './Attacks';
import { Features } from './Features';
import { Inventory } from './Inventory';
import { ProficiencyPanel } from './ProficiencyPanel';
import { Spellcasting } from './Spellcasting';
import { Trackers } from './Trackers';

const abilities = Object.keys(abilityScores) as AbilityName[];

const saveRows = abilities.map((name) => {
  const proficient = saveProficiencies.includes(name);
  return {
    name,
    proficient,
    mod: formatMod(abilityMod(abilityScores[name]) + (proficient ? proficiencyBonus : 0)),
  };
});

const skillRows = skillDefs.map(([name, ability]) => {
  const proficient = skillProficiencies.includes(name);
  return {
    name,
    ability,
    proficient,
    mod: formatMod(abilityMod(abilityScores[ability]) + (proficient ? proficiencyBonus : 0)),
  };
});

function WikiLink({ children }: { children: ReactNode }) {
  return <span className="wikilink">[[{children}]]</span>;
}

export function CharacterSheet() {
  const [trackers, setTrackers] = useState(initialTrackers);
  const [rolls, setRolls] = useState<Record<string, number>>({});

  const toggleTracker = (key: TrackerKey, index: number) =>
    setTrackers((t) => ({
      ...t,
      [key]: t[key].map((used, i) => (i === index ? !used : used)),
    }));

  const recordRoll = (id: string, result: number) =>
    setRolls((r) => ({ ...r, [id]: result }));

  return (
    <article className="note">
      <div className="sheet-head">
        <ImageSlot placeholder="Drop a portrait" />
        <div className="sheet-id">
          <div>
            <div className="crumbs">
              <span
                className="crumb-folder"
                style={{ '--dot-color': 'var(--c-blue)' } as CSSProperties}
              >
                <span className="dot" />
                01 Characters
              </span>
              <span className="crumb-sep">·</span>
              <span>#pc</span>
              <span>#ranger</span>
            </div>
            <h1 className="sheet-name">Kaelith Vane</h1>
            <div className="sheet-sub">Half-elf ranger · Level 5 · Chaotic good</div>
          </div>
          <div className="prop-grid">
            {characterProps.map((prop) => (
              <div key={prop.label} className="prop">
                <div className="prop-label">{prop.label}</div>
                <div className="prop-value">{prop.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="abilities">
        {abilities.map((name) => (
          <div key={name} className="ability">
            <div className="ability-name">{name}</div>
            <div className="ability-score">{abilityScores[name]}</div>
            <div className="ability-mod">{formatMod(abilityMod(abilityScores[name]))}</div>
          </div>
        ))}
      </div>

      <div className="sheet-cols">
        <div className="col-left">
          <ProficiencyPanel title="Saving throws" rows={saveRows} />
          <ProficiencyPanel title="Skills" rows={skillRows} compact />
        </div>
        <div className="col-right">
          <Attacks rolls={rolls} onRoll={recordRoll} />
          <Spellcasting trackers={trackers} onToggle={toggleTracker} />
          <Trackers trackers={trackers} onToggle={toggleTracker} />
          <Features trackers={trackers} onToggle={toggleTracker} />
        </div>
      </div>

      <Inventory />

      <h2 className="section-title">Background</h2>
      <div className="prose">
        <p>
          Raised in <WikiLink>Thornwick</WikiLink> by the ranger conclave after the fall of
          her family estate. Now travels with the party under contract to{' '}
          <WikiLink>The Gilded Compass</WikiLink>, though her real aim is finding her brother{' '}
          <WikiLink>Darrow Vane</WikiLink>.
        </p>
        <p className="muted">
          Distrusts arcane magic. Keeps a hand-drawn map of the{' '}
          <WikiLink>Emberfall Reach</WikiLink> that she updates after every session.
        </p>
      </div>
    </article>
  );
}
