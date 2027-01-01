/* Lets the website open with no internet. The browser runs this file beside the page and asks it for every file the page needs.
   With internet you always get the newest files. Without it, or when the connection hangs, you get the copies that js/offline.js saved on this device.
   Those copies are saved all at once, so a page never mixes old files with new ones. Python, SQL and the letters don't change, so their copies are used
   straight away. If you ever replace the files in pyodide/ or sqljs/, change the number in KEEP here and in js/offline.js.
   Not used inside Claude, where pages can't do this. */
const KEEP = "daily-practice-1", HOME = self.registration.scope, WAIT = 4000;
const STILL = /^(pyodide|sqljs)\//, OURS = /^(index\.html)?$|^(css|js|img|pyodide|sqljs|firebase)\/|^manifest\.json$/, LETTERS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
let weak = 0;        /* until when the connection counts as gone, so one slow page doesn't wait again for every file */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("daily-practice-") && k !== KEEP) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const r = e.request, url = r.url.split("#")[0], letters = LETTERS.test(url), path = url.startsWith(HOME) ? url.slice(HOME.length).split("?")[0] : null;
  if (r.method !== "GET" || r.headers.has("range") || r.headers.has("x-fresh")) return;      /* x-fresh: offline.js is making a new copy */
  if (!letters && (path === null || !OURS.test(path))) return;
  e.respondWith(letters || STILL.test(path) ? still(r, url) : fresh(r, path === "index.html" ? HOME : HOME + path));
});

/* files that never change: the copy first */
async function still(r, url) {
  const box = await caches.open(KEEP), had = await box.match(url); if (had) return had;
  const x = await fetch(r.mode === "no-cors" ? new Request(url, { mode: "cors", credentials: "omit" }) : r);
  if (x.status === 200) box.put(url, x.clone()).catch(() => { /* no room: it still works online */ });
  return x;
}

/* everything else: the internet first, then the copy */
async function fresh(r, url) {
  const had = await (await caches.open(KEEP)).match(url); if (!had) return fetch(r);
  if (!self.navigator.onLine || Date.now() < weak) return had;
  const gone = () => { weak = Date.now() + 30000; return had; }; let timer = 0, net = fetch(r).then(x => (x.status < 500 ? x : had), gone).finally(() => clearTimeout(timer));
  return r.mode === "navigate" ? Promise.race([net, new Promise(ok => { timer = setTimeout(() => ok(gone()), WAIT); })]) : net;
}
