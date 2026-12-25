// Checks every probability question against a simulation or a full count built from its wording.
require("../js/gen.js");
const R = Math.random, T = 60000;
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const nums = s => (s.replace(/,(\d{3})/g, "$1").match(/\d+(\.\d+)?/g) || []).map(Number);
const face = {
  "a 6": x => x === 6, "a 5 or a 6": x => x >= 5, "an even number": x => x % 2 === 0, "anything but a 1": x => x !== 1,
  "a number under 5": x => x < 5, "a 1": x => x === 1, "a 3 or a 4": x => x === 3 || x === 4, "an odd number": x => x % 2 === 1,
  "an odd number under 5": x => x < 5 && x % 2 === 1, "a 2": x => x === 2
};
const sides = t => { const m = t.match(/(\d+)-sided/); return m ? +m[1] : 6; };
function mean(f) {
  let s = 0, s2 = 0;
  for (let i = 0; i < T; i++) { const v = +f(); s += v; s2 += v * v; }
  const m = s / T;
  return [m, Math.sqrt(Math.max(1e-12, s2 / T - m * m) / T)];
}
function deal(n, pred) {
  const d = Array.from({ length: 52 }, (_, i) => i); let c = 0;
  for (let i = 0; i < n; i++) { const j = ri(i, 51); const x = d[i]; d[i] = d[j]; d[j] = x; if (pred(d[i])) c++; }
  return c;
}
const pct = p => R() * 100 < p;
const fr = t => { const m = t.match(/(\d+)\/(\d+)/); return m[1] / m[2]; };
function draw(r, b, n) { let k = 0; for (let i = 0; i < n; i++) { if (R() * (r + b) < r) { r--; k++; } else b--; } return k; }
const exact = v => [v, 1e-6];

const SIM = {
  atleast(t, N) {
    if (/roll a normal die/.test(t)) return mean(() => { for (let i = 0; i < N[0]; i++) if (ri(1, 6) === 6) return 1; return 0; });
    if (/normal dice together/.test(t)) return mean(() => { for (let i = 0; i < N[0]; i++) if (ri(1, 6) >= 5) return 1; return 0; });
    let p = x => x % 13 > 9;
    if (/one ace/.test(t)) p = x => x % 13 === 0;
    if (/one heart/.test(t)) p = x => x < 13;
    return mean(() => deal(N[0], p) > 0);
  },
  bayes(t, N) {
    let f;
    if (/heads on both/.test(t)) f = () => { const d = R() * N[0] < 1; for (let i = 0; i < N[1]; i++) if (!d && R() < 0.5) return null; return d; };
    else if (/condition/.test(t)) f = () => { const s = pct(N[0]); return pct(s ? N[1] : N[2]) ? s : null; };
    else if (/Machine/.test(t)) f = () => { const a = pct(N[0]); return pct(a ? N[1] : N[2]) ? a : null; };
    else f = () => { const a = R() < 0.5, r = a ? N[1] : N[4], b = a ? N[2] : N[5]; return R() * (r + b) < r ? a : null; };
    let y = 0, n = 0;
    for (let i = 0; i < T * 8; i++) { const v = f(); if (v === null) continue; n++; y += +v; }
    const m = y / n; return [m, Math.sqrt(m * (1 - m) / n) + 1e-6];
  },
  noreplace(t, N) {
    if (/same colour/.test(t)) return mean(() => draw(N[0], N[1], 2) !== 1);
    if (/exactly one red/.test(t)) return mean(() => draw(N[0], N[1], 2) === 1);
    return mean(() => draw(N[0], N[1], 3) === 2);
  },
  waits(t, N) {
    if (/first roll comes up again/.test(t)) { const s = sides(t); return mean(() => { const f = ri(1, s); let n = 1; do n++; while (ri(1, s) !== f); return n; }); }
    if (/Cereal/.test(t)) return mean(() => { const g = new Set(); let n = 0; while (g.size < N[0]) { g.add(ri(1, N[0])); n++; } return n; });
    if (/lands heads/.test(t)) { const p = fr(t); return mean(() => { let h = 0; while (R() < p) h++; return h; }); }
    const m = t.match(/until you get (.*?)\. Then you keep rolling until you get (.*?)\. How/), a = face[m[1]], b = face[m[2]];
    return mean(() => { let n = 0; do n++; while (!a(ri(1, 6))); do n++; while (!b(ri(1, 6))); return n; });
  },
  extremes(t, N) {
    if (/dice and keep/.test(t)) { const s = sides(t); return mean(() => Math.max(ri(1, s), ri(1, s))); }
    const hi = /highest/.test(t);
    return mean(() => { let m = hi ? 0 : 9; for (let i = 0; i < N[0]; i++) m = hi ? Math.max(m, ri(1, 6)) : Math.min(m, ri(1, 6)); return m === N[1]; });
  },
  bets(t, N) {
    if (/^You win/.test(t)) { const f = face[t.match(/shows (.*?) and lose/)[1]], l = +t.match(/lose \$(\d+)/)[1]; return mean(() => (f(ri(1, 6)) ? N[0] : -l)); }
    if (/costs/.test(t)) { const f = face[t.match(/shows (.*?), you/)[1]]; let c = 0; for (let x = 1; x <= 6; x++) if (f(x)) c++; return exact(N[0] * 6 / c); }
    const f = face[t.match(/shows (.*?)\. \(/)[1]], b = +t.match(/bet \$(\d+)/)[1], g = +t.match(/gain \$(\d+)/)[1];
    return mean(() => (f(ri(1, 6)) ? g : -b));
  },
  reroll(t) {
    const s = sides(t), F = Array.from({ length: s }, (_, i) => i + 1), E = a => a.reduce((x, y) => x + y) / a.length;
    let v = E(F);
    if (/up to 3/.test(t)) { v = E(F.map(x => Math.max(x, v))); v = E(F.map(x => Math.max(x, v))); }
    else if (/pay \$1/.test(t)) v = E(F.map(x => Math.max(x, v - 1)));
    else v = E(F.map(x => Math.max(x, v)));
    return exact(v);
  },
  race(t, N) {
    if (/two normal dice/.test(t)) return mean(() => { for (;;) { const s = ri(1, 6) + ri(1, 6); if (s === N[0]) return 1; if (s === N[1]) return 0; } });
    const m = t.match(/chance that (.*?) comes up before (.*?)\?/), a = face[m[1]], b = face[m[2]];
    return mean(() => { for (;;) { const x = ri(1, 6); if (a(x)) return 1; if (b(x)) return 0; } });
  },
  turns(t) {
    if (/shooting/.test(t)) { const f = t.match(/\d+\/\d+/g).map(fr); return mean(() => { for (let i = 0; ; i++) if (R() < f[i % 2]) return i % 2 === 0; }); }
    const k = /Three/.test(t) ? 3 : 2, p = /coin/.test(t) ? 0.5 : /a 5 or 6/.test(t) ? 1 / 3 : 1 / 6;
    return mean(() => { for (let i = 0; ; i++) if (R() < p) return i % k === 0; });
  },
  ruin(t, N) {
    const fair = /fair/.test(t), g = +t.match(fair ? /reach \$(\d+)/ : /stop at \$(\d+)/)[1], p = fair ? 0.5 : fr(t);
    return mean(() => { let x = N[0]; while (x > 0 && x < g) x += R() < p ? 1 : -1; return x === g; });
  },
  linear(t, N) {
    if (/flip/.test(t)) { const ht = /heads then tails/.test(t); return mean(() => { let c = 0, p = R() < 0.5; for (let i = 1; i < N[0]; i++) { const x = R() < 0.5; if (p && (ht ? !x : x)) c++; p = x; } return c; }); }
    if (/pairs of rolls/.test(t)) return mean(() => { let c = 0, p = ri(1, 6); for (let i = 1; i < N[0]; i++) { const x = ri(1, 6); if (x === p) c++; p = x; } return c; });
    if (/birth month/.test(t)) return mean(() => { const m = Array(12).fill(0); let c = 0; for (let i = 0; i < N[0]; i++) c += m[ri(0, 11)]++; return c; });
    return mean(() => { const g = new Set(); for (let i = 0; i < N[0]; i++) g.add(ri(1, 6)); return g.size; });
  },
  counting(t, N) {
    if (/shake/.test(t)) { let c = 0; for (let i = 0; i < N[0]; i++) for (let j = i + 1; j < N[0]; j++) c++; return exact(c); }
    if (/letters of/.test(t)) {
      const S = new Set(), go = (p, r) => { if (!r.length) { S.add(p); return; } for (let i = 0; i < r.length; i++) go(p + r[i], r.slice(0, i) + r.slice(i + 1)); };
      go("", t.match(/letters of (\w+)/)[1]); return exact(S.size);
    }
    if (/round table/.test(t)) { const n = N[0]; return mean(() => { const a = ri(0, n - 1); let b; do b = ri(0, n - 1); while (b === a); const d = Math.abs(a - b); return d === 1 || d === n - 1; }); }
    const k = N[0], m = N[1], w = N[2]; let c = 0;
    for (let x = 0; x < 2 ** (m + w); x++) {
      let a = 0, b = 0;
      for (let i = 0; i < m + w; i++) if ((x >> i) & 1) { if (i < m) a++; else b++; }
      if (a + b === k && (/at least/.test(t) ? b >= 1 : b === N[3])) c++;
    }
    return exact(c);
  },
  states(t) {
    if (/sided|normal die/.test(t)) { const s = sides(t); return mean(() => { let n = 0, r = 0; while (r < 2) { n++; r = ri(1, s) === s ? r + 1 : 0; } return n; }); }
    const p = fr(t);
    if (/two heads/.test(t)) return mean(() => { let n = 0, h = 0; while (h < 2) { n++; h = R() < p ? h + 1 : 0; } return n; });
    return mean(() => { let n = 0, h = false; for (;;) { n++; const x = R() < p; if (!x && h) return n; h = x; } });
  },
  market(t, N) {
    if (/total of/.test(t)) { const bid = +t.match(/you at \$([\d.]+) or/)[1], ask = +t.match(/to you at \$([\d.]+)\. /)[1], f = 3.5 * N[0]; return exact(Math.max(f - ask, bid - f)); }
    if (/product/.test(t)) {
      const s = t.match(/(\d+)-sided|a normal/g).map(x => (/normal/.test(x) ? 6 : parseInt(x, 10))); let c = 0;
      for (let a = 1; a <= s[0]; a++) for (let b = 1; b <= s[1]; b++) c += a * b;
      return exact(c / s[0] / s[1]);
    }
    return mean(() => { let v = 0; for (let i = 0; i < N[0]; i++) v += R() < 0.5 ? N[1] : -N[2]; return v; });
  }
};

const r = Gen.kit(Gen.rngFrom(+process.argv[2] || 7)), kinds = {};
let bad = 0, n = 0;
for (const k of Object.keys(Gen.PROB)) for (let i = 0; i < 22; i++) {
  const q = Gen.PROBMAKE[k](r); n++;
  kinds[k + "|" + q.q.replace(/[\d.\/,$]+/g, "#")] = 1;
  const s = SIM[k](q.q, nums(q.q));
  if (!s || !Number.isFinite(s[0])) { bad++; console.log("NO SIM", k, q.q); continue; }
  const off = Math.abs(s[0] - q.val);
  if (s[1] <= 1e-6 ? off > 1e-6 : off / s[1] > 4.6) { bad++; console.log("WRONG", k, q.q, "app:", q.ans, "check:", s[0]); }
  for (const part of q.ans.split(/ [≈=] /)) if (!Gen.isRight(q, part)) { bad++; console.log("NOT ACCEPTED", part, q.val); }
  if (/NaN|undefined|Infinity/.test(JSON.stringify(q))) { bad++; console.log("BAD TEXT", q); }
  if (q.grid && q.grid.length !== 36) bad++;
}
console.log(n, "questions,", Object.keys(kinds).length, "wordings, problems:", bad);
