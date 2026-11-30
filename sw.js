/*
 * letuseit — service worker.
 * Strategy: network first for every same-origin GET.
 *   - Online: always fetches the latest file (bypassing the browser's HTTP cache),
 *     so a push to GitHub shows up on the next page load. No version bumping needed.
 *   - Offline or slow network: serves the last copy it saw, so tools still open.
 * Cross-origin requests (CDNs, favicons) are not touched.
 *
 * Bump CACHE only if you change this file's strategy; old caches are deleted on activate.
 */
var CACHE = "letuseit-v3";
var NETWORK_TIMEOUT_MS = 4000;
var PRECACHE = ["./", "index.html", "registry.js", "links/links.js", "shared/site.js", "shared/base.css", "shared/logo.svg", "404.html"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(PRECACHE); })
      .catch(function () { /* precache is best effort */ })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function fromNetwork(request) {
  return new Promise(function (resolve, reject) {
    var timer = setTimeout(function () { reject(new Error("timeout")); }, NETWORK_TIMEOUT_MS);
    fetch(request, { cache: "no-cache" }).then(function (response) {
      clearTimeout(timer);
      if (response && response.ok && response.type === "basic") {
        var copy = response.clone();
        caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
      }
      resolve(response);
    }, function (err) {
      clearTimeout(timer);
      reject(err);
    });
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fromNetwork(request).catch(function () {
      return caches.match(request, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (request.mode === "navigate") return caches.match("404.html");
        return Response.error();
      });
    })
  );
});
