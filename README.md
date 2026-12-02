# Vellum

A self-built, Obsidian-inspired note-taking app. Your notes are plain markdown files in
a normal folder — the app is just a comfortable, fast way to read and edit them. No
cloud, no accounts, no lock-in: the vault can be zipped, synced, or opened in any other
editor at any time.

Vellum's richest features grow from **tabletop RPG** campaigns — that's its main
inspiration and flagship direction — but the core is a general vault of linked notes.
Wikilinks, templates, tables, and the graph serve worldbuilding, research, study and
exam prep, or any personal wiki just as well.

The long-term goal (see [docs/PROJECT.md](docs/PROJECT.md)): make **RPG character
sheets** feel natural to build and use, then grow into a full **Dungeon Master toolkit**
— world-building, session notes, and a linked campaign wiki.

## Features

### Notes and files
- **Real files.** A small local server (bound to `127.0.0.1` only) reads and writes
  your vault — a plain folder. The desktop app keeps vaults in
  `%APPDATA%\Vellum\vaults`, so updates never touch them; a dev checkout uses
  `vaults/` next to the project (ignored by git). Created on first run.
- **Multiple vaults.** Keep separate campaigns (or a homebrew scratch vault) side by
  side and switch between them from the header dropdown — each is its own folder with
  its own notes, tags, and colors. "New vault…" creates one and switches to it.
- **Create, rename, delete** from the sidebar — `folder/name` organizes into folders.
- **Folders are first-class.** Create empty folders (they persist until you delete
  them), and **drag notes** between folders — or onto empty space to move them to
  the top level. Moving a note updates every wikilink pointing at it, like a rename.
- **Templates.** New notes can start from built-in templates — **Character sheet**,
  **NPC**, **Session log**, **Location**, **Region**, **Race / ancestry**, **Shop**,
  **Event / festival**, **Quest**, **Encounter** — with `{{name}}` and `{{date}}`
  filled in. Notes in a `templates/` folder in the vault become templates of your own.
- **Safe saves.** Autosave as you type (Ctrl+S to force), atomic writes, and
  reload-or-overwrite protection when a file changed on disk behind the app's back.

### Editing
- **Split view.** Raw markdown (CodeMirror) on the left, rendered preview on the
  right, in tabs. GitHub-flavored markdown throughout.
- **Properties.** YAML frontmatter renders as an editable property card above the
  preview — `hp: 38` becomes a field you edit in place, and the file keeps plain
  YAML. A `portrait` property adds a portrait box: drop an image on it and the
  attachment is stored and linked automatically.
- **Interactive checkboxes.** Click a task-list checkbox in the preview and the
  `[ ]` flips in the file — spell slots and quest logs as live trackers.
- **Enhanced tables.** A pipe table inside a ` ```table ` fence becomes an editable
  grid in the preview: edit cells, sort by column, add/remove rows and columns, and
  type columns as text, number, date, or checkbox (`Qty:number`). The file keeps a
  plain readable pipe table — nothing breaks in other editors.
- **Images.** Drop an image on the editor: it's copied into the vault's
  `attachments/` folder with a timestamp name and embedded with `![[...]]`,
  rendering inline in the preview.

### Connections
- **Wikilinks.** `[[Note name]]` links notes together; click to jump, and a dashed
  (broken) link creates the note on the spot. `[[target|shown text]]` for aliases.
- **Backlinks.** The right panel lists every note linking to the open one, with
  snippets. Renaming a note rewrites all wikilinks pointing at it across the vault;
  deleting warns when links would break.
- **Tags.** `#tags` written anywhere in a note fill the sidebar's tag pane; click a
  tag (or type `#` in the quick switcher) to filter notes by tag.
- **Graph view.** The whole vault as a force-directed graph — notes as dots
  (folder-colored, sized by connections), wikilinks as lines. Drag to arrange,
  scroll to zoom, hover to highlight a neighborhood, click to open the note.

### Running a game
- **Secrets.** A ` ```secret ` fenced block renders as a "DM only" callout; a
  `secret: true` frontmatter flag marks a whole note as hidden.
- **Player view.** One click (the eye icon) hides every secret block, hides
  secret notes' content, and collapses to a clean reading pane — safe for a
  screen players can see. In other editors secrets are plain fenced blocks:
  staging, not encryption.
- **Session notes.** Ctrl+D opens today's session note, created from the
  session log template on first use.
- **Encounters.** An Encounter template with a sortable initiative tracker,
  monster wikilinks, treasure table, and a secret block for the twist.

### Import and export
- **Compile screen.** Pick notes, arrange the chosen ones in any order (drag or
  arrows), and export the set — the order applies to that export only.
- **PDF.** Exports through the browser's print-to-PDF, using the app's own
  rendering. No extra dependency, output matches the preview.
- **Markdown zip.** Exports the selected notes as individual `.md` files
  numbered `1-`, `2-`, … to preserve order — re-importable into any vault.
- **Import.** Brings external `.md` files or a previously exported zip back into
  the vault, with collision-safe names (never overwrites).

### Navigation and organization
- **Quick switcher** (Ctrl+P) with keyboard navigation and tag search.
- **Full-text search** (Ctrl+Shift+F, or `?` in the switcher) finds every note
  containing all your search words, with the matching line shown per result.
- **Folder colors.** Right-click a top-level folder to pick one of fifteen preset
  colors; everything inside inherits the tint. Stored in `.vellum.json` inside
  the vault — notes are never touched.
- **Built-in guide.** The book icon opens a guide tab covering the app and markdown
  syntax, rendered by the same pipeline it documents.

### Design reference
The Kaelith Vane character sheet (mock data) stays available as an example tab — the
north star for what character sheets should become. One click adds an editable
markdown version of the sheet to your vault, enhanced inventory table included.

## The character sheet, today

Creating a character is: **Ctrl+N → Character sheet template → fill it in.** The
note you get combines every mechanic in the app — stats as an editable property
card with a portrait box, ability scores/attacks/inventory as sortable editable
tables, spell slots as clickable checkbox trackers, and a backstory that wires the
character into the world with wikilinks. It's all one plain markdown file.

The polished mock sheet (the "example" tab) remains the design reference the
markdown sheet keeps growing toward — computed modifiers, dice rolling, and a
dedicated sheet layout are next. With that, every step of the
[build order](docs/PROJECT.md#10-suggested-build-order) has shipped: search,
graph view, and the DM tools included.

## Running it

```sh
npm install
npm run dev      # file server (127.0.0.1:5175) + Vite dev server
```

Open the printed local URL. Other scripts:

```sh
npm run build    # typecheck + production build
npm run lint     # oxlint
npm test         # server + markdown-core tests
```

Requires Node ≥ 23.6 (the server runs TypeScript natively).

## Desktop app

Vellum ships as a Windows desktop app (Electron): the same server runs inside the
app on `127.0.0.1:5180` and the built UI opens in its own window.

```sh
npm run app      # build, then run the desktop app from the checkout
npm run dist     # build the installer into release/ (not published)
```

**Releasing an update.** Bump `version` in `package.json`, commit, then tag and push:

```sh
git tag v0.2.0 && git push origin main v0.2.0
```

The Release workflow (`.github/workflows/release.yml`) tests, builds, and publishes
the installer to GitHub Releases. Installed copies check for it on launch,
download it in the background, and install it on the next restart. The update
feed must be readable without a login, so the repository's releases need to be
public.

Builds aren't code-signed yet, so Windows SmartScreen warns on first install
("More info → Run anyway").

## How it's put together

| Part | Where | Notes |
| --- | --- | --- |
| File server | `server/` | Hono, localhost-only, explicit API allowlist, every path checked by `resolveVaultPath()`, origin + app-header CSRF guards |
| Desktop shell | `electron/` | Starts the server in-process, opens the window, checks for updates |
| Shared types | `shared/` | Domain types used by both sides |
| UI | `src/` | React + Vite, CodeMirror 6 editor, react-markdown preview |
| Markdown core | `src/markdown/` | Pure, tested: wikilink plugin, enhanced-table parse/serialize |
| Design tokens | `src/styles/tokens.css` | All colors live here; components never use raw values |
| Vision & rules | `docs/PROJECT.md` | Requirements, security guidelines, build order |

Dark theme is the default, with a paired light theme (toggle in the tab bar; follows
your OS preference on first launch).
