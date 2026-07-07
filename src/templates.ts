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

export const builtinTemplates: readonly (TemplateOption & { content: string })[] = [
  { id: 'character', name: 'Character sheet', content: character },
  { id: 'session', name: 'Session log', content: session },
  { id: 'location', name: 'Location', content: location },
];
