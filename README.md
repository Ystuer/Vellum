# TTRPG Vault

A self-built, Obsidian-inspired note-taking app for tabletop RPG campaigns. Your notes
are plain markdown files in a normal folder — the app is just a comfortable, fast way
to read and edit them. No cloud, no accounts, no lock-in: the vault can be zipped,
synced, or opened in any other editor at any time.

The long-term goal (see [docs/PROJECT.md](docs/PROJECT.md)): make **RPG character
sheets** feel natural to build and use, then grow into a full **Dungeon Master toolkit**
— world-building, session notes, and a linked campaign wiki.

## What it does today

**Real files.** A small local server (bound to `127.0.0.1` only) reads and writes the
`vault/` folder next to the project. The folder is created on first run and stays out
of git — your notes are yours.

**Notes.** Create (`+` button or Ctrl+N, use `folder/name` to organize), rename, and
delete notes from the sidebar. Folders appear and disappear with their notes, and
renaming a note updates every `[[wikilink]]` pointing at it across the vault.

**Editing.** Notes open in tabs, each with a split view: raw markdown on the left,
rendered preview on the right. Autosave kicks in as you type (Ctrl+S to force), writes
are atomic, and if a file changed on disk behind your back the app offers
reload-or-overwrite instead of clobbering it.

**Finding things.** Ctrl+P opens the quick switcher; the sidebar tree shows the whole
vault with per-folder colors.

**Learning it.** The book icon in the sidebar opens a built-in guide covering the app
and markdown syntax (tables, task lists, code blocks, and more) — the guide itself is
rendered by the same markdown pipeline it documents.

**Design reference.** The Kaelith Vane character sheet (mock data) stays available as
an example tab — it is the north-star for what character sheets should become. One
click on that tab (or in an empty vault) adds an editable markdown version of the
sheet to your vault, handy for picking apart real syntax.

## Not real yet

The tag pane and backlinks panel are still design mockups. Clickable wikilinks, the
backlink index, per-folder color configuration, images, and the character-sheet data
layer are the next steps in the [build order](docs/PROJECT.md#10-suggested-build-order).

## Running it

```sh
npm install
npm run dev      # file server (127.0.0.1:5175) + Vite dev server
```

Open the printed local URL. Other scripts:

```sh
npm run build    # typecheck + production build
npm run lint     # oxlint
npm test         # server tests (path security, atomic writes, link rewriting)
```

## How it's put together

| Part | Where | Notes |
| --- | --- | --- |
| File server | `server/` | Hono, localhost-only, explicit API allowlist, every path checked by `resolveVaultPath()` |
| Shared types | `shared/` | Domain types used by both sides |
| UI | `src/` | React + Vite, CodeMirror 6 editor, react-markdown preview |
| Design tokens | `src/styles/tokens.css` | All colors live here; components never use raw values |
| Vision & rules | `docs/PROJECT.md` | Requirements, security guidelines, build order |

Dark theme is the default, with a paired light theme (toggle in the tab bar; follows
your OS preference on first launch).
