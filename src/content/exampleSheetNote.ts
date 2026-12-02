// The editable markdown version of the example character sheet. Added to the
// vault on request (example tab banner or empty-vault state) so users can
// pick apart real syntax in the editor — unlike the mock React sheet, this is
// a normal note they own.

export const exampleNotePath = 'Kaelith Vane (example).md';

export const exampleNoteContent = `---
class: Ranger
level: 5
hp: 38
max hp: 44
ac: 15
speed: 30 ft
alignment: Chaotic good
inspiration: false
portrait:
---
# Kaelith Vane

> *Half-elf ranger · Level 5 · Chaotic good* 🏹

This note is yours to edit — change anything on the left and watch the preview
follow. The property card above comes from the frontmatter at the top of the
file; edit it there or right in the card.

## Ability scores

| STR | DEX | CON | INT | WIS | CHA |
| --- | --- | --- | --- | --- | --- |
| 10  | 17  | 14  | 12  | 15  | 8   |

## Attacks

| Weapon      | To hit | Damage | Notes          |
| ----------- | ------ | ------ | -------------- |
| Longbow, +1 | +9     | 1d8+4  | range 150/600  |
| Shortsword  | +6     | 1d6+3  | finesse, light |
| Dagger      | +6     | 1d4+3  | thrown 20/60   |

## Spell slots

Task lists make good trackers — click a checkbox here in the preview and the
\`[ ]\` in the file flips with it:

**Level 1**

- [x] Hunter's mark (cast at dawn)
- [ ] slot
- [ ] slot
- [ ] slot

**Level 2**

- [x] Pass without trace
- [ ] slot
- [ ] slot

## Features

- **Favored foe** — mark a creature; +1d4 to hit it once per turn, 3/long rest
- **Archery** — +2 to attack rolls with ranged weapons *(included above)*
- **Extra attack** — attack twice when taking the Attack action

## Inventory

An **enhanced table** — edit cells right here in the preview, sort columns,
add rows. The data stays as a readable pipe table inside the note:

\`\`\`table
| Item            | Qty:number | Weight:number | Type       | Packed:checkbox |
| --------------- | ---------- | ------------- | ---------- | --------------- |
| Longbow, +1     | 1          | 2             | Weapon     | [x]             |
| Arrows          | 34         | 1.7           | Ammunition | [x]             |
| Studded leather | 1          | 13            | Armor      | [x]             |
| Healing potion  | 3          | 1.5           | Consumable | [ ]             |
| Darrow's locket | 1          | 0.1           | Trinket    | [x]             |
\`\`\`

Coin purse: **142 gp** · 30 sp · 12 cp

---

## Backstory

Raised by the ranger conclave of [[Thornwick]] after the family estate burned,
Kaelith tracks the ~~thief~~ *collector* who took everything. Her brother
[[Darrow Vane]] was last seen boarding a ship north; she keeps his locket.

> "The Reach doesn't forgive twice." — inn keeper at [[The Gilded Compass]]

## Quick stat block

\`\`\`
STR 10 (+0)  DEX 17 (+3)  CON 14 (+2)
INT 12 (+1)  WIS 15 (+2)  CHA  8 (-1)
Saves: STR +3, DEX +6 · Passive perception 15
\`\`\`

## Next session

- [ ] Ask Wren about the contract
- [ ] Restock arrows in Thornwick
- [x] Identify the locket's engraving
`;
