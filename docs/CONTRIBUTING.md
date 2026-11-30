# Contributing

Thanks for helping. This repo is a set of small static web tools, live on GitHub Pages.

## Before you start

- Read [AGENTS.md](AGENTS.md). It has every rule: layout, UI, colours, theme, caching and commit format. It applies to people and AI agents alike.
- For a new tool or a big change, open an issue first so we can agree on it.

## Run it locally

No install, no build. Serve the repo root with any static server and open it:

```sh
python -m http.server 8000
# then open http://localhost:8000/
```

Opening `index.html` directly from disk also works, but caching (service worker) only runs over http.

## Check before you push

```sh
node .github/scripts/check.mjs
```

The same check runs on every push and pull request. It fails if:
- a tool in `registry.js` has no folder, no `index.html`, no `category`, or is missing from `sitemap.xml`
- a page doesn't load `shared/site.js`
- any `border-radius` is above 6px
- any page uses `prefers-color-scheme` (dark mode is user-chosen only)
- visible text mentions developer files like `registry.js`

## Pull requests

- One change per pull request, using the commit format in [AGENTS.md](AGENTS.md#commits-no-changelog-file-the-commit-is-the-record).
- Test at 320px wide and on desktop, in light and dark mode.
- Fill in the pull request template.
