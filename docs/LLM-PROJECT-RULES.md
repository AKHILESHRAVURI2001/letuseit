# letuseit — rules for generating a new tool with any LLM

> **How to use this file (for the owner)**
> Open any LLM chat (ChatGPT, Claude, Gemini, Copilot…), attach or paste this whole file, then write:
>
> ```
> Follow LLM-PROJECT-RULES.md exactly. Tool idea: <describe the tool in your own words>
> ```
>
> The answer will contain every file to create, the `registry.js` line, the `sitemap.xml` line and the
> commit message. Put the files in the repo, run `node .github/scripts/check.mjs`, open the page, commit.

---

## 0. You are building a tool for "letuseit"

letuseit is a public collection of small everyday web tools, hosted free on GitHub Pages at
`https://akhileshravuri2001.github.io/letuseit/`. Real people use it on phones and desktops.
Treat the tool as a finished, production-ready product, not a demo.

You cannot see the repo, so this file tells you everything you need. Follow every rule. When a rule here
conflicts with your habits, this file wins.

**Before you write code:** if the idea is unclear or missing something that changes the design (inputs,
outputs, formulas, rates), ask at most 3 short questions first. Otherwise build it straight away and list
the assumptions you made at the end.

## 1. What your answer must contain (in this order)

1. **Folder name**: lowercase-kebab-case, short, describes the tool (`json-formatter`, `emi-calculator`).
   Never `shared`, `links`, `_template`, `docs`, `.github`.
2. **Every file, complete**, each in its own code block headed by its path, e.g. `emi-calculator/index.html`.
   No "…rest unchanged", no placeholders, no TODOs. Files must work as pasted.
3. **Registry entry** (one line for `registry.js`):
   ```js
   { name: "EMI Calculator", path: "emi-calculator/", category: "Finance", description: "Monthly EMI, total interest and a payment schedule for any loan.", tags: ["loan", "emi", "interest"] },
   ```
   - `name`: Title Case, 2–4 words. `description`: one plain sentence, under 90 characters.
   - `category`: one broad Title Case word. Reuse one of: Finance, Dev, Text, Images, Time, Converters, Health, Study. Only invent a new one if none fit.
   - `tags`: 2–4 short lowercase words, not repeating the category.
4. **Sitemap line** for `sitemap.xml`:
   ```xml
   <url><loc>https://akhileshravuri2001.github.io/letuseit/emi-calculator/</loc></url>
   ```
5. **Commit message** in this exact format:
   ```
   feat(emi-calculator): add EMI calculator

   Path: emi-calculator/, registry.js, sitemap.xml
   Feature: EMI calculator (monthly EMI, interest, schedule)
   Change: New tool. <one or two plain sentences on what it does>
   ```
6. **Assumptions** (only if you made any): short bullet list.

## 2. File structure

A tool lives in its own folder. The entry page is always `index.html`. Pick the structure by size:

**Small tool: one file.** Everything in `index.html` (inline `<style>` and `<script>`). Fine up to roughly 400 lines.

**Bigger tool: split it.** Use separate files when the code gets long or has clear parts:
```
emi-calculator/
  index.html        markup only + the required <head> lines
  style.css         all styles (palette tokens at the top)
  app.js            UI wiring: reading inputs, rendering results, events
  calc.js           pure logic (formulas, parsing): no DOM access
  data.js           fixed data (rates, tables, lists), if any
  assets/           images/icons used only by this tool (SVG preferred)
```
- Load them with relative paths, scripts at the end of `<head>` with `defer`, in dependency order:
  ```html
  <link rel="stylesheet" href="style.css">
  <script src="data.js" defer></script>
  <script src="calc.js" defer></script>
  <script src="app.js" defer></script>
  ```
- Share code between files with one namespace object, e.g. `window.EMI = window.EMI || {};`, not with a pile of globals.
- `type="module"` (ES modules with `import`) is allowed, but then the page only works over http (GitHub Pages or `python -m http.server`), not by double-clicking the file. Prefer classic `defer` scripts.

**Several pages: also allowed.** A tool may have more pages inside its folder (e.g. `emi-calculator/compare.html`).
Every page follows the same `<head>` rules and links back to `index.html` of the tool. Use this only when the
pages are truly separate; for several features on one page, use the sidebar (section 5).

**Built with React (or Vue, Svelte, Vite...): allowed, as long as the built files are what gets served.**
GitHub Pages only serves static files, so build first and commit the output. Keep the source inside the tool folder:
```
emi-calculator/
  index.html        BUILT entry page (generated, committed)
  assets/           BUILT js/css (generated, committed)
  _source/          the React project: package.json, vite.config.js, index.html, src/
```
- `_source/vite.config.js`:
  ```js
  export default { base: "./", build: { outDir: "..", emptyOutDir: false, assetsDir: "assets" } };
  ```
  `base: "./"` makes every asset path relative, which is required (the site lives under `/letuseit/`).
- `_source/index.html` keeps the required `<head>` lines from section 3 exactly, as plain tags (not `type="module"`),
  so the build copies them into the built `index.html` unchanged. Load the app with a relative path:
  `<script type="module" src="./src/main.jsx"></script>` (not `/src/main.jsx`). Check the built file: it **must** still contain
  `<script src="../shared/site.js"></script>` and `<link rel="stylesheet" href="../shared/base.css">`.
- That script line is what puts the **Home / back button** on the page. The app's own UI may look different, but
  it must never hide, cover or replace that button (`#lui-bar`), and it must not add its own favicon, theme
  system or service worker. Read the theme with `window.letuseitTheme` and style with the palette variables.
- Routing: no server rewrites exist, so use hash routing (`HashRouter`, `#/page`) or no router.
- Before each build, delete the old `assets/` folder so stale files don't pile up. Never commit `node_modules/`.
- Give the full source files and the build command (`cd emi-calculator/_source && npm install && npm run build`).

All files of a tool stay inside its folder. Never edit files outside it, except the one `registry.js` line
and the one `sitemap.xml` line.

## 3. Required `<head>` (copy exactly, change only title and description)

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>EMI Calculator · letuseit</title>
  <meta name="description" content="Monthly EMI, total interest and a payment schedule for any loan.">
  <script src="../shared/site.js"></script>
  <link rel="stylesheet" href="../shared/base.css">
  <!-- then the tool's own <style> or <link rel="stylesheet" href="style.css">, then its scripts -->
</head>
```
- `../shared/site.js` must be in `<head>`, **without** `defer` or `async`. It already gives the page: the Home
  button, the light/dark toggle, the site icon, offline caching, the feature sidebar and themed dialogs. Do not
  build any of these yourself. Do not add a favicon, a theme toggle, a "back" link or a service worker.
- The Home button is a small menu button floating at bottom-left on every screen size (visitors can drag it);
  `.wrap` already keeps 88px bottom padding for it. Keep content clear of that spot.
- **Dialogs:** never use the browser's `alert()`, `confirm()` or `prompt()`. Use the shared ones, which return
  Promises: `await letuseit.alert(msg)`, `await letuseit.confirm(msg, { ok: 'Delete', danger: true })` (true/false),
  `await letuseit.prompt(msg, defaultValue)` (string, or null on Cancel). Options: `title`, `ok`, `cancel`,
  `danger`, `placeholder`.
- `../shared/base.css` gives the palette (light + dark), page layout and ready-made classes: `.wrap` `.panel` `.grid`
  `.split` `.field` `.btn` `.btn.primary` `.stats` `.stat.main/.good/.bad` `.table-box` `.note` `.err` `.row`.
  Use them; your own CSS only adds what is specific to the tool.
- A page one folder deeper (e.g. `tool/sub/page.html`) uses `../../shared/site.js` and `../../shared/base.css`.

## 4. Look and feel

### Colours: `base.css` already defines these. Use only these variables (shown for reference; don't paste it)

```css
:root {
  --bg: #f4f4f1;
  --surface: #ffffff;
  --surface-2: #fafaf8;
  --text: #17191c;
  --muted: #5c636b;
  --faint: #8a9098;
  --border: #dcdcd6;
  --border-strong: #c4c4bc;
  --accent: #0d7a6b;
  --accent-weak: #e3f1ee;
  --good: #16692a;
  --bad: #a32020;
  --radius: 6px;
  --radius-sm: 4px;
  color-scheme: light;
}
:root[data-theme="dark"] {
  --bg: #0f1113;
  --surface: #171a1d;
  --surface-2: #1b1f22;
  --text: #e6e8ea;
  --muted: #a0a8b0;
  --faint: #6f7780;
  --border: #2a2f34;
  --border-strong: #3a4148;
  --accent: #3cc4ac;
  --accent-weak: #14302b;
  --good: #7fd495;
  --bad: #ff9a9a;
  color-scheme: dark;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.wrap { max-width: 1280px; margin: 0 auto; padding: 20px clamp(16px, 2.5vw, 32px) 88px; }
```

| Variable | Use |
|---|---|
| `--bg` | page background |
| `--surface` / `--surface-2` | cards, panels, inputs / hover, table headers |
| `--text` / `--muted` / `--faint` | main text / secondary text / hints and counts |
| `--border` / `--border-strong` | borders / hover borders |
| `--accent` / `--accent-weak` | primary button, links, focus, selected / accent backgrounds |
| `--good` / `--bad` | only for meaning: profit/loss, valid/invalid |

- **No other colours.** No hex values outside this block. No gradients.
- **Colours only through CSS variables.** If you need a colour the palette lacks, define it once as a variable: the
  light value in `:root { ... }` and the dark value in `:root[data-theme="dark"] { ... }`. Rules use `var(--name)`
  only, never a raw `#hex` or `rgba()`. Only exception: print or export output (always on white).
- **Light mode is the default and must look right first.**
- **Dark mode is only via `:root[data-theme="dark"]`** (the toggle sets it). **Never** use
  `@media (prefers-color-scheme: dark)`.

### Shape and spacing
- **`border-radius` max 6px everywhere** (`var(--radius)` or `var(--radius-sm)`). No pills, no circles, no `50%`, no `999px`.
- Compact: no hero banner. Page starts with an `<h1>` (22px) and one short line of `--muted` text, then the tool.
- The main action (inputs + result) must be visible without scrolling on a laptop.
- Gaps 8–10px between cards, 12–16px padding inside them. Use the width: on wide screens put inputs and
  results side by side (CSS grid), stack them on narrow screens. No narrow centred column with empty sides.
- Put the page in `<main class="wrap">`: `base.css` gives it the width, side padding and the room the Home button needs.
- Borders, not shadows. At most a subtle `0 1px 2px rgba(0,0,0,.04)`.

### Responsive
- Must work from **320px** wide to desktop. No horizontal page scroll (wide tables go in a box with `overflow-x: auto`).
- Inputs and buttons at least 36px tall, 16px font on inputs for phones (prevents iOS zoom).
- Use `inputmode="decimal"` / `"numeric"` on number fields.

### Words
- Write for the person using the tool, never for a developer. No file names, "TODO", "Lorem ipsum", "Add data in…".
- Short, plain, specific labels: "Loan amount (₹)", not "Enter the principal amount value here".
- **No AI slop:** no emoji, no "Unleash / Supercharge / Seamless / Effortless / Magic / Powerful", no fake stats,
  no testimonials, no marketing paragraphs, no purple/rainbow gradients, no glassmorphism, no glowing shadows.

### States and behaviour
- Results update live as the user types (no "Calculate" button unless the work is heavy).
- Validate input and say what's wrong next to the field in plain words ("Enter a rate between 0 and 50").
- Empty state: show what to do, e.g. sensible example values pre-filled or a one-line hint.
- Numbers: `toLocaleString("en-IN")` for money/quantities; fixed decimals for money.
- Useful extras when they fit: copy result button, reset button, remember last inputs in `localStorage`
  (key `letuseit-<folder-name>`, wrapped in `try/catch`).

### Accessibility
- Real `<label for>` on every input, real `<button type="button">`, real `<a href>`.
- Visible focus: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`.
- `alt` on images, `aria-live="polite"` on the result area, contrast readable in both themes.

## 5. Several features in one tool: use the sidebar

If the tool has 2+ separate features (e.g. "EMI", "Prepayment", "Compare loans"), don't build tabs.
Wrap each feature in a section, and `shared/site.js` builds a collapsible sidebar (drawer on phones),
shows one section at a time and puts it in the URL hash:

```html
<div class="wrap">
  <h1>Loan Tools</h1>
  <p class="lead">EMI, prepayment savings and loan comparison.</p>

  <section id="emi" data-lui-section="EMI" data-lui-group="Calculators"> ... </section>
  <section id="prepay" data-lui-section="Prepayment" data-lui-group="Calculators"> ... </section>
  <section id="compare" data-lui-section="Compare loans" data-lui-group="Calculators"> ... </section>
  <section id="rules" data-lui-section="How it's calculated" data-lui-group="Reference"> ... </section>
</div>
```
- `data-lui-section`: the label shown in the sidebar (short, 1–3 words). `id`: short, lowercase, becomes `#emi`.
- `data-lui-group`: optional category heading. Use it when there are 4+ features. Short Title Case
  (Calculators, Converters, Reference). Groups appear in first-appearance order and can be collapsed.
- 6+ sections automatically get a search box in the sidebar.
- When a section becomes visible, the page receives `document.addEventListener("lui:section", e => e.detail.id)`.
  Use it only if a section needs to redraw (e.g. a chart).
- One feature = no `data-lui-section` at all.

## 6. Code rules

- **Prefer static:** HTML, CSS, vanilla JavaScript, no build step. Use React/Vue/TypeScript only when the tool truly
  needs it, and then follow "Built with React" in section 2 (commit the build, keep the source in `_source/`).
- A library only if it saves real work (charts, PDF, QR codes). Load it from `cdnjs.cloudflare.com` or
  `cdn.jsdelivr.net` with an **exact pinned version** (e.g. `.../chart.js/4.4.1/chart.umd.min.js`). Never `@latest`.
- **Relative paths only** (`style.css`, `../shared/site.js`). Never start a path with `/`: the site lives under
  `/letuseit/` on GitHub Pages, at the domain root on a custom domain, and in a disk folder when opened as a file.
  Only relative paths work in all three.
- **Everything runs in the browser.** No servers, no API keys, no tracking, no analytics. Never send what the
  user types to any third party. If live data is essential (e.g. exchange rates), use a free keyless HTTPS
  API, show where the data comes from, and handle it being offline.
- No `innerHTML` with user input (use `textContent`), no `eval`, no inline `onclick=""` attributes.
- Wrap all `localStorage` use in `try/catch`.
- Modern, readable JS: `const`/`let`, small named functions, early returns. Logic (formulas) separate from DOM code.
- Formatting: 2-space indent, LF line endings, UTF-8, final newline, no trailing spaces.
- The tool is self-contained: deleting its folder must not break anything else.

## 7. Self-check before you answer

Go through this list and fix anything that fails before replying:

- [ ] Folder name is lowercase-kebab-case and not reserved.
- [ ] Every page has `lang="en"`, the viewport meta, a `<title>… · letuseit</title>`, a description, and `../shared/site.js` in `<head>` without `defer`.
- [ ] No hand-made Home button, theme toggle, favicon or service worker, and nothing hides the shared Home button.
- [ ] No `alert()`, `confirm()` or `prompt()`; dialogs use `letuseit.alert/confirm/prompt`.
- [ ] Every colour is a `var(--name)` with light and dark values.
- [ ] The palette block is used; no other hex colours; no gradients.
- [ ] No `prefers-color-scheme` anywhere; dark mode works through `[data-theme="dark"]`.
- [ ] No `border-radius` above 6px (no `50%`, no `999px`).
- [ ] Works at 320px wide, no horizontal scroll; side-by-side layout on wide screens.
- [ ] `../shared/base.css` is linked right after `site.js`; the page sits in `<main class="wrap">`.
- [ ] Built with React/Vite? `base: "./"`, source in `_source/`, built `index.html` still has the `site.js` line (Home button).
- [ ] Every input has a label; focus is visible; result area has `aria-live`.
- [ ] Input errors are shown in plain words; empty state is helpful.
- [ ] No developer text, emoji, filler or marketing copy on the page.
- [ ] Relative paths only; CDN libraries pinned; no user data sent anywhere.
- [ ] Multiple features use `data-lui-section` (+ `data-lui-group` when 4+), not custom tabs.
- [ ] Answer includes: folder, all files complete, registry line, sitemap line, commit message.
