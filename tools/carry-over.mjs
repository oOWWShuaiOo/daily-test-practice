/* Carries progress between the version inside Claude, which can't connect to other sites, and the website version. Run once a day by a scheduled Claude task.
     node tools/carry-over.mjs <saved.txt> <folder> <collection>
   saved.txt    the app's saved documents, one JSON object per line: { id, data, version }
   folder       where to put the documents that came in
   collection   where they belong, such as data/users/<id>
   It sends the document "outbox" to the online database, fetches what the other devices sent since last time, and prints the writes to make.
   Everything stays locked the whole way. This script never has the code that opens it (see js/sync.js). */
import fs from "fs"; import path from "path"; import vm from "vm"; import { execFileSync } from "child_process"; import { fileURLToPath } from "url";
const [,, file, folder, collection] = process.argv, done = o => { console.log(JSON.stringify(o, null, 1)); process.exit(0); };
const docs = {}; fs.readFileSync(file, "utf8").split("\n").forEach(l => { try { const d = JSON.parse(l); if (d && d.id && d.data) docs[d.id] = d; } catch (e) { /* not a document */ } });
const box = (docs.outbox || {}).data || {}, dev = /^[0-9a-f]{8}$/; if (!/^[0-9a-f]{32}$/.test(box.id || "") || !dev.test(box.dev || "") || typeof box.d !== "string" || !(box.at > 0)) done({ on: false, say: "Turned off in the app. Nothing to do." });
let C = null; if (process.env.RACE) C = JSON.parse(process.env.RACE); else { const w = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../js/race-config.js"), "utf8"), w); C = w.window.RACE; }
/* curl, because it knows the way out of the machine this runs on */
const ask = (url, more = [], body) => { const out = execFileSync("curl", ["-sS", "-m", "40", "-w", "\n%{http_code}", ...more, ...(body ? ["-H", "Content-Type: application/json", "--data-binary", "@-"] : []), url], { input: body, maxBuffer: 1e8 }).toString(), i = out.lastIndexOf("\n"), code = +out.slice(i + 1); if (code !== 200) throw new Error(`the database answered ${code}: ${out.slice(0, Math.min(i, 120))}`); return JSON.parse(out.slice(0, i)); };
try {
  const u = new URL(C.databaseURL), who = ask(`${C.practice ? C.practice.auth + "/" : "https://"}identitytoolkit.googleapis.com/v1/accounts:signUp?key=${C.apiKey}`, ["-X", "POST"], '{"returnSecureToken":true}').idToken, at = p => `${u.origin}/saves/${box.id}${p}.json?${u.searchParams.get("ns") ? `ns=${u.searchParams.get("ns")}&` : ""}auth=${who}`;
  const there = ask(at("/at")) || {}; let sent = false; if (there[box.dev] !== box.at) { ask(at(""), ["-X", "PATCH"], JSON.stringify({ [`at/${box.dev}`]: box.at, [`d/${box.dev}`]: box.d })); sent = true; }
  const files = []; fs.mkdirSync(folder, { recursive: true });
  for (const d of Object.keys(there).filter(d => dev.test(d) && d !== box.dev)) {
    const old = docs[`inbox-${d}`]; if (there[d] === (box.heard || {})[d] || (old && old.data.at === there[d])) continue; const t = ask(at(`/d/${d}`)); if (typeof t !== "string" || t.length > 25e4) continue;
    const f = path.resolve(folder, `inbox-${d}.json`); fs.writeFileSync(f, JSON.stringify({ ts: Date.now(), at: there[d], d: t })); files.push(Object.assign({ op: "set", path: `${collection}/inbox-${d}`, file_path: f }, old ? { ifVersion: old.version } : {}));
  }
  done({ on: true, sent, devices: Object.keys(there).filter(d => d !== box.dev).length, files, say: files.length ? "Write these files with one db_write_files call." : "Nothing new from the other devices." });
} catch (e) { done({ on: true, problem: String(e.message).slice(0, 200) }); }
