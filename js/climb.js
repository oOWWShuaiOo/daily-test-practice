/* What makes the daily practice get harder. Every block has a level, and the level goes up when a block goes well: harder kinds of question, more of them, and less time for each.
   Coding climbs a path of its own (ladders.js): three problems a day that build on each other.
   It also looks after the topics you add to the daily yourself. All of it is saved in one document, "climb":
     lv    the level of each block                 low   the last day it went badly
     code  { at: the set for today, again: times it was repeated, done: when each set was last finished }
     add   the topics you added                    turn  1 when they take turns, one a day
     off   the usual blocks you left out */
window.Climb = (function () {
  "use strict";
  const { esc, icon, today, fromIso } = UI, C = { show: () => {} }, plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`;
  const doc = () => Store.get("climb"), look = () => Store.look("climb"), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- quick sums, ten levels ---------- */
  const GOAL = [0, 30, 30, 30, 30, 28, 26, 24, 22, 20, 18];      /* right answers in one round of two minutes */
  const SAYS = ["", "small numbers", "up to 100, and tables to 12", "bigger tables", "up to 100, and tables times two digits", "missing numbers too", "three digits and easy percentages", "fractions, and two digits times two digits", "decimals, percentages and fractions", "two steps in one sum", "two steps, with bigger numbers"];
  const fix = x => Math.round(x * 1e6) / 1e6, OPN = { gap: "Missing numbers", two: "Two-step sums" }, opName = k => OPN[k] || Gen.OPS[k] || "Sums";
  function sum(dice, lv) {
    const { int, pick } = Gen.kit(dice);
    const add = m => { const a = int(m > 200 ? 100 : 2, m), b = int(m > 200 ? 100 : 2, m); return { op: "add", q: `${a} + ${b}`, a: a + b }; }, sub = m => { const a = int(m > 200 ? 100 : 2, m), b = int(m > 200 ? 100 : 2, m); return { op: "sub", q: `${a + b} − ${a}`, a: b }; };
    const mul = (x1, x2, y1, y2) => { const x = int(x1, x2), y = int(y1, y2); return { op: "mul", q: dice() < .5 ? `${x} × ${y}` : `${y} × ${x}`, a: x * y }; }, div = (x1, x2, y1, y2) => { const x = int(x1, x2), y = int(y1, y2); return { op: "div", q: `${x * y} ÷ ${x}`, a: y }; };
    const gap = big => { if (dice() < .5) { const x = int(3, big ? 19 : 12), y = int(4, big ? 29 : 20); return { op: "gap", q: `${x} × ? = ${x * y}`, a: y }; } const t = int(20, big ? 400 : 90), u = int(11, big ? 99 : 60); return dice() < .5 ? { op: "gap", q: `? − ${u} = ${t}`, a: t + u } : { op: "gap", q: `${u} + ? = ${t + u}`, a: t }; };
    const pct = l => { const p = pick(l), b = int(2, 30) * (p % 5 ? 40 : 20); return { op: "pct", q: `${p}% of ${b}`, a: fix(p * b / 100) }; }, hard = op => Gen.sprintQ(dice, "hard", op);
    const two = big => { const x = int(3, big ? 15 : 9), y = int(big ? 11 : 4, big ? 29 : 12), c = int(big ? 21 : 5, big ? 99 : 40), k = pick(["+", "−", "p"]); if (k === "p") { const n = int(2, big ? 9 : 6), a = int(4, big ? 40 : 15), b = int(3, big ? 40 : 12); return { op: "two", q: `${n} × (${a} + ${b})`, a: n * (a + b) }; } if (k === "−" && c >= x * y) return two(big); return { op: "two", q: `${x} × ${y} ${k} ${c}`, a: k === "+" ? x * y + c : x * y - c }; };
    const MIX = [null,
      [() => add(50), () => sub(50), () => mul(2, 9, 2, 9), () => div(2, 9, 2, 9)],
      [() => add(100), () => sub(100), () => mul(2, 12, 2, 12), () => div(2, 12, 2, 12)],
      [() => add(100), () => sub(100), () => mul(2, 9, 2, 50), () => div(2, 9, 2, 50)],
      [() => Gen.sprintQ(dice, "std")],
      [() => add(100), () => sub(100), () => mul(2, 12, 2, 100), () => div(2, 12, 2, 100), () => gap(), () => add(500)],
      [() => add(900), () => sub(900), () => mul(3, 12, 11, 100), () => div(3, 12, 11, 100), () => gap(1), () => pct([5, 10, 20, 25, 50])],
      [() => add(980), () => sub(980), () => mul(11, 19, 11, 19), () => div(6, 15, 11, 40), () => gap(1), () => hard("pct"), () => hard("frc")],
      [() => hard(), () => hard(), () => hard(), () => gap(1)],
      [() => hard(), () => hard(), () => gap(1), () => two()],
      [() => hard("dec"), () => hard("frc"), () => mul(12, 49, 12, 49), () => pct([12.5, 15, 17.5, 35, 37.5, 45, 62.5, 85]), () => two(1), () => two(1)]
    ];
    return pick(MIX[clamp(lv, 1, 10)])();
  }
  /* four rounds: one to warm up, two at your level, one a step above */
  const roundLv = (lv, i) => clamp(lv + (i === 0 ? -1 : i > 2 ? 1 : 0), 1, 10);

  /* ---------- sets of questions ----------
     Kinds sorted from easy to hard, and for each level [how many questions, minutes, how many from each group]. Easy ones come first, so a block gets harder as it goes. */
  const NUM = [["change", "share", "perhead", "units", "ratio", "people"], ["margin", "points", "fx", "forecast", "net", "back", "index", "avg"], ["best", "weighted", "cross", "breakeven", "whatif", "grow", "speed", "jobs", "mixes"], ["fill", "tables"]];
  const SEQ = [["step", "times", "grow"], ["double", "prev", "twoops", "timesplus", "counter", "parts"], ["mixed", "powers", "primes"], ["hard"]];
  const PROB = [["atleast", "noreplace", "counting", "waits", "extremes"], ["bets", "reroll", "linear", "bayes", "turns"], ["race", "states", "ruin", "spread", "odd"], ["points", "walks", "facts", "brain", "games", "kelly"]];
  const STEPS = {
    num: [null, [7, 3, 0, 0], [7, 5, 0, 0], [6, 6, 2, 0], [4, 7, 4, 0], [3, 7, 6, 0], [2, 6, 8, 1], [1, 6, 9, 2], [1, 6, 10, 3], [0, 6, 12, 4], [0, 6, 14, 5]],
    seq: [null, [7, 3, 0, 0], [6, 5, 1, 0], [4, 6, 3, 0], [3, 6, 5, 1], [2, 5, 5, 3], [1, 5, 5, 5], [0, 5, 5, 7], [0, 4, 5, 9], [0, 3, 4, 12], [0, 2, 3, 15]],
    prob: [null, [4, 1, 0, 0], [2, 3, 0, 0], [1, 3, 1, 0], [1, 2, 2, 0], [0, 3, 2, 1], [0, 2, 2, 2], [0, 1, 3, 2], [0, 0, 3, 3]]
  };
  const WHAT = { num: "questions on tables, charts and word problems", seq: "of “what comes next?”", prob: "questions, with hints" }, MINS = 15;
  const TOPS = { maths: 10, num: 10, seq: 10, prob: 8, talk: 4 }, EXTRA = 5, top = b => (b === "code" ? Ladders.TOP : TOPS[b] || EXTRA), count = (b, lv) => STEPS[b][lv].reduce((a, x) => a + x, 0), need = n => Math.ceil(n * .8);
  /* one question of each kind in turn, kinds you miss more often first, and never the same question twice */
  function seqs(r, kinds, n, w) {
    const out = [], seen = new Set(); let pool = [];
    for (let i = 0; out.length < n && i < 600; i++) {
      if (!pool.length) pool = r.weighted(kinds, kinds.length, w); const k = pool.shift(), l = k === "hard" ? Make.seqMC(r.rng, 2, () => 1, true).slice(1).map(q => ({ k: "type", type: q.type, seq: q.seq, q: q.q, val: q.val, exact: true, ans: q.ans, hint: q.hint, why: q.why })) : Gen.sequences(r.rng, 1, t => (t === k ? 1e6 : 1e-6)).filter(q => q.type === k);
      l.forEach(q => { const id = q.seq.join(); if (!seen.has(id) && Math.abs(q.val) < 1e6) { seen.add(id); out.push(q); } });
    }
    return out;
  }
  function deal(b, dice, w, lv) {
    const r = Gen.kit(dice), n = STEPS[b][lv], groups = { num: NUM, seq: SEQ, prob: PROB }[b]; let qs;
    if (b === "seq") qs = groups.flatMap((g, i) => seqs(r, g, n[i], w));
    else { const T = Practice.get(b); qs = groups.flatMap((g, i) => { if (!n[i]) return []; const S = T.subs.filter(x => g.includes(x.id)); return Practice.build({ subs: S }, Practice.share(S, n[i], r), r); }); }
    /* the block's time, shared out by how long each kind takes */
    const pace = q => Math.max(45, q.pace || 60), all = qs.reduce((a, q) => a + pace(q), 0); qs.forEach(q => { q.pace = Math.round(pace(q) / all * MINS * 60); }); return { qs, secs: MINS * 60 };
  }

  /* ---------- interview questions, by how hard they are to answer well ---------- */
  const TALKS = [null, ["you", "why", "team"], ["hard", "lead", "self"], ["think", "client", "curve"], ["world", "tech", "ethic", "pitch", "brain"]], TALKN = ["", "about you, your reasons and teams", "mistakes, leading and judgement", "problems, clients and surprises", "markets, technical questions and pitches"];

  /* ---------- which level ---------- */
  /* before the first levelled day, start from how the last few days went */
  let memo = {};
  function guess(b) {
    const key = `${Store.look("attempts").n || 0}:${b}`; if (memo[key]) return memo[key]; const days = Store.days(); let lv = 1;
    if (b === "maths") {
      const l = days.flatMap(d => (d.log || []).filter(x => x.k === "maths" && !x.tap && x.score)), std = Math.max(0, ...l.filter(x => !x.level || x.level === "std").slice(-3).map(x => x.score)), hard = Math.max(0, ...l.filter(x => x.level === "hard").slice(-3).map(x => x.score));
      lv = !std && !hard ? 2 : [14, 20, 27, 36, 42].filter(x => std >= x).length + 1; if (hard >= 15) lv = Math.max(lv, 7);
    } else if (STEPS[b]) {
      const l = days.map(d => (d.blocks || {})[b]).filter(x => x && x.total && !x.lv).slice(-3), p = l.reduce((a, x) => a + x.right, 0) / l.reduce((a, x) => a + x.total, 0), t = l.reduce((a, x) => a + (x.secs || 0), 0) / l.reduce((a, x) => a + x.total, 0);
      if (l.length) lv = b === "prob" ? 1 + [.4, .7, .9].filter(x => p >= x).length : 1 + [.5, .7, .85].filter(x => p >= x).length + (p >= .85 && t < 32 ? 1 : 0);
    }
    memo = Object.keys(memo).length > 30 ? {} : memo; return (memo[key] = lv);
  }
  const level = b => (b === "code" ? codeSet().lv : clamp((look().lv || {})[b] || guess(b), 1, top(b))), has = b => !!TOPS[b] || b === "code" || !!(mine(b) && levelled(mine(b)));

  /* ---------- coding: which set is today's ---------- */
  const solvedAll = s => { const c = Store.look("code").solved || {}; return s.steps.every(x => c[x[0]]); };
  function after(i) {
    const S = Ladders.SETS, done = (look().code || {}).done || {}, up = S.findIndex((s, k) => k > i && !solvedAll(s)); if (up >= 0) return S[up];
    return S.find((s, k) => k !== i && !solvedAll(s)) || S.filter((s, k) => k !== i && s.lv > 4).sort((a, b) => (done[a.id] || "").localeCompare(done[b.id] || ""))[0];
  }
  const codeSet = () => Ladders.get((look().code || {}).at) || after(-1);
  /* all three without looking: the next set. First try all the way: one further. If not, the same set once more from a blank page, and after that it moves on anyway */
  function codeDone(id, steps) {
    const D = doc(), c = D.code = D.code || {}, s = Ladders.get(id), i = Ladders.at(id), good = steps.every(x => x.ok && !x.peek); c.done = c.done || {}; c.done[id] = today(); let to, same = 0;
    if (good || (c.again || 0) >= 1) { to = after(i); if (good && steps.every(x => x.tries <= 1) && Ladders.at(to.id) > i) { const far = after(Ladders.at(to.id)); if (Ladders.at(far.id) > i) to = far; } c.again = 0; if (!good) steps.filter(x => !x.ok).forEach(x => { if (!Steps.flagged(x.id)) Steps.flag(x.id); }); }
    else { to = s; same = 1; c.again = (c.again || 0) + 1; }
    c.at = to.id; Store.set("climb", D); return { lv: s.lv, to: to.lv, set: to.id, same, good: good ? 1 : 0, miss: steps.filter(x => !x.ok).length };
  }
  function codeMove(d) {
    const s = codeSet(), lv = clamp(s.lv + d, 1, Ladders.TOP), l = Ladders.SETS.filter(x => x.lv === lv), to = s.lv === lv ? (d > 0 ? after(Ladders.at(s.id)) : l[0]) : (d > 0 && l.find(x => !solvedAll(x))) || l[0], D = doc();
    D.code = Object.assign(D.code || {}, { at: to.id, again: 0 }); Store.set("climb", D);
  }

  /* ---------- the usual blocks, and the ones you left out ----------
     Probability and sequences share a place, and so do interview answers and Thursday's work scenarios. A past day remembers what was left out then. */
  const USUAL = [["maths", "Mental maths", "10 minutes", "maths"], ["num", "Numerical reasoning", "15 minutes", "num"], ["brain", "Probability and sequences", "One or the other, 15 minutes", "prob"], ["code", "Coding", "3 small steps in Python, 20 minutes", "code"], ["talk", "Interview answer", "Work scenarios on Thursdays, 10 minutes", "talk"]];
  const placeOf = b => ({ prob: "brain", seq: "brain", redo: "code", sjt: "talk" }[b] || b), off = () => look().off || [];
  const wants = (b, date) => { const d = Store.look("day-" + date), past = date < today(); return !(past ? d.off || [] : off()).includes(placeOf(b)) || (!past && !!(d.blocks || {})[b]); };
  /* set the whole thing at once, on the first visit, and what that day would look like */
  const shape = (o, add, goal) => { const D = doc(); D.off = o; D.add = add; if (goal) D.goal = goal; Store.set("climb", D); };
  const preview = (o, add, date) => { const l = Plan.usual(date).filter(b => !o.includes(placeOf(b))); return { names: l.map(b => Plan.block(b).name).concat(add.map(a => a.name)), mins: Plan.mins(l) + add.reduce((n, a) => n + extraMins(a), 0) }; };

  /* ---------- your own topics ---------- */
  /* the daily has these two in turns already, so an added one needs a name of its own */
  const MORE = { seq: "Extra number sequences", prob: "Extra probability" };
  const added = () => look().add || [], mine = b => (/^x-/.test(b) ? added().find(a => "x-" + a.id === b) || { id: b.slice(2), n: 5, gone: 1 } : null), topicOf = a => Practice.get(a.id);
  const pickOf = a => { const T = topicOf(a), ids = T.subs.map(x => x.id), some = (a.subs || []).filter(x => ids.includes(x)), subs = some.length ? some : ids; return { subs, all: subs.length === ids.length, n: a.n }; };
  const levelled = a => { const T = topicOf(a); return !!T && !T.bank && T.subs.some(x => !x.part && pickOf(a).subs.includes(x.id)); }, PACE = [0, 1.3, 1.1, .95, .8, .65];
  const extraMins = a => { const T = topicOf(a); return T ? Math.max(2, Math.round(Practice.secs(T, pickOf(a)) * (levelled(a) ? PACE[level("x-" + a.id)] : 1) / 60)) : 5; };
  /* the ones for this day. When they take turns, the date decides whose turn it is */
  function live(date) { const l = added(); if (!l.length) return []; return (look().turn && l.length > 1 ? [l[Math.round(fromIso(date).getTime() / 864e5) % l.length]] : l).map(a => "x-" + a.id); }
  function extras(date) { const d = Store.look("day-" + date); if (date < today()) return d.add || []; const l = live(date); return l.concat(Object.keys(d.blocks || {}).filter(b => /^x-/.test(b) && !l.includes(b))); }

  /* ---------- what a block is today ---------- */
  function block(b) {
    if (b === "maths") { const lv = level(b); return { what: `Level ${lv}: ${SAYS[lv]}`, opt: { rounds: 4, lv } }; }
    if (STEPS[b]) { const lv = level(b); return { what: `Level ${lv}: ${count(b, lv)} ${WHAT[b]}`, mins: MINS, opt: { n: count(b, lv), lv } }; }
    if (b === "talk") { const lv = level(b); return { what: `Level ${lv}: ${TALKN[lv]}`, opt: { lv, only: TALKS[lv] } }; }
    if (b === "code") { const s = codeSet(); return { what: `Level ${s.lv}: ${s.name[0].toLowerCase() + s.name.slice(1)}, in 3 small steps`, mins: 20, opt: { trio: s.id } }; }
    const a = mine(b); if (!a) return null; const T = topicOf(a);
    return { name: T ? MORE[a.id] || T.name : a.name || "A topic you added", what: T ? `${levelled(a) ? `Level ${level(b)}: ` : ""}${plural(a.n, T.word)}` : "Not loaded yet", mins: extraMins(a), test: "mix-" + a.id, opt: {} };
  }
  /* what to start it with. The questions of an added topic are picked at that moment */
  const optOf = b => { const a = mine(b), B = Plan.block(b); if (!a) return B.opt; const T = topicOf(a); return T ? Object.assign(Practice.plan(T, pickOf(a)), levelled(a) ? { lv: level(b) } : {}, { mins: B.mins }) : {}; };
  const lookOf = b => { const a = mine(b), T = a && topicOf(a); return T ? [T.ic, T.k] : ["practice", "games"]; };
  /* what it takes to go up from here */
  function goal(b, lv) {
    if (b === "maths") return `Get ${GOAL[lv]} in one of the last three rounds to go up.`; if (STEPS[b]) return `Get ${need(count(b, lv))} of ${count(b, lv)} right without a hint, in ${MINS} minutes, to go up.`;
    if (b === "talk") return "Get 4 out of 5, or answer three at this level, to go up."; if (b === "code") return "Solve all three without looking at the answer to go on to the next set."; const a = mine(b); return a ? `Get ${need(a.n)} of ${a.n} right without a hint, in time, to go up.` : "";
  }

  /* ---------- after a block ---------- */
  function finish(r) {
    const b = r.block; if (r.opt.trio) return codeDone(r.opt.trio, r.parts.map(P => ({ id: P.home, ok: P.won ? 1 : 0, tries: P.all || 0, peek: P.peek ? 1 : 0 }))); const lv = r.opt.lv; if (!lv) return null;
    let up = 0, bad = 0; const D = doc(), secs = r.parts.reduce((n, P) => n + P.spent, 0); D.lv = D.lv || {}; D.low = D.low || {};
    if (b === "maths") { const best = Math.max(0, ...r.parts[0].done.slice(1).map(x => x.n)), g = GOAL[lv]; up = best >= g * 1.3 ? 2 : best >= g ? 1 : 0; bad = best < g / 2; }
    else if (b === "talk") { const P = r.parts[0]; D.said = (D.said || 0) + 1; if ((P.mark && P.mark.score >= 4) || D.said >= 3) { up = 1; D.said = 0; } }
    else {
      const sets = r.parts.filter(P => P.kind === "set"), n = sets.reduce((a, P) => a + P.qs.length, 0), ok = sets.reduce((a, P) => a + P.qs.reduce((x, q, i) => { const y = P.ans[i] || {}; return x + (y.hint || y.gave || !(y.s >= 0) ? 0 : y.s); }, 0), 0), lim = (STEPS[b] ? MINS : r.opt.mins || 10) * 60, any = sets.reduce((a, P) => a + P.ans.reduce((x, y) => x + (y && !y.gave && y.s >= 0 ? y.s : 0), 0), 0);
      if (!n) return null; up = ok >= need(n) && secs <= lim * 1.05 ? (ok >= n && secs <= lim * .7 ? 2 : 1) : 0; bad = any < n / 2;
    }
    const now = (D.lv[b] = D.lv[b] || lv); /* two different days, one after the other */
    if (up) { D.lv[b] = clamp(now + up, 1, top(b)); D.low[b] = 0; } else if (!bad) D.low[b] = 0; else if (!D.low[b] || D.low[b] === r.date) D.low[b] = r.date; else { D.lv[b] = Math.max(1, now - 1); D.low[b] = 0; }
    Store.set("climb", D); return { lv, to: D.lv[b] };
  }
  const meter = (lv, of) => `<i class="rungs2" role="img" aria-label="Level ${lv} of ${of}">${Array.from({ length: of }, (_, i) => `<b class="${i < lv ? "on" : ""}"></b>`).join("")}</i>`;
  /* the card under a result: did the level change, and what's next */
  function Card(e, fresh) {
    const u = e.climb; if (!u) return ""; const b = e.block, name = Plan.block(b).name, of = top(b); let h, t;
    if (b === "code") {
      const s = Ladders.get(u.set); if (!s) return ""; h = u.same ? "Same three again tomorrow" : u.to > u.lv ? `Level ${u.to}: ${Ladders.LEVELS[u.to]}` : u.to < u.lv ? "Back to some you skipped" : u.good ? "On to the next set" : "Moving on";
      t = u.same ? "From a blank page this time. Most people need to write a new idea twice before it sticks." : `Next: ${s.name.toLowerCase()}.${u.miss ? ` ${u.miss === 1 ? "The one you didn't get is" : "The ones you didn't get are"} flagged, so you can come back to ${u.miss === 1 ? "it" : "them"} with some easier ones first.` : ""}`;
    } else { h = u.to > u.lv ? "Level up!" : u.to < u.lv ? `Level ${u.to} next time` : `You're on level ${u.to}`; t = u.to > u.lv ? `${name} is now level ${u.to} of ${of}. ${u.to >= of ? "That's the top." : /^x-/.test(b) ? "You get a little less time for each one from now on." : "Expect harder questions next time."}` : u.to < u.lv ? "A step back, so it's possible again. You'll be up here soon." : u.to >= of ? "That's the top level." : goal(b, u.to); }
    return `<section class="card climbed ${u.to > u.lv ? "rose" : ""}" ${u.to > u.lv && fresh ? "data-party" : ""}><div><h2>${esc(h)}</h2><p>${esc(t)}</p></div>${meter(u.to, of)}</section>`;
  }

  /* ---------- pages ---------- */
  let change = 0, openTopic = "", openParts = "";
  const usual = date => [...new Set(["maths", "num", "seq", "prob", "code", "talk"].filter(b => !off().includes(placeOf(b))).concat(live(date).filter(has)))];
  function Levels() {
    const l = usual(today()); return `<section class="card levels"><div class="top"><h2>Your levels</h2><button class="quiet" data-act="lvopen" aria-expanded="${!!change}">${change ? "Done" : "Change"}</button></div><p class="tell">${change ? "Too easy or too hard? Set it yourself." : "Do well and a block gets harder. Two bad days in a row and it eases off."}</p><ul>${l.map(b => { const lv = level(b), of = top(b), n = Plan.block(b).name; return `<li><span>${esc(n)}</span>${change ? `<span class="stepper"><button data-act="lvset" data-v="${b}:-1" aria-label="${esc(n)}: easier" ${lv <= 1 ? "disabled" : ""}>−</button><b>${lv}</b><button data-act="lvset" data-v="${b}:1" aria-label="${esc(n)}: harder" ${lv >= of ? "disabled" : ""}>+</button></span>` : `${meter(lv, of)}<em>${lv} of ${of}</em>`}</li>`; }).join("")}</ul></section>`;
  }
  const IN = ["maths", "num", "code", "talk", "mix"], free = T => !IN.includes(T.id), isIn = id => added().some(a => a.id === id), counts = T => T.counts.slice(0, 4), mins = date => Plan.mins(Plan.planFor(date).rows);
  function Page() {
    const l = added(), date = today(), turn = !!look().turn, G = [...new Set(Practice.all().map(T => T.group))];
    const row = a => {
      const T = topicOf(a), few = T && T.subs.length < 8, pick = T && (openParts === a.id || !pickOf(a).all); if (!T) return `<li><div class="top"><b>${esc(a.name || "A topic")}</b><button data-act="ddel" data-v="${a.id}">Remove</button></div></li>`; const S = pickOf(a), on = openTopic === a.id;
      return `<li class="k-${T.k} ${on ? "on" : ""}"><button class="mytopic" data-act="dopen" data-v="${a.id}" aria-expanded="${on}"><i class="tic">${icon(T.ic)}</i><span><b>${esc(T.name)}</b><small>${plural(a.n, T.word)}, ${S.all ? "every part" : `${S.subs.length} of ${T.subs.length} parts`}, about ${plural(extraMins(a), "minute")}</small></span>${icon("right")}</button>
        ${on ? `<div class="inside"><h3>How many a day?</h3><p class="chips mins">${counts(T).map(n => `<button class="chip ${a.n === n ? "on" : ""}" data-act="dcount" data-v="${a.id}:${n}" aria-pressed="${a.n === n}">${n}</button>`).join("")}</p>${T.subs.length > 1 ? `<h3>Which parts?</h3><p class="chips small"><button class="chip ${S.all ? "on" : ""}" data-act="dsub" data-v="${a.id}:" aria-pressed="${S.all}">Every part</button>${few || pick ? "" : `<button class="chip" data-act="dparts">Choose parts</button>`}${!few && !pick ? "" : T.subs.map(x => { const p = !S.all && S.subs.includes(x.id); return `<button class="chip ${p ? "on" : ""}" data-act="dsub" data-v="${a.id}:${x.id}" aria-pressed="${p}">${esc(x.n)}</button>`; }).join("")}</p>` : ""}<p class="row"><button data-act="ddel" data-v="${a.id}">Take it out of the daily</button></p></div>` : ""}</li>`;
    };
    return `${Pages.crumbs([["Daily practice", "daily"], ["Your topics"]])}<header class="page"><h1>What's in your daily</h1><p class="lead">Keep the blocks you need, and add any other topic. Today is about ${mins(date)} minutes.</p></header>
    <section class="card keepers"><div class="top"><h2>The usual blocks</h2><a class="btn go" href="#daily">Back to today</a></div><ul>${USUAL.map(([k, n, s, ic]) => { const on = !off().includes(k), only = on && off().length === USUAL.length - 1 && !l.length; return `<li class="k-${Pages.lookAt(ic)[1]} ${on ? "" : "out"}"><i class="tic">${icon(ic)}</i><span><b>${n}</b><small>${s}</small></span><button data-act="dkeep" data-v="${k}" role="switch" aria-checked="${on}" aria-label="${n}" ${only ? "disabled" : ""}><i></i></button></li>`; }).join("")}</ul></section>
    <section class="card mytopics"><div class="top"><div><h2>Your topics</h2><p>${l.length ? (turn ? "One of these each day, in turns." : "All of these, every day.") : "Nothing added yet. Pick one below."}</p></div></div>
      ${l.length > 1 ? `<p class="chips small" role="group" aria-label="How often"><button class="chip ${turn ? "" : "on"}" data-act="dturn" data-v="0" aria-pressed="${!turn}">All of them, every day</button><button class="chip ${turn ? "on" : ""}" data-act="dturn" data-v="1" aria-pressed="${turn}">One a day, in turns</button></p>` : ""}${l.length ? `<ul>${l.map(row).join("")}</ul>` : ""}</section>
    <section class="pick-track"><h2>Add a topic</h2><div class="accs">${G.map(g => { const t = Practice.all().filter(T => T.group === g && free(T)); return t.length ? Pages.group("dd-" + g, g, plural(t.length, "topic"), `<ul class="tcards">${t.map(T => { const on = isIn(T.id); return `<li><button class="tcard addt k-${T.k} ${on ? "did" : ""}" data-act="${on ? "ddel" : "dadd"}" data-v="${T.id}" aria-pressed="${on}"><i class="tic">${icon(T.ic)}</i><span><b>${esc(T.name)}</b><small>${esc(T.s)}</small></span><span class="bits"><em>${on ? `${icon("check")}In your daily` : "Add"}</em></span></button></li>`; }).join("")}</ul>`, g === G[0]) : ""; }).join("")}</div></section>`;
  }
  /* on a topic's own page */
  const Offer = T => (!free(T) ? "" : `<section class="card"><h2>Every day?</h2>${isIn(T.id) ? `<p>This is in your daily practice.</p><p class="row"><a class="btn" href="#mydaily">Change or remove it</a></p>` : `<p>Put it in your daily practice, with the parts you've picked here.</p><p class="row"><button data-act="daddp" data-v="${T.id}">Add to my daily practice</button></p>`}</section>`);

  const save = f => { const D = doc(); D.add = D.add || []; f(D); Store.set("climb", D); C.show(); }, put = (id, n, subs) => { const T = Practice.get(id), l = counts(T), S = { subs: T.subs.map(x => x.id) }, short = l.filter(x => Practice.secs(T, Object.assign({ n: x }, S)) <= 600), k = l.includes(n) ? n : n > l[l.length - 1] ? l[l.length - 1] : short[short.length - 1] || l[0]; openTopic = id; save(D => { if (!D.add.some(a => a.id === id)) D.add.push(Object.assign({ id, n: k, name: T.name }, subs ? { subs } : {})); }); };
  const act = {
    lvopen() { change = change ? 0 : 1; C.show(); },
    lvset(v) { const i = v.lastIndexOf(":"), b = v.slice(0, i), d = +v.slice(i + 1); if (b === "code") codeMove(d); else { const D = doc(); D.lv = Object.assign(D.lv || {}, { [b]: clamp(level(b) + d, 1, top(b)) }); D.low = Object.assign(D.low || {}, { [b]: 0 }); if (b === "talk") D.said = 0; Store.set("climb", D); } C.show(); },
    dkeep(k) { save(D => { const o = (D.off || []).filter(x => USUAL.some(u => u[0] === x)); D.off = o.includes(k) ? o.filter(x => x !== k) : o.length < USUAL.length - 1 || D.add.length ? o.concat(k) : o; }); },
    dadd: id => put(id), daddp(id) { const S = Practice.state(id), T = Practice.get(id); put(id, S.n, S.subs.length && S.subs.length < T.subs.length ? S.subs : null); },
    ddel(id) { save(D => { D.add = D.add.filter(a => a.id !== id); if (!D.add.length && (D.off || []).length >= USUAL.length) D.off = D.off.slice(1); }); }, dparts() { openParts = openTopic; C.show(); }, dopen(id) { openParts = ""; openTopic = openTopic === id ? "" : id; C.show(); }, dturn(v) { save(D => { D.turn = +v; }); },
    dcount(v) { const i = v.indexOf(":"); save(D => { D.add.find(a => a.id === v.slice(0, i)).n = +v.slice(i + 1); }); },
    /* the first tap picks just that part. Later taps add or take away, and none left means all of them */
    dsub(v) { const i = v.indexOf(":"), id = v.slice(0, i), x = v.slice(i + 1); save(D => { const a = D.add.find(y => y.id === id), had = a.subs || []; const l = !x ? [] : had.includes(x) ? had.filter(y => y !== x) : had.concat(x); if (l.length && l.length < Practice.get(id).subs.length) a.subs = l; else delete a.subs; }); }
  };
  return Object.assign(C, { sum, roundLv, GOAL, opName, deal, makes: b => !!STEPS[b], level, top, block, optOf, look: lookOf, goal, finish, Card, Levels, Page, Offer, extras, meter, act, codeSet, codeMove, has, STEPS, need, USUAL, off, wants, shape, preview });
})();
