/* Turns a question with a typed number into one with four choices, for the fast games.
   The wrong ones look just like the right one and sit close to it, so you still have to work it out. The right one is as likely to be the largest as the
   smallest. Everything random comes from the dice that are passed in, so two friends get the same four. */
window.Choices = (function () {
  "use strict";
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), whole = s => +s.replace(/,/g, "");
  /* what a question says about typing, which means nothing once there are choices */
  const TYPING = /\s*(?:(?:One|Two|Three|Four) decimal places?(?:, with[^.]*)?\.|Use a minus sign[^.]*\.)/g;
  const mixed = (l, r) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

  /* three wrong whole numbers near V. exact: the answer is one number and nothing else. gap: how far off is clearly wrong. top: nothing above this */
  function near(V, exact, gap, top, r) {
    let g = 1; while (V && V % (g * 10) === 0 && g * 10 <= V / 4) g *= 10; const size = 10 ** (String(V).length - 2);
    const steps = exact ? (V < 20 ? [1, 2, 3, 4] : [1, 2, 10, 20].map(x => x * g).concat(size > g ? [size, size * 2] : [])) : [.06, .1, .16, .25, .4, .6].map(x => Math.max(g, Math.round(V * x / g) * g)).concat(V < 12 ? [1, 2, 3, 4] : []).concat(gap > 1 ? [1, 2, 3].map(x => x * Math.ceil(gap / g) * g) : []);
    const ok = [...new Set(steps)].filter(d => d >= gap && (V < 20 || d <= V * .9 || gap > V * .3)), low = mixed(ok.filter(d => V - d > 0), r), high = mixed(ok.filter(d => V + d <= top), r);
    /* first choose how many are smaller, so the right one isn't always in the middle */
    let n = Math.min(low.length, Math.floor(r() * 4)); if (3 - n > high.length) n = Math.min(low.length, 3 - high.length); const last = l => { const i = exact && V >= 20 ? l.findIndex(d => d % 10 === 0) : -1; return i > 0 ? [l[i]].concat(l.filter((_, j) => j !== i)) : l; };
    return last(low).slice(0, n).map(d => V - d).concat(last(high).slice(0, 3 - n).map(d => V + d));
  }
  function parts(p, q, r) {
    const v = p / q, k = gcd(p, q), l = [[p + 1, q], [p - 1, q], [p + 2, q], [p - 2, q], [q - p, q], [p, q + 1], [p, q - 1], [p, q * 2], [p * 2, q], [p + 1, q + 1]].filter(([a, b]) => a > 0 && b > 1 && a % b && (v > 1 || a < b)).map(([a, b]) => { const g = k === 1 ? gcd(a, b) : 1; return `${a / g}/${b / g}`; });
    const val = s => { const [a, b] = s.split("/"); return a / b; }, out = []; mixed(l, r).forEach(s => { if (out.length < 3 && Math.abs(val(s) - v) > 1e-9 && !out.some(o => Math.abs(val(o) - val(s)) < 1e-9)) out.push(s); }); return out;
  }

  /* the same question with four choices, or null if its answer can't be turned into them */
  function four(q, r) {
    if (q.k !== "type") return q; let text = String(q.ans || q.val).replace(/^([^/]*?)\s*[≈=].*$/, "$1"), wrong = null; const f = /^(\D*)(\d[\d,]*)\/(\d[\d,]*)/.exec(text);
    if (f) { const p = whole(f[2]), d = whole(f[3]); if (d <= 60 && p < 200) { text = `${f[1]}${p}/${d}`; wrong = parts(p, d, r).map(s => f[1] + s); } else { const v = Math.abs(q.val); text = f[1] + v.toFixed(v >= .1 ? 2 : 4); } }
    if (!wrong) {
      const m = /^(\D*?)(\d[\d,]*)(\.\d+)?(\D.*)?$/.exec(text); if (!m) return null; const dp = m[3] ? m[3].length - 1 : 0, k = 10 ** dp, V = Math.round((whole(m[2]) + +(m[3] || 0)) * k), end = m[4] || "", comma = m[2].includes(",");
      const say = (n, pre) => { const [a, b] = (n / k).toFixed(dp).split("."); return `${pre}${comma || a.length > 4 || (a.length > 3 && (pre || end)) ? a.replace(/\B(?=(\d{3})+$)/g, ",") : a}${b ? "." + b : ""}${n === k ? end.replace(/(\w{3,})s$/, "$1") : end}`; };
      wrong = near(V, !!q.exact || (q.tol === undefined && !f), Math.max(1, Math.ceil((q.tol || 0) * (q.pct ? 100 : 1) * 2.5 * k)), /^\s*%/.test(end) && V <= 100 * k ? 100 * k : f && q.val < 1 ? k - 1 : Infinity, r).map(n => say(n, m[1]));
      /* getting the sign or the direction wrong is a real mistake, so sometimes it's one of the choices */
      const flip = { "−": "", "+": "−", up: "down", down: "up" }, w = /−|\+|up|down/.exec(m[1]); if (w && V && r() < .6) wrong[0] = say(V, m[1].replace(w[0], flip[w[0]]));
    }
    const all = [...new Set([text].concat(wrong))]; if (all.length !== 4) return null; const opts = mixed(all, r), n = Object.assign({}, q, { k: "mc", opts, a: opts.indexOf(text), pace: Math.round((q.pace || 45) * .8 * 10) / 10, q: q.q.replace(TYPING, "").replace(/\s*\(\s*\)/, "").trim() });
    ["val", "ans", "tol", "exact", "pct", "pct100", "signless"].forEach(x => { delete n[x]; }); return n;
  }
  return { four };
})();
