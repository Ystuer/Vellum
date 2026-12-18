# Vellum

A local-first app for linked markdown notes. Every note is a plain `.md` file in a normal folder, so a vault can be zipped, synced or opened in any other editor. No cloud or account needed, no lock-in.

Its richest features come from running tabletop RPG campaigns (character sheets, session notes, secrets for the game master), but it works just as well for worldbuilding, research or a personal wiki.

Built with React + TypeScript, a small Node server (Hono) and Electron. Version 0.1, Windows only.

## Features

- **Plain files**: notes are `.md` files on disk; saving is automatic, and Vellum asks before overwriting a file that changed outside the app
- **Multiple vaults**: separate campaigns or projects side by side, each in its own folder
- **Linking**: `[[wikilinks]]`, a backlinks panel, and links that follow a note when it is renamed or moved
- **Finding**: quick switcher, full-text search, `#tags`, a graph view of the whole vault, and a quick web search that opens in your browser
- **Rich notes**: editable properties from frontmatter, clickable checkboxes, sortable editable tables, image drag & drop
- **Templates**: ten built-in templates (character sheet, NPC, session log, quest, …) plus your own
- **Game master tools**: secret blocks, a player view that hides them, and a shortcut to today's session note
- **Import & export**: a hand-picked set of notes as a PDF or a zip of `.md` files
- **AI assistant (optional, off by default)**: summarize a note, rewrite a selection or ask about it with Claude, using your own Anthropic API key; only the note you ask about is sent
- **Auto-update**: the desktop app installs new releases the next time it starts

The built-in guide (the book icon in the app) explains every feature, shortcut and bit of markdown syntax.

## Install

Download `Vellum Setup <version>.exe` from the [latest release](https://github.com/Ystuer/ttrpg-vault/releases/latest) and run it. Builds aren't code-signed yet, so Windows SmartScreen warns on first install: choose **More info → Run anyway**.

Vaults are stored in `%APPDATA%\Vellum\vaults\`. Updating or uninstalling the app never touches them.

## Development setup

Requires Node 23.6+ (the server runs TypeScript directly, without a build step).

```bash
npm install
npm run dev
```

This starts the API server on `127.0.0.1:5175` and the Vite dev server, which forwards `/api` to it; open the URL Vite prints. In a dev checkout, vaults live in `vaults/` in the project folder (ignored by git).

| Script | What it does |
| --- | --- |
| `npm run dev` | Run the app in the browser with hot reload |
| `npm run build` | Typecheck everything and build the UI (`dist/`) and desktop code (`dist-electron/`) |
| `npm test` | Run the test suite (Vitest) |
| `npm run lint` | Lint with oxlint |
| `npm run app` | Build, then run the desktop app from the checkout |
| `npm run dist` | Build the Windows installer into `release/` without publishing it |

## Architecture

The UI never touches the file system: it asks the local server, which is the only code that reads or writes the vault. The desktop app runs that same server inside Electron.

```mermaid
flowchart TD
    Electron["<b>Desktop shell</b> (electron/)<br/>Starts the server, opens the window,<br/>checks for updates"]
    UI["<b>UI</b> (src/)<br/>React app: editor, preview, sidebar, features"]
    Server["<b>Server</b> (server/)<br/>JSON API on 127.0.0.1, path guard"]
    Shared["<b>Shared</b> (shared/)<br/>Types used by both sides"]
    Vault[("<b>Vault</b><br/>Folder of .md files")]

    Electron -- starts --> Server
    Electron -- loads --> UI
    UI -- HTTP /api --> Server
    Server --> Vault
    UI --> Shared
    Server --> Shared
```

| Folder | Responsibility |
| --- | --- |
| `electron/` | Desktop shell: runs the server in-process on `127.0.0.1:5180`, opens the window, auto-updates |
| `server/` | API routes (`app.ts`), note and folder file operations with the path guard (`vault.ts`), and one module per concern: vault registry, search, backlinks, tags, graph, attachments, config; `ai/` holds the AI assistant (settings, key storage, prompt, Claude client) |
| `shared/` | Types shared by the server and the UI |
| `src/app/` | The app shell: layout, tabs, keyboard shortcuts, sidebar, tab bar, status bar |
| `src/features/` | One folder per feature (notes, search, graph, export, vaults, guide, templates, settings, ai) with its components, logic and styles |
| `src/markdown/` | Markdown extensions: wikilinks, editable tables, frontmatter, checkboxes, secret stripping |
| `src/lib/`, `src/ui/`, `src/styles/` | Shared code: API client, vault state and theme; icons; design tokens and shared CSS |
| `docs/` | [PROJECT.md](docs/PROJECT.md) (vision, requirements, design guidelines) and design mockups |

Tests sit next to the code they cover (`*.test.ts`), and each component's styles next to the component (`Sidebar.tsx` → `Sidebar.css`). All stylesheets are imported from `src/main.tsx` in a fixed order, so a new one goes there too.

## Testing

```bash
npm test
```

- **Server tests** run against a throwaway vault in a temp folder: note and folder operations, the path guard, link rewriting on rename, search, backlinks, tags, the link graph, attachments, config and the vault registry. The AI tests cover settings, key storage, the prompt and the streaming route against a fake Claude, so they run offline and cost nothing.
- **UI tests** cover the pure logic: markdown parsing (wikilinks, tables, frontmatter, secret stripping), import/export file naming and the reader for streamed AI answers.

The release workflow runs lint and tests before it builds the installer.

## Design decisions

- **Notes stay plain markdown.** Everything Vellum adds (wikilinks, ` ```table `, ` ```secret `, frontmatter) is readable in any editor; app settings go in a `.vellum.json` per vault, never into notes.
- **One path guard.** Every path from the client goes through `resolveVaultPath()` in `server/vault.ts`, which rejects anything that would escape the vault.
- **Local only.** The server listens on `127.0.0.1`, and requests need a localhost origin plus the app's own header, so other websites can't call the API.
- **No silent data loss.** Saves are atomic (write to a temp file, then rename), and a save is refused if the file changed on disk since it was opened.
- **AI is opt-in and stays on the server.** The assistant is off until the user turns it on and adds their own API key, which is encrypted with Electron's `safeStorage` (Windows DPAPI), kept outside every vault and never sent to the UI. Only the server talks to Anthropic, and only when the user asks; the note is sent inside tags the model is told to treat as material, not instructions, and player view strips secrets first.
- **Secrets are hidden, not encrypted.** Player view is for sharing a screen; in another editor, secret blocks are plain text.

## Releasing

1. Bump `version` in `package.json` and commit.
2. Tag the commit and push both: `git tag v0.2.0 && git push origin main v0.2.0`

The [release workflow](.github/workflows/release.yml) runs lint and tests, builds the installer and publishes it as a GitHub release; it stops if the tag doesn't match the `package.json` version. Installed copies update on their next launch.

## License

[MIT](LICENSE)
