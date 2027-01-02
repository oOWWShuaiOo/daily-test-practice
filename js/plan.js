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
  /* whoever started in 2026 keeps the plan made for that season: cases on Mondays and Thursdays from 18 January to 14 February, and a short list from April */
  const season = () => { const d = Store.since(); return !!d && d < "2027-01-02"; };
  const caseNo = date => { let n = 0; for (let d = "2027-01-18"; d < date; d = addDays(d, 1)) if ([1, 4].includes(fromIso(d).getDay())) n++; return n; };
  /* a block as it is today: its level, how many questions and how long. Topics you added yourself are blocks too, "x-" and the topic */
  const block = b => Object.assign({ name: "Old block", what: "", mins: 10 }, BLOCK[b], Climb.block(b)), mins = rows => rows.reduce((n, b) => n + block(b).mins, 0), WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], many = n => WORD[n] || n;
  /* the blocks a day has before anyone leaves one out */
  const usual = date => { const w = fromIso(date).getDay(); return ["maths", "num", [1, 3, 5, 6].includes(w) ? "prob" : "seq", w === 5 && date < "2026-12-31" ? "redo" : "code", w === 4 ? "sjt" : "talk"]; };
  function planFor(date) {
    /* the blocks are there every day. On Saturday a mock counts instead, and on Sunday they're a bonus */
    const w = fromIso(date).getDay(), S = season(), late = S && date >= "2027-04-01", all = late ? ["maths", "num"] : usual(date), some = all.filter(b => Climb.wants(b, date)), rows = (some.length || Climb.extras(date).length ? some : all).concat(Climb.extras(date));
    if (w === 0) return { kind: "rest", rows, note: "Sunday is your day off. If you feel like it, the blocks are here anyway." };
    if (w === 6) {
      const weeks = Math.round((fromIso(date) - fromIso("2026-12-26")) / 6048e5), goal = Store.look("climb").goal, bank = goal === "trading" ? false : ["banking", "consulting", "big4"].includes(goal) || Math.abs(weeks) % 2 === 1;
      const short = bank ? "bank and consulting style, 32 minutes" : "trading firm style, 33 minutes"; return { kind: "mock", test: bank ? "mock-bank" : "mock-trading", rows, short, note: "A timed mock today, or the usual blocks. Either one counts." };
    }
    if (late) return { kind: "week", rows, note: `${mins(rows)} minutes to keep your speed up. Do a mock before each new test.` };
    let note = `${mins(rows)} minutes, in ${many(rows.length)} block${rows.length === 1 ? "" : "s"}.`;
    if (S && date >= "2027-01-18" && date <= "2027-02-14" && (w === 1 || w === 4)) { const n = rows.length; rows.push("case"); note = `${mins(rows)} minutes today: the usual ${many(n)} blocks, then a case.`; }
    if (S && date >= "2027-02-15") note = `${mins(rows)} minutes, in ${many(rows.length)} blocks. Got a test invite? Do that firm's test instead.`;
    return { kind: "week", rows, note };
  }
  const dayDoc = d => { const x = Store.get("day-" + d); x.blocks = x.blocks || {}; x.log = x.log || []; return x; };
  function save(date, id, result, daily) {
    const d = dayDoc(date); result.at = Date.now(); if (daily) { d.blocks[id] = result; const x = Climb.extras(date); if (x.length) d.add = x; const o = Climb.off(); if (o.length) d.off = o; else delete d.off; }
    d.log.push(Object.assign({ k: id, mode: daily ? "plan" : "free" }, ["score", "right", "total", "level"].reduce((o, k) => (result[k] !== undefined && (o[k] = result[k]), o), {})));
    d.log = d.log.slice(-80); Store.set("day-" + date, d);
  }
  const text = (id, x) => {
    if (!x) return "";
    if (id === "maths") return `Best ${x.score}`;
    if (x.set) return `${x.right} of ${x.total} solved`;
    if (id === "code" || id === "redo") return x.right ? (x.tries === 1 ? "Solved first try" : `Solved in ${x.tries} tries`) : "Not solved yet";
    if (id === "talk") return x.mark && x.mark.score ? `${x.mark.score} of 5` : x.said ? `Spoke for ${clockText(x.said)}` : "Done";
    if (id === "case") return "Done";
    return x.total ? `${x.right} of ${x.total}` : "Done";
  };
  const left = (date, p) => { const d = dayDoc(date); return (p || planFor(date)).rows.filter(b => !d.blocks[b]); };
  const done = (date, p) => ((p || planFor(date)).kind === "mock" && !!dayDoc(date).blocks.mock) || !left(date, p).length;
  return { block, mins, caseNo, usual, planFor, dayDoc, save, text, left, done, today };
})();
