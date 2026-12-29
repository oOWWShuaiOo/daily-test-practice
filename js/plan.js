/* The daily routine: which blocks belong to a date, and how their results are saved and read back. */
window.Plan = (function () {
  "use strict";
  const { fromIso, addDays, today, clockText } = UI;
  const BLOCK = {
    maths: { name: "Mental maths sprint", what: "4 rounds of 2 minutes", mins: 10, test: "b-maths", opt: { rounds: 4 } },
    num: { name: "Numerical reasoning", what: "15 questions on tables and charts", mins: 15, test: "b-num", opt: { n: 15 } },
    prob: { name: "Probability", what: "5 questions, with hints", mins: 15, test: "b-prob", opt: { n: 5 } },
    seq: { name: "Number sequences", what: "15 of “what comes next?”", mins: 15, test: "b-seq", opt: { n: 15 } },
    code: { name: "Coding", what: "1 Python problem", mins: 15, test: "b-code", opt: {} },
    redo: { name: "Coding", what: "This week's hardest problem again, from a blank page", mins: 15, test: "b-code", opt: { redo: 1 } },
    talk: { name: "Interview answer", what: "1 question, 2 minutes to speak", mins: 10, test: "b-talk", opt: {} },
    sjt: { name: "Work scenarios", what: "4 situations, best and worst response", mins: 10, test: "b-sjt", opt: { n: 4 } },
    case: { name: "Case practice", what: "1 case from a firm's own site", mins: 30, test: "b-case", opt: {} }
  };
  const caseNo = date => { let n = 0; for (let d = "2027-01-18"; d < date; d = addDays(d, 1)) if ([1, 4].includes(fromIso(d).getDay())) n++; return n; };
  const mins = rows => rows.reduce((n, b) => n + BLOCK[b].mins, 0);
  function planFor(date) {
    /* the blocks are there every day. On Saturday a mock counts instead, and on Sunday they're a bonus */
    const w = fromIso(date).getDay(), rows = date >= "2027-04-01" ? ["maths", "num"] : ["maths", "num", [1, 3, 5, 6].includes(w) ? "prob" : "seq", w === 5 ? "redo" : "code", w === 4 ? "sjt" : "talk"];
    if (w === 0) return { kind: "rest", rows, note: "Sunday is your day off. If you feel like it, the blocks are here anyway." };
    if (w === 6) {
      const weeks = Math.round((fromIso(date) - fromIso("2026-12-26")) / 6048e5), bank = Math.abs(weeks) % 2 === 1;
      const short = bank ? "bank and consulting style, 32 minutes" : "trading firm style, 33 minutes"; return { kind: "mock", test: bank ? "mock-bank" : "mock-trading", rows, short, note: "A timed mock today, or the usual blocks. Either one counts." };
    }
    if (date >= "2027-04-01") return { kind: "week", rows, note: `${mins(rows)} minutes to keep your speed up. Do a mock before each new test.` };
    let note = `${mins(rows)} minutes, in five blocks.`;
    if (date >= "2027-01-18" && date <= "2027-02-14" && (w === 1 || w === 4)) { rows.push("case"); note = `${mins(rows)} minutes today: the usual five blocks, then a case.`; }
    if (date >= "2027-02-15") note = `${mins(rows)} minutes, in five blocks. Got a test invite? Do that firm's test instead.`;
    return { kind: "week", rows, note };
  }
  const dayDoc = d => { const x = Store.get("day-" + d); x.blocks = x.blocks || {}; x.log = x.log || []; return x; };
  function save(date, id, result, daily) {
    const d = dayDoc(date); result.at = Date.now(); if (daily) d.blocks[id] = result;
    d.log.push(Object.assign({ k: id, mode: daily ? "plan" : "free" }, ["score", "right", "total", "level"].reduce((o, k) => (result[k] !== undefined && (o[k] = result[k]), o), {})));
    d.log = d.log.slice(-80); Store.set("day-" + date, d);
  }
  const text = (id, x) => {
    if (!x) return "";
    if (id === "maths") return `Best ${x.score}`;
    if (id === "code" || id === "redo") return x.right ? (x.tries === 1 ? "Solved first try" : `Solved in ${x.tries} tries`) : "Not solved yet";
    if (id === "talk") return x.mark && x.mark.score ? `${x.mark.score} of 5` : x.said ? `Spoke for ${clockText(x.said)}` : "Done";
    if (id === "case") return "Done";
    return `${x.right} of ${x.total}`;
  };
  const left = (date, p) => { const d = dayDoc(date); return (p || planFor(date)).rows.filter(b => !d.blocks[b]); };
  const done = (date, p) => ((p || planFor(date)).kind === "mock" && !!dayDoc(date).blocks.mock) || !left(date, p).length;
  return { BLOCK, caseNo, planFor, dayDoc, save, text, left, done, today };
})();
