/* Strategy games, surprising chances, shapes and number tricks. Makes 60 of each, then puzzles.py works the answers out a second way.
   Also reads the written ones: no repeats, one right answer, and the right one isn't usually the longest. */
require("./load.js"); const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
const NEW = ["Strategy games", "Surprising chances", "Shapes and cutting", "Number tricks"], r = Gen.kit(Math.random), fresh = {}, file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "puzzles-")), "samples.json"); let bad = 0;
const say = (...x) => { bad++; console.log("BAD", ...x); };
for (const k of NEW) FRESH.chance2[k].forEach((f, i) => { fresh[`chance2|${k}|${i}`] = Array.from({ length: +process.argv[2] || 60 }, () => f(r)); });
fs.writeFileSync(file, JSON.stringify({ fresh, extra: EXTRA })); const x = spawnSync("python3", [path.join(__dirname, "puzzles.py"), file], { encoding: "utf8" }); console.log(x.stdout.trim(), x.stderr.slice(-800)); if (x.status) bad++;
const text = q => { const t = JSON.stringify(q); if (/\u2014|undefined|NaN|Infinity|\[object/.test(t)) say("text", t); if (q.k === "mc" && new Set(q.opts).size < 4) say("options", q.q, q.opts); };
Object.values(fresh).flat().forEach(text); let long = 0, n = 0; const seen = new Set(), at = [0, 0, 0, 0];
for (const e of EXTRA.chance2) { const q = Array.isArray(e) ? { k: "mc", type: e[0], q: e[1], opts: e[2], a: e[3], why: e[4] } : e; if (seen.has(q.q)) say("twice", q.q); seen.add(q.q); text(q); if (q.k !== "mc") continue; const l = q.opts.map(o => o.length); if (NEW.includes(q.type)) { n++; at[q.a]++; if (l[q.a] > Math.max(...l.filter((_, i) => i !== q.a))) long++; } }
console.log("written options:", n, "right one longest:", long, "place of the right one:", at.join(" ")); if (long > n / 2) say("the right option is usually the longest"); console.log("bad", bad); process.exitCode = bad ? 1 : 0;
