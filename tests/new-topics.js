/* Trading, reasoning, finance and data questions made fresh each time.
   This makes 60 of each kind, then two Python scripts work the answers out a second way, and run every program and query shown. */
require("./load.js"); const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
const N = +process.argv[2] || 60, r = Gen.kit(Math.random), fresh = {}, file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "topics-")), "samples.json");
for (const s in FRESH) for (const k in FRESH[s]) [].concat(FRESH[s][k]).forEach((f, i) => { fresh[`${s}|${k}|${i}`] = Array.from({ length: N }, () => f(r)); });
fs.writeFileSync(file, JSON.stringify({ fresh, extra: EXTRA, sheet: DATA.sheet, code: PROBLEMS.filter(p => p.level === "Classic") }));
let bad = 0; ["new-topics.py", "new-topics-code.py"].forEach(f => { const x = spawnSync("python3", [path.join(__dirname, f), file], { encoding: "utf8" }); console.log(x.stdout.trim().split("\n").slice(-6).join("\n"), x.stderr.slice(-500)); if (x.status) bad++; });
console.log(Object.keys(fresh).length, "kinds,", N, "of each. Scripts that stopped early:", bad);
