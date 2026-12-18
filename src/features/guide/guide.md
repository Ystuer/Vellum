# Guide

Every note in Vellum is a plain markdown (`.md`) file on your disk. The app is a comfortable way to write, link and find them, but the files are yours: a vault can be zipped, synced or opened in any other editor, and nothing breaks.

Each section below shows what to type in the editor, and where possible what you get in the preview.

## Getting started

### Vaults

A **vault** is one folder of notes, usually one campaign or project. The **dropdown at the top of the sidebar** lists your vaults; *New vault…* creates one and switches to it. Each vault has its own notes, tags, folder colors and graph.

### Notes and folders

- **New note**: the **+** button or **Ctrl+N**. Type `Characters/Kaelith Vane` to create the note inside a folder (the folder is created if needed).
- **New folder**: the folder button in the sidebar, or *New subfolder…* when you right-click a folder.
- **Move a note**: drag it onto a folder, onto another note (to join its folder), or onto empty space in the sidebar (to move it to the top level).
- **Rename or delete**: right-click the note. Links to a renamed or moved note update automatically, and deleting warns you when other notes still link to it.
- **Delete a folder**: right-click it. Only empty folders can be deleted, so notes are never removed by accident.
- **Folder colors**: right-click a top-level folder and pick a color; everything inside inherits it.

### Templates

The new-note dialog offers ten built-in templates: Character sheet, NPC, Session log, Location, Region, Race / ancestry, Shop, Event / festival, Quest and Encounter.

To make your own, put a note in a folder called `templates/` in your vault. It shows up in the new-note dialog, with these placeholders filled in:

```
# {{name}}

Created on {{date}}.
```

`{{name}}` becomes the new note's name and `{{date}}` today's date, like `2026-12-18`.

### Saving

Notes save shortly after you stop typing; **Ctrl+S** saves right away. The status bar shows *unsaved*, *saving…* or *saved*.

If a note changed on disk while it was open (say you edited it in another program), Vellum won't overwrite the newer version. The status bar then offers **reload** (take the version on disk) or **overwrite** (keep what you see in the app).

### The workspace

- Notes open in **tabs**. The left pane is the editor, the right pane the preview.
- Drag the edge of the sidebar or the right-hand panel to resize it, or fold the right-hand panel away with the arrow in its header. The panel shows linked mentions, plus the AI assistant if you turn it on.
- The **sun/moon icon** in the tab bar switches between dark and light theme.
- The **gear icon** in the sidebar opens the settings.
- The **example** tab holds a study note on photosynthesis that uses every syntax in this guide, so you can see how each one is written. Edit it freely there to try things out; the changes aren't saved. Its *Add editable example note* button adds it to your vault as a normal note.

## Writing

Vellum uses standard GitHub-flavored markdown, so notes stay readable in any editor.

### Headings

```
# Chapter
## Section
### Subsection
```

### Bold, italic and code

```
*italic*, **bold**, ~~strikethrough~~ and `inline code`
```

*italic*, **bold**, ~~strikethrough~~ and `inline code`

### Lists

```
- Longbow, +1
- Arrows
  - hunting (30)
  - silvered (4)

1. Scout the ruin
2. Report back
```

- Longbow, +1
- Arrows
  - hunting (30)
  - silvered (4)

1. Scout the ruin
2. Report back

### Checkboxes

```
- [x] Talk to the innkeeper
- [ ] Find the sunken archive
```

- [x] Talk to the innkeeper
- [ ] Find the sunken archive

In a note, click a checkbox in the preview to tick it; the `[ ]` in the file changes with it. That makes them handy as trackers for quests, spell slots or session prep.

### Tables

Pipes separate the columns; the second line marks the header.

```
| Item           | Qty | Weight |
| -------------- | --- | ------ |
| Longbow, +1    | 1   | 2 lb   |
| Healing potion | 3   | 1.5 lb |
```

| Item           | Qty | Weight |
| -------------- | --- | ------ |
| Longbow, +1    | 1   | 2 lb   |
| Healing potion | 3   | 1.5 lb |

For a table you can sort and edit in the preview, see *Editable tables* under *Structured notes*.

### Quotes and dividers

```
> The archive was never meant to be found.

---
```

> The archive was never meant to be found.

---

### Code blocks

Three backticks above and below keep text exactly as typed, which suits stat blocks:

````
```
STR 10  DEX 17  CON 14
INT 12  WIS 15  CHA 8
```
````

```
STR 10  DEX 17  CON 14
INT 12  WIS 15  CHA 8
```

### Links and images

```
[The rules reference](https://example.com)
![Map of the Reach](https://example.com/map.png)
```

Web links open in your browser. To use an image from your own vault, see *Images in your vault* under *Linking notes*.

### Emoji

Notes are plain text, so emoji work anywhere and travel with the file: 🗡️ 🛡️ 🐉 🧭 📜

## Linking notes

### Wikilinks

Put a note's name in double square brackets to link to it:

```
Kaelith grew up in [[Thornwick]].
Ask [[Darrow Fenn|the innkeeper]] about the locket.
See [[Characters/Kaelith Vane]] for her full sheet.
Her oath is under [[Kaelith Vane#Background]].
```

| You write | The link shows | It opens |
| --- | --- | --- |
| `[[Thornwick]]` | Thornwick | The note called Thornwick, in any folder |
| `[[Darrow Fenn\|the innkeeper]]` | the innkeeper | Darrow Fenn |
| `[[Characters/Kaelith Vane]]` | Characters/Kaelith Vane | That exact note, when two notes share a name |
| `[[Kaelith Vane#Background]]` | Kaelith Vane | Kaelith Vane (other editors also jump to the heading) |

Names are matched without regard to capitals. A **dashed link** points to a note that doesn't exist yet: click it to create that note.

### Images in your vault

**Drop an image onto the editor** and Vellum copies it into the vault's `attachments/` folder and inserts an embed:

```
![[20261218-113000.png]]
```

The image shows in the preview and travels with the vault. You can also embed any image you put in `attachments/` yourself by writing its file name in `![[…]]`.

### Backlinks

The panel on the right lists **linked mentions**: every note that links to the one you have open, with the line the link is on. Click a mention to open that note. The arrow in the panel's header folds it into a thin strip (showing just the count) when you want more room to write; the arrow on the strip opens it again.

### Graph view

The **graph icon** in the sidebar shows the whole vault as a map: each note is a dot in its folder's color, sized by how many links it has, and each wikilink is a line. Drag dots to arrange them, scroll to zoom, hover to highlight a note's neighbors, and click a note to open it.

## Structured notes

### Properties

Start a note with a block of `key: value` lines between two `---` lines (called *frontmatter*), and it shows as an editable card above the preview:

```
---
class: Ranger
level: 5
hp: 38
inspiration: false
languages: [Common, Elvish]
---
```

Edit values in the card or in the editor; both stay in sync. Numbers and `true`/`false` are recognized, and a list in square brackets stays a list. Remove the last property and the block disappears.

### Portraits

Add a `portrait` property, even an empty one, and a portrait box appears next to the card:

```
---
portrait:
---
```

Drop an image on the box (or click it to pick a file). The image is copied to `attachments/` and the property is filled in for you.

### Editable tables

Wrap a table in a code block marked `table` and the preview turns it into a grid you can edit: click a cell to change it, sort by a column, and add or remove rows and columns.

````
```table
| Quest          | Reward:number | Due:date   | Done:checkbox |
| -------------- | ------------- | ---------- | ------------- |
| Sunken archive | 400           | 2026-12-20 | [x]           |
| Road to Thornwick | 150        | 2027-01-03 | [ ]           |
```
````

```table
| Quest          | Reward:number | Due:date   | Done:checkbox |
| -------------- | ------------- | ---------- | ------------- |
| Sunken archive | 400           | 2026-12-20 | [x]           |
| Road to Thornwick | 150        | 2027-01-03 | [ ]           |
```

Add a type after a column name to change how it sorts and edits:

| Column header | Type |
| --- | --- |
| `Item` | Text (the default) |
| `Reward:number` | Numbers, sorted by value |
| `Due:date` | Dates, sorted by date |
| `Done:checkbox` | A checkbox; write `[x]` or `[ ]` in the cells |

Every edit is written back as a normal pipe table, so the note stays readable elsewhere. (The table above is read-only because this guide isn't a note.)

### Tags

Write `#` followed by a word anywhere in a note:

```
A #npc who knows about the #quest. Last seen in #places/harbor.
```

Tags start with a letter and may contain letters, numbers, `-`, `_` and `/`. Every tag appears in the sidebar's tag list with a count; click one to see its notes. Tags inside code are ignored.

## Finding things

**Ctrl+P** opens the quick switcher. What you type decides what it searches:

| Type | To find |
| --- | --- |
| `kael` | Notes whose name contains *kael* |
| `#npc` | Notes with the tag #npc |
| `?sunken archive` | Notes containing both words anywhere in their text |
| `!photosynthesis` | The web: opens a Google search in your browser |

**Ctrl+Shift+F** opens the switcher straight in full-text search. Each result shows the line where your words appear.

A plain search also offers **Search the web for "…"** below the matching notes, so you don't have to remember the `!`. Vellum never contacts the internet itself: it only opens the search in your browser when you choose it, and everything else keeps working offline.

## Running a game

### Secret blocks

Wrap text in a code block marked `secret` and it shows as a violet "DM only" box:

````
```secret
The innkeeper is the collector's informant.
```
````

```secret
The innkeeper is the collector's informant.
```

### Secret notes

To hide a whole note, add `secret: true` to its properties:

```
---
secret: true
---
```

### Player view

The **eye icon** in the tab bar switches to **player view**, which is safe to show on a screen your players can see:

- secret blocks disappear,
- notes with `secret: true` show nothing,
- the editor pane is hidden, so only the preview is visible.

The setting stays on until you switch back. Note names still show in the sidebar and in search, so give truly secret notes a harmless name. Secrets are hidden, not encrypted: in another editor they are ordinary text.

### Session notes

**Ctrl+D** opens today's session note. The first time, it creates `Sessions/Session 2026-12-18` (with today's date) from the Session log template.

### Encounters

The **Encounter** template sets up an initiative table (sort by the Init column once everyone has rolled), links to the monsters, a treasure table with a *claimed* column, and a secret block for the twist.

## Import and export

The **import & export icon** in the sidebar opens a screen for moving notes in and out of the vault.

- **Export**: pick notes on the left and put them in order on the right (drag them, or use the arrows). Export the set as one **PDF** (your browser's print dialog opens; choose *Save as PDF*) or as a **zip of markdown files** numbered `1-`, `2-`, … so the order is kept. The order only applies to this export.
- **Import**: *Import notes…* adds `.md` files, or a zip you exported earlier, to the vault. A note whose name is already taken gets a ` (2)` suffix; nothing is overwritten.

The PDF doesn't include property cards. Export as a zip when you need the complete files.

## AI assistant (optional)

Vellum can ask Claude, an AI made by Anthropic, to help with the note you're working on. It is **off by default**: until you turn it on, nothing is sent anywhere, and even then something is only sent when you ask.

### Turning it on

1. Open the settings with the **gear icon** in the sidebar and switch on *Turn on the AI assistant*.
2. Paste an **Anthropic API key**. Create one at [console.anthropic.com](https://console.anthropic.com/settings/keys), under *API keys*. The key is stored encrypted with your Windows account, outside your vaults, and the app never shows it again.
3. Click **Check connection** to make sure the key works.

A Claude.ai subscription (Pro or Max) doesn't cover this: the API is a separate, pay-per-use account. When running Vellum from source, set `ANTHROPIC_API_KEY` or run `ant auth login` instead of pasting a key.

### Using it

The right-hand panel gets an **Assistant** tab next to *Linked mentions*. Open a note, then:

- **Summarize this note** writes a short summary.
- **Rewrite selection more clearly**: select some text in the editor first.
- **Ask** anything in the text box, such as *make a quiz from this* or *what's missing here?* If text is selected, the question is about that text. **Enter** sends; **Shift+Enter** adds a line.

The answer appears as it's written; **Stop** cancels it. When it's done:

- **Insert** puts it in the note. A rewrite replaces the text you selected (if you changed that text in the meantime, the answer goes in at the cursor instead); anything else goes in at the cursor. **Ctrl+Z** undoes it.
- **Copy** puts it on the clipboard.
- **Discard** throws it away.

Answers can be wrong. Check anything you'll rely on, such as facts for an exam.

### What gets sent

Only when you click one of the actions, and only:

- the text of the open note (including its properties) and its name
- the selected text, for a rewrite or a question
- what you typed in the box

Other notes, linked notes and images are never sent. In **player view**, secret blocks are removed before sending, and notes marked `secret: true` can't be used at all. Switching to another note cancels a running answer.

Anthropic receives the text to write the answer. How it handles that data is described in its [commercial terms](https://www.anthropic.com/legal/commercial-terms) and [privacy policy](https://www.anthropic.com/legal/privacy).

### What it costs

Anthropic bills the API key's account per request, by the amount of text read and written. Summarizing or rewriting a normal note costs about a cent or two; a very long note costs more, but a single request stays well under a dollar. Answers stop at a length limit (the panel says when an answer was cut off), and stopping an answer stops the charge too.

You can see your usage, and set a spending limit, in the Anthropic Console.

## Your data

| | Where vaults are stored |
| --- | --- |
| Desktop app | `%APPDATA%\Vellum\vaults\` (one folder per vault) |
| Running from source | `vaults/` in the project folder |

Inside a vault folder:

- your notes and folders, as `.md` files
- `attachments/`: images you dropped into notes
- `templates/`: your own note templates (optional)
- `.vellum.json`: vault settings such as folder colors; the app never writes settings into your notes

Next to the vault folders, `.ai-settings.json` remembers whether the AI assistant is on. Your API key is in `ai-key` in the app's data folder (`%APPDATA%\Vellum\`), encrypted so that only your Windows account can read it. It is never stored inside a vault, so sharing or exporting a vault never shares your key.

The desktop app updates itself: it checks for a new version when it starts, downloads it in the background and installs it the next time you restart. Updating or uninstalling never touches your vaults.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl+P | Quick switcher: jump to a note, `#tag`, `?search` or `!web search` |
| Ctrl+Shift+F | Search inside notes |
| Ctrl+N | New note |
| Ctrl+D | Today's session note |
| Ctrl+S | Save now |
| Esc | Close the switcher or a dialog |

## Cheat sheet

| Write | Result |
| --- | --- |
| `# Heading`, `## Section` | Headings |
| `**bold**`, `*italic*`, `~~struck~~` | Text styles |
| `- item`, `1. item` | Lists |
| `- [ ] task` | A checkbox you can click |
| `\| a \| b \|` rows | A table |
| ` ```table ` around a table | An editable, sortable table |
| `Name:number`, `:date`, `:checkbox` | A typed table column |
| `> text` | A quote |
| `---` | A divider |
| `[text](https://…)` | A web link |
| `[[Note]]`, `[[Note\|text]]` | A link to another note |
| `![[image.png]]` | An image from the vault |
| `#tag` | A tag |
| `---` block at the top with `key: value` | Properties |
| `portrait:` property | A portrait box |
| ` ```secret ` block | A DM-only box |
| `secret: true` property | A note hidden in player view |
| `{{name}}`, `{{date}}` in a template | The new note's name, today's date |
| `!words` in the quick switcher | A Google search in your browser |
