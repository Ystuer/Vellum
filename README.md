# Vellum

A local-first, Obsidian-inspired notes app. Your notes are plain markdown files in a
normal folder; Vellum is a comfortable, fast way to read, edit, and link them. No cloud,
no accounts, no lock-in: a vault can be zipped, synced, or opened in any other editor.

Its richest features come from **tabletop RPG** campaigns (character sheets, session
notes, secrets for the DM, encounter trackers), but the core is a general vault of
linked notes that works just as well for worldbuilding, research, or a personal wiki.

**Status:** early but complete enough for daily use. Version 0.1, Windows desktop app.

## Contents

- [Install](#install)
- [Features](#features)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Markdown extensions](#markdown-extensions)
- [Where your data lives](#where-your-data-lives)
- [Development](#development)
- [Project structure](#project-structure)
- [Releasing a new version](#releasing-a-new-version)
- [Roadmap](#roadmap)
- [License](#license)

## Install

Download `Vellum Setup <version>.exe` from the
[latest release](https://github.com/Ystuer/ttrpg-vault/releases/latest) and run it.

- The builds aren't code-signed yet, so Windows SmartScreen warns on first install.
  Choose **More info → Run anyway**.
- Vellum updates itself: it checks for a new release on launch, downloads it in the
  background, and installs it the next time you restart the app.
- Only Windows builds are published so far.

## Features

### Notes and vaults
- **Plain files.** Every note is a `.md` file on disk. Saves are automatic and atomic,
  and if a file changed on disk behind the app's back, Vellum asks before overwriting.
- **Multiple vaults.** Keep separate campaigns or projects side by side and switch from
  the dropdown in the sidebar header. Each vault is its own folder.
- **Folders.** Create, rename, and delete notes and folders from the sidebar; drag
  notes between folders. Moving or renaming a note updates every link pointing at it.
- **Templates.** Start a note from a built-in template (Character sheet, NPC, Session
  log, Location, Region, Race / ancestry, Shop, Event / festival, Quest, Encounter).
  Notes you put in a `templates/` folder in the vault become templates too.
- **Folder colors.** Right-click a top-level folder to pick a color; everything inside
  inherits it.

### Writing
- **Split view.** Markdown source on the left, rendered preview on the right, in tabs.
- **Properties.** YAML frontmatter shows as an editable card above the preview
  (`hp: 38` becomes a field). A `portrait` property adds an image drop zone.
- **Live checkboxes.** Clicking a task-list checkbox in the preview updates the file,
  so spell slots and quest logs work as trackers.
- **Editable tables.** Sort, edit cells, add rows and columns, and give columns a type
  (text, number, date, checkbox) directly in the preview.
- **Images.** Drop an image onto the editor to copy it into the vault and embed it.

### Linking and finding
- **Wikilinks.** `[[Note name]]` links notes; clicking a link to a missing note
  creates it.
- **Backlinks.** A side panel lists every note that links to the open one.
- **Tags.** `#tags` anywhere in a note are collected in the sidebar for filtering.
- **Quick switcher and full-text search.** Jump to any note by name, tag, or content.
- **Graph view.** The whole vault as an interactive map of notes and links.

### Running a game
- **Secrets.** Mark a block or a whole note as DM-only.
- **Player view.** One click (the eye icon) hides every secret, so the screen is safe
  to show players. Secrets are hidden, not encrypted: in other editors they are plain
  text.
- **Session notes.** One shortcut opens today's session note, created from the
  session log template the first time.
- **Encounters.** A template with a sortable initiative tracker and a treasure table.

### Import and export
- **Export** a hand-picked, ordered set of notes as a PDF or as a zip of numbered
  `.md` files.
- **Import** `.md` files or an exported zip back into a vault; existing notes are
  never overwritten.

A built-in **guide** (the book icon) covers the app and markdown syntax.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+P` | Quick switcher: type a name, `#tag`, or `?words` for full-text search |
| `Ctrl+Shift+F` | Full-text search |
| `Ctrl+N` | New note |
| `Ctrl+S` | Save now (saving is otherwise automatic) |
| `Ctrl+D` | Open today's session note |
| `Esc` | Close the quick switcher or the open dialog |

## Markdown extensions

Everything Vellum adds is still readable markdown, so notes stay usable in any editor.

| Write this | You get |
| --- | --- |
| `[[Note]]`, `[[Note\|shown text]]`, `[[Note#Heading]]` | A link to another note |
| `![[image.png]]` | An embedded image from the vault's `attachments/` folder |
| `#tag` | A tag, listed in the sidebar |
| YAML frontmatter (`--- … ---`) | Editable properties card |
| `secret: true` in frontmatter | The whole note is DM-only |
| ` ```secret ` fenced block | A DM-only callout, hidden in player view |
| ` ```table ` fence around a pipe table | An editable, sortable table; `Name:number` types a column |
| `- [ ] task` | A checkbox you can click in the preview |

## Where your data lives

| | Location |
| --- | --- |
| Desktop app | `%APPDATA%\Vellum\vaults\<vault name>\` |
| Dev checkout | `vaults/<vault name>/` in the project folder (ignored by git) |

Inside each vault:

- your notes and folders, as `.md` files
- `attachments/`: images you drop in
- `templates/`: optional, your own note templates
- `.vellum.json`: vault settings such as folder colors (notes themselves are never
  modified for this)

Updating or uninstalling the app does not touch the vaults folder.

## Development

Requires **Node 23.6 or newer** (the dev server runs TypeScript directly).

```sh
npm install
npm run dev      # API server on 127.0.0.1:5175 + Vite dev server; open the printed URL
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Run the app in the browser with hot reload |
| `npm run build` | Typecheck everything and build the UI (`dist/`) and desktop code (`dist-electron/`) |
| `npm test` | Run the test suite (Vitest) |
| `npm run lint` | Lint with oxlint |
| `npm run app` | Build, then run the desktop app from the checkout |
| `npm run dist` | Build the Windows installer into `release/` without publishing it |

### How it fits together

The UI is a React app that talks to a small Node server (Hono) over a JSON API. The
server is the only part that touches the file system. In development, the server and
the Vite dev server run side by side; in the desktop app, Electron starts the same
server inside the app on `127.0.0.1:5180` and opens the built UI in a window.

The server is built to be safe even though it runs on your machine:

- It listens on `127.0.0.1` only, so nothing else on the network can reach it.
- The API is an explicit list of operations; there is no generic "read any path"
  endpoint.
- Every path from the client goes through `resolveVaultPath()` (`server/vault.ts`),
  which rejects anything that would escape the vault.
- Requests must come from a localhost origin and carry the app's own header, which
  blocks other websites from calling the API.

## Project structure

```text
electron/            Desktop shell: starts the server, opens the window, checks for updates
server/              Local API server; the only code that reads or writes files
  app.ts               API routes (createApp); also serves the built UI in the desktop app
  index.ts             Entry point for `npm run dev`
  vault.ts             File operations on notes and folders, plus the path guard
  vaultRegistry.ts     Multiple vaults and which one is active
  wikilinks.ts         Finds links in a note; rewrites them when a note is renamed or moved
  backlinks.ts         Notes that link to a given note
  search.ts            Full-text search
  tags.ts, graph.ts    Tag index and link graph
  snippet.ts           The one-line excerpt shown in search results and backlinks
  attachments.ts       Image attachments
  config.ts            Per-vault settings (.vellum.json)
shared/types.ts      Types used by both the server and the UI
src/                 The UI (React + Vite)
  main.tsx             Entry point
  app/                 The app shell: App.tsx (layout, tabs, shortcuts), sidebar, tab bar,
                       status bar
  features/            One folder per feature, holding its components, logic and CSS
    notes/               Note editor, preview, properties card, editable tables, backlinks
    search/              Quick switcher and full-text search
    graph/               Graph view
    export/              Import & export screen
    vaults/              Vault switcher
    guide/               Built-in guide
    templates/           Built-in note templates
    character-sheet/     The example character sheet (design reference) and its data
  ui/                  Shared building blocks used across features (icons)
  markdown/            Markdown extensions: wikilinks, tables, frontmatter, checkboxes
  lib/                 Shared non-UI logic: API client, vault state, theme, note paths
  styles/              tokens.css (all colors, both themes), base element styles, and
                       shared.css (buttons, modals, and other classes used app-wide)
docs/
  PROJECT.md           Vision, requirements, design and security guidelines, build order
  design/              Original HTML design mockups (reference only)
public/              Static files copied into the build as-is
.github/workflows/   Release workflow
```

Tests sit next to the code they cover (`*.test.ts`), and each component's styles sit
next to it (`Sidebar.tsx` → `Sidebar.css`). All CSS is imported from `src/main.tsx` in a
fixed order, so add a new stylesheet there too.

## Releasing a new version

1. Bump `version` in `package.json` and commit.
2. Tag the commit and push both:

   ```sh
   git tag v0.2.0
   git push origin main v0.2.0
   ```

The [Release workflow](.github/workflows/release.yml) then runs lint and tests, builds
the installer, and publishes it as a GitHub release. It stops if the tag doesn't match
the `package.json` version. Installed copies pick up the new release on their next
launch.

## Roadmap

The long-term goal, described in [docs/PROJECT.md](docs/PROJECT.md), is for RPG
character sheets to feel natural to build and use, growing into a full Dungeon Master
toolkit. Every step of the original
[build order](docs/PROJECT.md#10-suggested-build-order) has shipped.

Next up for character sheets: computed ability modifiers, dice rolling, and a
dedicated sheet layout. The app's "example" tab shows the polished sheet
(Kaelith Vane) that the markdown sheet is growing toward.

## License

[MIT](LICENSE): free to use, modify, and share, as long as the copyright notice is
kept.
