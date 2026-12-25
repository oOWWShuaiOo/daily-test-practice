// Recomputes every numerical answer straight from the exhibit and the wording.
require("../js/gen.js");
const n = s => parseFloat(String(s).replace(/[$,%]/g, ""));
const optVal = s => parseFloat(s.replace(/−/g, "-").replace(/[$,]/g, "").replace(/^[A-Z]{3} |^NZ/g, ""));
function solve(q) {
  const t = q.q, ex = q.ex, rows = ex.rows, by = {}; rows.forEach(r => { by[r[0]] = r.slice(1).map(n); });
  const yrs = t.match(/20\d\d/g) || [], title = ex.title;
  if (/yearly results/.test(title)) {
    const pr = y => by[y][0] - by[y][1], mg = y => pr(y) / by[y][0] * 100;
    if (q.type === "change") return Math.abs(by[yrs[1]][0] / by[yrs[0]][0] - 1) * 100;
    if (q.type === "margin") return mg(yrs[0]);
    if (q.type === "best") return Object.keys(by).sort((a, b) => pr(b) - pr(a))[0];
    if (q.type === "perhead") return by[yrs[0]][0] * 1e6 / by[yrs[0]][2];
    if (q.type === "forecast") { let v = by[yrs[0]][0]; for (let y = +yrs[0]; y < +yrs[1]; y++) v *= 1 + parseFloat(t.match(/([\d.]+)%/)[1]) / 100; return v; }
    if (q.type === "points") return Math.abs(mg(yrs[1]) - mg(yrs[0]));
  }
  if (ex.kind === "bars") {
    const s = k => rows.reduce((a, r) => a + r[k], 0), nm = rows.filter(r => t.includes(r[0]));
    if (q.type === "share") { const k = yrs[0] === "2024" ? 1 : 2; return nm[0][k] / s(k) * 100; }
    if (q.type === "best") return rows.slice().sort((a, b) => b[2] / b[1] - a[2] / a[1])[0][0];
    if (q.type === "points") return Math.abs(nm[0][2] / s(2) - nm[0][1] / s(1)) * 100;
    if (q.type === "change") return Math.abs(s(2) / s(1) - 1) * 100;
    if (q.type === "ratio") { const a = nm[0][2], b = nm[1][2]; return Math.max(a, b) / Math.min(a, b); }
  }
  if (/funds/.test(title)) {
    const f = Object.keys(by).filter(k => t.includes(k));
    if (q.type === "net") return by[f[0]][0] * 1e9 * (by[f[0]][1] - by[f[0]][2]) / 100 / 1e6;
    if (q.type === "units") return by[f[0]][0] * 1e9 * by[f[0]][2] / 100 / 1e6;
    if (q.type === "best") return Object.keys(by).sort((a, b) => by[b][1] - by[b][2] - by[a][1] + by[a][2])[0];
    if (q.type === "weighted") return (by[f[0]][0] * by[f[0]][1] + by[f[1]][0] * by[f[1]][1]) / (by[f[0]][0] + by[f[1]][0]);
  }
  if (/New Zealand dollar/.test(title)) {
    const amt = n(t.match(/\d,?\d{3}/)[0]), cur = t.match(/\b(AUD|USD|SGD|EUR|GBP)\b/g), rt = c => by[c][0];
    if (q.type === "cross") return amt / rt(cur[0]) * rt(cur[1]);
    if (q.type === "net") return amt * (1 - parseFloat(t.match(/([\d.]+)% fee/)[1]) / 100) * rt(cur[0]);
    return /How many New Zealand/.test(t) ? amt / rt(cur[0]) : amt * rt(cur[0]);
  }
  if (/products/.test(title)) {
    const p = Object.keys(by).find(k => t.toLowerCase().includes(k.toLowerCase())), x = by[p];
    const prof = z => z[3] * (z[0] - z[1]) - z[2];
    if (q.type === "breakeven") { let u = 0; while (u * (x[0] - x[1]) < x[2]) u++; return u; }
    if (q.type === "best") return Object.keys(by).sort((a, b) => prof(by[b]) - prof(by[a]))[0];
    if (q.type === "whatif") { const c = +t.match(/by \$(\d+)/)[1], u = +t.match(/rise (\d+)%/)[1]; return prof([x[0] - c, x[1], x[2], x[3] * (1 + u / 100)]); }
    if (q.type === "margin") return prof(x) / (x[3] * x[0]) * 100;
  }
  if (/Survey/.test(title)) {
    const k = ex.cols.findIndex((c, i) => i > 1 && t.includes(c)) - 1, g = Object.keys(by).filter(a => t.includes(a));
    if (q.type === "people") return by[g[0]][0] * by[g[0]][k] / 100;
    if (q.type === "weighted") { let a = 0, b = 0; for (const z of Object.values(by)) { a += z[0] * z[k] / 100; b += z[0]; } return a / b * 100; }
    if (q.type === "ratio") return Math.abs(by[g[0]][0] * by[g[0]][k] - by[g[1]][0] * by[g[1]][k]) / 100;
  }
  return null;
}
let bad = 0, total = 0; const seen = {};
for (let s = 1; s <= 400; s++) for (const q of Gen.numerical(Gen.rngFrom(s), 10)) {
  total++; const v = solve(q); seen[q.ex.title.split(":")[0].slice(0, 12) + q.type] = 1;
  const right = q.opts[q.a];
  if (v === null || Number.isNaN(v)) { bad++; console.log("NO CHECK", q.type, q.q); continue; }
  if (typeof v === "string") { if (v !== right) { bad++; console.log("WRONG", q.q, right, v); } continue; }
  const got = optVal(right), d = (right.match(/\.(\d+)/) || ["", ""])[1].length;
  if (Math.abs(got - v) > 0.51 * 10 ** -d * (/,000$/.test(right) ? 1000 : 1)) { bad++; console.log("WRONG", q.type, q.q, right, v); }
  if (new Set(q.opts).size !== q.opts.length || q.opts.length < 3 || /NaN|undefined|Infinity/.test(JSON.stringify(q))) { bad++; console.log("BAD OPTIONS", q.q, q.opts); }
  const near = q.opts.map(optVal).filter((x, i) => i !== q.a && Math.abs(x - got) < Math.abs(got) * 0.01);
  if (near.length) { bad++; console.log("TOO CLOSE", q.q, q.opts); }
}
console.log(total, "numerical questions,", Object.keys(seen).length, "kinds, problems:", bad);

// quick sums: read the sum back with the calculator
bad = 0;
for (let s = 1; s <= 60; s++) {
  for (const q of Gen.tradeMath(Gen.rngFrom(s), 80)) {
    const a = +q.opts[q.a], e = q.q.replace("?", String(a)).replace(/(\d+)% of (\d+)/, "$1/100*$2").replace(/ of /, "*");
    const sides = e.split("="), v = Gen.calc(sides[0]), w = sides[1] ? Gen.calc(sides[1]) : a;
    if (v === null || Math.abs(v - w) > 1e-6 || new Set(q.opts).size !== 4) { bad++; console.log("SUM", q.q, q.opts, q.a, v); }
  }
  const r = Gen.rngFrom(s);
  for (let i = 0; i < 100; i++) for (const lv of ["std", "hard"]) {
    const q = Gen.sprintQ(r, lv), v = Gen.calc(q.q.replace(/(\d+)% of (\d+)/, "$1/100*$2").replace(/ of /, "*"));
    if (Math.abs(v - q.a) > 1e-6) { bad++; console.log("SPRINT", q); }
  }
}
console.log("quick sums, problems:", bad);

// sequences
bad = 0;
for (let s = 1; s <= 300; s++) for (const q of Gen.sequences(Gen.rngFrom(s), 12)) {
  if (!Gen.isRight(q, q.ans) || /NaN|undefined|Infinity/.test(JSON.stringify(q)) || q.seq.length < 5) { bad++; console.log("SEQ", q); }
}
console.log("sequences, problems:", bad);
for (const [t, v] of [["5/12", 5 / 12], ["42%", 0.42], ["$1,200", 1200], ["−3", -3], [".5", 0.5], ["-11/3", -11 / 3]]) if (Math.abs(Gen.parseAnswer(t) - v) > 1e-9) console.log("PARSE", t);
for (const [t, v] of [["480/520-1", 480 / 520 - 1], ["2^3*2", 16], ["(3+4)*10%", 0.7], ["-3+5", 2], ["2*", null], ["1,000×2", 2000]]) { const g = Gen.calc(t); if (v === null ? g !== null : Math.abs(g - v) > 1e-9) console.log("CALC", t, g); }
