/* The MAT question bank: 1,274 questions that zyrxun added. They weren't written for this app, so they keep their own page and label.
   The questions themselves are in mat/ (index.json lists them, q-*.json hold the text). Where that folder isn't there, such as the
   public website, none of this shows.
   A question in a set only carries its id. Its text is looked up when it's drawn, so saved answers stay small.
   Most have a worked solution to compare with ("self" questions). The ones with a single number for an answer are marked by the app. */
window.Mat = (function () {
  "use strict";
  const esc = s => String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const M = { on: false, bad: false, list: [], show: () => {}, ready: () => {} }, plural = (n, w) => `${n.toLocaleString("en-US")} ${n === 1 ? w : w + "s"}`;
  const SUBJECTS = { prob: ["Probability", "Dice, coins, cards and conditional chances"], ev: ["Expected value", "Fair prices, waiting times and when to stop"], brain: ["Brainteasers", "Logic, weighing, crossing and hat puzzles"], count: ["Counting", "Arrangements, paths and choices"], disc: ["Discrete maths", "Divisors, graphs, invariants and proofs"], games: ["Strategy and game theory", "Best moves, bidding and bluffing"],
    stats: ["Statistics and regression", "Tests, estimates, correlation and fitting lines"], proc: ["Random processes", "Random walks, martingales and Brownian motion"], calc: ["Calculus, algebra and optimising", "Matrices, limits and best values"], fin: ["Finance and options", "Pricing, Greeks, arbitrage and markets"], code: ["Coding and algorithms", "Written answers, compared with a solution"], ml: ["Machine learning", "Models, errors and overfitting"], mixed: ["Mixed, no topic given", "The bank doesn't say what these are"] };
  const LEVELS = ["Not rated", "Easy", "Medium", "Hard"], PACE = [300, 180, 300, 480], nameOf = c => SUBJECTS[c][0], codeOf = n => Object.keys(SUBJECTS).find(c => nameOf(c) === n);

  /* ---------- turning the bank's text into a page: maths, bold, lists, tables and code ---------- */
  function html(text, tex) {
    const keep = [], hold = h => `\uE000${keep.push(h) - 1}\uE001`, set = (t, big) => hold({ t: t.replace(/\uE002/g, "\\$").replace(/\\(begin|end)\{equa\w+\*?\}/g, "").trim(), big });
    let s = String(text || "").replace(/[\uE000-\uE00F]/g, "").replace(/\r/g, "");
    s = s.replace(/^[ \t]*```[^\n`]*\n([\s\S]*?)(?:\n[ \t]*```[ \t]*$|(?![\s\S]))/gm, (_, c) => `\n${hold({ h: `<pre>${esc(c.replace(/\s+$/, ""))}</pre>`, block: 1 })}\n`);
    s = s.replace(/`([^`\n]+)`/g, (_, c) => hold({ h: `<code>${esc(c)}</code>` })).replace(/(^|[^\\])\\\$/g, "$1\uE002");
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => set(t, 1)).replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => set(t, 1)).replace(/\\\(([\s\S]+?)\\\)/g, (_, t) => set(t));
    /* a dollar sign is maths when it closes again. "$5 or $10" is money. */
    s = s.replace(/\$(?!\s*\d[\d,.]*[kKmMbB]?(?:\s|[,.;:)?]\s)[^$]*[\s(]\$)([^$\n]*(?:\n(?!\s*\n)[^$\n]*)*)\$(?!\d)/g, (all, t) => (t.trim() ? set(t) : all));
    s = s.replace(/\\begin\{(align|aligned|equation|gather|cases|pmatrix|bmatrix|array)(\*?)\}[\s\S]+?\\end\{\1\2\}/g, t => set(t, 1));
    const rich = l => { let h = esc(l.replace(/\\([_*#%&~])/g, "$1")); h = h.replace(/\*\*(?=\S)([\s\S]+?)\*\*/g, "<b>$1</b>").replace(/(^|[^\w*])\*(?=[^\s*])([^*\n]*[^\s*])\*(?![\w*])/g, "$1<em>$2</em>").replace(/\[([^\]\n]+)\]\((?:https?:|\/)[^)\s]*\)/g, "$1"); return h.replace(/\uE002/g, "$"); };
    const out = [], lines = s.split("\n"); let para = [];
    const flush = () => { if (para.length) { const only = para.length === 1 && /^\uE000(\d+)\uE001$/.exec(para[0].trim()); out.push(only && keep[only[1]].block ? para[0].trim() : `<p>${para.map(l => rich(l.trim())).join("<br>")}</p>`); para = []; } };
    const row = l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => rich(c.trim())), RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/, ITEM = /^(\s*)([-*•+]|\d{1,3}[.)])\s+(\S.*)$/;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]; let m;
      if (!l.trim()) { flush(); continue; }
      if ((m = /^\s*#{1,6}\s+(.*)$/.exec(l))) { flush(); out.push(`<h4>${rich(m[1].replace(/\*\*/g, ""))}</h4>`); continue; }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { flush(); continue; }
      if (l.includes("|") && lines[i + 1] && lines[i + 1].includes("|") && RULE.test(lines[i + 1])) {
        flush(); const head = row(l), body = []; for (i += 2; i < lines.length && lines[i].includes("|") && lines[i].trim(); i++) body.push(row(lines[i])); i--;
        out.push(`<div class="scroll"><table><thead><tr>${head.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${head.map((_, k) => `<td>${r[k] || ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`); continue;
      }
      if (ITEM.test(l)) {
        flush(); const items = [];
        for (; i < lines.length; i++) {
          m = ITEM.exec(lines[i]); const last = items[items.length - 1];
          if (m) items.push({ in: m[1].replace(/\t/g, "    ").length, n: /\d/.test(m[2]) ? parseInt(m[2], 10) : 0, p: [[m[3]]] });
          else if (!lines[i].trim()) { const nx = lines[i + 1]; if (!nx || !nx.trim() || !(ITEM.test(nx) || /^\s{2,}\S/.test(nx))) break; if (!ITEM.test(nx)) last.p.push([]); }
          else if (/^\s*#{1,6}\s/.test(lines[i]) || (/^\S/.test(lines[i]) && !lines[i - 1].trim())) { i--; break; }
          else last.p[last.p.length - 1].push(lines[i].trim());
        }
        const draw = (from, to) => { let h = "", k = from; const num = items[from].n > 0, base = items[from].in; while (k < to) { let j = k + 1; while (j < to && items[j].in > base + 1) j++; const x = items[k]; h += `<li${num && x.n ? ` value="${x.n}"` : ""}>${x.p.filter(p => p.length).map(p => p.map(rich).join("<br>")).join("<br><br>")}${j > k + 1 ? draw(k + 1, j) : ""}</li>`; k = j; } return num ? `<ol>${h}</ol>` : `<ul>${h}</ul>`; };
        out.push(draw(0, items.length)); continue;
      }
      if ((m = /^: +(.*)$/.exec(l))) { flush(); out.push(`<p class="dd">${rich(m[1])}</p>`); continue; }
      if (/^\s*\uE000\d+\uE001\s*$/.test(l) && keep[+/\d+/.exec(l)[0]].block) { flush(); out.push(l.trim()); continue; }
      para.push(l.replace(/^\s*>\s?/, ""));
    }
    flush();
    const back = h => h.replace(/\uE000(\d+)\uE001/g, (_, k) => { const x = keep[k]; return x.h !== undefined ? x.h : tex(x.t, !!x.big); });
    return back(back(out.join("")));
  }
  const tex = (t, big) => { try { return window.katex.renderToString(t, { displayMode: big, throwOnError: false, strict: false, errorColor: "currentColor" }); } catch (e) { return `<code>${esc(t)}</code>`; } };

  /* ---------- the files ---------- */
  const by = {}, text = {}, asked = {}, drawn = new Map(); let tools = null;
  const json = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  function load() {
    if (!window.claude) { M.bad = true; return Promise.resolve(); }      /* the public website doesn't have the questions */
    return json("mat/index.json").then(rows => {
      M.list = rows.map(r => ({ id: r[0], n: r[1], c: r[2], lv: r[3], f: r[4], t: r[5], h: r[6], val: r[7], ok: r[8], tw: r[9], file: r[10] })); M.list.forEach(x => { by[x.id] = x; }); M.on = true;
    }).catch(() => { M.bad = true; }).then(() => M.ready());
  }
  const file = k => asked[k] || (asked[k] = json(`mat/q-${k}.json`).then(rows => { rows.forEach(r => { text[r[0]] = { q: r[1], a: r[2], h: r[3] }; }); }).catch(e => { delete asked[k]; throw e; }));
  /* what draws the maths, only fetched when it's needed */
  const kit = () => tools || (tools = new Promise((ok, no) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "katex/katex.css"; document.head.append(l); const s = document.createElement("script"); s.src = "katex/katex.min.js"; s.onload = ok; s.onerror = () => { tools = null; no(new Error("katex")); }; document.head.append(s); }));
  const PART = { q: t => t.q, a: t => t.a || "The bank has no solution for this one.", h: (t, k) => t.h[k] || "" };
  function draw(key) { if (drawn.has(key)) return drawn.get(key); const [id, p, k] = key.split(":"), h = html(PART[p](text[id], +k), tex); if (drawn.size > 400) drawn.clear(); drawn.set(key, h); return h; }
  const ready = id => !!(text[id] && window.katex);
  const slot = (id, p, k) => `<div class="mat" data-mat="${id}:${p}${k === undefined ? "" : ":" + k}"></div>`;
  /* a formula wider than the page gets its own sideways scroll */
  const put = (el, key) => { el.classList.remove("wait"); el.innerHTML = draw(key); el.querySelectorAll(".katex").forEach(k => { const box = k.closest("p, li, td, th, h4, .mat"); if (!k.closest(".katex-display, td, th") && k.offsetWidth > box.clientWidth) k.classList.add("wide"); }); };
  /* put the text into every empty slot that can be seen. Closed answers in a review wait until they're opened. */
  function fill(root) {
    root.querySelectorAll(".mat:empty, .mat.wait").forEach(el => {
      const key = el.dataset.mat, id = key.split(":")[0], x = by[id]; if (el.closest("details:not([open])")) return;
      if (ready(id)) { put(el, key); return; }
      el.classList.add("wait"); el.textContent = "Getting the question…";
      if (!x) { if (M.on || M.bad) { el.classList.remove("wait"); el.textContent = M.on ? "This question isn't in the bank any more." : "The question bank didn't load. Check your connection, then reload the page."; } return; }
      Promise.all([file(x.file), kit()]).then(() => { if (el.isConnected && el.classList.contains("wait")) put(el, key); }, () => { if (el.isConnected) el.textContent = "This question didn't load. Check your connection, then open it again."; });
    });
  }

  /* ---------- a question for a set ---------- */
  const shown = v => String(Math.round(v * 1e5) / 1e5);
  /* how close counts as right. Whole numbers have to be exact. */
  const room = v => (Number.isInteger(v) ? 0.0001 : Math.max(0.000006, Math.abs(v) * 0.005));
  function make(x) { const q = { k: x.val === null ? "self" : "type", bank: x.id, stat: "mat", type: nameOf(x.c), q: x.n, pace: PACE[x.lv] }; if (x.val !== null) Object.assign(q, { val: x.val, tol: room(x.val), ans: shown(x.val) }); if (x.h) q.hint = x.h; return q; }
  const tags = x => `<p class="mtags"><span class="lv${x.lv}">${LEVELS[x.lv]}</span>${x.f.length ? `<span>The bank says it was asked at ${esc(x.f.slice(0, 3).join(", "))}${x.f.length > 3 ? ` and ${x.f.length - 3} more` : ""}</span>` : ""}</p>`;
  const ask = q => (by[q.bank] ? tags(by[q.bank]) : "") + slot(q.bank, "q");
  const hints = (q, a) => { const n = Math.min(+a.hint || 0, q.hint); return `<div class="hint many">${Array.from({ length: n }, (_, k) => `<div><b>Hint${q.hint > 1 ? ` ${k + 1} of ${q.hint}` : ""}</b>${slot(q.bank, "h", k)}</div>`).join("")}</div>`; };
  const work = q => { const x = by[q.bank] || {}; return `${x.ok === 0 ? `<p class="mnote"><b>Answer not confirmed.</b> Whoever made the bank marked this one as unchecked, so trust your own working.</p>` : ""}<h4>The bank's solution</h4>${slot(q.bank, "a")}`; };
  const twin = q => { const x = by[q.bank]; return x && x.tw ? x.tw : ""; };
  const raw = q => { const t = text[q.bank] || {}; return { q: (t.q || q.q).slice(0, 4000), a: (t.a || "").slice(0, 5000) }; };

  /* ---------- how he's done, one line for each question ---------- */
  const past = () => Store.get("mat").d || {};
  function note(l) { if (!l.length) return; const D = Store.get("mat"); D.d = D.d || {}; l.forEach(([id, ok]) => { const o = D.d[id] || [0, 0]; D.d[id] = [ok ? 1 : 0, o[1] + 1]; }); Store.set("mat", D); }

  /* ---------- choosing ---------- */
  const want = () => Object.assign({ lv: 0, firm: "" }, Store.get("prefs").mat);
  function choose(o) { const p = Store.get("prefs"); p.mat = Object.assign(want(), o); Store.set("prefs", p); M.show(); }
  const fits = (x, w) => (!w.lv || x.lv === w.lv % 9) && (!w.firm || x.f.includes(w.firm));
  /* new ones first, then the ones he got wrong. Never the same puzzle twice with different numbers. */
  function some(l, r, n) { const d = past(), out = []; r.weighted(l, l.length > 400 ? Math.min(l.length, n * 4) : l.length, x => (!d[x.id] ? 8 : d[x.id][0] ? 1 : 5)).forEach(x => { if (out.length < n && !out.some(y => y.tw === x.id)) out.push(x); }); return out; }
  const part = (c, w) => { const l = M.list.filter(x => x.c === c && fits(x, w)), name = nameOf(c); return { id: c, n: name, s: SUBJECTS[c][1], stat: "mat", on: ["mat:" + name], pace: l.length ? l.reduce((a, x) => a + PACE[x.lv], 0) / l.length : 300, max: l.length, make: (r, n) => some(l, r, n).map(make) }; };
  let was = "", parts = [];
  const subs = () => { const w = want(), k = `${M.list.length}|${w.lv}|${w.firm}`; if (k !== was) { was = k; parts = M.on ? Object.keys(SUBJECTS).map(c => part(c, w)).filter(x => x.max) : []; } return parts; };
  const firms = () => { const n = {}; M.list.forEach(x => x.f.forEach(f => { n[f] = (n[f] || 0) + 1; })); return Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };
  const pick = (id, label, all, l, v) => `<label class="sel-box">${label}<select id="${id}"><option value="">${all}</option>${l.map(([k, t]) => `<option value="${esc(k)}" ${String(v) === String(k) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
  const firmPick = (id, v) => pick(id, "Firm", "Any firm", firms().map(([f, n]) => [f, `${f} (${n})`]), v), levelPick = (id, v) => pick(id, "How hard", "Any level", [1, 2, 3, 9].map(k => [k, LEVELS[k % 9]]), v);
  /* two extra choices on the "choose your set" page */
  function extra() { const w = want(), n = M.list.filter(x => fits(x, w)).length; return `<div class="mfilter">${levelPick("matlv", w.lv || "")}${firmPick("matfirm", w.firm)}</div><p class="tell">${w.lv || w.firm ? `${plural(n, "question")} fit.` : ""} ${w.firm ? "The firm names come from the bank. Nobody has checked them." : ""}</p>`; }
  const T = { id: "mat", group: "Trading and maths", k: "trading", ic: "prob", name: "MAT question bank", s: "1,274 quant interview questions, added by zyrxun.", counts: [1, 5, 10, 15, 20], n: 5, calc: true, tests: [], word: "question", bank: 1, extra,
    note: "zyrxun added these. They weren't written for this app, and I can't say where each one first came from. Most ask you to compare your answer with a worked solution. The app only marks the ones with a single number for an answer.", get subs() { return subs(); } };
  /* one question opened from the list, and the ones after it */
  const ONE = { id: "mat1", group: "", k: "trading", ic: "prob", name: "MAT question bank", s: "", counts: [], n: 1, calc: true, tests: [], word: "question", bank: 1, get subs() { return subs(); } };
  const topic = id => (id === "mat" ? T : id === "mat1" ? ONE : null);

  /* ---------- the list of every question ---------- */
  const F = { find: "", c: "", lv: "", firm: "", did: "", n: 40 };
  function found() { const w = F.find.toLowerCase().split(/\s+/).filter(Boolean), d = past(); return M.list.filter(x => (!F.c || x.c === F.c) && (!F.lv || x.lv === F.lv % 9) && (!F.firm || x.f.includes(F.firm)) && (!F.did || (F.did === "new" ? !d[x.id] : F.did === "right" ? d[x.id] && d[x.id][0] : d[x.id] && !d[x.id][0])) && w.every(y => x.find.includes(y))); }
  function rows() {
    const l = found(), d = past(); if (!l.length) return `<section class="card mid">${Pebble.draw("think", { prop: "glasses" })}<p class="lead">Nothing matches that. Try a shorter word, or take a filter off.</p></section>`;
    return `<p class="tell">${plural(l.length, "question")}. Open one to start there. Next goes on down the list.</p><ul class="lessons mlistq">${l.slice(0, F.n).map(x => { const y = d[x.id]; return `<li><a href="#mat" data-act="matopen" data-v="${x.id}"><i class="badge ${y ? (y[0] ? "yes" : "no") : ""}">${y ? UI.icon(y[0] ? "check" : "cross") : UI.icon("prob")}</i><span><b>${esc(x.n)}</b><small>${esc(nameOf(x.c))}, ${LEVELS[x.lv].toLowerCase()}${x.tw && /^[gh]/.test(x.id) ? ", with other numbers" : ""}${x.f.length ? `. ${esc(x.f.slice(0, 2).join(", "))}${x.f.length > 2 ? ` and ${x.f.length - 2} more` : ""}` : ""}${y ? `. ${y[0] ? "Right last time" : "Wrong last time"}` : ""}</small></span>${UI.icon("right")}</a></li>`; }).join("")}</ul>${l.length > F.n ? `<p class="row"><button data-act="matmore">Show ${Math.min(40, l.length - F.n)} more</button></p>` : ""}`;
  }
  function Page() {
    if (!M.on) return M.bad ? Pages.Missing() : Wait(); M.list.forEach(x => { x.find = x.find || `${x.n} ${nameOf(x.c)} ${x.t} ${x.f.join(" ")}`.toLowerCase(); });
    const d = Object.values(past()), ok = d.filter(x => x[0]).length;
    return `${Pages.crumbs([["Practice by topic", "practice"], ["MAT question bank", "p-mat"], ["Every question"]])}${Pages.flat("k-trading", UI.icon("prob"), "Every question in the bank", `${plural(M.list.length, "question")}, added by zyrxun.${d.length ? ` You've done ${d.length} and got ${ok} right.` : ""}`)}
    <section class="card mbrowse"><label class="find">${UI.icon("search")}<input id="matfind" type="search" placeholder="Find by name or idea, like martingale" aria-label="Find a question" autocomplete="off" value="${esc(F.find)}"></label>
    <div class="mfilter">${pick("matc", "Topic", "Every topic", Object.keys(SUBJECTS).map(c => [c, nameOf(c)]), F.c)}${levelPick("matl", F.lv)}${firmPick("matf", F.firm)}${pick("matd", "Your answers", "All", [["new", "Not done yet"], ["wrong", "Wrong last time"], ["right", "Right last time"]], F.did)}</div></section>
    <div id="matfound">${rows()}</div>`;
  }
  const open = ids => Runner.start("mix-mat1", "practice", { ids, share: {}, steps: [], fresh: 1 });
  const again = () => { document.getElementById("matfound").innerHTML = rows(); };
  const act = {
    matopen(id) { const l = found().map(x => x.id), i = l.indexOf(id); open(i < 0 ? [id] : l.slice(i, i + 30)); },
    matmore() { F.n += 40; again(); }, matfirmset(f) { choose({ firm: f, lv: 0 }); const p = Store.get("prefs"); if (p.pick && p.pick.mat) { delete p.pick.mat.subs; Store.set("prefs", p); } Runner.go("p-mat"); },
    mattwin() { Runner.slip(make(by[twin(Runner.part().qs[Runner.part().i])])); }
  };
  function input(t) {
    if (t.id === "matfind") { F.find = t.value; F.n = 40; again(); return true; }
    const k = { matc: "c", matl: "lv", matf: "firm", matd: "did" }[t.id]; if (k) { F[k] = t.value; F.n = 40; again(); return true; }
    if (t.id === "matlv") { choose({ lv: +t.value }); return true; } if (t.id === "matfirm") { choose({ firm: t.value }); return true; } return false;
  }
  /* "Practise" next to a kind on the results pages: open the bank with that part picked */
  function drill(v) { const l = v.split(",").filter(x => /^mat(:|$)/.test(x)).map(x => codeOf(x.slice(4))); if (!l.length || !M.on) return false; const p = Store.get("prefs"); p.pick = p.pick || {}; p.pick.mat = Object.assign({ n: T.n }, p.pick.mat); if (l[0]) p.pick.mat.subs = l; else delete p.pick.mat.subs; p.mat = { lv: 0, firm: "" }; Store.set("prefs", p); Runner.go("p-mat"); return true; }
  /* on a firm's own page: how many the bank says came from there */
  const SAME = { SIG: "Susquehanna International Group", IMC: "IMC Trading" };
  function atFirm(name) { const f = SAME[name] || name, n = M.on ? M.list.filter(x => x.f.includes(f)).length : 0; return n ? `<section class="card"><h2>From the MAT question bank</h2><p>The bank says ${n === 1 ? "one of its questions was" : `${n} of its questions were`} asked at ${esc(name)}. Nobody has checked that.</p><p class="row"><button data-act="matfirmset" data-v="${esc(f)}">Practise ${n === 1 ? "it" : "them"}</button></p></section>` : ""; }
  const browse = () => `<a class="card banner k-trading" href="#mat">${UI.icon("search")}<span><b>See every question</b><small>Search all ${M.list.length.toLocaleString("en-US")} by name, topic, level or firm, and start from any one.</small></span>${UI.icon("right")}</a>`;
  const Wait = () => `<section class="card mid">${Pebble.draw("open")}<p class="lead">Getting the question bank…</p></section>`;
  return Object.assign(M, { browse, Wait, drill, atFirm, html, tex, load, fill, ask, hints, work, twin, raw, note, topic, Page, act, input, make, get: id => by[id], T, count: () => M.list.length });
})();
