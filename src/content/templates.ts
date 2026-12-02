// Built-in note templates (PROJECT.md §4: "New Character pre-fills the full
// structure"). Notes inside a vault `templates/` folder are offered too —
// the app substitutes {{name}} and {{date}} on creation.

export interface TemplateOption {
  id: string;
  name: string;
}

export function applyTemplate(content: string, name: string): string {
  const date = new Date().toISOString().slice(0, 10);
  return content.replaceAll('{{name}}', name).replaceAll('{{date}}', date);
}

const character = `---
class:
level: 1
hp: 10
max hp: 10
ac: 10
speed: 30 ft
alignment:
inspiration: false
portrait:
---
# {{name}}

> *Race · Class · Alignment*

## Ability scores

\`\`\`table
| Ability | Score:number | Mod |
| ------- | ------------ | --- |
| STR     | 10           | +0  |
| DEX     | 10           | +0  |
| CON     | 10           | +0  |
| INT     | 10           | +0  |
| WIS     | 10           | +0  |
| CHA     | 10           | +0  |
\`\`\`

## Attacks

\`\`\`table
| Weapon | To hit | Damage | Notes |
| ------ | ------ | ------ | ----- |
|        |        |        |       |
\`\`\`

## Spell slots

**Level 1**

- [ ] slot
- [ ] slot

## Features

- **Feature name** — what it does

## Inventory

\`\`\`table
| Item | Qty:number | Weight:number | Type | Packed:checkbox |
| ---- | ---------- | ------------- | ---- | --------------- |
|      |            |               |      | [ ]             |
\`\`\`

## Backstory

Where they're from, who they know — link people and places like
[[Hometown]] or [[An ally]] and the backlinks build themselves.

## Next session

- [ ]
`;

const session = `---
date: {{date}}
location:
---
# {{name}}

## What happened

-

## Loose ends

- [ ]

## Next time

-
`;

const location = `---
region:
faction:
---
# {{name}}

## Overview

What this place is, at a glance.

## Notable people

- [[Someone important]] — why they matter

## Hooks

- [ ]
`;

const npc = `---
race:
occupation:
location:
attitude:
portrait:
---
# {{name}}

> *The one-line impression players get on meeting them.*

## Appearance and manner

How they look, sound, and carry themselves.

## Wants

What they're after — the lever that makes them act.

## Knows

- Something useful the party could learn here

## Relationships

- [[Someone]] — how they're connected

## Secrets

- What they'd never volunteer
`;

const region = `---
climate:
population:
ruled by:
---
# {{name}}

## Overview

The land, its people, and what a traveler notices first.

## Settlements

- [[A settlement]] — one line on what it's known for

## Powers and factions

- [[A faction]] — what they control here

## Travel

\`\`\`table
| From | To | Days:number | Route notes |
| ---- | -- | ----------- | ----------- |
|      |    |             |             |
\`\`\`

## Hooks

- [ ]
`;

const race = `---
size:
speed: 30 ft
lifespan:
languages:
---
# {{name}}

> *A one-line impression of the {{name}} as a people.*

## Overview

Who they are at a glance — origin, temperament, and how other peoples see them.

## Appearance

Height, build, coloring, and the features that mark a {{name}} at first sight.

## Society and culture

How they live: family and clan structure, values, faith, crafts, and taboos.

## History

Where they came from and the events that shaped them.

## Homelands and spread

Where the {{name}} are found — heartlands, diaspora, and the places they rarely go.

## Racial traits

\`\`\`table
| Trait          | Detail |
| -------------- | ------ |
| Ability scores |        |
| Size           |        |
| Speed          |        |
| Senses         |        |
| Languages      |        |
\`\`\`

## Names

- **Given:**
- **Family / clan:**

## Notable members

- [[Someone of note]] — why they matter

## Adventure hooks

- [ ] A reason a {{name}} takes to the road
`;

const shop = `---
location:
owner:
type:
---
# {{name}}

> *What kind of shop this is, and the feel when you walk in.*

## Owner

[[The owner]] — demeanor, quirks, how they haggle.

## Inventory

\`\`\`table
| Item | Price (gp):number | Stock:number | Notes |
| ---- | ----------------- | ------------ | ----- |
|      |                   |              |       |
\`\`\`

## Rumors overheard

- What the regulars are talking about
`;

const event = `---
date: {{date}}
location:
occasion:
---
# {{name}}

## What it celebrates

The story or custom behind it, and who observes it.

## Traditions

- What people do, wear, eat, or perform

## Schedule

\`\`\`table
| When | Happening | Where |
| ---- | --------- | ----- |
|      |           |       |
\`\`\`

## Who attends

- [[Someone notable]] — why they're here

## Complications

- [ ] What could go wrong this year
`;

const encounter = `---
location:
status: planned
---
# {{name}}

## Setup

Where it happens, why it starts, and what the players see first.

\`\`\`secret
The real stakes, hidden mechanics, or the twist — players never see this
block in player view.
\`\`\`

## Initiative

Sort by the Init column once everyone has rolled:

\`\`\`table
| Combatant | Init:number | HP:number | AC:number | Notes |
| --------- | ----------- | --------- | --------- | ----- |
|           |             |           |           |       |
\`\`\`

## Monsters

- [[A monster or NPC]] — stat reference and tactics

## Treasure

\`\`\`table
| Item | Qty:number | Value (gp):number | Claimed:checkbox |
| ---- | ---------- | ----------------- | ---------------- |
|      |            |                   | [ ]              |
\`\`\`

## Aftermath

- [ ] What changed in the world
`;

const quest = `---
status: open
giver:
reward:
---
# {{name}}

## The ask

What needs doing, in the giver's words.

## Steps

- [ ]

## Involved

- [[A person or place]] — their part in it

## Resolution

How it actually ended — fill in when it's done.
`;

export const builtinTemplates: readonly (TemplateOption & { content: string })[] = [
  { id: 'character', name: 'Character sheet', content: character },
  { id: 'npc', name: 'NPC', content: npc },
  { id: 'session', name: 'Session log', content: session },
  { id: 'location', name: 'Location', content: location },
  { id: 'region', name: 'Region', content: region },
  { id: 'race', name: 'Race / ancestry', content: race },
  { id: 'shop', name: 'Shop', content: shop },
  { id: 'event', name: 'Event / festival', content: event },
  { id: 'quest', name: 'Quest', content: quest },
  { id: 'encounter', name: 'Encounter', content: encounter },
];
