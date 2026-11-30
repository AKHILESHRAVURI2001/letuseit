# letuseit — rules for anyone working on this repo

These rules apply to every contributor: people, Claude, Codex, Copilot, Cursor or any other agent.
Read this whole file before changing anything.

A public collection of small everyday web tools, hosted on GitHub Pages.
It is an end-user product: treat every change as production.
The root `index.html` is the home page. Every tool lives in its own folder with its own `index.html`.

## Layout

```
index.html          home page: sidebar (Library, Categories, Links), search, tool cards with
                    pin, Pinned/Recent views, links section. Never hand-edit lists here.
registry.js         the ONLY place tools are listed.
links/links.js      the ONLY place external website links are listed.
shared/site.js      theme, Home button, sidebar, dialogs, service worker registration. Never copy it into a tool.
shared/base.css     palette tokens + base layout, fields, buttons, tables. Every tool links it.
shared/logo.svg     the logo and favicon. Use it, don't redraw it.
shared/icon-*.png   app icons (180 apple-touch, 192/512 manifest); og.png is the link preview (1200x630).
sw.js               service worker (caching). See "Caching".
404.html            shown for missing pages and offline misses.
_template/          copy this folder to start a new tool.
<tool-name>/        one folder per tool, entry file is index.html. May hold more files
                    (style.css, app.js, calc.js, data.js, assets/, extra pages). See "Tool files".
docs/               AGENTS.md (these rules), LLM-PROJECT-RULES.md (one file to hand to any
                    chat LLM to generate a tool), CONTRIBUTING, SECURITY, CODE_OF_CONDUCT.
                    Every project .md file goes here.
.github/            issue + pull request templates, the Check workflow and its script
                    (scripts/check.mjs). Run `node .github/scripts/check.mjs` before committing.
sitemap.xml         one <url> per page. Add every new tool.
tests/              Playwright smoke test (every page, phone + desktop). package.json and
                    playwright.config.js at the root exist only for it.
robots.txt, site.webmanifest, LICENSE (MIT), .gitignore   standard repo/site files.
.editorconfig       spacing, line endings, charset. Your editor must respect it.
.gitattributes      keeps LF line endings in the repo.
.nojekyll           keeps GitHub Pages from hiding folders that start with "_".
```

Reserved folders (not tools): `shared/`, `links/`, `_template/`, `docs/`, `tests/`, `.github/`.
At the root, `AGENTS.md` and `CLAUDE.md` only point to this file, and `README.md` stays for GitHub.

## Adding a new tool (always do all five)

1. Copy `_template/` to a new folder. Name it in lowercase-kebab-case (`json-formatter`, not `JSONFormatter`).
2. Build the tool in that folder. `index.html` is the entry page; split into more files when it grows (see "Tool files").
3. Keep the shared script line inside `<head>`, without `defer`:
   ```html
   <script src="../shared/site.js"></script>
   <link rel="stylesheet" href="../shared/base.css">
   ```
   If the page is nested deeper, add one `../` per extra level.
4. Add an entry to `window.LETUSEIT_TOOLS` in `registry.js`:
   ```js
   { name: "JSON Formatter", path: "json-formatter/", category: "Dev", description: "Paste JSON, get it formatted and validated.", tags: ["json", "format"] },
   ```
   Optional `icon` picks the card icon instead of the category's: finance, dev, text, images, time,
   converters, calculator, design, security, learning, other.
5. Add `<url><loc>https://akhileshravuri2001.github.io/letuseit/json-formatter/</loc></url>` to `sitemap.xml`.

**Tools with several features** (e.g. several calculators) get the shared collapsible sidebar: wrap each feature in
`<section id="short-id" data-lui-section="Label">`. `shared/site.js` builds the sidebar (drawer on mobile), shows one
section at a time and keeps it in the URL hash. Don't build your own tabs. One feature = no sidebar.
Group features by category with `data-lui-group="Calculators"` on each section: the sidebar lists them under
collapsible headings (order = first appearance, collapsed state remembered), and 6+ sections get a search box.
Use groups once a tool has 4+ features; keep group names short and in Title Case.

## Tool files

- **Small tool:** everything in `index.html` (inline `<style>` and `<script>`), up to roughly 400 lines.
- **Bigger tool:** split it inside the tool folder:
  ```
  <tool>/index.html   markup + required <head> lines
  <tool>/style.css    styles, palette tokens at the top
  <tool>/app.js       UI wiring (inputs, rendering, events)
  <tool>/calc.js      pure logic, no DOM
  <tool>/data.js      fixed data (rates, tables)
  <tool>/assets/      images/icons for this tool only
  ```
  Load scripts in `<head>` with `defer`, after `../shared/site.js`, in dependency order. Share code through one
  namespace object (`window.EMI = window.EMI || {}`). ES modules are allowed but only work over http.
- **Several pages:** allowed inside the tool folder (`<tool>/compare.html`). Each page follows the same `<head>`
  rules. For several features on one page, use the sidebar instead.
- Never put a tool's files outside its folder.

## Tools built with React or another framework

Allowed when the tool truly needs it. GitHub Pages serves only static files, so **commit the built output**
and keep the source next to it:
```
<tool>/index.html   built entry page (committed)
<tool>/assets/      built js/css (committed)
<tool>/_source/     the project: package.json, vite.config.js, index.html, src/  (no node_modules)
```
- Vite config: `base: "./"`, `build: { outDir: "..", emptyOutDir: false, assetsDir: "assets" }`. Delete the
  old `<tool>/assets/` before each build.
- `_source/index.html` carries the normal `<head>` lines (`../shared/site.js` without defer, `../shared/base.css`)
  as plain tags so they survive the build, and loads the app with `<script type="module" src="./src/main.jsx">`
  (relative, not `/src/...`). Check the built `index.html` still has the shared lines.
- **The Home / back button is required**, whatever the app looks like. It comes from `site.js`; never hide or
  cover `#lui-bar` and never build a second one. Theme: read `window.letuseitTheme`, style with the palette tokens.
- Hash routing only (`HashRouter`). Pages has no rewrites for client-side routes.
- The registry, sitemap, commit and UI rules are the same as for any tool.

## Generating a tool with a chat LLM

[LLM-PROJECT-RULES.md](LLM-PROJECT-RULES.md) is a self-contained copy of these rules written for an LLM that cannot
see the repo: paste it with the tool idea and it returns all files, the registry line, the sitemap line and the
commit message. **Whenever you change a rule here, update that file in the same commit.**

## Categories and tags

- Every tool has exactly one `category` (Title Case). The home page groups cards under it and shows a chip per category.
- Reuse an existing category before adding a new one. Check `registry.js` first. Keep categories broad (Finance, Dev, Text, Images, Time, Converters…).
- `tags` are 2–4 short lowercase words, used for filter chips and search. Don't repeat the category as a tag.
- Links use `group` the same way, and may have `tags` too.

## External links

All links live in `links/links.js` (`window.LETUSEIT_LINKS`), grouped by `group`:
```js
{ group: "Dev", name: "GitHub", url: "https://github.com", note: "Repos and PRs", tags: ["code"] },
```
`links/` holds data only: never list it in `registry.js` and never put tool code in it.
The owner maintains this list. Only add, change or remove links when asked.

## UI rules (every page)

- **Light mode is the default and is required.** Every page must look right in light mode first.
- **One theme toggle:** the light/dark button lives only in the `site.js` Home bar. A tool never adds its own theme
  button; if a ported app has one, remove it and follow `letuseitTheme.get()` / `.onChange()` instead.
- **Dialogs:** never use the browser's `alert()`, `confirm()` or `prompt()`. Use the shared, themed ones from
  `site.js`; they return Promises: `await letuseit.alert(msg)`, `await letuseit.confirm(msg, { ok: 'Delete', danger: true })`
  (true/false), `await letuseit.prompt(msg, defaultValue)` (string, or null on Cancel). Options: `title`, `ok`, `cancel`,
  `danger`, `placeholder`.
- **Dark mode is optional, user-chosen.** It turns on only when the visitor clicks the toggle (saved across all tools by `shared/site.js`). Style it with `:root[data-theme="dark"] { ... }`. **Never** use `@media (prefers-color-scheme: dark)`: the site must not follow the system setting.
- **Border radius: 6px maximum.** Never more, anywhere (cards, buttons, inputs, badges, modals). No pill shapes, no `999px`. Use `--radius: 6px` and `--radius-sm: 4px`.
- **Colours: use the palette.** No new random colours. No gradients.

  | Token | Light | Dark | Use |
  |---|---|---|---|
  | `--bg` | `#f4f4f1` | `#0f1113` | page background |
  | `--surface` | `#ffffff` | `#171a1d` | cards, panels, inputs |
  | `--surface-2` | `#fafaf8` | `#1b1f22` | hover, table headers |
  | `--text` | `#17191c` | `#e6e8ea` | main text |
  | `--muted` | `#5c636b` | `#a0a8b0` | secondary text |
  | `--faint` | `#8a9098` | `#6f7780` | hints, counts |
  | `--border` | `#dcdcd6` | `#2a2f34` | borders, dividers |
  | `--border-strong` | `#c4c4bc` | `#3a4148` | hover borders |
  | `--accent` | `#0d7a6b` | `#3cc4ac` | links, focus, primary action |
  | `--accent-weak` | `#e3f1ee` | `#14302b` | accent backgrounds |

  Status colours (only for meaning, e.g. profit/loss): green `#16692a` / `#7fd495`, red `#a32020` / `#ff9a9a`.
- **Colours only through CSS variables.** Write every colour once, as a variable: the light value in `:root { ... }`
  and the dark value in `:root[data-theme="dark"] { ... }`. Rules use `var(--name)` only, never a raw `#hex` or
  `rgba()`, so switching the theme changes everything and no part stays dark in light mode (or the reverse).
  Ported apps keep their own variable names; just move each hard-coded colour into a variable with both values.
  Only exception: print or export output (always printed on white) may use fixed colours.
- **Responsive, always.** Works from 320px to desktop. No horizontal page scroll. 16px side padding on mobile. Buttons at least 36px tall (filter chips may be 28–32px).
- **Don't waste space.** Compact header (no big hero), content starts near the top, the tool's main action is visible without scrolling. Tight but readable spacing: 8–10px grid gaps, 12–16px card padding. Use the screen width: the home page goes up to `max-width: 1680px`, tool pages up to `1280px`, both with `clamp(16px, 2.5vw, 32px)` side padding; no narrow centred column with empty sides on wide screens (long text blocks may cap at ~75ch).
- **Footer.** The home page has a full-width footer pinned to the bottom of the viewport: name + one-line purpose, links (Suggest a tool, Report a problem, Source, License), and a base row with the privacy line and year.
- **Leave room for the Home bar.** It is folded into one small menu button that opens Home and the theme toggle,
  floating at bottom-left on every screen size; `.wrap` in `base.css` already keeps 88px bottom padding. Never hide it:
  it is the way back to all tools. Visitors can drag it anywhere: by its grip on screens 900px and wider, by the menu
  button itself on phones. The spot is saved in localStorage `letuseit-bar-pos` (wide) and `letuseit-bar-pos-m`
  (phones); double-click the grip to reset. Keep content clear of the default bottom-left spot.
- **Write for end users, never for developers.** No visible text like "Add items in registry.js", "TODO", "Lorem ipsum" or file names. An empty section is hidden, not explained.
- **No AI slop.** No emoji decoration, no purple/rainbow gradients, no glassmorphism, no glowing shadows, no "Unleash / Supercharge / Seamless / Magic" copy, no fake stats or testimonials. Short, direct copy written like a person.
- **States.** Show helpful empty-result, loading and error states. Validate input and say what's wrong in plain words.
- **Accessible basics.** Real `<button>`/`<a>`/`<label>` elements, visible focus outlines, `alt` on images, readable contrast.

## Caching

- `sw.js` is network-first for same-origin files: online users always get the newest version, offline users get the last copy.
- You do **not** need `?v=` query strings or version bumps when editing tools.
- Bump `CACHE` in `sw.js` (now `letuseit-v3`; next `letuseit-v4`) only when you change `sw.js` itself or rename/remove a file in its `PRECACHE` list.
- Tools get caching automatically through `shared/site.js`. Don't register another service worker.

## Hosting and paths

The same files must work in three places: GitHub Pages (`https://akhileshravuri2001.github.io/letuseit/`, a
sub-path), a custom domain (root `/`), and opened straight from disk (`file:///.../letuseit/index.html`).
- Use relative paths only. `shared/site.js` works out the site root from its own `src`, so the Home button,
  favicon and service worker are always right.
- From disk, folder links (`tool/`) would open a file listing; `site.js` rewrites them to `tool/index.html` on click.
- `404.html` is served for missing paths at any depth, so it can't use relative links. It finds the root by
  checking for `registry.js` in each parent folder. Keep it self-contained (inline styles, no `site.js`).
- Absolute URLs (`og:url`, `og:image`, sitemap) use the live GitHub Pages address.

## Tests

`node .github/scripts/check.mjs` checks the repo rules. `npm test` (Playwright, see `tests/`) opens the home page,
every tool and the 404 page at 360px and 1280px and fails on console errors or horizontal scroll. Both run in CI.

## Code rules

- Static only: HTML, CSS, vanilla JS. No build step, no framework unless the tool truly needs one.
- External scripts only from a CDN with a pinned version (e.g. `cdnjs.cloudflare.com/.../lib/1.2.3/...`).
- Relative paths everywhere (`../shared/site.js`, `style.css`). Never start a path with `/`: the site is served from `/letuseit/`.
- Everything runs in the browser. No secrets or API keys; the repo is public. Don't send user input to third parties.
- Each tool is self-contained: deleting its folder and its `registry.js` entry must not break anything else.
- Formatting follows `.editorconfig`: 2-space indent, LF line endings, UTF-8, final newline, no trailing spaces.

## Commits (no changelog file; the commit is the record)

One change = one commit. Don't mix unrelated changes. The message says what type, where, which feature and what changed.

```
<type>(<scope>): <short summary, under 72 chars>

Path: <file or folder changed>
Feature: <which feature or area>
Change: <what changed and why, in plain words>
```

- `<scope>` is the tool folder name, or `home`, `links`, `shared`, `sw`, `template`, `docs`, `repo`.
- If more than one path changed, list them all after `Path:`, comma separated.

Example:
```
fix(growwcalculationcharges): DP charge counted twice on same-day sells

Path: growwcalculationcharges/index.html
Feature: Sell tab, charges breakdown
Change: DP charge was added once per order; now added once per scrip per day, as Groww bills it.
```

Types:

| Type | When |
|---|---|
| `feat` | new tool or new capability |
| `fix` | bug fix |
| `style` | look and layout only (colours, spacing, radius), no behaviour change |
| `refactor` | code restructure, same behaviour |
| `perf` | faster or lighter |
| `content` | text, copy, links list |
| `docs` | README, AGENTS.md, comments |
| `chore` | config, tooling, cleanup |
| `remove` | tool or feature deleted |
