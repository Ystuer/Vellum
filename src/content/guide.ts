// The built-in guide, shown in its own tab. Written as markdown so the page
// itself demonstrates everything the preview can render.

export const guideMarkdown = `
# Guide

Everything in this vault is a plain markdown file on your disk — the app is just a
comfortable way to read and edit them. The vault folder can be zipped, moved, synced,
or opened in any other editor, and nothing breaks.

## Vaults

A **vault** is one folder of notes — usually one campaign. You can keep several side
by side and switch between them with the **dropdown at the top of the sidebar**: it
lists your vaults, and *New vault…* creates a fresh one and switches to it. Each vault
has its own notes, tags, folder colors, and graph; switching reloads the app into the
other vault. On disk they live as subfolders of a \`vaults/\` folder next to the app.

## Working with notes

- **Create a note** with the **+** button, **Ctrl+N**, or the button in an empty vault.
  Type \`folder/name\` to file it in a folder — or right-click a folder and choose
  *New note here…* to start with that folder filled in.
- **Create a folder** with the folder button in the sidebar (or *New subfolder…*
  from a folder's right-click menu). Folders are real: an empty folder stays put
  until you remove it with *Delete folder* — which only works once it's empty, so
  notes are never deleted by accident.
- **Move notes** by dragging them onto a folder, onto another note (to join its
  folder), or onto empty space in the tree (to move to the top level). Wikilinks
  pointing at a moved note update automatically, just like a rename.
- **Start from a template.** The new-note dialog offers built-in templates —
  **Character sheet**, **NPC**, **Session log**, **Location**, **Region**,
  **Race / ancestry**, **Shop**, **Event / festival**, **Quest**,
  **Encounter** — that pre-fill the whole structure, with \`{{name}}\` and
  \`{{date}}\` filled in. Any note you put in a \`templates/\` folder becomes a
  template too.
- **Rename or delete** a note by right-clicking it in the sidebar. When you rename a
  note, every \`[[wikilink]]\` in other notes that points at it is updated to match.
- **Open** notes from the sidebar or with the quick switcher. Each note opens in a tab.
- **Learn by example** — the button on the example sheet adds an editable markdown
  version of it (\`Kaelith Vane (example)\`) to your vault. It uses everything on this
  page, so pick it apart freely.

## Saving

Notes save themselves shortly after you stop typing; **Ctrl+S** saves immediately.
The status bar shows where you stand: *unsaved*, *saving…*, or *saved*.

If a note changed on disk while you had it open — say you edited it in another
program — the app refuses to overwrite the newer version. The status bar then offers
two ways out: **reload** (take the disk version, discard local edits) or **overwrite**
(keep what you see here).

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl+P | Quick switcher — jump to any note |
| Ctrl+Shift+F | Search inside notes (full-text) |
| Ctrl+N | New note |
| Ctrl+D | Today's session note (created on first use) |
| Ctrl+S | Save now |
| Esc | Close dialogs |

## Writing markdown

The editor shows the raw markdown, the right pane shows the result. Everything below
is standard GitHub-flavored markdown, so your notes stay readable anywhere.

### Headings

\`\`\`
# Chapter
## Section
### Subsection
\`\`\`

### Emphasis

\`\`\`
*italic*   **bold**   ~~strikethrough~~   \`inline code\`
\`\`\`

*italic*, **bold**, ~~strikethrough~~, and \`inline code\`.

### Lists

\`\`\`
- Longbow, +1
- Arrows
  - hunting (30)
  - silvered (4)

1. Scout the ruin
2. Report back
\`\`\`

### Task lists

Handy for quest logs and session prep. In a note, click a checkbox in the
preview to toggle it — the \`[ ]\` in the file flips with it:

\`\`\`
- [x] Talk to the innkeeper
- [ ] Find the sunken archive
- [ ] Return Darrow's locket
\`\`\`

- [x] Talk to the innkeeper
- [ ] Find the sunken archive
- [ ] Return Darrow's locket

### Tables

Pipes make columns; the second line separates the header:

\`\`\`
| Item            | Qty | Weight |
| --------------- | --- | ------ |
| Longbow, +1     | 1   | 2 lb   |
| Healing potion  | 3   | 1.5 lb |
\`\`\`

| Item            | Qty | Weight |
| --------------- | --- | ------ |
| Longbow, +1     | 1   | 2 lb   |
| Healing potion  | 3   | 1.5 lb |

### Enhanced tables

Put a pipe table inside a fenced block with the language \`table\` and the
preview turns it into an editable grid: click cells to edit, use a column's
arrow to sort,
add or remove rows and columns, and mark a column's type by suffixing its
header — \`Qty:number\`, \`Session:date\`, \`Packed:checkbox\`. Every change is
written back into the note as the same readable pipe table, so nothing breaks
in other editors.

\`\`\`table
| Quest            | Reward:number | Done:checkbox |
| ---------------- | ------------- | ------------- |
| Sunken archive   | 400           | [x]           |
| Road to Thornwick| 150           | [ ]           |
\`\`\`

*(This one is read-only because the guide itself isn't a note — try the
inventory in the example character sheet.)*

### Quotes

\`\`\`
> The archive was never meant to be found.
\`\`\`

> The archive was never meant to be found.

### Code blocks

Fence a block with three backticks — useful for stat blocks or anything that should
keep its exact formatting:

\`\`\`
STR 10  DEX 17  CON 14
INT 12  WIS 15  CHA 8
\`\`\`

### Links and images

\`\`\`
[The rules reference](https://example.com)
![map of the reach](https://example.com/map.png)
\`\`\`

**Drop an image onto the editor** and it's copied into the vault's
\`attachments/\` folder with a timestamp name, inserting an embed like
\`![[20260707-113000.png]]\` that renders right in the preview. The image
travels with the vault — no external hosting involved.

### Dividers

Three dashes on their own line draw a horizontal rule:

---

### Emoji and icons

Notes are plain text, so emoji work everywhere and travel with the file:
🗡️ 🛡️ 🐉 🧭 📜 ⚔️

## Wikilinks

Connect notes by writing \`[[Note name]]\` — in the preview it becomes a link.
\`[[Note name|shown text]]\` displays custom text instead. Clicking a link jumps
to that note; a dashed link means the note doesn't exist yet, and clicking it
creates the note on the spot.

The panel on the right lists **linked mentions**: every note that links to the
one you're reading. Renaming a note keeps all wikilinks pointing at it up to
date, and deleting warns you when other notes still link there.

The **graph** (the network icon in the sidebar) draws the whole vault: every
note is a dot tinted with its folder color and sized by its connections,
every wikilink a line. Drag nodes to arrange, scroll to zoom, hover to
highlight a note's neighborhood, and click a note to open it.

## Properties

Start a note with a YAML frontmatter block and it renders as an editable
property card above the preview — the structured-data layer for character
stats, flags, and anything else worth querying later:

\`\`\`
---
class: Ranger
level: 5
hp: 38
inspiration: false
---
\`\`\`

Edit values in the card or in the editor; numbers and true/false are
recognized, comma-separated values in a list stay a list, and the block stays
plain YAML in the file. Remove the last property and the block disappears.

A \`portrait\` property adds a portrait box next to the card — drop an image on
it (or click to pick one) and the file lands in \`attachments/\` with the
property pointing at it.

## Running a game (DM tools)

**Secrets.** Fence a block with the language \`secret\` and it renders as a
violet "DM only" callout:

\`\`\`\`
\`\`\`secret
The innkeeper is the collector's informant.
\`\`\`
\`\`\`\`

The **eye icon** in the tab bar switches to **player view**: secret blocks
vanish from the preview, the raw-markdown pane hides (reading view only), and
any note with \`secret: true\` in its frontmatter shows nothing at all — safe
for a screen players can see. The choice sticks until you switch back. Notes
still appear in the sidebar and search by name, so keep truly secret notes
blandly named.

In other editors a secret block is just a fenced code block — nothing breaks,
but nothing is encrypted either. It's staging, not security.

**Session notes.** **Ctrl+D** opens today's session note, creating
\`Sessions/Session <date>\` from the session log template the first time.

**Encounters.** The **Encounter** template sets up an initiative tracker
(sort by the Init column as they roll), monster links, a treasure table with
a claimed column, and a secret block for the twist.

## Importing and exporting

The **import/export icon** in the sidebar opens a screen for moving notes in
and out of the vault.

- **Export.** Pick notes on the left, arrange the chosen ones in any order on
  the right (drag them, or use the arrows), then export the set as a single
  **PDF** (this opens your browser's print dialog — choose *Save as PDF*) or as
  a **zip of Markdown files** numbered \`1-\`, \`2-\`, … so the order survives.
  The order you set applies to that export only; it doesn't reorder the vault.
- **Import.** *Import notes…* brings external \`.md\` files — or a zip you
  exported earlier — into the vault. Names that clash with existing notes get a
  \` (2)\` suffix rather than overwriting anything.

The PDF is built from the same rendering you see in the preview. Frontmatter
property cards aren't included in the PDF (they render only in the note view) —
export as a zip if you need the raw files with everything intact.

## Tags and folder colors

Write \`#npc\`, \`#quest\`, \`#loose-end\` — anywhere in a note — and the tag shows
up in the sidebar's tag pane with a count. Click a tag to list its notes, or
type \`#\` in the quick switcher to search by tag.

The quick switcher (**Ctrl+P**) matches note names as you type. Start the query
with \`?\` (or press **Ctrl+Shift+F**) to search inside notes instead — every
word must appear in the note, and each result shows the matching line.

Right-click a top-level folder to give it a color; everything inside inherits
the tint. The choice is stored in \`.vellum.json\` inside the vault folder,
so it travels with your notes without ever touching them.
`;
