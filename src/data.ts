// Mock data for the Kaelith Vane example character sheet and the not-yet-real
// panels (tags, backlinks). Shrinks as real features replace it (docs/PROJECT.md).

export type ColorKey = 'blue' | 'green' | 'amber' | 'violet';

export const tags = [
  { name: 'pc', count: 4 },
  { name: 'npc', count: 11 },
  { name: 'location', count: 7 },
  { name: 'faction', count: 3 },
  { name: 'quest', count: 5 },
];

/* Character */

export const characterProps = [
  { label: 'HP', value: '38 / 44' },
  { label: 'AC', value: '15' },
  { label: 'Speed', value: '30 ft' },
  { label: 'Proficiency', value: '+3' },
  { label: 'Initiative', value: '+3' },
  { label: 'Passive percep.', value: '15' },
];

export type AbilityName = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export const abilityScores: Record<AbilityName, number> = {
  STR: 10,
  DEX: 17,
  CON: 14,
  INT: 12,
  WIS: 15,
  CHA: 8,
};

export const proficiencyBonus = 3;

export const abilityMod = (score: number) => Math.floor((score - 10) / 2);

export const formatMod = (mod: number) => (mod >= 0 ? '+' : '') + mod;

export const saveProficiencies: AbilityName[] = ['STR', 'DEX'];

export const skillDefs: [name: string, ability: AbilityName][] = [
  ['Acrobatics', 'DEX'],
  ['Animal handling', 'WIS'],
  ['Arcana', 'INT'],
  ['Athletics', 'STR'],
  ['Deception', 'CHA'],
  ['History', 'INT'],
  ['Insight', 'WIS'],
  ['Intimidation', 'CHA'],
  ['Investigation', 'INT'],
  ['Medicine', 'WIS'],
  ['Nature', 'INT'],
  ['Perception', 'WIS'],
  ['Performance', 'CHA'],
  ['Persuasion', 'CHA'],
  ['Religion', 'INT'],
  ['Sleight of hand', 'DEX'],
  ['Stealth', 'DEX'],
  ['Survival', 'WIS'],
];

export const skillProficiencies = [
  'Athletics',
  'Insight',
  'Nature',
  'Perception',
  'Stealth',
  'Survival',
];

export interface Attack {
  id: string;
  name: string;
  hitMod: number;
  damage: { count: number; die: number; bonus: number };
  damageLabel: string;
  note: string;
}

export const attacks: Attack[] = [
  {
    id: 'lb',
    name: 'Longbow, +1',
    hitMod: 9,
    damage: { count: 1, die: 8, bonus: 4 },
    damageLabel: '1d8+4',
    note: 'range 150/600',
  },
  {
    id: 'ss',
    name: 'Shortsword',
    hitMod: 6,
    damage: { count: 1, die: 6, bonus: 3 },
    damageLabel: '1d6+3',
    note: 'finesse, light',
  },
  {
    id: 'dg',
    name: 'Dagger',
    hitMod: 6,
    damage: { count: 1, die: 4, bonus: 3 },
    damageLabel: '1d4+3',
    note: 'thrown 20/60',
  },
];

export const spells = [
  { name: "Hunter's mark", lvl: '1st' },
  { name: 'Cure wounds', lvl: '1st' },
  { name: 'Fog cloud', lvl: '1st' },
  { name: 'Pass without trace', lvl: '2nd' },
  { name: 'Spike growth', lvl: '2nd' },
];

// Checkbox tracker state: spell slots, hit dice, death saves, feature uses.
export const initialTrackers = {
  l1: [true, false, false, false],
  l2: [true, false, false],
  hd: [true, false, false, false, false],
  ds: [false, false, false],
  df: [false, false, false],
  ff: [true, false, false],
};

export type TrackerKey = keyof typeof initialTrackers;

export interface Feature {
  name: string;
  desc: string;
  usesKey?: TrackerKey;
}

export const features: Feature[] = [
  {
    name: 'Favored foe',
    desc: 'Mark a creature; +1d4 to hit it once per turn. 3/long rest.',
    usesKey: 'ff',
  },
  { name: 'Archery', desc: '+2 to attack rolls with ranged weapons (included).' },
  { name: 'Extra attack', desc: 'Attack twice when taking the Attack action.' },
  {
    name: 'Primeval awareness',
    desc: 'Spend a spell slot to sense favored enemies within 1 mile.',
  },
];

export interface InventoryRow {
  item: string;
  qty: number;
  weight: number;
  type: string;
}

export const inventory: InventoryRow[] = [
  { item: 'Longbow, +1', qty: 1, weight: 2, type: 'Weapon' },
  { item: 'Arrows', qty: 34, weight: 1.7, type: 'Ammunition' },
  { item: 'Studded leather', qty: 1, weight: 13, type: 'Armor' },
  { item: 'Healing potion', qty: 3, weight: 1.5, type: 'Consumable' },
  { item: "Darrow's locket", qty: 1, weight: 0.1, type: 'Trinket' },
  { item: 'Map of the Reach', qty: 1, weight: 0.2, type: 'Tool' },
];

export const coinPurse = '142 gp · 30 sp · 12 cp';

export const backlinks = [
  {
    note: 'Session 12 — The Sunken Archive',
    color: 'amber' as ColorKey,
    snippet: '…Kaelith spotted the pressure plates before anyone else and disarmed the…',
  },
  {
    note: 'Session 11 — Road to Thornwick',
    color: 'amber' as ColorKey,
    snippet: '…argued with Wren about taking the contract from [[The Gilded Compass]]…',
  },
  {
    note: 'Thornwick',
    color: 'green' as ColorKey,
    snippet: '…the ranger conclave that raised Kaelith after the estate burned…',
  },
  {
    note: 'Darrow Vane',
    color: 'blue' as ColorKey,
    snippet: '…last seen boarding a ship north. Kaelith keeps his locket…',
  },
];
