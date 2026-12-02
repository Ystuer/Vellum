# Project: Vellum — a local-first knowledge vault

**Vellum** is a self-built, Obsidian-inspired note-taking app running as a local web app, with markdown files as the source of truth. Its richest features grow from **tabletop RPG** campaign management — that's the flagship direction and the first concrete goal (making **RPG character sheets** feel natural, then **Dungeon Master world-building tools**) — but the core is a general linked-notes vault. The same wikilinks, templates, tables, and graph serve worldbuilding, research, study and exam prep, or any personal wiki equally well; TTRPG is the main inspiration, not the only use.

---

## 1. Vision & Guiding Principles

- **Own your own tool** — built for personal use, no feature bloat, no dependency on third-party apps
- **Plain markdown files** remain the source of truth; the vault is a normal folder that can be zipped, moved, and read by any other editor
- **Local-first** — a small Node.js server bridges the browser to the filesystem; no cloud, no accounts
- **North star feature:** an RPG character sheet should feel natural to create and use. If that works, the foundation is solid
- **Second phase:** Dungeon Master tooling (world-building, relationships, session notes)

---

## 2. Tech Stack

| Layer | Choice | Purpose |
|---|---|---|
| Frontend | Vite + React + TypeScript | Core app, fast dev experience |
| Editor | CodeMirror 6 | Markdown editing, keybindings, extensions |
| Markdown pipeline | unified / remark | Parsing, wikilinks, custom blocks |
| Backend | Node.js (Express or Hono) | Thin file server: read/write vault files |
| Graph view | D3.js | Visual knowledge graph (phase 2) |
| Rich tables | TanStack Table | Interactive data/list tables |

---

## 3. Core Features (Phase 1 — foundation)

### 3.1 Vault & Files
- Read a folder ("vault") of `.md` files, display file tree sidebar
- Create, rename, delete notes; handle renames gracefully (update links)
- Save changes to disk via the local server

### 3.2 Editor
- Split-pane: raw markdown left, rendered preview right
- Standard markdown support: headings, lists, blockquotes, code blocks, links, images, checkboxes, basic tables

### 3.3 Wikilinks
- `[[note name]]` syntax, clickable navigation between notes
- Backlinks panel ("what links here")

### 3.4 Sidebar Colors
- Per-folder colors (everything inside inherits), optionally per-note via frontmatter or per-tag
- Visual treatment: left accent stripe + subtle background tint (structure without rainbow)
- Stored in a JSON config file alongside the vault — never touches the notes themselves

### 3.5 Images
- Stored in an `attachments/` folder **inside the vault** (portable, self-contained)
- Drag & drop → copies to attachments, inserts `![[...]]` link
- Timestamp-based filenames (e.g. `20260512-143022.png`) to avoid collisions
- Inline rendering in the preview pane

### 3.6 Tables (data/list style)
- Native markdown tables render nicely by default
- **Enhanced tables** stored as a fenced code block (e.g. ` ```table `) with headers + rows
  - Editable cells, add/remove rows and columns, rename headers
  - Sorting per column (A→Z, numeric, date)
  - Column type system: text, number, date, checkbox
  - Degrades gracefully in other editors (raw data stays readable)
- Nice-to-have: filtering/search within a table, row color coding

### 3.7 Search
- Full-text search across the vault

---

## 4. North Star: Character Sheets (Phase 1 validation)

A character file should combine, without friction:
- **Property panel** — frontmatter rendered as an editable card (stats, HP, AC, level)
- **Interactive checkboxes** — spell slots, ability uses, conditions; toggle and persist
- **Wikilinks** — character ↔ faction, hometown, companions
- **Portrait image** at the top of the note
- **Inventory as an enhanced table**
- **Per-character sidebar color**
- **Template system** — "New Character" pre-fills the full structure

> Design test: if building a character sheet feels natural, the core is right.

---

## 5. Phase 2: Dungeon Master Tools

- **World-building** — locations, factions, NPCs, lore as linked notes
- **Graph view** — becomes the primary navigation tool at scale (50 NPCs, 20 locations, 10 factions)
- **Session notes** — what happened, loose ends, follow-ups
- **Encounter planning** — monster stats, initiative, treasure tables (leans on enhanced tables)
- **Hidden content / secrets** — e.g. a `secret:` frontmatter flag or block-level marker; toggle between "DM view" and "player view"
- **Templates** for NPCs, locations, sessions

End state: a personal TTRPG wiki.

---

## 6. Conditions & Requirements (not yet discussed, but necessary)

### Data integrity
- **Atomic saves** — write to a temp file, then rename; never corrupt a note on crash
- **Conflict awareness** — if the file changed on disk (edited in another program), detect it before overwriting
- **Autosave** with debounce, plus a manual save shortcut

### Link consistency
- Renaming or moving a note must update all wikilinks pointing to it
- Deleting a note should warn if other notes link to it
- Broken links should be visually flagged

### Performance
- Must stay snappy with 1,000+ notes: index links/tags incrementally, don't re-parse the whole vault on every keystroke
- Lazy-load the file tree and search index

### Backup & safety
- Simple built-in backup: periodic zip of the vault, or at minimum clear guidance that the vault is a plain folder (works with git, cloud folder sync, etc.)
- Optional: local version history per note (keep last N versions)

### Platform basics
- Windows-first (dev environment), paths handled cross-platform anyway
- Keyboard shortcuts for the essentials: new note, save, search, toggle preview
- The local server must only bind to `localhost` (no accidental network exposure)

### Markdown compatibility
- Decide and document the dialect: GitHub-Flavored Markdown + wikilinks + custom fenced blocks
- Custom blocks (tables, secrets) must never break rendering in standard editors

---

## 7. Visual & Design Guidelines

**Dark theme is the default.** A complementary light theme is required, built as a paired palette — not an inversion of the dark one.

### 7.1 Design token architecture (build this first)
- All colors defined as **CSS custom properties** (`--bg-base`, `--bg-surface`, `--text-primary`, `--accent`, ...). Components never reference raw hex values
- Theme switching = swapping one token set. This keeps both themes complementary by construction: same token names, paired values
- A small set of **constant tokens** for elements that look identical in both themes (e.g. syntax highlighting in code blocks, user-assigned sidebar colors)
- Respect `prefers-color-scheme` on first launch; manual toggle persists the user's choice

### 7.2 Dark theme (default)
- **No pure black.** Base background is a very dark gray with a subtle blue tint (e.g. `#0e1116` – `#14181f` range) — feels calmer on screens and lets shadows/elevation still read
- **No pure white text.** Off-white (e.g. `#e6e9ef`) for primary text to avoid glare and halation; a dimmer gray for secondary text — while keeping ≥ 4.5:1 contrast for body text (WCAG AA)
- **Desaturated accents.** Saturated colors vibrate on dark backgrounds; use lighter, softer tones of the accent color (roughly 20 points less saturation than the light-mode counterpart)
- **Elevation via lightness, not shadows.** Panels that sit "higher" (modals, popovers, the property panel) use a slightly lighter surface than the base. Three surface levels are enough: base → panel → overlay
- One accent color used sparingly (links, active states, primary buttons). The user's sidebar colors provide the personality; the chrome stays quiet

### 7.3 Light theme (complementary)
- Not stark white — a soft off-white base (e.g. `#fafaf8`) with slightly darker panel surfaces
- Same accent hue as dark mode, but in its fuller, more saturated form
- Depth via subtle shadows instead of surface lightness
- Every token has a one-to-one dark counterpart; if a new color is added to one theme, it must be added to both

### 7.4 Sidebar colors in both themes
- User-assigned folder/note colors need **two variants per color**: a muted version for dark mode, a fuller version for light mode
- Offer a curated palette of ~10–12 preset colors (each with dark/light pairs) rather than a free color picker — keeps the sidebar cohesive and guarantees contrast. A custom picker can be an advanced option later
- Accent stripes and background tints at low opacity (~10–15%) so colors organize rather than shout

### 7.5 Typography & spacing
- **Reading font:** a clean sans-serif (e.g. Inter or system UI stack) for notes; optional serif toggle later for long-form reading
- **Monospace** (e.g. JetBrains Mono) for the raw markdown editor and code blocks
- Comfortable reading measure: cap note content at ~65–75 characters per line, generous line height (~1.6)
- Consistent spacing scale (4 px base grid); whitespace does the visual work — dark UIs get heavy fast without it
- Headings differentiated by size and weight, not color

### 7.6 Motion & feedback
- Minimal, fast transitions (~150 ms) for panel toggles and theme switching; no decorative animation
- Visible focus indicators on every interactive element (keyboard navigation is a first-class citizen, especially with a command palette)
- Avoid large moving areas of pure contrast on dark backgrounds (OLED motion blur)

### 7.7 Character sheet / TTRPG surfaces
- The property panel and enhanced tables follow the same surface tokens — no special colors
- Stat blocks may use the note's assigned color as a subtle header tint, tying the sheet to its sidebar identity
- Dice roller and interactive checkboxes use the accent color for affordance

### 7.8 Professional quality bar (avoiding the "school project" look)

The difference between amateur and professional UIs is rarely one big thing — it's discipline in the details. These rules are binding:

**Consistency is the foundation**
- One spacing scale, one border radius value, one shadow style, one transition duration — defined once as tokens, reused everywhere. Mixed radii and ad-hoc margins are the fastest way to look homemade
- Every icon from a single set (e.g. Lucide), at a consistent size and stroke weight. Never mix icon libraries or use emoji as UI icons
- An action keeps the same name through its whole flow: a "Save" button confirms with "Saved", not "Success!"

**Restraint over decoration**
- No gradients, glows, or decorative borders "to make it look nice." If an element doesn't communicate something, remove it
- Color has a job: the accent means interactive, user colors mean organization, semantic colors (red/green/amber) mean status. Nothing is colored for taste alone
- Spend boldness in one place — the sidebar color identity is this app's signature. Everything around it stays quiet, neutral, and disciplined

**Typography discipline**
- Maximum two typefaces (reading + mono). Hierarchy through a fixed type scale (e.g. 13/14/16/20/24 px) and weight — never through color or italics scattered around
- Real typographic detail: proper line height, letter-spacing slightly tightened on large headings, tabular numerals in tables and stat blocks

**States are designed, not defaulted**
- Every interactive element has intentional hover, focus, active, and disabled states — no browser-default blue outlines or unstyled buttons anywhere
- **Empty states are designed**: a new vault, a note with no backlinks, an empty search result each get a short, helpful message and a clear next action — never a blank panel
- Loading and error states exist and are written in plain language: say what happened and what to do, no apologies, no vagueness

**Density and alignment**
- Generous but consistent padding; panels aligned to the same grid. Misalignment by a few pixels reads as sloppy faster than any missing feature
- Comfortable information density — closer to Linear or Obsidian than to a stretched-out landing page. Professional tools respect screen space

**Microcopy**
- Sentence case everywhere ("New note", not "New Note" or "NEW NOTE")
- Labels name what the user controls, in their vocabulary: "Attachments folder", not "asset directory path"
- No filler words, no exclamation marks in the chrome

**The mirror test**
- Before shipping a screen, remove one element. If nothing is lost, it didn't belong
- Compare each screen against a reference-quality tool (Linear, Obsidian, Notion). If it wouldn't sit comfortably next to them, identify the one detail that gives it away and fix that first

---

## 8. Elevating the Project (things you may have forgotten)

**Quick switcher (Ctrl+P style)** — jump to any note by typing part of its name. In practice this is used more than the file tree. Small effort, huge daily payoff.

**Daily notes / session log shortcut** — one keystroke creates "today's note" from a template. For DM use this maps perfectly to session notes.

**Tag system with a tag pane** — you touched on tags for colors, but a browsable tag index (`#npc`, `#location`, `#quest`) is what makes a growing vault navigable before the graph view exists.

**Frontmatter as first-class data** — treat YAML frontmatter as the app's structured-data layer from day one (colors, character stats, secret flags, template metadata all live there). Retrofitting this later is painful; designing it in early makes every future feature cheaper.

**Dice roller** — for the TTRPG direction: inline `2d6+3` syntax that renders as a clickable roll button. Tiny feature, disproportionate delight, and a natural showcase of custom markdown extensions.

**Read-only "player view" export** — render a note (or set of notes) to a clean static HTML page with secrets stripped. Lets a DM share world lore with players without exposing the vault.

**Command palette architecture** — build actions (new note, insert table, apply template) as commands from the start. It gives you a command palette UI almost for free and keeps features decoupled.

**PWA / mobile check-in later** — since it's a web app already, a responsive read-mostly mobile view (checking a character sheet at the table!) is a realistic phase-3 goal. You have PWA experience from the schematic viewer, so this is familiar territory.

---

## 9. Security & Code Quality

Local-first doesn't mean security-free: the app renders user-editable files as HTML and has a server with filesystem access. Both are real attack surfaces, and clean code is what keeps a solo hobby project maintainable over years.

### 9.1 Security guidelines

**Server surface**
- The Node server binds to `127.0.0.1` only — never `0.0.0.0`. It must be unreachable from the network
- **Path traversal protection is non-negotiable**: every file path from the client is resolved and verified to be inside the vault before any read/write. A request for `../../.ssh/id_rsa` must be rejected, not just discouraged. Centralize this in a single `resolveVaultPath()` helper — never join paths ad hoc
- The API is a small, explicit allowlist of operations (read note, write note, list files, save attachment). No generic "run this path/command" endpoints
- If browsers can reach the port, other local processes and websites can too — add a simple origin check (only accept requests from the app's own origin) to block cross-site requests from a malicious webpage to `localhost`

**Rendering surface (XSS)**
- Markdown → HTML output is **always sanitized** (e.g. `rehype-sanitize` / DOMPurify). A note is untrusted input the moment it can contain raw HTML — vaults get shared, templates get downloaded
- No `dangerouslySetInnerHTML` outside the one sanitized markdown renderer
- Custom blocks (enhanced tables, dice roller, secrets) are parsed as data and rendered through React components — never by string-concatenating HTML
- Frontmatter is parsed with a safe YAML loader (no custom type instantiation) and treated as data only — nothing in a note is ever executed

**Files & dependencies**
- Attachment uploads validated by type and written only inside `attachments/` with generated (timestamp) filenames — never a client-supplied path
- Keep the dependency tree small and boring; run `npm audit` occasionally. Every dependency is code you're trusting with your filesystem
- No secrets in the vault or config files; the app needs no credentials at all — keep it that way

### 9.2 Code quality & legibility

**TypeScript discipline**
- `strict: true` from day one, no `any` escape hatches. Core domain types (`Note`, `VaultFile`, `WikiLink`, `TableBlock`) defined once in a shared types module used by both client and server
- Parse, don't validate scattered: raw input (file contents, API bodies) is converted into typed structures at the boundary (e.g. with `zod`), and everything past that boundary trusts the types

**Structure**
- Clear separation of layers: `server/` (file access only), `core/` (parsing, link index, table serialization — pure functions, no I/O), `ui/` (React components). The `core/` layer being pure is what makes it testable and reusable
- Small modules with one job; if a file needs a scroll bar *and* a table of contents, split it
- Features as vertical slices (e.g. `features/tables/` contains its parser, component, and types together) rather than giant shared folders

**Readability rules**
- Names say what things are in domain language: `resolveWikiLink`, not `processData`. Boolean names read as questions (`isDirty`, `hasBacklinks`)
- Comments explain *why*, not *what* — the non-obvious decision, the edge case, the format quirk. Code that needs a comment to explain what it does should usually be rewritten instead
- Effort proportional to the problem: no speculative abstractions, no config options nobody asked for. Build the simple version; refactor when the second use case actually arrives
- Prettier + ESLint with default-ish rules, enforced from the first commit — formatting debates are outsourced to the tools

**Testing where it pays**
- Unit tests focus on `core/`: the wikilink parser, link index updates on rename, table block serialization round-trips (markdown → data → markdown must be lossless), and path resolution security (traversal attempts must fail — test this explicitly)
- UI gets light testing; the pure core is where bugs corrupt data, so that's where the tests live

**Git hygiene**
- Small, focused commits with messages that say why
- `.gitignore` covers the vault and any local config from the start — notes are personal data and never belong in the repo (lesson already learned once with committed secrets: enable push protection / secret scanning on the repo)

---

## 10. Suggested Build Order

0. Design tokens: define the dark + light palettes as CSS variables before any UI work

1. Vault reading + file tree + editor with preview
2. Wikilinks + backlinks
3. Sidebar colors + tags
4. Images (drag & drop into `attachments/`)
5. Enhanced tables
6. Frontmatter property panel + interactive checkboxes
7. Templates → **build the first character sheet** ✅ milestone
8. Search + quick switcher
9. Graph view
10. DM features: secrets/player view, session notes, encounter tools
11. **Distribution:** package as a standalone, auto-updating desktop app (see §11) ✅

---

## 11. Distribution & Auto-Update

**Shipped** as described below (Windows first; `electron/main.ts`, release workflow in `.github/workflows/`). Before it, the app was a developer checkout run with `npm run dev` (needs Node, a terminal, two processes, a browser tab). To share it so other people can **download, install, and run it** — and so shipping new features is a background update, not a "everyone `git pull` again" — wrap it as a standalone desktop app.

**Approach: Electron + electron-builder + electron-updater, publishing to GitHub Releases.** Electron is the natural fit because the backend is already Node — the Hono server, file layer, and all the path/origin security guards are reused as-is, running on localhost *inside* the app instead of in a terminal. No rewrite.

What it delivers:
- A real installer (`.exe` / `.dmg`); the user double-clicks — no Node, no terminal, no browser tab. Opens in its own window.
- **Auto-update as a solved problem:** `electron-updater` checks the Releases feed on launch, downloads new versions in the background, installs on next restart. Publish a release → every installed copy updates itself. This is the "easily updateable" requirement.
- Native file dialogs, so users could pick a real vault folder anywhere on disk (the open-any-folder model), not just a fixed root.

Changes required (each small, none a rewrite):
- The Node server serves the built `dist/` (it currently answers only `/api/*`; in dev, Vite serves the UI).
- The vault moves from `vaults/` next to the project to the **OS user-data dir** (`app.getPath('userData')`, e.g. `%APPDATA%\Vellum`). App and data then live apart, so **an update replaces the app and never touches notes.**
- A small Electron main process boots the server and opens the window; `HOST`/allowed-origin stay localhost, which is exactly what Electron wants.

Honest caveats:
- **Size** — Electron bundles Chromium (~100–200 MB download).
- **Code signing** — unsigned apps trigger Windows SmartScreen and macOS Gatekeeper. Fine for a few friends ("run anyway"); wider distribution wants signing certs (~$100–400/yr Windows, $99/yr Apple), and **macOS auto-update requires signing**. A logistics cost, not a code problem.

Lighter alternative: **Tauri** produces ~5–10 MB apps and also has an updater, but its backend is Rust — it can't host the Node server in-process, so the backend would ship as a compiled sidecar binary (Node SEA or `bun build --compile`). Slimmer, but a fiddlier packaging step. Electron wins on simplicity here because Node is already inside.
