// Runs every model answer and every untouched starter through the real test runner.
const fs = require("fs"), { spawnSync } = require("child_process"), dir = fs.mkdtempSync(require("path").join(require("os").tmpdir(), "practice-")), PJ = dir + "/problems.json", PH = dir + "/check.py";
global.window = global;
require("../js/problems.js");
require("../js/harness.js");
require("../js/bank.js");
const ids = PROBLEMS.map(p => p.id), dup = ids.filter((x, i) => ids.indexOf(x) !== i);
const missing = ids.filter(x => !CODE_ORDER.includes(x)), extra = CODE_ORDER.filter(x => !ids.includes(x));
console.log(ids.length, "problems; duplicates", dup, "not in order list", missing, "unknown", extra);
fs.writeFileSync(PJ, JSON.stringify(PROBLEMS));
fs.writeFileSync(PH, HARNESS + `
import json, sys
bad = 0
for p in json.load(open(sys.argv[1])):
    r = json.loads(_run(p["solution"], p["fn"], json.dumps(p["tests"]), p["mode"]))
    if r["error"] or not all(x["ok"] for x in r["results"]) or len(r["results"]) != len(p["tests"]):
        bad += 1; print("SOLUTION FAILS", p["id"], r)
    r = json.loads(_run(p["starter"], p["fn"], json.dumps(p["tests"]), p["mode"]))
    if r["error"] or any(x["ok"] for x in r["results"]):
        bad += 1; print("STARTER ODD", p["id"], r["error"])
print("problems with coding set:", bad)
`);
const r = spawnSync("python3", [PH, PJ], { encoding: "utf8" });
console.log(r.stdout, r.stderr);
for (const s of SJT) if (s.o.length !== 4 || s.best === s.worst || !s.why) console.log("SJT", s.id);
for (const q of TALK) if (!TALK_TYPES[q.t]) console.log("TALK", q.id);
console.log(SJT.length, "scenarios,", TALK.length, "interview questions,", CASES.length, "cases");
