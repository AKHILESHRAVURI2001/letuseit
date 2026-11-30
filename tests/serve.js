// Tiny static server that mimics GitHub Pages: files under /letuseit/, folder -> index.html,
// anything missing -> 404.html with status 404.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const BASE = "/letuseit/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".xml": "application/xml", ".txt": "text/plain" };

function send(res, file, status) {
  res.writeHead(status, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (!url.startsWith(BASE)) return send(res, path.join(ROOT, "404.html"), 404);
  let file = path.join(ROOT, url.slice(BASE.length));
  if (!file.startsWith(ROOT)) return send(res, path.join(ROOT, "404.html"), 404);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.endsWith("/")) { res.writeHead(301, { location: url + "/" }); return res.end(); }
    file = path.join(file, "index.html");
  }
  if (fs.existsSync(file)) return send(res, file, 200);
  send(res, path.join(ROOT, "404.html"), 404);
}).listen(4173, "127.0.0.1");
