// The warm-ups and the "easier ones first" lists: every problem has a way in, nothing goes round in a circle, and every answer runs.
const fs = require("fs"), path = require("path"), { spawnSync } = require("child_process");
require("./load.js"); const root = path.join(__dirname, "..", "js");
if (!window.Steps) (0, eval)(fs.readFileSync(path.join(root, "warmups.js"), "utf8"));
if (!window.HARNESS) (0, eval)(fs.readFileSync(path.join(root, "harness.js"), "utf8"));
const ids = PROBLEMS.map(p => p.id); let bad = 0; const no = (...x) => { bad++; console.log("BAD", ...x); };
if (new Set(ids).size !== ids.length) no("the same id twice", ids.filter((x, i) => ids.indexOf(x) !== i));
CODE_ORDER.forEach(id => { if (!ids.includes(id)) no("in the order but missing", id); if (!Steps.TO[id] || Steps.TO[id].length < 2) no("needs at least two easier ones", id); });
Object.entries(Steps.TO).forEach(([id, l]) => { if (!ids.includes(id)) no("unknown problem", id); l.forEach(([to, why]) => { if (!ids.includes(to)) no("unknown step", id, to); if (!why) no("no reason", id, to); }); if (new Set(l.map(x => x[0])).size !== l.length) no("same step twice", id); });
const walk = (id, way) => (way.includes(id) ? no("goes round in a circle", way.concat(id).join(" > ")) : (Steps.TO[id] || []).forEach(([to]) => walk(to, way.concat(id)))); ids.forEach(id => walk(id, []));
Steps.ORDER.forEach(id => { if (!Object.values(Steps.TO).some(l => l.some(x => x[0] === id))) no("no problem needs this warm-up", id); if (CODE_ORDER.includes(id)) no("a warm-up in the daily order", id); });
const py = `import json, sys, re
src, problems = json.load(sys.stdin)
ns = {}
exec(src, ns)
bad = 0
for p in problems:
    r = json.loads(ns["_run"](p["solution"], p["fn"], json.dumps(p["tests"]), p["mode"]))
    if r["error"] or not all(x["ok"] for x in r["results"]) or len(r["results"]) != len(p["tests"]):
        bad += 1; print("ANSWER FAILS", p["id"], r)
    r = json.loads(ns["_run"](p["starter"], p["fn"], json.dumps(p["tests"]), p["mode"]))
    if r["error"] or any(x["ok"] for x in r["results"]):
        bad += 1; print("STARTER ODD", p["id"], r)
print(len(problems), "answers run, bad", bad)
`;
const r = spawnSync("python3", ["-c", py], { input: JSON.stringify([HARNESS, PROBLEMS]), encoding: "utf8" }); console.log(r.stdout.trim(), r.stderr.trim());
console.log(CODE_ORDER.length, "problems,", Steps.ORDER.length, "warm-ups, bad", bad);
