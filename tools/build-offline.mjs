import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const files = [
  "/index.html",
  "/private.html",
  ...(await readdir("dist/assets"))
    .filter((x) => /\.(js|css)$/.test(x))
    .map((x) => "/assets/" + x),
];
const hash = createHash("sha256");
for (const file of files) hash.update(await readFile("dist" + file));
const cache = "rightreach-shell-" + hash.digest("hex").slice(0, 16);
await writeFile(
  "dist/sw.js",
  `
const files = ${JSON.stringify(files)};
const version = ${JSON.stringify(cache)};
self.addEventListener("install", e => e.waitUntil(caches.open(version).then(c => c.addAll(files))));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("rightreach-shell-") && k !== version).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
 const u = new URL(e.request.url);
 const path = u.pathname === "/" ? "/index.html" : u.pathname;
 if(e.request.method === "GET" && u.origin === self.location.origin && !u.search && files.includes(path))
   e.respondWith(caches.open(version).then(async c => (await c.match(path)) || fetch(e.request)));
});`,
);
