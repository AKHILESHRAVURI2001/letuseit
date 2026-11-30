# letuseit

Small everyday web tools, plus the sites I use regularly. Static HTML, hosted on GitHub Pages.

- **Home page:** `index.html` (reads its lists from `registry.js`)
- **New tool:** copy `_template/` to a new folder, build it (one `index.html`, or split into `style.css` / `app.js` / more pages), add it to `registry.js` with a `category` and `tags`, and to `sitemap.xml`
- **New tool with ChatGPT / any LLM:** paste [docs/LLM-PROJECT-RULES.md](docs/LLM-PROJECT-RULES.md) plus your idea; it returns every file ready to drop in
- **Links:** edit `links/links.js`
- **Shared files:** every tool has `<script src="../shared/site.js"></script>` (theme, Home button, sidebar, caching) and `<link rel="stylesheet" href="../shared/base.css">` (palette, layout) in `<head>`
- **React / Vite tools:** allowed; commit the built files to the tool folder, keep the source in `<tool>/_source/` (see AGENTS.md)
- **Theme:** light by default; dark only when the visitor turns it on

Full rules (for people and AI agents), including the commit message format, are in [docs/AGENTS.md](docs/AGENTS.md).

Check before committing: `node .github/scripts/check.mjs`, then `npm install && npm test` for the browser smoke test.

## Hosting

GitHub → Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
Site URL: `https://akhileshravuri2001.github.io/letuseit/`

Every path is relative, so the site also works on a custom domain and when opened straight from disk.
