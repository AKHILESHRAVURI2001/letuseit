// letuseit — repo rule check. Run: node .github/scripts/check.mjs
// Enforces the machine-checkable rules from docs/AGENTS.md. No dependencies.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import vm from "node:vm";

const ROOT = new URL("../../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);
const read = (p) => readFileSync(join(ROOT, p), "utf8");

// ---- Load registry and links the way the browser does ----
function load(file, key) {
  const ctx = { window: {} };
  try { vm.runInNewContext(read(file), ctx, { filename: file }); }
  catch (e) { fail(file, `does not run: ${e.message}`); return []; }
  const list = ctx.window[key];
  if (!Array.isArray(list)) { fail(file, `must set window.${key} to an array`); return []; }
  return list;
}
const tools = load("registry.js", "LETUSEIT_TOOLS");
const links = load("links/links.js", "LETUSEIT_LINKS");

// ---- Tools ----
const RESERVED = new Set(["shared", "links", "_template", "docs", "tests", ".github", "node_modules", "test-results", "playwright-report"]);
const sitemap = existsSync(join(ROOT, "sitemap.xml")) ? read("sitemap.xml") : "";
const seen = new Set();
for (const t of tools) {
  const id = t.name || JSON.stringify(t);
  for (const k of ["name", "path", "category", "description"]) {
    if (!t[k] || typeof t[k] !== "string") fail("registry.js", `"${id}" is missing "${k}"`);
  }
  if (!t.path) continue;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\/$/.test(t.path) && !/^[a-z0-9]+\/$/.test(t.path)) fail("registry.js", `"${id}" path "${t.path}" must be a lowercase folder name ending in "/"`);
  if (seen.has(t.path)) fail("registry.js", `"${t.path}" is listed twice`);
  seen.add(t.path);
  if (RESERVED.has(t.path.replace(/\/$/, ""))) fail("registry.js", `"${t.path}" is a reserved folder, not a tool`);
  if (!existsSync(join(ROOT, t.path, "index.html"))) fail("registry.js", `"${t.path}index.html" does not exist`);
  if (!Array.isArray(t.tags) || t.tags.length === 0) fail("registry.js", `"${id}" needs 1–4 tags`);
  else if (t.tags.some((x) => x !== String(x).toLowerCase())) fail("registry.js", `"${id}" tags must be lowercase`);
  if (!sitemap.includes(`/letuseit/${t.path}<`)) fail("sitemap.xml", `missing <url> for ${t.path}`);
}

// Folders that look like tools but aren't registered
for (const name of readdirSync(ROOT)) {
  if (name.startsWith(".") || RESERVED.has(name)) continue;
  if (statSync(join(ROOT, name)).isDirectory() && existsSync(join(ROOT, name, "index.html")) && !seen.has(name + "/")) {
    fail(name + "/", "has an index.html but is not listed in registry.js");
  }
}

// ---- Links ----
for (const l of links) {
  if (!l.name || !l.url || !l.group) fail("links/links.js", `link ${JSON.stringify(l)} needs name, url and group`);
  else if (!/^https:\/\//.test(l.url)) fail("links/links.js", `"${l.name}" url must start with https://`);
}

// ---- Every HTML/CSS/JS file ----
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === ".git" || name === "node_modules" || name === "test-results" || name === "playwright-report") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(html|css|js)$/.test(name)) out.push(p);
  }
  return out;
}
for (const abs of walk(ROOT)) {
  const file = relative(ROOT, abs).replace(/\\/g, "/");
  if (file.startsWith(".github/") || file.startsWith("tests/") || file === "playwright.config.js") continue;
  const src = readFileSync(abs, "utf8");

  for (const m of src.matchAll(/border-radius\s*:\s*([^;}"']+)/g)) {
    for (const v of m[1].matchAll(/(\d+(?:\.\d+)?)(px|rem|em|%)/g)) {
      const px = v[2] === "px" ? +v[1] : v[2] === "%" ? Infinity : +v[1] * 16;
      if (px > 6) fail(file, `border-radius ${v[0]} is above the 6px maximum`);
    }
  }
  for (const m of src.matchAll(/--radius[\w-]*\s*:\s*(\d+)px/g)) {
    if (+m[1] > 6) fail(file, `${m[0]} is above the 6px maximum`);
  }
  if (/@media[^{]*prefers-color-scheme/.test(src)) fail(file, "uses prefers-color-scheme; dark mode must be user-chosen ([data-theme=\"dark\"])");

  if (file.endsWith(".html")) {
    if (!/<html[^>]*\blang=/.test(src)) fail(file, "<html> needs a lang attribute");
    if (!/<meta[^>]+name="viewport"/.test(src)) fail(file, "missing viewport meta tag");
    if (!/<title>[^<]+<\/title>/.test(src)) fail(file, "missing <title>");
    if (file !== "404.html" && !/<script src="(\.\.\/)*shared\/site\.js"/.test(src)) fail(file, "must load shared/site.js in <head>");
    if (/<script src="(\.\.\/)*shared\/site\.js"[^>]*\b(defer|async)\b/.test(src)) fail(file, "shared/site.js must load without defer/async");
    const visible = src.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<!--[\s\S]*?-->/g, "");
    if (/\b(registry\.js|links\.js|TODO|lorem ipsum)\b/i.test(visible)) fail(file, "visible text mentions developer files or placeholders");
    if (/\s(src|href)="\/(?!\/)/.test(src)) fail(file, 'uses a root-absolute path ("/..."); use relative paths');
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n` + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log(`✓ ${tools.length} tool(s), ${links.length} link(s), all rules pass.`);
