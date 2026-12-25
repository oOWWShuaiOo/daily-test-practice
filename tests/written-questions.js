require("./load.js"); const initSql = require("../sqljs/sql-wasm.js");
let bad = 0; const fail = (...a) => { bad++; console.log("BAD", ...a); };
const oq = (n, q) => { if (q.opts) { if (new Set(q.opts).size !== q.opts.length) fail(n, "same option twice", q.q); (q.k === "multi" ? q.a : [q.a]).forEach(a => { if (!(a >= 0 && a < q.opts.length)) fail(n, "answer", q.q); }); if (q.k === "multi" && q.a.length !== q.n) fail(n, "count", q.q); } if (!q.q) fail(n, "no question"); if (!["write"].includes(q.k) && !q.why) fail(n, "no why", q.q); if (q.k === "write" && (!q.model || !q.ticks)) fail(n, "no model", q.q); };
WG.forEach(w => { const c = {}; ["assumptions","arguments","inference","deduction","interpretation"].forEach(s => { c[s] = w[s].reduce((n, p) => n + p.qs.length, 0); const m = s === "inference" ? 4 : 1; w[s].forEach(p => p.qs.forEach(q => { if (!(q[1] >= 0 && q[1] <= m) || !q[2]) fail(w.name, q[0]); })); }); const v = {}; ["assumptions","arguments","deduction","interpretation"].forEach(s => { v[s] = w[s].flatMap(p => p.qs).filter(q => q[1] === 0).length; }); console.log(w.name, JSON.stringify(c), Object.values(c).reduce((a, b) => a + b), "yes:", JSON.stringify(v), "inf", w.inference[0].qs.map(q => q[1]).join("")); });
const t = VERBAL.shl.flatMap(p => p.qs); console.log("shl", VERBAL.shl.length, ["T","F","C"].map(x => t.filter(q => q.a === x).length)); VERBAL.shl.forEach(p => { if (p.qs.length !== 3) fail(p.title); });
VERBAL.kf.forEach(p => p.qs.forEach(q => oq(p.title, q))); console.log("kf", VERBAL.kf.length);
VERBAL.aons.forEach(a => { console.log("aon", a.company, a.st.length, ["T","F","C"].map(x => a.st.filter(s => s[1] === x).length), a.tabs.map((_, i) => a.st.filter(s => s[2] === i).length).join("")); });
VERBAL.proof.forEach(p => { if ((p.match(/\{/g) || []).length !== (p.match(/\}/g) || []).length) fail(p); }); console.log("proof", VERBAL.proof.length);
CASEY.forEach(c => { c.qs.forEach(q => { if (q.k !== "order") oq(c.name, q); }); console.log("casey", c.name, c.qs.length, c.qs.filter(q => q.k === "mc").map(q => q.a).join("")); });
REDROCKS.forEach(c => { c.qs.concat(c.minis).forEach(q => oq(c.name, q)); console.log("redrock", c.name, c.qs.length, c.minis.length); });
FINANCE.peCases.concat(DATA.cases).forEach(c => { c.qs.forEach(q => { if (q.k !== "fields") oq(c.name, q); q.fields && q.fields.forEach(f => { if (typeof f.val !== "number" || !f.why || !f.l) fail(c.name, f); }); if (q.k === "write") console.log("  model words", c.name, q.model.split(/\s+/).length, q.type); }); });
DATA.dash.forEach(d => { d.qs.forEach(q => oq(d.title, q)); console.log("dash", d.title, d.qs.length); });
SJT.forEach(s => { if (s.o.length !== 4 || s.best === s.worst || !s.why) fail(s.id); }); console.log("sjt", SJT.length, new Set(SJT.map(s => s.id)).size, "best", [0,1,2,3].map(i => SJT.filter(s => s.best === i).length), "worst", [0,1,2,3].map(i => SJT.filter(s => s.worst === i).length));
[["ib", FINANCE.ib], ["pe", FINANCE.pe], ["stats", DATA.stats]].forEach(([n, l]) => { l.forEach(q => { if (q.length !== 5 || q[2].length !== 4 || new Set(q[2]).size !== 4 || !(q[3] >= 0 && q[3] < 4) || !q[4]) fail(n, q[1]); }); console.log(n, l.length, new Set(l.map(q => q[1])).size); });
DATA.code.forEach(q => oq("code", q)); console.log("code", DATA.code.length);
console.log("video", VIDEO.qs.length, new Set(VIDEO.qs.map(q => q.id)).size);
// answers land in all four places, and the right one stays right
const r = Gen.rngFrom(5), pos = [0,0,0,0]; for (let i = 0; i < 40; i++) FINANCE.ib.concat(FINANCE.pe, DATA.stats).forEach(q => { const m = Make.mix(r, q); pos[m.a]++; if (m.opts[m.a] !== q[2][q[3]]) fail("moved", q[1]); }); console.log("places", pos);
// writing rules
const all = JSON.stringify([WG, VERBAL, CASEY, REDROCKS, FINANCE, DATA.stats, DATA.code, DATA.dash, DATA.cases, DATA.sql, SJT, VIDEO.qs]); ["—", " - ", "leverage the", "delve", "crucial", "utilize", "robust", "  "].forEach(w => { const i = all.indexOf(w); if (i >= 0) console.log("LINT", JSON.stringify(w), all.slice(Math.max(0, i - 60), i + 40)); });
initSql({ locateFile: f => require("path").join(__dirname, "../sqljs", f) }).then(SQL => { const db = {}; for (const k in DATA.dbs) { db[k] = new SQL.Database(); db[k].run(DATA.dbs[k]()); }
  DATA.sql.slice(14).forEach(t => { try { const x = db[t.db].exec(t.sol)[0]; if (!x || !x.values.length) fail(t.id, "empty"); console.log(t.id, t.t, x && x.columns.join("|"), x && x.values.length, JSON.stringify(x && x.values.slice(0, 5))); } catch (e) { fail(t.id, e.message); } });
  console.log(bad ? bad + " BAD" : "ALL OK"); });
