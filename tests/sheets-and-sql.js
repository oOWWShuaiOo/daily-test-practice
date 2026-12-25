require("./load.js"); const initSql = require("../sqljs/sql-wasm.js");
let bad = 0; const fail = (...a) => { bad++; console.log("BAD", ...a); };
// sheet tasks
const cells = {}; DATA.sheet.cells.forEach((r, i) => r.forEach((v, j) => { cells[Sheet.letter(j + 1) + (i + 1)] = v; })); const get = k => cells[k] === undefined ? "" : cells[k];
DATA.sheet.tasks.forEach(t => { const a = Sheet.calc(t.sol, get), b = t.alt && Sheet.calc(t.alt, get); if (a.err) fail(t.q, a); if (b && b.v !== a.v) fail("alt", t.q, a, b); console.log(t.sol, "=>", a.v); });
const T = (s, want) => { const r = Sheet.calc(s, get); if (JSON.stringify(r.v) !== JSON.stringify(want) && !(typeof want === "string" && r.err === want)) fail(s, r, want); };
T('=SUMPRODUCT((B2:B13="North")*(E2:E13))', 51); T("=2^3^2", 64); T("=-2^2", 4); T("=10%*50", 5); T('=IF(1>2,"a")', false); T('=VLOOKUP("Mei",I2:K5,3,0)', 2500); T('=VLOOKUP("Zed",I2:K5,3,0)', "#N/A"); T("=1/0", "#DIV/0!"); T("=SUM(E2:E3", "#ERROR!"); T("=FOO(1)", "#NAME?"); T('=COUNTIFS(D2:D13,"P*")', 8); T('="a"&1+2', "a3"); T("=ROUND(2.5,0)", 3); T('=LEFT(A2,1)&"-"&MID(A2,3,3)', "A-101"); T('=MONTH(G2)', 1); T('=COUNTIF(G2:G13,">2026-04-01")', 4); T("=AVERAGE(E2:E13)>9", true); T('=IFERROR(1/0,"x")', "x"); T("=IRR(L1:L2)", "#NUM!");
if (Sheet.shift("=B25*(1+$B$10)+C$3", 1) !== "=C25*(1+$B$10)+D$3") fail("shift", Sheet.shift("=B25*(1+$B$10)+C$3", 1));
// LBO model
const L = FINANCE.lbo, m = {}; L.rows.forEach((r, i) => { const n = i + 1; (r.v || []).forEach((v, j) => { m[Sheet.letter(j + 2) + n] = v; }); if (r.f) { r.f.forEach((v, j) => { if (v) m[Sheet.letter(j + 2) + n] = v; }); if (r.fill) for (let j = 2; j < 6; j++) m[Sheet.letter(j + 2) + n] = Sheet.shift(r.f[1], j - 1); } });
const val = Sheet.book(m); L.rows.forEach((r, i) => console.log(String(i + 1).padStart(2), (r.h || r.l).padEnd(30), ["B","C","D","E","F","G"].map(c => { const x = val(c + (i + 1)); if (x.err) fail(c + (i + 1), x); return typeof x.v === "number" ? Math.round(x.v * 1000) / 1000 : x.v; }).join("  ")));
// same model by hand
{ let rev = 320, d = 256, j = 64; const eq = 480 * 1.02 - 256 - 64; for (let y = 0; y < 5; y++) { const n = rev * 1.04, e = n * .2, da = n * .03, i = d * .08, jj = 6.4, p = e - da - i - jj, t = p * .3; d -= p - t + da - n * .04 - (n - rev) * .15; rev = n; } const ex = rev * .2 * 7.5 - d - j; console.log("hand", eq, d, ex, ex / eq, (ex / eq) ** .2 - 1); if (Math.abs(ex / eq - val("B42").v) > 1e-9) fail("LBO differs"); }
// paper LBO engine against a published example: debt 237.5, MOIC 2.525, IRR 20.4%
const z = Make.lboRun({ e0: 100, mult: 10, lev: 5, rate: 8, add: 10, da: 20, capex: 20, nwc: 0, tax: 25, exit: 10 }); console.log("soreno", z.debt.toFixed(1), z.moic.toFixed(3), z.irr.toFixed(1));
initSql({ locateFile: f => require("path").join(__dirname, "../sqljs", f) }).then(SQL => {
  const db = {}; for (const k in DATA.dbs) { db[k] = new SQL.Database(); db[k].run(DATA.dbs[k]()); }
  DATA.sql.forEach(t => { try { const r = db[t.db].exec(t.sol)[0]; console.log(t.id, t.t, r ? r.columns.join("|") + " " + r.values.length + " rows: " + JSON.stringify(r.values.slice(0, 6)) : "EMPTY"); if (!r) fail(t.id, "empty"); } catch (e) { fail(t.id, e.message); } });
  DATA.quiz1.concat(DATA.quiz2).forEach(q => { const s = q.find || q.near; if (!s) return; const v = db.parcels.exec(s)[0].values[0][0]; console.log((q.find ? "find " : "near ") + v, "|", q.q); if (q.find && !q.opts.includes(String(v))) fail(q.q, v); });
  // how close are the runners-up?
  for (const s of ["SELECT depot, ROUND(AVG((price-cost)/price),4), ROUND(AVG(late),4), COUNT(*) FROM shipments GROUP BY depot", "SELECT substr(sent,6,2) m, SUM(price) FROM shipments GROUP BY m", "SELECT c.industry, SUM(s.price-s.cost) FROM shipments s JOIN customers c ON c.id=s.customer_id GROUP BY 1", "SELECT COUNT(*) FROM shipments s WHERE NOT EXISTS(SELECT 1 FROM boxes b WHERE s.length<=b.max_length AND s.width<=b.max_width AND s.height<=b.max_height)"]) console.log(JSON.stringify(db.parcels.exec(s)[0].values));
  console.log("bad:", bad);
});
