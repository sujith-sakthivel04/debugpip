// Keeps DebugPip working without internet after the first visit.
const PYODIDE = "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/";
const CACHE = "debugpip-8", BIG = "pyodide-314.0.8";
const OWN = ["./", "index.html", "style.css", "app.js", "art.js", "stage.js", "desk.js", "tour.js", "toy.js", "street.js", "front.js", "hang.js", "props.js", "rooms.js", "rooms.css", "school.css", "engine/__init__.py", "engine/interpreter.py", "engine/cases.py", "engine/game.py",
  "fonts/bagel-fat-one.woff2", "fonts/schibsted-grotesk.woff2", "fonts/patrick-hand.woff2", "fonts/jetbrains-mono.woff2"];
const PYTHON = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(Promise.all([caches.open(CACHE).then((c) => c.addAll(OWN.map((f) => new Request(f, { cache: "reload" })))), caches.open(BIG).then((c) => c.addAll(PYTHON.map((f) => PYODIDE + f)))]));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => /^(debugpip|pyodide)-/.test(n) && n !== CACHE && n !== BIG).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  // Python never changes for a given version, so the saved copy is always right.
  if (request.url.startsWith(PYODIDE)) {
    e.respondWith(caches.match(request.url).then((hit) => hit || fetch(request)));
  } else if (request.url.startsWith(self.registration.scope)) {
    // Our own files: always ask the server for the newest, and use the saved copy when there's no connection.
    e.respondWith(fetch(request, { cache: "no-cache" }).then((r) => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy))); }
      return r;
    }).catch(async () => await caches.match(request) || caches.match(request, { ignoreSearch: true })));
  }
});
