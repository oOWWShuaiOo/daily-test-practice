/* runs every answer on the coding path in real Python, and checks that the path fits together. node tests/coding-steps.js */
const fs = require("fs"), { execFileSync } = require("child_process"), dir = require("path").join(__dirname, "..");
global.window = global; global.Store = { get: () => ({}), look: () => ({}) }; global.UI = {}; global.Seen = undefined;
const load = f => (0, eval)(fs.readFileSync(`${dir}/js/${f}.js`, "utf8"));
load("problems"); global.TALK = []; global.TALK_TYPES = {}; global.EXTRA = {}; global.FRESH = {}; global.DATA = {};
const src = fs.readFileSync(`${dir}/js/extra-data.js`, "utf8"), a = src.indexOf("const P = (id, title"), b = src.indexOf("PROBLEMS.push(...CLASSIC)"); (0, eval)(`(function(){${src.slice(a, b)} PROBLEMS.push(...CLASSIC); CODE_ORDER.push(...CLASSIC.map(p => p.id)); })()`);
load("warmups"); load("ladders");
const TMP = fs.mkdtempSync(require("path").join(require("os").tmpdir(), "steps-")), bad = [], ids = PROBLEMS.map(p => p.id), dup = ids.filter((x, i) => ids.indexOf(x) !== i); if (dup.length) bad.push("same id twice: " + dup);
const used = Ladders.SETS.flatMap(s => s.steps.map(x => x[0]));
used.forEach(id => { if (!ids.includes(id)) bad.push("no such problem: " + id); }); CODE_ORDER.forEach(id => { if (!used.includes(id)) bad.push("not on the path: " + id); });
Ladders.SETS.forEach(s => { if (s.steps.length !== 3) bad.push(s.id + " hasn't got three steps"); if (new Set(s.steps.map(x => x[0])).size !== 3) bad.push(s.id + " repeats a step"); });
if (new Set(Ladders.SETS.map(s => s.id)).size !== Ladders.SETS.length) bad.push("set id twice"); Ladders.SETS.forEach((s, i) => { if (i && s.lv < Ladders.SETS[i - 1].lv) bad.push("levels out of order"); });
if (new Set(CODE_ORDER).size !== CODE_ORDER.length || CODE_ORDER.some(id => !ids.includes(id))) bad.push("CODE_ORDER");
/* the easier ones never go round in a circle */
const walk = (id, path) => { if (path.includes(id)) { bad.push("circle: " + path.concat(id).join(" ")); return; } (Steps.TO[id] || []).forEach(([x]) => { if (!ids.includes(x)) bad.push("lead-up missing " + x); walk(x, path.concat(id)); }); }; ids.forEach(id => walk(id, []));
Ladders.NEW.forEach(p => { if (!Steps.TO[p.id] && Ladders.SETS.every(s => s.steps[0][0] !== p.id)) bad.push("no lead-up: " + p.id); if (/—|–/.test(p.desc + p.hint + p.title)) bad.push("dash in " + p.id); if (p.tests.length < 3) bad.push("few tests " + p.id); });
fs.writeFileSync(TMP + "/p.json", JSON.stringify(PROBLEMS.map(p => ({ id: p.id, fn: p.fn, mode: p.mode, tests: p.tests, solution: p.solution }))));
fs.writeFileSync(TMP + "/run.py", `
import json, io, contextlib
bad=0;n=0
for p in json.load(open("${TMP}/p.json")):
    ns={}; exec(p["solution"], ns)
    for t in p["tests"]:
        n+=1; a=json.loads(json.dumps(t["args"])); buf=io.StringIO()
        with contextlib.redirect_stdout(buf): r=ns[p["fn"]](*a)
        if p["mode"]=="print": r=buf.getvalue().strip()
        r=json.loads(json.dumps(r)); e=t["expected"]
        ok = abs(r-e)<1e-9 if isinstance(e,(int,float)) and not isinstance(e,bool) and isinstance(r,(int,float)) and not isinstance(r,bool) else (r==e and type(r)==type(e))
        if not ok: bad+=1; print("WRONG",p["id"],t["args"],"gives",r,"should be",e)
print(n,"checks,",bad,"wrong")
`);
console.log(execFileSync("python3", ["-I", TMP + "/run.py"]).toString().trim());
console.log(PROBLEMS.length, "problems,", Ladders.SETS.length, "sets,", CODE_ORDER.length, "in the order,", Ladders.NEW.length, "new"); console.log(bad.length ? bad.join("\n") : "path fine");
