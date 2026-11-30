/*
 * letuseit — shared script for every page. ONE line, inside <head>, without defer:
 *   <script src="../shared/site.js"></script>
 * (adjust ../ to the folder depth; the home page uses "shared/site.js" with data-home)
 *
 * What it does:
 *   1. Theme: light is the default. Dark only when the user picks it.
 *      The choice is saved and shared by all tools. Applied before paint (no flash)
 *      by setting <html data-theme="dark">. Pages style dark mode with
 *      :root[data-theme="dark"] { ... }  — never with prefers-color-scheme.
 *   2. Adds a bar with a "Home" button and a theme toggle, floating bottom-left on every
 *      screen size and draggable anywhere (by the grip on wide screens, by the menu
 *      button itself on phones). It is folded into one small menu button that opens
 *      Home and the theme toggle.
 *      The home page gets only the theme API; its header has its own toggle.
 *   3. Remembers the last tools opened (localStorage "letuseit-recent") for the
 *      home page's Recent list.
 *   4. Registers the service worker (sw.js) for caching and offline use.
 *
 * API: window.letuseitTheme.get() / .set("light"|"dark") / .toggle()
 *      window.letuseit.alert / .confirm / .prompt  (themed dialogs, see the end of this file)
 */
(function () {
  var KEY = "letuseit-theme";
  var doc = document.documentElement;
  var script = document.currentScript;
  var isHome = !!(script && script.hasAttribute("data-home"));
  var root = script ? new URL("../", script.src) : null;
  var listeners = [];

  function read() {
    try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch (e) { return "light"; }
  }
  function apply(theme) {
    if (theme === "dark") doc.setAttribute("data-theme", "dark");
    else doc.removeAttribute("data-theme");
    doc.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0f1113" : "#f4f4f1");
    listeners.forEach(function (fn) { fn(theme); });
  }
  function set(theme) {
    theme = theme === "dark" ? "dark" : "light";
    try { localStorage.setItem(KEY, theme); } catch (e) {}
    apply(theme);
  }

  window.letuseitTheme = {
    get: read,
    set: set,
    toggle: function () { set(read() === "dark" ? "light" : "dark"); },
    onChange: function (fn) { listeners.push(fn); }
  };

  apply(read());

  // Site icon for tools that don't set their own.
  if (root && !document.querySelector('link[rel~="icon"]')) {
    var icon = document.createElement("link");
    icon.rel = "icon";
    icon.type = "image/svg+xml";
    icon.href = new URL("shared/logo.svg", root).href;
    document.head.appendChild(icon);
  }
  // Opened from disk (file://): folder links like "tool/" would show a file listing,
  // so point them at the folder's index.html. On a web host this does nothing.
  if (location.protocol === "file:") {
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      var u = new URL(a.href, location.href);
      if (u.protocol === "file:" && /\/$/.test(u.pathname)) { u.pathname += "index.html"; a.href = u.href; }
    }, true);
  }
  // Remember this tool for the home page's "Recent" list (folder names, newest first).
  if (root && !isHome) {
    var rel = location.pathname.slice(root.pathname.length).split("/")[0];
    if (rel && !/^(shared|links|_template|docs|tests|404\.html)$/.test(rel)) {
      try {
        var rk = "letuseit-recent", list = JSON.parse(localStorage.getItem(rk) || "[]");
        if (!Array.isArray(list)) list = [];
        list = [rel + "/"].concat(list.filter(function (x) { return x !== rel + "/"; })).slice(0, 8);
        localStorage.setItem(rk, JSON.stringify(list));
      } catch (e) {}
    }
  }

  // Keep other open tabs in sync.
  window.addEventListener("storage", function (e) { if (e.key === KEY) apply(read()); });

  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  window.letuseitTheme.icon = function (theme) { return theme === "dark" ? ICON_SUN : ICON_MOON; };

  function mount() {
    if (isHome || !root || document.getElementById("lui-bar")) return;

    var style = document.createElement("style");
    style.textContent =
      "#lui-bar{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:2147483000;" +
      "display:flex;gap:6px;font:500 14px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      "#lui-bar a,#lui-bar button{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;margin:0;" +
      "border-radius:6px;font:inherit;text-decoration:none;cursor:pointer;" +
      "background:#ffffff;color:#17191c;border:1px solid #c4c4bc;box-shadow:0 1px 3px rgba(0,0,0,.08),0 4px 12px rgba(0,0,0,.06);" +
      "transition:border-color .12s ease,color .12s ease}" +
      "#lui-bar a{padding:0 12px 0 9px}#lui-bar button{width:36px;padding:0}" +
      "#lui-bar a:hover,#lui-bar button:hover{border-color:#0d7a6b;color:#0d7a6b}" +
      "#lui-bar a:focus-visible,#lui-bar button:focus-visible{outline:2px solid #0d7a6b;outline-offset:2px}" +
      "#lui-bar svg{width:16px;height:16px}" +
      "[data-theme=dark] #lui-bar a,[data-theme=dark] #lui-bar button{background:#171a1d;color:#e6e8ea;border-color:#3a4148;box-shadow:0 2px 10px rgba(0,0,0,.5)}" +
      "[data-theme=dark] #lui-bar a:hover,[data-theme=dark] #lui-bar button:hover{border-color:#3cc4ac;color:#3cc4ac}" +
      "[data-theme=dark] #lui-bar a:focus-visible,[data-theme=dark] #lui-bar button:focus-visible{outline-color:#3cc4ac}" +
      "#lui-bar{user-select:none;-webkit-user-select:none;touch-action:none}" +
      "#lui-bar .lui-grip{display:inline-flex;align-items:center;justify-content:center;width:18px;height:36px;color:#8a9098;cursor:grab;border-radius:4px}" +
      "#lui-bar .lui-grip:hover{color:#0d7a6b;background:rgba(13,122,107,.08)}" +
      "#lui-bar .lui-grip svg{width:12px;height:16px}" +
      "#lui-bar.lui-dragging,#lui-bar.lui-dragging *{cursor:grabbing}" +
      "[data-theme=dark] #lui-bar .lui-grip{color:#6f7780}" +
      "[data-theme=dark] #lui-bar .lui-grip:hover{color:#3cc4ac;background:rgba(60,196,172,.1)}" +
      "#lui-bar:not(.lui-open)>a,#lui-bar:not(.lui-open)>.lui-theme{display:none}" +
      "#lui-bar.lui-rev>a,#lui-bar.lui-rev>.lui-theme{order:-1}" +
      "#lui-bar.lui-open .lui-menu{border-color:#0d7a6b;color:#0d7a6b}" +
      "[data-theme=dark] #lui-bar.lui-open .lui-menu{border-color:#3cc4ac;color:#3cc4ac}" +
      "@media (max-width:899px){#lui-bar .lui-grip{display:none}}" +
      "@media print{#lui-bar{display:none}}";
    document.head.appendChild(style);

    var bar = document.createElement("div");
    bar.id = "lui-bar";

    var a = document.createElement("a");
    a.href = root.href;
    a.title = "All tools";
    a.setAttribute("aria-label", "Back to all tools");
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>Home';

    var b = document.createElement("button");
    b.type = "button";
    b.className = "lui-theme";
    function sync(theme) {
      b.innerHTML = window.letuseitTheme.icon(theme);
      var label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
      b.title = label;
      b.setAttribute("aria-label", label);
    }
    sync(read());
    window.letuseitTheme.onChange(sync);
    b.addEventListener("click", window.letuseitTheme.toggle);

    var grip = document.createElement("span");
    grip.className = "lui-grip";
    grip.title = "Drag to move. Double-click to put it back.";
    grip.setAttribute("aria-hidden", "true");
    grip.innerHTML = '<svg viewBox="0 0 12 16" fill="currentColor"><circle cx="3" cy="3" r="1.4"/><circle cx="9" cy="3" r="1.4"/><circle cx="3" cy="8" r="1.4"/><circle cx="9" cy="8" r="1.4"/><circle cx="3" cy="13" r="1.4"/><circle cx="9" cy="13" r="1.4"/></svg>';
    a.draggable = false;

    // All screens: the bar is folded into one small menu button; a click opens Home and the
    // theme toggle beside it, another click (or Esc, or a click elsewhere) folds it again.
    var ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>';
    var ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>';
    var menu = document.createElement("button");
    menu.type = "button";
    menu.className = "lui-menu";
    // The menu button never moves: Home and the theme toggle open to its right, or to its
    // left (lui-rev) when the bar sits near the right edge.
    function setMenu(open) {
      var before = menu.getBoundingClientRect();
      bar.classList.toggle("lui-open", open);
      bar.classList.remove("lui-rev");
      menu.innerHTML = open ? ICON_CLOSE : ICON_MENU;
      menu.title = open ? "Close menu" : "Menu: Home and theme";
      menu.setAttribute("aria-label", menu.title);
      menu.setAttribute("aria-expanded", String(open));
      if (!before.width) return;
      if (open && bar.getBoundingClientRect().right > window.innerWidth - 4) bar.classList.add("lui-rev");
      var dx = before.left - menu.getBoundingClientRect().left;
      if (Math.abs(dx) > 0.5) bar.style.left = Math.round(bar.getBoundingClientRect().left + dx) + "px";
    }
    menu.addEventListener("click", function () { setMenu(!bar.classList.contains("lui-open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && bar.classList.contains("lui-open")) { setMenu(false); menu.focus(); }
    });
    document.addEventListener("click", function (e) {
      // composedPath: the clicked icon may already be swapped out of the DOM
      if (bar.classList.contains("lui-open") && e.composedPath().indexOf(bar) < 0) setMenu(false);
    });

    bar.appendChild(grip);
    bar.appendChild(menu);
    bar.appendChild(a);
    bar.appendChild(b);

    buildSidebar();

    // Floating bottom-left on every screen size.
    var wide = window.matchMedia("(min-width: 900px)");
    function placeBar() { document.body.appendChild(bar); }
    // The bar can be dragged anywhere. Its spot is saved (as a share of the free space, so it
    // stays on screen after a resize) in localStorage: "letuseit-bar-pos" for wide screens,
    // "letuseit-bar-pos-m" for phones, so moving it on one does not move it on the other.
    var POS_WIDE = "letuseit-bar-pos";
    function posKey() { return wide.matches ? POS_WIDE : POS_WIDE + "-m"; }
    function clamp(v, lo, hi) { return Math.min(Math.max(v, lo), Math.max(lo, hi)); }
    function applyPos() {
      var p = null;
      try { p = JSON.parse(localStorage.getItem(posKey())); } catch (e) {}
      if (!p || typeof p.x !== "number" || typeof p.y !== "number") {
        bar.style.left = bar.style.top = bar.style.bottom = "";
        return;
      }
      bar.style.left = Math.round(clamp(p.x, 0, 1) * (window.innerWidth - bar.offsetWidth - 8) + 4) + "px";
      bar.style.top = Math.round(clamp(p.y, 0, 1) * (window.innerHeight - bar.offsetHeight - 8) + 4) + "px";
      bar.style.bottom = "auto";
    }
    var drag = null, moved = false;
    bar.addEventListener("dragstart", function (e) { e.preventDefault(); });
    bar.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      var r = bar.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY };
      moved = false;
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      if (!moved && Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) < 6) return;
      moved = true;
      bar.classList.add("lui-dragging");
      e.preventDefault();
      bar.style.left = clamp(e.clientX - drag.dx, 4, window.innerWidth - bar.offsetWidth - 4) + "px";
      bar.style.top = clamp(e.clientY - drag.dy, 4, window.innerHeight - bar.offsetHeight - 4) + "px";
      bar.style.bottom = "auto";
    });
    window.addEventListener("pointerup", function () {
      if (!drag) return;
      drag = null;
      bar.classList.remove("lui-dragging");
      if (!moved) return;
      var r = bar.getBoundingClientRect();
      var pos = {
        x: (r.left - 4) / Math.max(1, window.innerWidth - bar.offsetWidth - 8),
        y: (r.top - 4) / Math.max(1, window.innerHeight - bar.offsetHeight - 8)
      };
      try { localStorage.setItem(posKey(), JSON.stringify(pos)); } catch (e) {}
    });
    // A drag must not also count as a click on Home or the theme button.
    bar.addEventListener("click", function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
    grip.addEventListener("dblclick", function () {
      try { localStorage.removeItem(posKey()); } catch (e) {}
      applyPos();
    });
    window.addEventListener("resize", function () { if (bar.classList.contains("lui-open")) setMenu(false); applyPos(); });

    placeBar();
    setMenu(false);
    applyPos();
    (wide.addEventListener ? wide.addEventListener.bind(wide, "change") : wide.addListener.bind(wide))(function () { placeBar(); applyPos(); });
  }

  /*
   * Sidebar for tools with several features.
   * Mark each feature in the tool page, optionally with a group (category):
   *   <section id="both" data-lui-section="Buy + Sell" data-lui-group="Calculators"> ... </section>
   * With 2+ marked sections the page gets a sidebar listing them. One section shows at a time.
   *   Groups: sections with the same data-lui-group are listed together under a collapsible
   *           heading (order = first appearance). Sections without a group are listed first.
   *   Search: with 6+ sections the sidebar gets a filter box.
   *   Desktop (>= 900px): sidebar on the left, collapsible; the choice is remembered.
   *   Mobile: a sticky strip at the top opens the list as a drawer.
   *   The URL hash (#both) opens a section directly.
   */
  var SIDE_KEY = "letuseit-sidebar";
  function buildSidebar() {
    var sections = [].slice.call(document.querySelectorAll("[data-lui-section]"));
    if (sections.length < 2) return;

    function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
    var used = {};
    var raw = sections.map(function (sec, i) {
      var label = sec.getAttribute("data-lui-section") || "Section " + (i + 1);
      var id = sec.id || slug(label) || "s" + (i + 1);
      while (used[id]) id += "-" + i;
      used[id] = true;
      sec.id = id;
      return { sec: sec, id: id, label: label, group: (sec.getAttribute("data-lui-group") || "").trim() };
    });

    // Group, keeping first-appearance order; ungrouped sections come first.
    var groups = [], gmap = {};
    raw.forEach(function (it) {
      if (!gmap[it.group]) { gmap[it.group] = { name: it.group, items: [] }; groups.push(gmap[it.group]); }
      gmap[it.group].items.push(it);
    });
    groups.sort(function (a, b) { return (a.name ? 1 : 0) - (b.name ? 1 : 0); });
    var items = [];
    groups.forEach(function (g) { g.items.forEach(function (it) { it.g = g; items.push(it); }); });

    var css = document.createElement("style");
    css.textContent =
      ":root{--lui-side-w:240px}" +
      "[data-lui-section]:not(.lui-on){display:none!important}" +
      "#lui-side{position:fixed;top:0;bottom:0;left:0;z-index:2147482990;width:var(--lui-side-w);display:flex;flex-direction:column;" +
      "background:#ffffff;border-right:1px solid #dcdcd6;font:14px/1.35 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#17191c;" +
      "padding-top:env(safe-area-inset-top);transition:transform .18s ease}" +
      "#lui-side .lui-sh{display:flex;align-items:center;justify-content:space-between;gap:8px;height:52px;padding:0 8px 0 16px;border-bottom:1px solid #dcdcd6;flex-shrink:0}" +
      "#lui-side .lui-st{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#5c636b}" +
      "#lui-side .lui-st span{margin-left:6px;font-weight:400;color:#8a9098;letter-spacing:0}" +
      "#lui-side .lui-find{position:relative;padding:8px 8px 0;flex-shrink:0}" +
      "#lui-side .lui-find svg{position:absolute;left:18px;top:50%;margin-top:-3px;width:14px;height:14px;color:#8a9098;pointer-events:none}" +
      "#lui-side .lui-find input{width:100%;height:34px;padding:0 8px 0 30px;font:inherit;font-size:13.5px;color:#17191c;background:#fafaf8;border:1px solid #dcdcd6;border-radius:4px}" +
      "#lui-side .lui-find input:focus{outline:none;border-color:#0d7a6b;box-shadow:0 0 0 3px #e3f1ee}" +
      "#lui-side nav{flex:1;overflow-y:auto;padding:8px}" +
      "#lui-side .lui-none{padding:10px;font-size:13px;color:#8a9098}" +
      "#lui-side .lui-g+.lui-g,#lui-side .lui-i+.lui-g{margin-top:6px}" +
      "#lui-side .lui-gh{display:flex;align-items:center;gap:6px;width:100%;height:32px;margin:0;padding:0 8px 0 6px;text-align:left;" +
      "font:inherit;font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#5c636b;background:none;border:0;border-radius:4px;cursor:pointer}" +
      "#lui-side .lui-gh:hover{background:#fafaf8;color:#17191c}" +
      "#lui-side .lui-gh svg{width:14px;height:14px;flex-shrink:0;transition:transform .15s ease}" +
      "#lui-side .lui-gh[aria-expanded=false] svg{transform:rotate(-90deg)}" +
      "#lui-side .lui-gh .lui-gc{margin-left:auto;font-weight:400;letter-spacing:0;color:#8a9098;font-variant-numeric:tabular-nums}" +
      "#lui-side .lui-gh .lui-dot{width:6px;height:6px;border-radius:3px;background:#0d7a6b;display:none}" +
      "#lui-side .lui-gh[aria-expanded=false].lui-has .lui-dot{display:inline-block}" +
      "#lui-side .lui-gl{padding:2px 0 0 0}#lui-side .lui-gl[hidden]{display:none}" +
      "#lui-side .lui-i{display:flex;align-items:center;gap:10px;width:100%;min-height:38px;margin:0 0 2px;padding:8px 10px;text-align:left;" +
      "font:inherit;color:#5c636b;background:none;border:0;border-left:3px solid transparent;border-radius:4px;cursor:pointer}" +
      "#lui-side .lui-i:hover{background:#fafaf8;color:#17191c}" +
      "#lui-side .lui-i[aria-current=true]{background:#e3f1ee;color:#0d7a6b;border-left-color:#0d7a6b;font-weight:600}" +
      "#lui-side .lui-i .lui-n{flex-shrink:0;width:20px;font-size:12px;color:#8a9098;font-variant-numeric:tabular-nums}" +
      "#lui-side .lui-i[aria-current=true] .lui-n{color:#0d7a6b}" +
      "#lui-side .lui-i[hidden],#lui-side .lui-g[hidden]{display:none}" +
      ".lui-ib{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;margin:0;flex-shrink:0;" +
      "color:#5c636b;background:#ffffff;border:1px solid #dcdcd6;border-radius:6px;cursor:pointer}" +
      ".lui-ib:hover{color:#0d7a6b;border-color:#c4c4bc}.lui-ib svg{width:16px;height:16px}" +
      "#lui-side button:focus-visible,.lui-ib:focus-visible,#lui-strip button:focus-visible{outline:2px solid #0d7a6b;outline-offset:2px}" +
      "#lui-open{position:fixed;top:max(10px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));z-index:2147482990;display:none}" +
      "#lui-strip{display:none}" +
      "#lui-scrim{display:none}" +
      // Desktop
      "@media (min-width:900px){" +
      "html.lui-side-on body{padding-left:var(--lui-side-w)}" +
      "html.lui-side-on #lui-bar{left:calc(var(--lui-side-w) + 12px)}" +
      "html:not(.lui-side-on) #lui-side{transform:translateX(-100%);visibility:hidden}" +
      "html:not(.lui-side-on) #lui-open{display:inline-flex}" +
      "}" +
      // Mobile: drawer
      "@media (max-width:899px){" +
      "#lui-side{width:min(86vw,320px);transform:translateX(-100%);visibility:hidden;box-shadow:none}" +
      "html.lui-drawer #lui-side{transform:none;visibility:visible;box-shadow:0 0 0 100vmax rgba(0,0,0,.35)}" +
      "html.lui-drawer #lui-scrim{display:block;position:fixed;inset:0;z-index:2147482980}" +
      "#lui-strip{display:flex;align-items:center;gap:10px;position:sticky;top:0;z-index:2147482970;height:48px;padding:0 16px;" +
      "background:#ffffff;border-bottom:1px solid #dcdcd6;font:14px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      "#lui-strip button{display:flex;align-items:center;gap:8px;height:36px;padding:0 10px 0 8px;margin:0 0 0 -8px;font:inherit;color:#17191c;" +
      "background:none;border:1px solid transparent;border-radius:6px;cursor:pointer;min-width:0}" +
      "#lui-strip button:hover{border-color:#dcdcd6}" +
      "#lui-strip svg{width:18px;height:18px;flex-shrink:0;color:#5c636b}" +
      "#lui-strip .lui-cur{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "#lui-strip .lui-cur small{font-weight:400;color:#8a9098;margin-right:6px;font-size:12.5px}" +
      "#lui-strip .lui-of{margin-left:auto;color:#8a9098;font-size:12.5px;white-space:nowrap}" +
      "}" +
      // Dark
      "[data-theme=dark] #lui-side,[data-theme=dark] #lui-strip,[data-theme=dark] .lui-ib{background:#171a1d;border-color:#2a2f34;color:#e6e8ea}" +
      "[data-theme=dark] #lui-side .lui-sh{border-color:#2a2f34}" +
      "[data-theme=dark] #lui-side .lui-st,[data-theme=dark] #lui-side .lui-i,[data-theme=dark] #lui-side .lui-gh,[data-theme=dark] .lui-ib,[data-theme=dark] #lui-strip svg{color:#a0a8b0}" +
      "[data-theme=dark] #lui-side .lui-i:hover,[data-theme=dark] #lui-side .lui-gh:hover{background:#1b1f22;color:#e6e8ea}" +
      "[data-theme=dark] #lui-side .lui-i[aria-current=true]{background:#14302b;color:#3cc4ac;border-left-color:#3cc4ac}" +
      "[data-theme=dark] #lui-side .lui-i[aria-current=true] .lui-n,[data-theme=dark] #lui-side .lui-gh .lui-gc{color:#6f7780}" +
      "[data-theme=dark] #lui-side .lui-i[aria-current=true] .lui-n{color:#3cc4ac}" +
      "[data-theme=dark] #lui-side .lui-gh .lui-dot{background:#3cc4ac}" +
      "[data-theme=dark] #lui-side .lui-find input{background:#1b1f22;border-color:#2a2f34;color:#e6e8ea}" +
      "[data-theme=dark] #lui-side .lui-find input:focus{border-color:#3cc4ac;box-shadow:0 0 0 3px #14302b}" +
      "[data-theme=dark] #lui-strip button{color:#e6e8ea}[data-theme=dark] #lui-strip button:hover{border-color:#2a2f34}" +
      "[data-theme=dark] .lui-ib:hover{color:#3cc4ac;border-color:#3a4148}" +
      "@media (prefers-reduced-motion:reduce){#lui-side,#lui-side .lui-gh svg{transition:none}}" +
      "@media print{#lui-side,#lui-open,#lui-strip,#lui-scrim{display:none!important}html.lui-side-on body{padding-left:0}[data-lui-section]{display:block!important}}";
    document.head.appendChild(css);

    var ICON_PANEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>';
    var ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    var ICON_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    var ICON_FIND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
    var mq = window.matchMedia("(min-width: 900px)");

    function el(tag, attrs, html) {
      var n = document.createElement(tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (html != null) n.innerHTML = html;
      return n;
    }
    function txt(tag, cls, text) { var n = el(tag, cls ? { "class": cls } : {}); n.textContent = text; return n; }

    // Remember collapsed groups per tool page.
    var GKEY = "letuseit-groups:" + location.pathname;
    var collapsed = {};
    try { collapsed = JSON.parse(localStorage.getItem(GKEY) || "{}") || {}; } catch (e) {}
    function saveCollapsed() { try { localStorage.setItem(GKEY, JSON.stringify(collapsed)); } catch (e) {} }

    var side = el("aside", { id: "lui-side", "aria-label": "Sections" });
    var head = el("div", { "class": "lui-sh" });
    var title = txt("span", "lui-st", "Sections");
    title.appendChild(txt("span", null, String(items.length)));
    head.appendChild(title);
    var closeBtn = el("button", { type: "button", "class": "lui-ib", "aria-label": "Hide sections", title: "Hide sections" }, ICON_PANEL);
    head.appendChild(closeBtn);
    side.appendChild(head);

    var find = null;
    if (items.length >= 6) {
      var fw = el("label", { "class": "lui-find" }, ICON_FIND);
      find = el("input", { type: "search", placeholder: "Find a section", "aria-label": "Find a section", autocomplete: "off", spellcheck: "false" });
      fw.appendChild(find);
      side.appendChild(fw);
    }

    var nav = el("nav");
    var hasGroups = groups.some(function (g) { return g.name; });
    var n = 0;
    groups.forEach(function (g) {
      var list = nav;
      if (hasGroups && g.name) {
        var gid = "lui-g-" + (slug(g.name) || "g");
        g.box = el("div", { "class": "lui-g" });
        g.btn = el("button", { type: "button", "class": "lui-gh", "aria-expanded": "true", "aria-controls": gid }, ICON_CHEV);
        g.btn.appendChild(txt("span", null, g.name));
        g.btn.appendChild(el("span", { "class": "lui-dot", "aria-hidden": "true" }));
        g.btn.appendChild(txt("span", "lui-gc", String(g.items.length)));
        g.list = el("div", { id: gid, "class": "lui-gl", role: "group", "aria-label": g.name });
        g.btn.addEventListener("click", function () {
          var open = g.btn.getAttribute("aria-expanded") !== "true";
          setGroup(g, open);
          if (open) delete collapsed[g.name]; else collapsed[g.name] = 1;
          saveCollapsed();
        });
        g.box.appendChild(g.btn);
        g.box.appendChild(g.list);
        nav.appendChild(g.box);
        list = g.list;
      }
      g.items.forEach(function (it) {
        n++;
        var b = el("button", { type: "button", "class": "lui-i", "data-id": it.id });
        b.appendChild(txt("span", "lui-n", String(n).padStart(2, "0")));
        b.appendChild(txt("span", null, it.label));
        b.addEventListener("click", function () { show(it.id, true); });
        list.appendChild(b);
        it.btn = b;
      });
    });
    var none = txt("div", "lui-none", "No matching section.");
    none.hidden = true;
    nav.appendChild(none);
    side.appendChild(nav);

    function setGroup(g, open) {
      if (!g.btn) return;
      g.btn.setAttribute("aria-expanded", String(open));
      g.list.hidden = !open;
    }
    groups.forEach(function (g) { setGroup(g, !collapsed[g.name]); });

    if (find) {
      find.addEventListener("input", function () {
        var term = find.value.trim().toLowerCase();
        var shown = 0;
        groups.forEach(function (g) {
          var gm = 0;
          g.items.forEach(function (it) {
            var ok = !term || (it.label + " " + g.name).toLowerCase().indexOf(term) !== -1;
            it.btn.hidden = !ok;
            if (ok) gm++;
          });
          if (g.box) { g.box.hidden = gm === 0; setGroup(g, term ? true : !collapsed[g.name] || g.items.indexOf(active) !== -1); }
          shown += gm;
        });
        none.hidden = shown !== 0;
      });
      find.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && find.value) { e.stopPropagation(); find.value = ""; find.dispatchEvent(new Event("input")); }
        if (e.key === "Enter") { var f = nav.querySelector(".lui-i:not([hidden])"); if (f) f.click(); }
      });
    }

    var openBtn = el("button", { type: "button", id: "lui-open", "class": "lui-ib", "aria-label": "Show sections", title: "Show sections" }, ICON_PANEL);
    var strip = el("div", { id: "lui-strip" });
    var stripBtn = el("button", { type: "button", "aria-label": "Open sections list", "aria-expanded": "false" }, ICON_MENU);
    var cur = el("span", { "class": "lui-cur" });
    var of = el("span", { "class": "lui-of" });
    stripBtn.appendChild(cur);
    strip.appendChild(stripBtn);
    strip.appendChild(of);
    var scrim = el("div", { id: "lui-scrim", "aria-hidden": "true" });

    document.body.insertBefore(strip, document.body.firstChild);
    document.body.appendChild(scrim);
    document.body.appendChild(side);
    document.body.appendChild(openBtn);

    function readOpen() { try { return localStorage.getItem(SIDE_KEY) !== "closed"; } catch (e) { return true; } }
    function setOpen(open) {
      doc.classList.toggle("lui-side-on", open);
      try { localStorage.setItem(SIDE_KEY, open ? "open" : "closed"); } catch (e) {}
    }
    function drawer(open) {
      doc.classList.toggle("lui-drawer", open);
      stripBtn.setAttribute("aria-expanded", String(open));
      if (open) { var c = nav.querySelector("[aria-current=true]"); if (c) c.focus(); }
    }
    doc.classList.toggle("lui-side-on", readOpen());

    closeBtn.addEventListener("click", function () {
      if (mq.matches) { setOpen(false); openBtn.focus(); } else { drawer(false); stripBtn.focus(); }
    });
    openBtn.addEventListener("click", function () { setOpen(true); closeBtn.focus(); });
    stripBtn.addEventListener("click", function () { drawer(true); });
    scrim.addEventListener("click", function () { drawer(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && doc.classList.contains("lui-drawer")) { drawer(false); stripBtn.focus(); } });
    (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () { drawer(false); });

    var active = null;
    function show(id, user) {
      var idx = 0;
      items.forEach(function (it, i) { if (it.id === id) idx = i; });
      active = items[idx];
      items.forEach(function (it, i) {
        it.sec.classList.toggle("lui-on", i === idx);
        it.btn.setAttribute("aria-current", String(i === idx));
      });
      // The active section's group is always open; collapsed groups show a dot when they hold it.
      groups.forEach(function (g) { if (g.btn) g.btn.classList.toggle("lui-has", g === active.g); });
      if (active.g.btn && active.g.btn.getAttribute("aria-expanded") !== "true") setGroup(active.g, true);
      cur.innerHTML = "";
      if (active.g.name) cur.appendChild(txt("small", null, active.g.name));
      cur.appendChild(document.createTextNode(active.label));
      of.textContent = (idx + 1) + " of " + items.length;
      if (user) {
        try { history.replaceState(null, "", "#" + active.id); } catch (e) {}
        drawer(false);
        var top = active.sec.getBoundingClientRect().top + window.scrollY - (mq.matches ? 16 : 64);
        if (window.scrollY > top) window.scrollTo(0, Math.max(0, top));
      }
      document.dispatchEvent(new CustomEvent("lui:section", { detail: { id: active.id, group: active.g.name } }));
    }
    window.addEventListener("hashchange", function () { show(location.hash.slice(1), false); });
    show(location.hash.slice(1) || items[0].id, false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();

  if (root && "serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register(new URL("sw.js", root).href, { scope: root.href }).catch(function () {});
    });
  }
})();

/*
 * Shared dialogs: themed replacements for the browser's alert / confirm / prompt.
 * Every page that loads site.js gets them. They return Promises:
 *   await letuseit.alert("Saved.")                       -> undefined
 *   if (await letuseit.confirm("Delete it?")) { ... }    -> true | false
 *   var name = await letuseit.prompt("File name:", "x")  -> string | null (cancel)
 * Options (last argument, all optional): { title, ok, cancel, danger: true, placeholder }
 */
(function () {
  var styled = false;
  function addStyle() {
    if (styled) return;
    styled = true;
    var s = document.createElement("style");
    s.textContent =
      ".lui-dlg-back{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:16px;" +
      "background:rgba(20,22,25,.45);font:400 15px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      ".lui-dlg{width:100%;max-width:420px;box-sizing:border-box;padding:20px;border-radius:6px;background:#ffffff;color:#17191c;" +
      "border:1px solid #c4c4bc;box-shadow:0 10px 40px rgba(0,0,0,.18)}" +
      ".lui-dlg h2{margin:0 0 8px;font-size:17px;font-weight:600}" +
      ".lui-dlg p{margin:0 0 14px;white-space:pre-wrap;word-break:break-word}" +
      ".lui-dlg input{display:block;width:100%;box-sizing:border-box;height:38px;margin:0 0 16px;padding:0 10px;border-radius:6px;" +
      "font:inherit;background:#ffffff;color:inherit;border:1px solid #c4c4bc;outline:none}" +
      ".lui-dlg input:focus{border-color:#0d7a6b;box-shadow:0 0 0 2px rgba(13,122,107,.2)}" +
      ".lui-dlg-row{display:flex;justify-content:flex-end;gap:8px}" +
      ".lui-dlg button{height:36px;min-width:80px;padding:0 14px;border-radius:6px;font:500 14px/1 inherit;font-family:inherit;cursor:pointer;" +
      "background:#ffffff;color:#17191c;border:1px solid #c4c4bc}" +
      ".lui-dlg button:hover{border-color:#0d7a6b;color:#0d7a6b}" +
      ".lui-dlg button:focus-visible{outline:2px solid #0d7a6b;outline-offset:2px}" +
      ".lui-dlg button.lui-dlg-ok{background:#0d7a6b;border-color:#0d7a6b;color:#ffffff}" +
      ".lui-dlg button.lui-dlg-ok:hover{background:#0a6458;color:#ffffff}" +
      ".lui-dlg button.lui-dlg-danger{background:#b42318;border-color:#b42318}" +
      ".lui-dlg button.lui-dlg-danger:hover{background:#912018}" +
      "[data-theme=dark] .lui-dlg-back{background:rgba(0,0,0,.6)}" +
      "[data-theme=dark] .lui-dlg{background:#171a1d;color:#e6e8ea;border-color:#3a4148;box-shadow:0 10px 40px rgba(0,0,0,.6)}" +
      "[data-theme=dark] .lui-dlg input{background:#0f1113;border-color:#3a4148}" +
      "[data-theme=dark] .lui-dlg input:focus{border-color:#3cc4ac;box-shadow:0 0 0 2px rgba(60,196,172,.25)}" +
      "[data-theme=dark] .lui-dlg button{background:#171a1d;color:#e6e8ea;border-color:#3a4148}" +
      "[data-theme=dark] .lui-dlg button:hover{border-color:#3cc4ac;color:#3cc4ac}" +
      "[data-theme=dark] .lui-dlg button.lui-dlg-ok{background:#3cc4ac;border-color:#3cc4ac;color:#0f1113}" +
      "[data-theme=dark] .lui-dlg button.lui-dlg-ok:hover{background:#5ad3be;color:#0f1113}" +
      "[data-theme=dark] .lui-dlg button.lui-dlg-danger{background:#e5484d;border-color:#e5484d;color:#ffffff}" +
      "@media print{.lui-dlg-back{display:none}}";
    document.head.appendChild(s);
  }

  // kind: "alert" | "confirm" | "prompt"
  function open(kind, message, value, opts) {
    opts = opts || {};
    addStyle();
    return new Promise(function (resolve) {
      var prev = document.activeElement;
      var back = document.createElement("div");
      back.className = "lui-dlg-back";
      var box = document.createElement("div");
      box.className = "lui-dlg";
      box.setAttribute("role", kind === "alert" ? "alertdialog" : "dialog");
      box.setAttribute("aria-modal", "true");

      if (opts.title) {
        var h = document.createElement("h2");
        h.textContent = opts.title;
        box.appendChild(h);
      }
      var p = document.createElement("p");
      p.textContent = message == null ? "" : String(message);
      p.id = "lui-dlg-msg";
      box.setAttribute("aria-describedby", p.id);
      box.appendChild(p);

      var input = null;
      if (kind === "prompt") {
        input = document.createElement("input");
        input.type = "text";
        input.value = value == null ? "" : String(value);
        if (opts.placeholder) input.placeholder = opts.placeholder;
        input.setAttribute("aria-labelledby", p.id);
        box.appendChild(input);
      }

      var row = document.createElement("div");
      row.className = "lui-dlg-row";
      var cancel = null;
      if (kind !== "alert") {
        cancel = document.createElement("button");
        cancel.type = "button";
        cancel.textContent = opts.cancel || "Cancel";
        row.appendChild(cancel);
      }
      var ok = document.createElement("button");
      ok.type = "button";
      ok.className = "lui-dlg-ok" + (opts.danger ? " lui-dlg-danger" : "");
      ok.textContent = opts.ok || "OK";
      row.appendChild(ok);
      box.appendChild(row);
      back.appendChild(box);
      document.body.appendChild(back);

      function close(result) {
        document.removeEventListener("keydown", onKey, true);
        back.remove();
        if (prev && prev.focus) try { prev.focus(); } catch (e) {}
        resolve(result);
      }
      function done() { close(kind === "prompt" ? input.value : kind === "confirm" ? true : undefined); }
      function quit() { close(kind === "prompt" ? null : kind === "confirm" ? false : undefined); }
      function onKey(e) {
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); quit(); }
        else if (e.key === "Enter" && (e.target === input || e.target === ok || !box.contains(e.target))) { e.preventDefault(); e.stopPropagation(); done(); }
        else if (e.key === "Tab") {
          var f = [input, cancel, ok].filter(Boolean);
          var i = f.indexOf(document.activeElement);
          e.preventDefault();
          f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
        }
      }
      document.addEventListener("keydown", onKey, true);
      ok.addEventListener("click", done);
      if (cancel) cancel.addEventListener("click", quit);
      back.addEventListener("mousedown", function (e) { if (e.target === back && kind !== "alert") quit(); });

      if (input) { input.focus(); input.select(); } else ok.focus();
    });
  }

  var api = window.letuseit = window.letuseit || {};
  api.alert = function (message, opts) { return open("alert", message, null, opts); };
  api.confirm = function (message, opts) { return open("confirm", message, null, opts); };
  api.prompt = function (message, value, opts) { return open("prompt", message, value, opts); };
})();
