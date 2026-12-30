/* Drill Sergeant: hot potato with questions, for up to eight. The rocks stand in a circle with a drill in the middle, and he points at one of them at a time.
   Get your question right and he moves on to the next rock straight away. Get it wrong and you get another one, and he's still pointing at you. All the while he's
   getting angrier, and nobody knows when he'll go off. Whoever he's pointing at when he does loses a heart. No hearts left and you're out, and the last rock left wins.
   What makes it a contest: three right in a row (on anyone's turn, because you can answer along while you wait) gets you a card to mess with the others, or a hard
   hat that takes one hit. What makes it different every time: every second round he shouts an order that changes the rules until he goes off.
   What makes it stick: going off always says why, the question you were caught on comes back later and getting it right wins the heart back, and the result lists
   what to learn. Computer rocks fill the circle. Friends play through a live room (live.js), which only works on the website. The answers go through run.js like
   any other set of questions, so what you miss still goes on your review list. The drawing is in drill.js, and what everybody says is in jokes.js.

   How a game with friends stays the same for everyone: only one rock is ever on the spot, so only that person's own app says how their question went and who's
   next. It writes that, with everybody's hearts, in their line in the room (write and read, below). When he goes off, his orders and what the computer rocks do
   are all worked out from the same number as the questions. */
window.Sarge = (function () {
  "use strict";
  const { $, esc, icon, exhibits, paras } = UI, HEARTS = [1, 2, 3], MOST = 8, FULL = 5, SWING = .55, PASS = .4, OOPS = 1.5, QUICK = .35, WORD = 2.2, ROW = 3, HAND = 2, NOBODY = 15, HOLD = 2.4, PARTY = 4.4;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, fine = () => matchMedia("(pointer:fine)").matches, hex = (v, n) => Math.max(0, Math.round(v)).toString(16).padStart(n, "0").slice(-n), plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`, th = n => Fall.th(n), eight = f => Array.from({ length: MOST }, (_, i) => f(i));
  /* the computer: how often it's right, how much of the time it takes, how often it answers along and plays a card, and how much time everybody gets */
  const LV = { easy: { w: "Easy", s: "Four choices, a patient drill, rocks that panic", ok: .74, t: [.26, .75], along: .1, card: .08, time: 1.25 }, mid: { w: "Medium", s: "Four choices, steadier rocks", ok: .86, t: [.16, .52], along: .14, card: .15, time: 1 }, hard: { w: "Hard", s: "Type the numbers, very sharp rocks", ok: .92, t: [.14, .48], along: .18, card: .17, time: 1.1 } }, LVS = Object.keys(LV);
  /* how a question went: right, wrong, he went off, or its owner has gone. 4 more when a hard hat took the hit */
  const OK = 0, WRONG = 1, LATE = 2, LEFT = 3, SAVED = 4;
  /* the cards. You play them on your own turn, and the first three move him on without an answer */
  const SKIP = 1, BACK = 2, SEND = 3, TWICE = 4, CARDS = [null, { n: "Skip", s: "No answer", k: "s", i: "right" }, { n: "Send back", s: "Back he goes", k: "b", i: "left" }, { n: "Pick a rock", s: "You choose", k: "p", i: "p2" }, { n: "Double", s: "Two for them", k: "d", i: "twice" }];
  /* his orders */
  const TURN = 1, FAST = 2, DARK = 3, KIT = 4, ANY = 5, ORDERS = ["", "About turn", "Double time", "Lights out", "Free cards", "No order"], ORDERED = ["", "Now he goes backwards.", "He'll go off sooner.", "You can't see his mood.", "Everybody gets one.", "Anyone could be next."];

  /* ---------- the questions, and how long you get. One list for everyone, and turn n is question n ---------- */
  const fresh = d => Store.fair(() => Clash.deal(Duel.dice(d.s, 0), Duel.setup(d))).map(Choices.back);
  function grow(g, n) { while (g.qs.length < n + 3) { const l = Clash.more({ qs: g.qs }, Duel.setup(g.d)); g.qs = g.qs.concat(l.length ? l : g.qs.slice(0, 8)); } }
  const askOf = (g, n) => { grow(g, n); return g.qs[n]; }, last = g => g.st.two ? .88 : 1;      /* a little less time once there are only two left */
  /* how long an ordinary person needs for a question, in seconds. Everything about the time comes from this */
  const given = q => { const p = q.pace || 45; return lim(4 + .7 * (p > 20 ? 20 + (p - 20) / 2 : p), 7.5, 25) + (q.k === "type" ? 1.5 : 0); }, hurry = k => Math.max(.5, 1 - .035 * (k - 1)), scale = g => (LV[g.d.lv] || LV.mid).time * hurry(g.st.fz.k);
  /* computer rocks are quicker on the long ones, so you're not left waiting */
  const span = (g, i, q) => { const u = given(q); return g.seats[i].bot ? Math.min(u, 5.2 + u * .22) : u; };
  /* the least you get when he turns to you, however angry he already is. Computer rocks get less. Every time it's needed in a round it gets shorter, or a circle of quick
     people could keep him going for ever */
  const grace = (g, n) => { const b = g.seats[g.st.who].bot, f = Math.pow(.8, g.st.fz.x || 0); return Math.max(b ? 1.5 : 2.4, Math.max(b ? 1.8 : 3.4, span(g, g.st.who, askOf(g, n)) * (b ? .36 : .62) * scale(g)) * f * (g.st.need > 1 ? 1.6 : 1)); };
  /* every second time he starts again, he shouts an order. All five come round before one is repeated */
  function orderOf(g, k) { if (k < 2 || k % 2) return 0; const r = Duel.dice(g.d.s, 498), o = [1, 2, 3, 4, 5].map(o => [r(), o]).sort((a, b) => a[0] - b[0])[(k / 2 - 1) % 5][1]; return alive(g).length > 2 ? o : o === TURN ? FAST : o === ANY ? DARK : o; }
  /* a new round: how long until he goes off, which nobody is told, and the longest it could have been, which is what the temper bar shows */
  function light(g) { const st = g.st, k = st.fz.k + 1, o = orderOf(g, k), q = askOf(g, st.n), l = alive(g), u = l.reduce((a, i) => a + span(g, i, q), 0) / l.length; st.fz = { k, a: st.at, o, end: 0, long: 0 }; const m = u * scale(g) * (st.two ? .86 : 1) * (o === FAST ? .6 : 1); st.fz.end = r1(st.at + m * (.95 + 1.6 * Duel.dice(g.d.s, 7000 + k)())); st.fz.long = r1(m * 2.55); if (o === TURN) st.dir = -st.dir; if (o === KIT) kit(g); }
  /* after he's gone off there's time to read why */
  const pause = g => lim(2.8 + ((g.qs[g.st.n] || {}).why || "").length / 34, 3.6, 6);

  /* ---------- the game that's on now. st is the part that's saved with the run ---------- */
  let G = null;
  const zero = n => Array(n).fill(0), blank = (d, n) => ({ n: 0, who: -1, prev: -1, at: SWING, res: null, nx: 0, two: 0, again: 0, dir: 1, need: 1, pop: 1, fz: { k: 0, a: 0, o: 0, end: 0, long: 1 }, hand: [], arm: 0, h: Array(n).fill(d.o), out: zero(n), hat: zero(n), row: zero(n), by: Array(n).fill(-1), miss: Array(n).fill(-1), was: null, hold: 0, pub: null, fun: { hit: zero(n), wild: zero(n), hat: zero(n), quick: zero(n), did: zero(n), got: zero(n), back: zero(n), ok: zero(n) } });
  /* everyone who joined, in an order that all their apps agree on, then computer rocks up to five, then the lot shuffled round the circle */
  function seats(d, people) {
    const l = people.slice(0, MOST), dice = Duel.dice(d.s, 499), names = Fall.ROCKS.map(([n, k]) => [n, k, dice()]).sort((a, b) => a[2] - b[2]).filter(x => !l.some(p => p.n === x[0])); let at = 0; while (l.length < FULL) { const x = names[at++]; l.push({ bot: 1, n: x[0], k: x[1], q: dice() }); }
    return l.map(p => [dice(), p]).sort((a, b) => a[0] - b[0]).map(([, p], i) => Object.assign({}, p, { i }));
  }
  function build(d, people, st, more) {
    const l = seats(d, people), g = Object.assign({ d, key: Duel.keyOf(d), seats: l, me: l.findIndex(s => s.me), qs: [], log: [] }, more); if (!g.qs.length) g.qs = fresh(d); g.st = st && st.fz ? st : blank(d, l.length);
    if (g.st.who < 0) begin(g, Math.floor(Duel.dice(d.s, 497)() * l.length), 0); return g;
  }
  const alive = g => g.seats.filter(s => !g.st.out[s.i]).map(s => s.i), over = g => g.st.out.includes(1), step = (g, i) => { const N = g.seats.length; if (g.st.fz.o === ANY && !g.st.pop) { const l = alive(g).filter(j => j !== i); if (l.length) return l[Math.floor(Duel.dice(g.d.s, 11000 + g.st.n)() * l.length)]; } for (let k = 1; k <= N; k++) { const j = (i + (k * g.st.dir + N * 9)) % N; if (!g.st.out[j]) return j; } return i; };
  /* on your own, the clock waits while you read why you missed one */
  const clock = g => { const t = ((g.solo ? Date.now() : Race.now()) - g.start) / 1000; return g.st.hold && g.st.res ? Math.min(t, g.st.res.t + HOLD) : t; };
  const note = (g, k, i, t, more) => { g.log.push(Object.assign({ k, i, t, id: `${k}${g.st.n}.${i}` }, more)); if (g.log.length > 80) { g.log.shift(); g.cut = (g.cut || 0) + 1; } };

  /* ---------- turns ---------- */
  /* rock i is on the spot from t. same: they got one wrong or owe another, so it's still them. The question they were first caught on comes back once a few others
     have been by, and getting it right wins the heart back */
  function begin(g, i, t, same) {
    const st = g.st, m = st.miss[i]; st.who = i; st.at = r1(t + (same ? .1 : SWING)); st.res = null; st.again = 0; st.two = alive(g).length === 2 ? 1 : 0; grow(g, st.n); if (!same) st.arm = 0;
    if (!same && !g.seats[i].bot && m >= 0 && st.n - m >= 5 && st.h[i] < g.d.o) { g.qs[st.n] = Object.assign({}, g.qs[m]); st.miss[i] = -2; st.again = 1; }
    if (st.pop) { st.pop = 0; light(g); note(g, "round", i, t, { o: st.fz.o, first: st.two && !st.pair ? 1 : 0 }); if (st.two) st.pair = 1; } else if (!same) { const least = r1(st.at + grace(g, st.n)); if (least > st.fz.end) { st.fz.end = least; st.fz.x = (st.fz.x || 0) + 1; } }
  }
  /* what a computer rock does with question n: sometimes it plays a card, and otherwise it answers. On a long question it's quicker than it needs to be, so you're not left waiting */
  function plan(g, n, i) {
    const L = LV[g.d.lv] || LV.mid, r = Duel.dice(g.d.s, 1000 + n), most = span(g, i, askOf(g, n)), x = L.t[0] + (L.t[1] - L.t[0]) * r(), ok = r() < L.ok + (g.seats[i].q - .5) * .16, c = r(), y = r(), many = alive(g).length > 2;
    if (n > 4 && many && c < L.card) { const card = y < .3 ? SKIP : y < .6 ? BACK : SEND; return { r: OK, t: r1(.9 + r() * .9), card, go: card === SEND ? choose(g, i) : -1 }; }
    return { r: ok ? OK : WRONG, t: r1(Math.max(1.1, x * most)), twice: ok && n > 4 && c > 1 - L.card * .5 ? 1 : 0 };
  }
  /* who a computer rock sends him to: whoever did it to them, or the weakest, or the strongest, or just anyone */
  function choose(g, i) { const st = g.st, r = Duel.dice(g.d.s, 9000 + st.n), l = alive(g).filter(j => j !== i), x = r(), y = r(); if (l.includes(st.by[i]) && x < .5) return st.by[i]; const v = l.map(j => st.h[j] + st.hat[j]), want = x > .85 ? -1 : (x < .5 ? x < .25 : x < .68) ? Math.min(...v) : Math.max(...v), best = want < 0 ? l : l.filter((j, k) => v[k] === want); return best[Math.floor(y * best.length)]; }
  /* the ones who aren't on the spot answer along now and then */
  function along(g, who) { const L = LV[g.d.lv] || LV.mid, st = g.st; g.seats.forEach(s => { if (!s.bot || s.i === who || st.out[s.i]) return; const r = Duel.dice(g.d.s, 20000 + st.n * 8 + s.i); if (r() < L.along) streak(g, s.i, r() < L.ok); }); }
  /* three right in a row: a card, or a hard hat. Gives what you won: 1 to 4 for a card, 5 for a hat. Computer rocks only ever win hats, because their cards are up to the dice */
  const PRIZE = 5;
  function streak(g, i, ok) { const st = g.st; st.row[i] = ok ? Math.min(ROW, st.row[i] + 1) : 0; if (st.row[i] < ROW) return 0; const x = Duel.dice(g.d.s, 30000 + st.n * 8 + i)(), bot = g.seats[i].bot; if (!st.hat[i] && (bot ? x < .2 : x < .22 || st.hand.length >= HAND)) { st.row[i] = 0; st.hat[i] = 1; note(g, "hat", i, clock(g)); return PRIZE; } if (bot) { st.row[i] = 0; return 0; } if (i !== g.me || st.hand.length >= HAND) return 0; st.row[i] = 0; const y = x < .22 ? x / .22 : (x - .22) / .78; return give(g, 1 + Math.floor(y * 3.999)); }
  /* never the same card twice */
  const give = (g, c) => { const h = g.st.hand; while (h.includes(c)) c = c % 4 + 1; h.push(c); return c; };
  function kit(g) { const st = g.st; if (st.out[g.me] || st.hand.length >= HAND) return; give(g, 1 + Math.floor(Duel.dice(g.d.s, 31000 + st.fz.k * 8 + g.me)() * 3.999)); }

  /* how a question ends. o: the card played and who it was sent to, twice when a double went with it, guess when that person's app never said (so it's taken as him going off),
     and is, which is what their own app says happened */
  function settle(g, r, t, o) {
    o = o || {}; const st = g.st, i = st.who, F = st.fun, card = o.card || 0; if (st.res || over(g)) return; t = r1(t); const quick = r === OK && !card && t - st.at <= QUICK * given(askOf(g, st.n)), pop = r === LATE || r === LEFT; if (r === LATE && st.hat[i]) { st.hat[i] = 0; r += SAVED; F.hat[i]++; }
    let back = 0; if (r === OK && !card) { F.ok[i]++; if (quick) F.quick[i]++; if (st.again && st.h[i] < g.d.o) { st.h[i]++; back = 1; F.back[i]++; } } if (r === WRONG) F.wild[i]++; if (r === LATE) { if (st.miss[i] === -1) st.miss[i] = st.n; st.h[i]--; F.hit[i]++; } if (r === LEFT) st.h[i] = 0;
    if (g.seats[i].bot && !card && (r === OK || r === WRONG)) streak(g, i, r === OK); along(g, i);
    if (st.h[i] <= 0 && !st.out[i]) { st.h[i] = 0; st.out[i] = alive(g).length; const l = alive(g); if (l.length === 1) st.out[l[0]] = 1; if (i === g.me) st.gone = t; }
    /* who's next */
    let go = i, need = st.need; if (pop) { st.pop = 1; need = 1; go = step(g, i); } else if (r === OK) { if (!card && need > 1) need--; else { need = 1; if (card === BACK) { st.dir = -st.dir; go = st.prev >= 0 && !st.out[st.prev] && st.prev !== i ? st.prev : step(g, i); } else go = card === SEND && o.go >= 0 ? o.go : step(g, i); if (o.twice) need = 2; } }
    if (o.is) { go = o.is.go; need = o.is.need; st.dir = o.is.dir; } if (over(g)) go = -1;
    st.res = { n: st.n, who: i, r, t, go, need, card, twice: need > 1 && go !== i ? 1 : 0, guess: o.guess ? 1 : 0, quick: quick ? 1 : 0, back, pop: pop ? 1 : 0 }; st.nx = r1(t + (pop ? pause(g) : r === OK ? PASS : OOPS));
    if (card) F.did[i]++; if (st.res.twice) F.did[i]++; if (card === SEND || card === BACK) { F.got[go]++; }
    note(g, r === OK ? (card ? "card" : "ok") : r === WRONG ? "wrong" : r === LEFT ? "left" : r >= SAVED ? "clang" : "hit", i, t, { r, card, to: go, twice: st.res.twice, grudge: go >= 0 && st.by[i] === go ? 1 : 0, out: st.out[i], back, end: over(g) ? 1 : 0 }); if (go >= 0 && (card === SEND || card === BACK)) st.by[go] = i;
    if (i === g.me) { if (g.solo) st.hold = pop ? 1 : 0; else st.pub = write(g); }
  }
  /* one thing at a time, so the same things happen in the same order however slow a device is. Gives true while there's more to do */
  function advance(g, t) {
    const st = g.st; if (st.res) { if (over(g) || st.hold || t < st.nx) return false; const { who, go, need, pop } = st.res, to = go >= 0 && !st.out[go] ? go : step(g, who), same = to === who && !pop; st.was = { n: st.n, who }; st.n++; st.need = need; if (!same) st.prev = who; begin(g, to, st.nx, same); if (!same) note(g, "turn", to, st.nx, { two: st.two, again: st.again, need }); return true; }
    const s = g.seats[st.who], end = st.fz.end; if (s.bot) { const x = plan(g, st.n, st.who), at = r1(st.at + x.t); if (t < Math.min(at, end)) return false; if (at >= end) settle(g, LATE, end); else settle(g, x.r, at, x); return true; }
    if (s.i === g.me) { if (t < end) return false; settle(g, LATE, end); return true; }
    if (s.on === false && t >= st.at + 5) { settle(g, LEFT, st.at + 5, { guess: 1 }); return true; } if (t < end + WORD) return false; settle(g, LATE, end, { guess: 1 }); return true;
  }
  /* against the computer the rest can be played out at once, so the result is known as soon as you're out */
  function rest(g) { const x = Object.assign({}, g, { st: JSON.parse(JSON.stringify(g.st)), qs: g.qs.slice(), log: [] }); x.st.hold = 0; for (let i = 0, t = clock(g); i < 20000 && !over(x); i++) if (!advance(x, t)) t += .5; return x.st; }

  /* ---------- with friends: what goes in each player's line, after the six letters and digits of their look ----------
     1 when you're wearing a hard hat, then how your last question went: which one, how (8 more when the next rock owes two), whose, when (in tenths of a second), everyone's hearts, what
     place anyone out came, who has a hat, who's next, how long until then, the card you played (8 more when he's going round the other way), which round it is, and how long he has left */
  const write = g => { const st = g.st, r = st.res; return hex(r.n, 3) + hex(r.r + (r.need > 1 ? 8 : 0), 1) + r.who + hex(r.t * 10, 4) + hex(eight(i => i).reduce((v, i) => v | ((st.h[i] || 0) << (2 * i)), 0), 4) + eight(i => st.out[i] || 0).join("") + hex(eight(i => i).reduce((v, i) => v | ((st.hat[i] || 0) << i), 0), 2) + hex(r.go < 0 ? NOBODY : r.go, 1) + hex((st.nx - r.t) * 10, 2) + hex(r.card + (st.dir < 0 ? 8 : 0), 1) + hex(st.fz.k, 2) + hex(Math.min(4095, (st.fz.end - r.t) * 10), 3); };
  function read(b) {
    if (!/^[01]([0-9a-f]{4}[0-7][0-9a-f]{8}[0-8]{8}[0-9a-f]{2}[0-7f][0-9a-f]{8})?$/.test(b)) return null; const v = (a, n) => parseInt(b.slice(a, a + n), 16), x = { hat: +b[0], ev: null };
    if (b.length > 1) { const go = v(24, 1), t = v(6, 4) / 10; x.ev = { n: v(1, 3), r: v(4, 1) & 7, need: v(4, 1) & 8 ? 2 : 1, who: +b[5], t, h: eight(i => (v(10, 4) >> (2 * i)) & 3), out: [...b.slice(14, 22)].map(Number), hats: v(22, 2), go: go === NOBODY ? -1 : go, nx: r1(t + v(25, 2) / 10), card: v(27, 1) & 7, dir: v(27, 1) & 8 ? -1 : 1, k: v(28, 2), end: r1(t + v(30, 3) / 10) }; } return x;
  }
  /* what the others say. A turn only counts from the person whose turn it was. If this app has fallen behind, it catches up from whoever is furthest on */
  function listen(g) {
    const st = g.st, by = Object.fromEntries(Race.players().map(p => [p.id, p])), l = [], n = g.seats.length;
    g.seats.forEach(s => { if (s.bot || s.i === g.me) return; const p = by[s.id]; if (!p) return; const x = read(p.b), e = x && x.ev && x.ev.who === s.i ? x.ev : null; s.on = p.on && !(p.d && !p.s && !st.out[s.i]); if (!x) return; if (st.who !== s.i || !st.res) st.hat[s.i] = x.hat; if (e && e.h.length >= n && e.go < n) l.push(e); });
    l.sort((a, b) => a.n - b.n).forEach(e => {
      const pop = (e.r & 3) >= LATE, fix = () => { st.h = e.h.slice(0, n); st.out = e.out.slice(0, n); st.dir = e.dir; st.nx = e.nx; st.pop = pop ? 1 : 0; Object.assign(st.res, { r: e.r, go: e.go, need: e.need, card: e.card, pop: st.pop }); if (!pop && e.end > e.t) st.fz.end = e.end; };
      if (over(g) || e.card > TWICE) return; if (e.n === st.n && e.who === st.who) { if (!st.res) { settle(g, e.r >= SAVED ? e.r - SAVED : e.r, e.t, { card: e.card, is: e }); fix(); } else if (st.res.guess) { st.res = { n: e.n, who: e.who, t: e.t, twice: 0, guess: 0, quick: 0, back: 0 }; fix(); } return; }
      if (e.n > st.n) { st.n = e.n; grow(g, e.n); st.who = e.who; st.at = e.t - 1; st.two = 0; st.again = 0; if (st.fz.k !== e.k) st.fz = { k: e.k, a: r1(e.t - 6), o: orderOf(g, e.k), end: e.end, long: 26 }; st.res = { n: e.n, who: e.who, t: e.t, twice: 0, guess: 0, quick: 0, back: 0 }; fix(); g.seats.forEach(s => { if (s.bot) st.hat[s.i] = (e.hats >> s.i) & 1; }); }
    });
  }
  let sent = "", when = 0;
  function tell(g) { const P = play(), st = g.st, x = { s: st.out[g.me] ? 9 - st.out[g.me] : 0, b: Wear.code() + (st.hat[g.me] ? 1 : 0) + (st.pub || "") }; if (P) { const n = Clash.tally(P); Object.assign(x, { i: Math.min(999, n.r + n.w), m: n.r, t: n.w }); } const k = JSON.stringify(x), now = Date.now(); if (k === sent || now - when < 150) return; sent = k; when = now; Race.send(x); }

  /* ---------- finding the game ---------- */
  const run = () => (Runner.run && Runner.run.opt && Runner.run.opt.sarge ? Runner.run : null), play = () => (run() ? run().parts[0] : null);
  function find() {
    const r = run(), R = Race.room && Race.room(), P = play(), same = g => { if (P && P.sarge !== g.st) P.sarge = g.st; if (P && P.qs !== g.qs) P.qs = g.qs; return g; };
    if (R && R.v && R.v.start && R.d && R.d.o && (!r || r.opt.race === R.code)) {
      if (G && G.code === R.code) return same(G); const l = Race.players().sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, MOST); if (!l.some(p => p.me)) return null;
      G = build(R.d, l.map(p => ({ id: p.id, me: p.me ? 1 : 0, n: p.me ? "You" : p.n, k: p.me ? Wear.code() : p.k, on: p.on })), P && P.sarge, { code: R.code, start: R.v.start, qs: P ? P.qs : [] }); if (!P && clock(G) > 30) G.old = 1; return same(G);
    }
    if (r && !r.opt.race) { if (G && G.key === r.opt.duel) return same(G); const d = Duel.get(r.opt.duel); if (!d) return null; const o = P.sarge, now = Date.now(); if (o && o.seen && now - o.seen > 2500) { r.opt.at += now - o.seen; o.seen = now; } G = build(d, [{ me: 1, n: "You", k: Wear.code() }], o, { solo: 1, start: r.opt.at, qs: P.qs }); return same(G); }
    return r ? null : G && (G.solo ? location.hash === "#d-" + G.key : R && R.code === G.code) ? G : (G = null);
  }

  /* ---------- every tenth of a second ---------- */
  let pic = null; const here = g => (run() ? Runner.view === "session" : location.hash === "#d-" + g.key || location.hash === "#r-" + g.code);
  /* the page is only drawn again when one of these changes, so nothing jumps while you're typing */
  const state = g => { const st = g.st, r = st.res; return [st.n, st.who, r ? r.r : "", r ? r.go : "", st.hold, alive(g).length, r || clock(g) >= st.at ? 1 : 0, st.hand.join(""), st.arm, st.row[g.me], st.hat[g.me], g.pick ? 1 : 0].join(); };
  function tick() {
    if (/^#[dr]-/.test(location.hash)) Drill.paint(document); const g = find(); if (!g) { pic = null; return; } const now = Date.now(), r = run(), P = play(), st = g.st, wait = st.hold && st.res;
    if (g.solo) { if (st.seen && now - st.seen > 2500) g.start += now - st.seen; if (wait) g.start = Math.max(g.start, now - (st.res.t + HOLD) * 1000); if (r) r.opt.at = g.start; st.seen = now; }      /* against the computer, closing the page stops the clock */
    const t = clock(g); if (!g.solo) listen(g); for (let i = 0; i < 400 && advance(g, t); i++); if (!g.solo && t > 0) tell(g); if (over(g) && !g.kept) keepResult(g); if (!here(g)) return; const s = state(g);
    if (P && r) {
      P.spent = Math.max(0, t); if (t < 0) return; const n = st.n, a = P.ans[n] || (P.ans[n] = {});
      if (!P.shown || P.i !== n) { P.shown = 1; P.i = n; P.qspent = 0; g.drawn = s; g.pick = 0; if (st.who === g.me && !st.res && !(st.was && st.was.who === g.me)) Sound.whistle(); return Runner.show(1); }
      if (st.res && !a.shut) { reveal(g, a); g.drawn = s; Runner.show(); } else if (g.drawn !== s) { g.drawn = s; Runner.show(); }
      if (st.out[g.me] === 1 ? st.res && t > st.res.t + PARTY : st.out[g.me] && !st.hold && (g.solo || t > (st.gone || 0) + 3.4)) return hand(P);
    } else if (g.drawn !== s) { g.drawn = s; const e = $("sargewatch"); if (e) e.innerHTML = Watching(g); }
    if (!r && over(g) && !g.seen && st.res && t > st.res.t + PARTY) finish();
  }
  /* the question is over, so your answer counts now: on your own turn it already has, and on somebody else's it goes towards a card */
  function reveal(g, a) {
    const mine = g.st.res.who === g.me; a.shut = 1; if (!a.over) { a.over = true; a.ok = false; a.s = 0; if (mine) { a.late = true; streak(g, g.me, false); } else a.skipped = true; } else if (!mine && !a.skipped) { a.won = streak(g, g.me, a.ok); if (a.won) Sound.prize(0); else if (a.ok) Sound.faster(); } a.at = g.st.row[g.me];
  }
  /* the run is over for you: keep the questions you answered, then watch */
  function hand(P) { const l = P.qs.map((q, i) => [q, P.ans[i]]).filter(x => x[1] && x[1].over && !x[1].skipped); P.tally = Clash.tally(P); P.qs = l.map(x => x[0]); P.ans = l.map(x => { const a = Object.assign({}, x[1], { gone: true }); ["shut", "won", "at"].forEach(k => delete a[k]); return a; }); P.i = 0; delete P.sarge; Runner.act.handin(); }
  function finish() { if (!G) return; const g = G; g.seen = 1; if (!over(g) && !g.solo) return; if (g.solo) { G = null; pic = null; } Duel.show(1); }

  /* ---------- the result. Called by duel.js when the run is handed in ---------- */
  function done(d, r, e) {
    const P = r.parts[0], x = P.tally || Clash.tally(P), g = G && G.key === Duel.keyOf(d) ? G : null, st = g && (g.solo ? rest(g) : g.st), o = g ? st.out[g.me] : 0; d.me = { id: Math.floor(Math.random() * 1679616).toString(36), n: Duel.name() || "A friend", s: o ? 9 - o : 0, m: x.r, t: x.w, b: "", k: Wear.code() }; d.a = e.id; d.miss = missed(P);
    if (g && g.solo) { d.p = others(g, st); d.fun = prizes(g, st); } if (o) { const S = Store.get("sarge"), was = S.p || 0, up = g.seats.length - o; S.p = was + up; S.g = (S.g || 0) + 1; S.w = (S.w || 0) + (o === 1 ? 1 : 0); Store.set("sarge", S); d.up = [was, S.p]; } Duel.put(d);
  }
  const others = (g, st) => g.seats.filter(s => s.i !== g.me).map(s => ({ id: s.bot ? "bot" + s.i : Duel.hash(s.id), n: s.n, s: st.out[s.i] ? 9 - st.out[s.i] : 0, m: st.fun.ok[s.i], t: st.fun.hit[s.i], b: "", k: s.k, bot: s.bot ? 1 : 0 }));
  const prizes = (g, st) => Jokes.medals(st.fun).map(([a, i, v]) => ({ a, v, me: i === g.me ? 1 : 0, n: g.seats[i].n, k: i === g.me ? Wear.code() : g.seats[i].k }));
  function keepResult(g) { const d = Duel.get(g.key); if (!d || !d.me) return; g.kept = 1; if (g.solo) return; if (!d.p.length || !d.p.concat(d.me).some(p => p.s === 8)) { d.p = others(g, g.st); d.me.s = 9 - g.st.out[g.me]; d.fun = prizes(g, g.st); Duel.put(d); } if (g.old) Duel.show(1); }
  /* what you got wrong, with the answer, why, the quickest way to do it, and the lesson about it */
  const clip = (s, n) => { s = String(s || "").replace(/\s*\n+\s*/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }, rightOf = q => (q.k === "type" ? Kinds.answer(q) || String(q.val) : Kinds.answer(q) || "");
  function missed(P) { const seen = new Set(), l = []; P.qs.forEach((q, i) => { const a = P.ans[i], id = q.q + JSON.stringify(q.seq || q.opts || ""); if (!a || a.ok || seen.has(id)) return; seen.add(id); const s = q.stat || P.stat, L = Learn.forType(s, q.type); l.push({ q: clip(q.q, 200) + (q.seq ? ` ${q.seq.join(", ")}, ?` : ""), a: clip(rightOf(q), 120), w: clip(q.why, 320), f: clip(Fast.how(q, s), 260), l: L ? [L.id, L.t] : 0, n: q.type || "" }); }); return l.slice(0, 5); }

  /* army ranks: one point for every rock you outlast */
  const RANKS = [["Recruit", 0], ["Private", 3], ["Corporal", 10], ["Sergeant", 22], ["Lieutenant", 40], ["Captain", 65], ["Major", 95], ["Colonel", 135], ["General", 185]], rank = p => { let i = 0; while (RANKS[i + 1] && p >= RANKS[i + 1][1]) i++; const x = RANKS[i + 1]; return { i, n: RANKS[i][0], next: x ? x[0] : "", need: x ? x[1] - p : 0, f: x ? (p - RANKS[i][1]) / (x[1] - RANKS[i][1]) : 1 }; };
  const toGo = k => (k.next ? `${plural(k.need, "more rock")} to outlast before you're a ${k.next.toLowerCase()}.` : "There's nothing above you.");

  /* ---------- answering. On your turn it settles things. On someone else's, it's kept to yourself until they've answered ---------- */
  function answered(P, a) {
    const g = find(); if (!g) return; const st = g.st, t = clock(g); delete a.skipped; a.t = r1(lim(t - st.at, .1, 99)); if (st.res) { a.skipped = true; return; }
    if (st.who !== g.me) { Sound.skip(); return; } a.won = streak(g, g.me, a.ok); const twice = a.ok && st.arm && st.need < 2 ? 1 : 0; if (twice) { st.hand.splice(st.hand.indexOf(TWICE), 1); st.arm = 0; }
    settle(g, a.ok ? OK : WRONG, lim(t, st.at, st.fz.end), { twice }); a.shut = 1; a.at = st.row[g.me]; if (!a.ok) Sound.slower(); else if (a.won || st.res.back) Sound.prize(st.res.back); else Sound.faster(); said(g);
  }
  const said = g => { if (!g.solo && g.st.pub) { when = 0; tell(g); } g.drawn = state(g); };
  /* you play a card. Picking a rock takes a second press, on the rock */
  function play1(c, j) {
    const g = find(), st = g && g.st, P = play(); c = +c; if (!st || !P || st.res || st.who !== g.me || !st.hand.includes(c)) return; const t = clock(g); if (t < st.at || t >= st.fz.end) return;
    if (c === TWICE) { st.arm = st.arm ? 0 : 1; Sound.aim(); g.drawn = state(g); return Runner.show(); }
    if (c === SEND && j === undefined) { const l = alive(g).filter(i => i !== g.me); if (l.length > 1) { g.pick = g.pick ? 0 : 1; g.drawn = state(g); return Runner.show(); } j = l[0]; }
    st.hand.splice(st.hand.indexOf(c), 1); g.pick = 0; const a = P.ans[st.n] || (P.ans[st.n] = {}); Object.assign(a, { over: true, ok: false, skipped: true, shut: 1, s: 0 }); settle(g, OK, t, { card: c, go: c === SEND ? +j : -1 }); Sound.aim(); said(g); Runner.show();
  }
  function aim(j) { const g = find(); if (g && g.pick && !g.st.out[+j] && +j !== g.me) play1(SEND, +j); }
  function carryOn() { const g = find(); if (!g || !g.st.hold) return; const t = clock(g); g.st.hold = 0; g.st.nx = Math.min(g.st.nx, r1(t + .4)); g.drawn = state(g); if (!g.st.out[g.me]) Runner.show(); }
  document.addEventListener("keydown", e => { if (!/^[1-9]$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey || !run() || Runner.view !== "session" || $("help").open) return; const l = document.querySelectorAll('[data-act="sargeaim"]'); if (!l.length) return; e.preventDefault(); e.stopPropagation(); if (l[e.key - 1]) l[e.key - 1].click(); }, true);
  document.addEventListener("keydown", e => { const c = CARDS.findIndex(x => x && x.k === e.key.toLowerCase()); if (c < 1 || e.metaKey || e.ctrlKey || e.altKey || e.repeat || !run() || Runner.view !== "session" || $("help").open) return; const b = document.querySelector(`.dcard[data-v="${c}"]:not([disabled])`); if (!b) return; e.preventDefault(); e.stopPropagation(); b.click(); }, true);

  /* ---------- what the picture needs to know ---------- */
  function view() {
    const g = G; if (!g) return null; const st = g.st, t = clock(g), r = st.res, z = st.fz, heat = lim((t - z.a) / z.long, 0, 1);
    return { key: g.code || g.key, n: st.n, k: z.k, t, me: g.me, who: st.who, p: r && r.pop ? 0 : heat, o: z.o, dark: z.o === DARK && !(r && r.pop) ? 1 : 0, dir: st.dir, need: st.need, swing: r ? 1 : lim((t - st.at + SWING) / SWING, 0, 1), wait: t < 0 ? -t : 0, two: st.two, again: st.again, res: r ? { r: r.r, who: r.who, u: t - r.t, id: `${r.n}.${r.who}`, go: r.go, card: r.card, pop: r.pop } : null, over: over(g), log: g.log, cut: g.cut || 0,
      say: m => Jokes.drill(m, `${g.key},${m.id}`, i => (i === g.me ? "you" : (g.seats[i] || {}).n || "someone")), rocks: g.seats.map(s => ({ i: s.i, n: s.n, k: s.k, me: s.i === g.me, h: st.h[s.i], max: g.d.o, hat: st.hat[s.i], out: st.out[s.i], off: !s.bot && s.i !== g.me && s.on === false })) };
  }
  function place() { const box = $("rollspot"), g = box && find(); if (!g || !here(g)) return false; const key = g.code || g.key; if (!pic || pic.key !== key) pic = Object.assign(Drill.scene(view), { key }); pic.into(box); const c = document.querySelector(".clashq.yes, .clashq.nope"), top = c && c.querySelector(".dtop"); if (top && (c.getBoundingClientRect().top < box.getBoundingClientRect().bottom - 8 || top.getBoundingClientRect().bottom > innerHeight - 8)) c.scrollIntoView({ block: "start" }); return true; }

  /* ---------- the page while you're in it ---------- */
  const NAME = "Drill Sergeant", Head = d => `<header class="bar clashbar"><div><p class="mode">${NAME}</p><h1>${esc(Duel.topicName(d))}</h1></div>${Sound.button()}<button data-act="clashout">Stop here</button></header>`;
  const Rules = o => `<ul class="frules"><li>${icon("right")}<span>Get it right and he moves on to the next rock. Get it wrong and he stays on you.</span></li><li>${icon("drill")}<span>Nobody knows when he'll go off. Whoever he's pointing at then loses a heart.${o > 1 ? ` You have ${o}.` : " You only have one."}</span></li><li>${icon("cards")}<span>Three right in a row wins you a card to use on the others. You can answer along while you wait.</span></li><li>${icon("flag")}<span>Every second round he shouts an order, and it changes the rules.</span></li></ul>`;
  const hatOn = (st, i) => (st.hat[i] ? `<span class="hatted" role="img" aria-label="You have a hard hat on">${icon("hat")}</span>` : ""), pips = (st, i) => `<span class="fpips" role="img" aria-label="${st.row[i]} of ${ROW} right in a row for a card">${Array.from({ length: ROW }, (_, k) => `<i class="${k < st.row[i] ? "on" : ""}"></i>`).join("")}${icon("cards")}</span>`, hearts = (n, all) => `<span class="hearts" role="img" aria-label="${plural(n, "heart")}">${Array.from({ length: all }, (_, i) => `<s class="${i < n ? "on" : ""}">${icon("heart")}</s>`).join("")}</span>`;
  /* how angry he is, out of the angriest he can get. It says how risky it is, and never when he'll go off */
  const Temper = (g, t) => { const z = g.st.fz, u = Math.max(0, t - z.a); return z.o === DARK ? `<i class="dtime dark" role="img" aria-label="You can't see how angry he is"></i>` : `<i class="dtime" role="img" aria-label="How angry he is" style="--from:${lim(u / z.long, 0, 1).toFixed(3)};--left:${Math.round(Math.max(0, z.long - u) * 1000)}ms;--wait:${Math.round(Math.max(0, z.a - t) * 1000)}ms"><b></b></i>`; };
  const Hand = (g, on) => { const st = g.st; return st.hand.length ? `<div class="dhand" role="group" aria-label="Your cards">${st.hand.map(c => { const x = CARDS[c], lit = (c === TWICE && st.arm) || (c === SEND && g.pick); return `<button class="dcard ${lit ? "on" : ""}" data-act="sargecard" data-v="${c}" ${on ? "" : "disabled"} ${c === TWICE || c === SEND ? `aria-pressed="${lit ? "true" : "false"}"` : ""}>${icon(x.i)}<span><b>${x.n}</b><small>${c === TWICE && st.arm ? "Now answer" : x.s}</small></span>${on ? `<kbd>${x.k.toUpperCase()}</kbd>` : ""}</button>`; }).join("")}</div>` : ""; };
  const Aim = g => { const st = g.st, l = []; for (let k = 1; k < g.seats.length; k++) { const s = g.seats[(g.me + k) % g.seats.length]; if (!st.out[s.i]) l.push(s); } return `<div class="daim"><p><b>Who gets him?</b></p><div>${l.map((s, k) => `<button data-act="sargeaim" data-v="${s.i}">${Duel.who(s.k, esc(s.n))}<span>${hearts(st.h[s.i], g.d.o)}${st.hat[s.i] ? icon("hat") : ""}</span><kbd>${k + 1}</kbd></button>`).join("")}</div></div>`; };
  const Order = g => (g.st.fz.o ? `<p class="dorder">${icon("flag")}<span><b>${ORDERS[g.st.fz.o]}.</b> ${ORDERED[g.st.fz.o]}</span></p>` : "");
  function Session(r, P) {
    const g = find(), d = Duel.get(r.opt.duel) || {}, t = g ? clock(g) : -1, slim = t >= 0 && Roll.calm() ? `<div class="moves slim">${Clash.TURN}</div>` : "", head = `${Head(d)}${slim}<div id="rollspot" class="drillspot"></div>`; if (!g) P.shown = 0; if (!g || t < 0 || !P.shown) return `${head}<div class="solo"><section class="card mid clashready fallready"><h2>Fall in!</h2>${Rules(d.o)}${Clash.hushed()}</section></div>`;
    const st = g.st, res = st.res && st.res.n === P.i ? st.res : null, q = P.qs[P.i], a = Runner.cur(), mine = st.who === g.me, name = mine ? "You" : esc(g.seats[st.who].n), shut = !!res, live = t >= st.at, open = !shut && !a.over && live && !g.pick, typed = q.k === "type", show = { open, reveal: shut, focus: fine() }, keys = typed && open && !fine(), sum = (q.stat || P.stat) === "trade" ? "sum" : "", did = a.over && !a.skipped;
    let body = Kinds.body(q, a, show); if (keys) body = body.replace('<input id="ans"', '<input id="ans" inputmode="none"'); const right = typed ? esc(rightOf(q)) : "", how = res ? res.r & 3 : 0, saved = res && res.r >= SAVED, tell = right ? `The answer is <b>${right}</b>. ` : "";
    const bad = shut && did && !a.ok, why = bad && q.why && res.pop ? `<div class="dwhy"><p><b>Why:</b> ${esc(clip(q.why, 340))}</p>${mine && st.hold ? Runner.fastest(q, q.stat || P.stat) : ""}</div>` : "", lost = saved ? "Hat gone" : "−1 heart";
    const to = res && res.go >= 0 ? (res.go === g.me ? "you" : esc(g.seats[res.go].n)) : "", won = a.won ? ` You won ${a.won === PRIZE ? "a hard hat" : `a card: ${CARDS[a.won].n.toLowerCase()}`}.` : "", stay = res && res.go === res.who;
    const told = (kind, ic, w, b) => `<p class="cfb ${kind}" role="status">${ic ? icon(ic) : ""}<span>${w}</span>${b ? `<b>${b}</b>` : ""}</p>`;
    const said = !shut ? "" : mine ? (res.card ? told("ok", "right", res.card === SKIP ? `Skipped. ${to} is next.` : res.card === BACK ? `Straight back to ${to}.` : `Over to you, ${to}.`) : how === OK ? told("ok", "check", `Right!${res.back ? " You win your heart back." : ""}${won} ${over(g) ? "" : stay ? "One more to get rid of him." : `He's ${to}${/s$/.test(to) ? "'" : "'s"} problem now.${res.twice ? " Twice." : ""}`}`, res.back ? "+1 heart" : "") : how === WRONG ? told("no", "cross", `${typed ? tell : "Wrong. "}He's still on you. Next one!`) : told("no", "cross", `He went off on you. ${saved ? "Your hard hat took it. " : ""}${tell || "The right answer is marked."}`, lost))
      : told(!did ? "" : a.ok ? "ok" : "no", did ? (a.ok ? "check" : "cross") : "", `${res.card ? (res.card === SKIP ? `${name} skipped it.` : res.card === BACK ? `${name} sent him back.` : `${name} picked ${to}.`) : how === OK ? `${name} got it right${stay ? ", with one more to go" : ""}.` : how === LEFT ? `${name} left the game.` : how === WRONG ? `${name} got it wrong. He stays put.` : `He went off on ${name}${saved ? ", but the hard hat took it" : ""}.`}${did ? (a.ok ? " You had it right." : " You had it wrong.") : ""}${won || (typed && how !== OK ? ` ${tell}` : "")}`);
    const next = !shut || over(g) || stay || res.go !== g.me ? "" : `<p class="dnext me">${icon("right")}You're next!${res.twice ? " And you need two right." : ""}</p>`;
    const hold = mine && st.hold ? `<div class="nav"><button class="go" data-act="sargeon">${st.out[g.me] ? "See how it ends" : "Got it, carry on"} <kbd>Enter</kbd></button></div>` : "", err = a.bad && open ? `<p class="say" role="status">${esc(a.bad)}</p>` : "", nav = !open || !typed || keys ? "" : `<div class="nav"><button class="${mine ? "go" : ""}" data-act="next">${mine ? "Answer" : "Answer along"} <kbd>Enter</kbd></button></div>`;
    const top = shut ? `<div class="ctop dtop">${said}${why}${next}${hold}</div>` : `<div class="ctop dtop"><p class="dwho">${mine ? (st.need > 1 ? "Your turn! Get two right" : "Your turn!") : `${name}'s turn`}</p>${a.over && !mine ? `<p class="tell">Locked in</p>` : mine ? "" : `<p class="tell">Answer along</p>`}${Hand(g, mine && live)}<div class="dbar">${Temper(g, t)}${hatOn(st, g.me)}${pips(st, g.me)}</div>${mine && st.again ? `<p class="dagain">${icon("heart")}This one caught you before. Get it right and you win a heart back.</p>` : ""}${Order(g)}${g.pick ? Aim(g) : ""}</div>`;
    const card = `<section class="card q clashq drillq ${shut && did ? (a.ok ? "yes" : "nope") : ""} ${shut ? "shut" : mine ? "urgent" : "dwait"} ${!shut && a.over ? "locked" : ""}">${top}${g.pick && !shut ? "" : `${q.say ? `<p class="bubble">${esc(q.say)}</p>` : ""}${q.lead ? `<p class="tell">${esc(q.lead)}</p>` : ""}<div class="ask ${sum}">${q.q.split("\n").filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("")}</div>${Kinds.picture(q, a, show)}${body}${err}${keys ? Clash.pad() : ""}${nav}`}</section>`, ex = `${q.exs ? exhibits(q.exs) : ""}${q.ex ? exhibits(q.ex) : ""}`;
    return `${head}${ex ? `<div class="two"><div class="side">${shut ? "" : `<p class="askfirst" aria-hidden="true">${esc(q.q.split("\n").filter(Boolean).join(" "))}</p>`}${ex}</div><div>${card}</div></div>` : `<div class="solo">${card}</div>`}`;
  }

  /* ---------- once you're out: watch, with every question and its answer on the screen ---------- */
  const Row = (o, k, n, mine, more) => `<li class="${mine ? "me" : ""} ${o ? "" : "still"}"><i>${o || ""}</i>${Duel.who(k, n)}<span>${more}</span></li>`;
  function Watching(g) {
    const st = g.st, o = st.out[g.me], q = askOf(g, st.n), s = g.seats[st.who], l = g.seats.slice().sort((a, b) => (st.out[a.i] || 0) - (st.out[b.i] || 0) || a.i - b.i), right = rightOf(q), short = q.q.length < 190 && !q.ex && !q.exs && !q.figs, r = st.res, how = r ? r.r & 3 : 0;
    return `<h2>${o === 1 ? "You won!" : o ? `You're out. You came ${th(o)} of ${g.seats.length}` : "You've stopped"}</h2>${over(g) ? `<p class="lead">${esc(g.seats[st.out.indexOf(1)].n)} won.</p>` : `<p class="lead">${esc(s.n)}'s turn${!r ? "" : how === OK ? (r.card ? ", and they played a card" : ", and it's right") : how === LATE ? ", and he went off" : how === LEFT ? ", but they've gone" : ", and it's wrong"}.</p>${short ? `<div class="dask"><p>${esc(q.q.replace(/\n+/g, " "))}${q.seq ? ` ${esc(q.seq.join(", "))}, ?` : ""}</p>${right ? `<b>${r ? esc(right) : "?"}</b>` : ""}</div>` : ""}`}<p class="row">${g.solo ? `<button class="go" data-act="sargeend">Skip to the result</button>` : `<a class="btn" href="#challenge">Leave</a>`}</p><ol class="board fallboard dboard">${l.map(s => Row(st.out[s.i], s.i === g.me ? Wear.code() : s.k, s.i === g.me ? "You" : esc(s.n), s.i === g.me, st.out[s.i] === 1 ? "Last rock left" : st.out[s.i] ? "Out" : s.on === false ? "Left" : hearts(st.h[s.i], g.d.o))).join("")}</ol>`;
  }
  const Watch = (g, crumbs) => `${crumbs}${Roll.calm() ? `<div class="moves slim">${Clash.TURN}</div>` : ""}<div id="rollspot" class="drillspot watch"></div><section class="card mid" id="sargewatch">${Watching(g)}</section>`;

  /* ---------- the result page ---------- */
  const Crumbs = () => Pages.crumbs([["Challenge a friend", "challenge"], [NAME]]);
  const Medals = l => (l && l.length ? `<section class="card"><h2>Medals from the sergeant</h2><ul class="fawards">${l.map(x => { const p = Jokes.medal(x.a); return p ? `<li class="${x.me ? "me" : ""}">${Drill.portrait(x.a, x.me ? Wear.code() : x.k)}<b>${p.n}</b><span>${x.me ? "You" : esc(x.n)}</span><small>${p.say(x.v)}</small></li>` : ""; }).join("")}</ul></section>` : "");
  const Rank = d => { if (!d.up) return ""; const a = rank(d.up[0]), b = rank(d.up[1]), won = d.up[1] - d.up[0]; return `<section class="card drank"><div class="top"><h2>${b.i > a.i ? `You've been promoted to ${b.n.toLowerCase()}` : `Your rank: ${b.n.toLowerCase()}`}</h2><span class="stripes" aria-hidden="true">${Drill.badge(b.i)}</span></div><i class="meter"><b style="width:${Math.round(b.f * 100)}%"></b></i><p>${won ? `You outlasted ${plural(won, "rock")}. ` : "You were first out, so no points this time. "}${b.i > a.i && b.i === 4 ? "You outrank the drill now, and he hates it. " : ""}${toGo(b)}</p></section>`; };
  const Learnt = d => (d.miss && d.miss.length ? `<section class="card"><h2>What to learn from this one</h2><ol class="dlearn">${d.miss.slice(0, 3).map(x => `<li><p class="dq">${esc(x.q)}</p>${x.a ? `<p>Answer: <b>${esc(x.a)}</b></p>` : ""}${x.w ? `<p>${esc(x.w)}</p>` : ""}${x.f ? `<p class="fast">${icon("bolt")}<span><b>Fastest way</b> ${esc(x.f)}</span></p>` : ""}${x.l ? `<p class="tolesson"><a href="#l-${esc(x.l[0])}">${icon("learn")}Read the lesson: ${esc(x.l[1])}</a></p>` : ""}</li>`).join("")}</ol><p class="tell">Everything you missed is in <a href="#review">Mistakes</a> too, and it comes back over the next days.</p></section>` : d.me && d.me.m ? `<section class="card"><h2>What to learn from this one</h2><p>Nothing. You didn't get a single one wrong.</p></section>` : "");
  function Result(d, k) {
    const crumbs = Crumbs(), me = d.me, g = G && G.key === k && !run() ? G : null; if (g && !g.seen) return Watch(g, crumbs); if (!me) return `${crumbs}<section class="card mid">${Pebble.draw("think")}<h1>This game wasn't finished</h1><p>Start a new one and you'll get new questions.</p><p class="row"><a class="btn go" href="#challenge">Start a new one</a></p></section>`;
    const o = me.s ? 9 - me.s : 0, l = [[me, 1]].concat(d.p.map(p => [p, 0])).filter(x => x[0].s).sort((a, b) => b[0].s - a[0].s), top = l[0] && !l[0][1] && l[0][0].s === 8 ? l[0][0] : null, N = l.length;
    const head = o === 1 ? "You won!" : o ? `You came ${th(o)} of ${N}` : "You left before the end", lead = o === 1 ? "Everyone else got drilled. The sergeant is lost for words." : top ? `${esc(top.n)} won${o ? " this one" : ""}.` : "";
    const again = d.bot ? `<p class="row"><button class="go" data-act="sargeagain" data-v="${k}">Play again <kbd>Enter</kbd></button><a class="btn" href="#a-${d.a}">See every answer</a></p>` : Race.next(d);
    return `${crumbs}<section class="card result withpeb" ${o === 1 && Date.now() - d.at < 9e5 ? "data-party" : ""}><div><p class="mode">${NAME}${d.bot ? `, against the computer (${LV[d.bot].w.toLowerCase()})` : ""}</p><h1>${head}</h1><p class="lead">${lead}</p><p>${me.m + me.t ? `${me.m} right, ${me.t} wrong, counting the ones you answered along with.` : "You didn't answer anything."}</p>${Duel.pills(d)}${again}</div>${Pebble.draw(...(o === 1 ? ["happy", { prop: "crown", up: 1, cls: "hop" }] : ["think", { prop: "glasses" }]))}</section>
    ${Rank(d)}${Learnt(d)}${Medals(d.fun)}${N > 1 ? `<section class="card"><h2>Who lasted longest</h2><ol class="board fallboard dboard">${l.map(([p, mine]) => Row(9 - p.s, mine ? Wear.code() : p.k, mine ? "You" : esc(p.n), mine, p.s === 8 ? "Last rock left" : 9 - p.s === N ? "First one out" : "")).join("")}</ol></section>` : ""}${d.a ? Tower.landed(d.a, Date.now() - d.at < 9e5) : ""}`;
  }
  /* the page of a game with friends, once you've handed in */
  function Room(d, k) { const g = find(); if (d.p.concat(d.me).some(p => p.s === 8) && (!g || g.seen || g.old)) return Result(d, k); return g && !g.old ? Watch(g, Crumbs()) : `${Crumbs()}<section class="card mid">${Pebble.draw("open")}<h1>Finding out who won…</h1><p>This takes a few seconds.</p></section>`; }

  /* ---------- choosing it, and the buttons ---------- */
  const TEST = { id: "sarge", track: "drills", name: NAME, firms: [], src: [], unsure: [], facts: [], parts: [{ kind: "set", name: NAME, stat: "", endless: true, clash: true, skip: false, make: (rng, w, o) => Clash.deal(rng, o) }] };
  const chips = (l, on, act, more) => `<p class="chips" ${more || ""}>${l.map(([v, w]) => `<button class="chip ${on === v ? "on" : ""}" data-act="${act}" data-v="${v}" aria-pressed="${on === v}">${w}</button>`).join("")}</p>`;
  function Card(x) {
    const calm = Roll.calm(), S = Store.get("sarge"), k = rank(S.p || 0); if (!Clash.on(x.t) || Clash.pace(x) < 0) return `<p class="tell">${Clash.on(x.t) ? "The parts you picked don't work with this game. Pick another topic." : `${esc(Duel.topicName(x))} doesn't work with this game. Pick quick sums, 80 in 8, or another topic.`}</p>`;
    return `${Rules(x.o)}<p class="drec"><span class="stripes" aria-hidden="true">${Drill.badge(k.i)}</span><span><b>${k.n}</b>${S.g ? `${plural(S.w || 0, "win")} in ${plural(S.g, "game")}. ` : ""}${toGo(k)}</span></p><h2>3. How many hearts?</h2>${chips(HEARTS.map(v => [v, v]), x.o, "sargehearts", `role="group" aria-label="How many hearts"`)}<p class="tell">${["", "One mistake and you're out. A short game.", "A good length for most games.", "A longer game, with more questions each."][x.o]}</p>
    <h2>4. Who's playing?</h2>${Race.on ? `<h3>With friends</h3><p>Up to ${MOST} of you. With fewer than ${FULL}, computer rocks fill the circle.</p>${chips(LVS.map(v => [v, `${LV[v].w} computer rocks`]), x.lv, "falllv", `role="group" aria-label="How good the computer rocks are"`)}${chips([[1, "Four choices"], [0, "Type the numbers"]], x.tap, "clashtap", `role="group" aria-label="How you answer"`)}<p class="row"><button class="go" data-act="racenew">Play with friends <kbd>Enter</kbd></button><span class="tell" id="raceerr" role="status"></span></p>` : ""}<h3>On your own, against ${FULL - 1} computer rocks</h3><div class="bots">${LVS.map(k => `<button data-act="sargebot" data-v="${k}"><b>${LV[k].w}</b><small>${LV[k].s}</small></button>`).join("")}</div>${Race.away ? `<p class="tell">To play with friends, open <a href="${esc(Duel.site())}#challenge" target="_blank" rel="noopener">the website</a>. This version can't connect people.</p>` : ""}
    <h3>Sound</h3>${chips([[2, "Music and sounds"], [1, "Sounds only"], [0, "Off"]], Sound.level(), "clashvol", `role="group" aria-label="Sound"`)}<h3>Animation</h3>${chips([[1, "On"], [0, "Off"]], calm ? 0 : 1, "clashmove", `id="clashmove" role="group" aria-label="Animation"`)}${calm ? `<p class="tell">With it off, the drill doesn't move.</p>` : ""}`;
  }
  function start(x, lv) { const d = { t: x.t, s: Duel.seed(), n: x.n, u: x.u || null, c: 1, f: 0, o: x.o || 2, lv, bot: lv, tap: lv === "hard" ? 0 : 1, by: "", p: [], own: 1, at: Date.now() }; if (!Clash.on(d.t) || Clash.pace(d) < 0) return; d.h = Duel.sum(d); Duel.put(d); G = null; Runner.start("sarge", "practice", Object.assign(Duel.setup(d), { at: Date.now() + 5200 })); }
  const act = { sargebot: (v, d) => start(d || Duel.chosen(), v), sargeagain(k) { const d = Duel.get(k); start(d, d.bot); }, sargeend() { if (G) finish(); }, sargeaim: aim, sargecard: v => play1(v), sargeon: carryOn };
  setInterval(tick, 100);

  /* ---------- the words on the room page (live.js) ---------- */
  const ROOM = { name: NAME, lead: "Everyone stands in a circle round a drill. Get your question right and he moves on to the next one of you. Nobody knows when he'll go off, and whoever he's pointing at then loses a heart. The last one left wins.", want: "wants you in the circle", fill: `Up to ${MOST} of you can play. With fewer than ${FULL}, computer rocks fill the circle when it starts.`, ask: d => `Get in the circle with me, on ${Duel.topicName(d)}` };
  return { TEST, HEARTS, LV, LVS, ROOM, NAME, Card, Session, answered, place, done, Result, act, Room, quit() { const r = run(); if (!r) return; if (r.opt.race) return hand(play()); Duel.drop(r.opt.duel); G = null; Runner.run = null; Runner.keep(); Duel.act.playwith("sarge"); }, over: () => !!G && over(G), watching: () => !!G && !run(), rank, RANKS, get on() { return !!run(); }, test: { blank, build, begin, advance, streak, settle, rest, read, write, plan, over, listen, view, clock, play1, alive, given, CARDS, ORDERS, orderOf, get G() { return G; } } };
})();
