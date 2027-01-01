/* Applications: the roles that could suit you, when they open and close, and a search of the web for more.
   The search runs inside Claude with your own account: one helper for each kind of firm, three at a time, each told what you study and where you can work.
   Saved in the document "jobs": me (about you), list (roles), looked (the day of the last search), run (its number), fed (the last morning check taken in).
   A role: id, firm, name, place, opens, closes, guess (a date worked out from last year), now (seen open), fit (3 to 1), why, link, sure (date read on the firm's own page or a job board by a person or the daily check), from, at, s ("applied" or "no"), alt (a different date a later search gave).
   Another Claude chat can add roles by writing the document "jobs-feed": { list, at, ts }. They're taken in the next time the app opens. */
window.Jobs = (function () {
  "use strict";
  const { $, esc, icon, today, addDays, fromIso, shortDate, longDate } = UI, J = { show: () => {} }, doc = () => Store.look("jobs"), list = () => doc().list || [], MOST = 120, EACH = 8;
  const KINDS = [
    { id: "banks", n: "Banks", what: "investment banking, markets, corporate and institutional banking, and bank graduate programs" }, { id: "trading", n: "Trading firms", what: "graduate trader, quantitative trading, market making and commodity trading" },
    { id: "consulting", n: "Consulting", what: "strategy, management and economics consulting" }, { id: "big4", n: "Big 4", what: "graduate programs at the Big 4 and mid-size accounting and advisory firms" },
    { id: "funds", n: "Funds", what: "asset management, superannuation and pension funds, private equity, venture capital and investment analyst" }, { id: "data", n: "Data and companies", what: "data analyst, business analyst and finance graduate programs at large companies and in government" },
    { id: "now", n: "Part-time and internships", what: "part-time, casual and internship roles in finance, data or consulting that a final-year student can do before finishing" }
  ];
  const FIT = { 3: "Strong fit", 2: "Good fit", 1: "Worth a look" }, MORE = ["banks", "trading", "consulting", "big4", "funds", "data", "now"];
  let form = 0, on = "", run = null, shut = {}, note = "";
  const days = d => Math.round((fromIso(d) - fromIso(today())) / 864e5), plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`, here = () => location.hash === "#jobs", can = () => !!Runner.caps.sample;
  const change = f => { const x = Store.get("jobs"); x.list = x.list || []; f(x); x.list = x.list.slice(-MOST); Store.set("jobs", x); }, edit = (id, f) => change(x => { const j = x.list.find(y => y.id === id); if (j) f(j); });
  /* on the website there's no search, so the page only shows once it has something on it */
  const live = () => !!(window.claude && window.claude.use) || list().length > 0;

  /* ---------- keeping the list tidy ---------- */
  const cut = (v, n) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : ""), day = v => (/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v || "") ? v : ""), web = v => { try { const u = new URL(String(v)); return u.protocol === "https:" ? u.href.slice(0, 500) : ""; } catch (e) { return ""; } };
  const clean = r => { if (!r || typeof r !== "object") return null; const firm = cut(r.firm, 60), name = cut(r.role || r.name, 110); if (!firm || !name) return null; const o = { firm, name, place: cut(r.place, 80), opens: day(r.opens), closes: day(r.closes), guess: r.guess ? 1 : 0, now: r.open_now || r.now ? 1 : 0, fit: [1, 2, 3].includes(+r.fit) ? +r.fit : 1, why: cut(r.why, 220), link: web(r.link) }; if (o.opens && o.closes && o.closes < o.opens) o.opens = ""; return o; };
  const DULL = /^(the|and|of|for|in|a|to|graduate|grad|program|programme|role|roles|full|time|new|at|20\d\d|intake|australia|anz|nz)$/, words = s => s.toLowerCase().split(/[^a-z0-9]+/).filter(w => w && !DULL.test(w)), firmKey = s => Firms.spot(s)[0] || words(s).slice(0, 2).join(" ");
  const KIND = s => (/intern|vacation|cadet|part[- ]time|casual/i.test(s) ? "early" : /insight|kickstarter|portal|workshop|event/i.test(s) ? "event" : "grad");
  function same(a, b) {
    if (firmKey(a.firm) !== firmKey(b.firm) || KIND(a.name) !== KIND(b.name)) return false; const drop = new Set(words(a.firm).concat(words(b.firm))), x = words(a.name).filter(w => !drop.has(w)), y = words(b.name).filter(w => !drop.has(w)); if (!x.length || !y.length) return true;
    return x.filter(w => y.includes(w)).length / Math.min(x.length, y.length) >= .5;
  }
  /* put what was found into the list. A date that was checked stays, and a different one from a search is only mentioned. Returns [new roles, new dates]. */
  function merge(l, found, how) {
    let fresh = 0, dated = 0; found.forEach(r => {
      const j = l.find(x => same(x, r)); if (!j) { const n = l.reduce((m, x) => Math.max(m, +String(x.id).slice(1) || 0), 0) + 1; l.push(Object.assign({ id: "j" + n }, r, { sure: how.sure ? 1 : 0, from: how.from, at: how.at, run: how.run || 0 })); fresh++; return; }
      const diff = ["opens", "closes"].filter(k => r[k] && r[k] !== j[k]); if (j.sure && !how.sure) { const d = diff.find(k => j[k] && !r.guess); if (d) j.alt = { k: d, d: r[d], at: how.at }; diff.filter(k => !j[k] && !r.guess).forEach(k => { j[k] = r[k]; dated++; }); if (r.now && !j.now) { j.now = 1; } return; }
      if (r.guess && !j.guess && (j.opens || j.closes) && !how.sure) return; if (diff.length) { diff.forEach(k => { j[k] = r[k]; }); dated++; } if (r.opens || r.closes) j.guess = r.guess; j.now = r.now; if (r.link) j.link = r.link; if (r.why && (how.sure || !j.why)) j.why = r.why; if (r.place && !j.place) j.place = r.place; if (how.sure) { j.sure = 1; delete j.alt; } j.from = how.from; j.at = how.at;
    }); return [fresh, dated];
  }
  /* roles another chat left for the app, such as the morning check */
  function sync() { const f = Store.look("jobs-feed"); if (!f.ts || !Array.isArray(f.list) || (doc().fed || 0) >= f.ts) return; const l = f.list.slice(0, MOST).map(clean).filter(Boolean); change(x => { merge(x.list, l, { sure: 1, from: "daily", at: day(f.at) || today() }); x.fed = f.ts; }); }

  /* ---------- where each one belongs ---------- */
  function place(j) {
    if (j.s === "no") return "no"; if (j.closes && j.closes < today() && !j.guess) return j.s === "applied" ? "applied" : "closed"; if (j.s === "applied") return "applied";
    return j.now || (j.opens && j.opens <= today() && !j.guess) ? "open" : "soon";
  }
  const far = "9999", by = k => (a, b) => (a[k] || far).localeCompare(b[k] || far) || b.fit - a.fit || a.firm.localeCompare(b.firm), sorted = () => { const o = { open: [], soon: [], applied: [], no: [], closed: [] }; list().forEach(j => o[place(j)].push(j)); ["open", "applied", "no", "closed"].forEach(k => o[k].sort(by("closes"))); o.soon.sort(by("opens")); return o; };
  /* the checked date for a firm, for comparing with a guess in the calendar */
  function dated(firm, kind) { const k = kind === "open" ? "opens" : "closes", l = list().filter(j => j.sure && !j.guess && j[k] && firmKey(j.firm) === firm && KIND(j.name) === "grad"); return l.length === 1 ? l[0][k] : ""; }

  /* ---------- the search ---------- */
  const prompt = (K, me, l) => `Today is ${longDate(today())} ${today().slice(0, 4)}. You help a student find jobs. Search the web for this kind of role: ${K.what}. Find ones that are open now, or that open in the next nine months.

About the student:
- Studies: ${me.study}
- Finishes: ${me.done}
- Where they can work: ${me.where}${me.more ? `\n- Also: ${me.more}` : ""}
Use this to choose roles. Keep it out of your search words, apart from the field, the year and the places.

Rules:
- Only roles you found in the search results, open to people who finish when this student does. Check the intake year. A program for another year, or for second-last-year students, doesn't count.
- Use the firm's own careers page if you can. A large graduate job board is fine if you can't.
- Write dates as YYYY-MM-DD, and only ones a page gives. Leave a date empty if you don't have it. If all you have is last year's date, move it on one year and set "guess" to true.
- "open_now" is true only if a page says that people can apply now.
- At most ${EACH} roles, best fit first. An empty list is fine. Never fill it up with roles that don't fit.
${l.length ? `- These are on the list already: ${l.map(j => `${j.firm}, ${j.name}`).join("; ")}. Only give one of them again if you found a date for it or saw that it's open now.\n` : ""}
Answer with JSON only: {"roles":[{"firm":"","role":"","place":"","opens":"","closes":"","guess":false,"open_now":false,"fit":3,"why":"","link":"https://"}]}
"fit" is 3 if it suits what they study and they can work there, 2 if it mostly does, 1 if it's worth a look. "why" is one short, plain sentence on why it fits, or on what could rule them out.`;
  const wants = me => MORE.filter(k => !(me.skip || []).includes(k));
  async function search() {
    const me = doc().me || {}; if (run) return; if (!me.study || !me.done || !me.where) { form = 1; note = "First tell me a bit about you, so the search knows what fits."; return J.show(); }
    const sample = Runner.caps.sample; if (!sample) return; form = 0; note = ""; const mine = run = { l: wants(me).map(id => ({ id, st: "wait", n: 0 })), stop: new AbortController(), fresh: 0, dated: 0 }; J.show();
    let ok = true; try { ok = !sample.limits || !!(await sample.limits()).webSearch; } catch (e) { ok = true; } if (!ok) { run = null; note = "Searching the web isn't on in this window. Open the app on claude.ai in a browser and try again."; return tell(); }
    const no = (doc().run || 0) + 1, queue = mine.l.slice(); let why = "";
    const one = async () => {
      for (let t; !mine.stop.signal.aborted && (t = queue.shift());) {
        t.st = "look"; tell(); try {
          const K = KINDS.find(k => k.id === t.id), r = await sample.json(prompt(K, me, list().slice(-60)), { webSearch: true, cache: false, signal: mine.stop.signal }), got = [].concat((r && r.roles) || []).slice(0, EACH).map(clean).filter(x => x && x.link && !(x.closes && x.closes < today()));
          change(x => { const [a, b] = merge(x.list, got, { from: "search", at: today(), run: no }); t.n = a; mine.fresh += a; mine.dated += b; }); t.st = "done";
        } catch (e) { t.st = mine.stop.signal.aborted ? "wait" : "bad"; const c = e && e.code; if (c === "not_granted" || c === "rate_limited") { why = c; mine.stop.abort(); } }
        tell();
      }
    };
    await Promise.all([one(), one(), one()]); const done = mine.l.filter(t => t.st === "done").length; if (done) change(x => { x.looked = today(); x.run = no; x.fresh = mine.fresh; });
    note = why === "not_granted" ? "Claude needs your OK to search. Press the button and choose Allow." : why === "rate_limited" ? `Claude is busy or you've reached your limit for now. ${done ? "What was found so far is saved. " : ""}Try again later.` : !done ? (mine.stop.signal.aborted ? "" : "The search didn't work this time. Try again in a minute.") : `${mine.fresh ? `${plural(mine.fresh, "new role")} found` : "Nothing new this time"}${mine.dated ? `, and ${plural(mine.dated, "date")} updated` : ""}.${mine.l.some(t => t.st === "bad") ? " Part of the search didn't finish." : ""}`;
    run = null; tell();
  }
  const tell = () => { if (here() && !form) J.show(); };

  /* ---------- the page ---------- */
  const safe = n => { const w = n.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean); return esc(((w[0] || "?")[0] + ((w[1] || "")[0] || (w[0] || "")[1] || "")).toUpperCase()); }, badge = j => { const f = Firms.spot(j.firm)[0]; return f ? Pages.badge(Firms.find(f).name) : `<i class="mono-b k-${TRACKS[j.firm.length % 8].id}" aria-hidden="true">${safe(j.firm)}</i>`; };
  const date = (j, k) => (j[k] ? `${j.guess ? "around " : ""}${shortDate(j[k])}` : ""), left = d => { const n = days(d); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : `${n} days`; };
  function line(j, p) {
    if (p === "soon") return j.opens ? (j.opens <= today() ? "Should be open by now" : `Opens ${date(j, "opens")}`) : "No opening date yet"; if (p === "closed") return `Closed ${shortDate(j.closes)}`;
    return j.closes ? `Closes ${date(j, "closes")}` : p === "applied" ? "Applied" : "Open, no closing date given";
  }
  const from = j => (j.from === "search" ? `Found by a search on ${shortDate(j.at)}. Check the dates on their page before you count on them.` : j.guess ? `A guess from last year's dates, looked at on ${shortDate(j.at)}.` : `Checked on ${shortDate(j.at)}.`);
  function row(j, p) {
    const open = on === j.id, k = p === "soon" ? "opens" : "closes", d = j[k] && j[k] >= today() && p !== "no" && p !== "closed" ? j[k] : "", hot = d && !j.guess && days(d) <= 7, fresh = j.run && j.run === doc().run;
    return `<li class="job ${open ? "on" : ""}"><button class="jobhead" data-act="jopen" data-v="${j.id}" aria-expanded="${open}">${badge(j)}<span><b>${esc(j.firm)}${fresh ? ` <i class="newtag">New</i>` : ""}</b><small>${esc(j.name)}</small><small>${line(j, p)}</small></span><em class="${hot ? "hot" : ""}">${d ? left(d) : ""}</em>${icon("right")}</button>
    ${open ? `<div class="inside"><p>${j.why ? esc(j.why) : ""}</p><dl class="jfacts"><div><dt>Fit</dt><dd>${FIT[j.fit]}</dd></div>${j.place ? `<div><dt>Where</dt><dd>${esc(j.place)}</dd></div>` : ""}<div><dt>Opens</dt><dd>${j.now ? "Open now" : date(j, "opens") || "Not known yet"}</dd></div><div><dt>Closes</dt><dd>${date(j, "closes") || "Not known yet"}</dd></div></dl>
      <p class="tell">${from(j)}${j.alt ? ` A search on ${shortDate(j.alt.at)} gave another date: ${j.alt.k} ${shortDate(j.alt.d)}.` : ""}</p>
      <p class="row">${web(j.link) ? `<a class="btn" href="${esc(web(j.link))}" target="_blank" rel="noopener">Open their page</a>` : ""}${p === "closed" ? "" : `<button data-act="jprep" data-v="${j.id}">Prep for it</button>`}${j.s ? `<button class="quiet" data-act="jback" data-v="${j.id}">${j.s === "applied" ? "I haven't applied" : "Put it back"}</button>` : `<button class="quiet" data-act="japplied" data-v="${j.id}">I've applied</button><button class="quiet" data-act="jno" data-v="${j.id}">Not for me</button>`}</p></div>` : ""}</li>`;
  }
  const part = (id, t, l, p, tip) => (l.length ? `<section class="card jobs"><div class="top"><h2>${t}</h2><p class="tell">${l.length}</p></div>${tip ? `<p class="tell">${tip}</p>` : ""}<ul>${l.map(j => row(j, p)).join("")}</ul></section>` : "");
  const box = (k, t, hold, v) => `<label class="sel-box">${t}<input data-job="${k}" maxlength="160" placeholder="${hold}" value="${esc(v || "")}" autocomplete="off"></label>`;
  function Form() {
    const me = doc().me || {}, skip = me.skip || []; return `<section class="card jobme"><h2>What should it look for?</h2>${box("study", "What you study", "Engineering and economics", me.study)}${box("done", "When you finish", "Mid 2028", me.done)}${box("where", "Where you can work", "Brisbane and Perth, no visa needed", me.where)}${box("more", "Anything else (you can leave this empty)", "I know some Python and Excel", me.more)}
    <h3>Kinds of roles</h3><p class="chips">${KINDS.map(k => `<button class="chip ${skip.includes(k.id) ? "" : "on"}" data-act="jkind" data-v="${k.id}" aria-pressed="${!skip.includes(k.id)}">${k.n}</button>`).join("")}</p><p class="tell">Claude reads this to choose roles. Leave out your name and anything private.</p><p class="row"><button class="go" data-act="jsave">Save</button><button class="quiet" data-act="jform">Cancel</button></p></section>`;
  }
  const scouts = () => `<section class="card scouts" role="status"><h2>Searching the web</h2><ul>${run.l.map(t => `<li class="s-${t.st}">${Pebble.head(t.st === "done" ? "happy" : t.st === "bad" ? "think" : t.st === "wait" ? "sleep" : "open")}<span><b>${KINDS.find(k => k.id === t.id).n}</b><small>${{ wait: "Waiting", look: "Looking…", done: t.n ? `${t.n} new` : "Nothing new", bad: "Didn't work" }[t.st]}</small></span></li>`).join("")}</ul><p class="row"><span class="tell">This takes a few minutes. You can use the rest of the app while it runs.</span><button class="quiet" data-act="jstop">Stop</button></p></section>`;
  function Page() {
    sync(); const o = sorted(), n = o.open.length, near = o.soon.filter(j => j.opens && !j.guess && j.opens >= today() && days(j.opens) <= 14).length, d = doc(), none = !list().length, btn = form || run || !can() ? "" : `<button class="go" data-act="jfind">${none ? "Find roles for me" : "Search for new roles"}</button>`;
    const top = `<section class="card jobtop"><h2>${none ? "Let's find some roles" : n || near ? `${n ? `${n} open now` : ""}${n && near ? ", " : ""}${near ? `${near} opening in two weeks` : ""}` : "Nothing open right now"}</h2><p>${note ? esc(note) : none ? "Claude searches the web for roles that fit what you study, with their dates." : run ? "The search is running." : "Claude can search the web for more roles that fit you."}</p>${btn || !run && !form ? `<p class="row">${btn}${form ? "" : `<button data-act="jform">About you</button>`}</p>` : ""}${d.looked && !form && !run ? `<p class="tell">Last search ${shortDate(d.looked)}.</p>` : ""}</section>`;
    return `${Pages.crumbs([["Applications"]])}${Pebble.band("jobs", "Applications", "What's open, what opens soon, and how well each one fits you.", "happy", "glasses")}${top}${form ? Form() : ""}${run ? scouts() : ""}
    ${part("open", "Open now", o.open, "open")}${part("soon", "Opening later", o.soon, "soon")}${part("applied", "You've applied", o.applied, "applied", "Get ready for their test while you wait to hear back.")}
    ${["no", "closed"].map(k => (o[k].length ? `<p class="row"><button class="quiet" data-act="jshut" data-v="${k}" aria-expanded="${!!shut[k]}">${shut[k] ? "Hide" : "Show"} ${o[k].length === 1 ? "the one" : `the ${o[k].length}`} ${k === "no" ? "you said no to" : "that closed"}</button></p>${shut[k] ? part(k, k === "no" ? "Not for you" : "Closed", o[k], k) : ""}` : "")).join("")}
    ${can() || none ? "" : `<p class="tell">Searching for new roles works in the version inside Claude.</p>`}`;
  }
  /* one line on Home: something opens or closes within a week */
  function nudge() {
    sync(); const l = list().filter(j => !j.s && !j.guess).flatMap(j => [j.opens && !j.now && days(j.opens) >= 0 && days(j.opens) <= 7 && [j.opens, "opens", j], j.closes && days(j.closes) >= 0 && days(j.closes) <= 7 && place(j) === "open" && [j.closes, "closes", j]].filter(Boolean)).sort((a, b) => a[0].localeCompare(b[0])), x = l[0]; if (!x) return "";
    return `<a class="card banner jobnudge" href="#jobs">${badge(x[2])}<span><b>${esc(x[2].firm)} ${x[1]} ${days(x[0]) < 2 ? left(x[0]).toLowerCase() : `on ${longDate(x[0])}`}</b><small>${esc(x[2].name)}${l.length > 1 ? `, and ${plural(l.length - 1, "more date")} this week` : ""}</small></span>${icon("right")}</a>`;
  }

  /* ---------- clicks ---------- */
  const typed = () => { const o = {}; document.querySelectorAll("[data-job]").forEach(t => { o[t.dataset.job] = cut(t.value, 160); }); return o; }, mark = (id, s) => { on = ""; edit(id, j => { if (s) j.s = s; else delete j.s; }); J.show(); };
  const act = {
    jfind: search, jstop() { if (run) run.stop.abort(); }, jopen(v) { on = on === v ? "" : v; J.show(); }, jshut(v) { shut[v] = !shut[v]; J.show(); }, japplied: v => mark(v, "applied"), jno: v => mark(v, "no"), jback: v => mark(v, ""),
    jform() { form = form ? 0 : 1; note = ""; J.show(); const t = form && document.querySelector("[data-job]"); if (t) { t.scrollIntoView({ block: "center" }); if (matchMedia("(pointer:fine)").matches) t.focus({ preventScroll: true }); } },
    jsave() { const o = typed(); change(x => { x.me = Object.assign({}, x.me, o); }); form = 0; note = ""; J.show(); },
    jkind(v) { const o = typed(); change(x => { const me = Object.assign({ skip: [] }, x.me, o), s = me.skip || []; me.skip = s.includes(v) ? s.filter(k => k !== v) : s.length < MORE.length - 1 ? s.concat(v) : s; x.me = me; }); J.show(); },
    jprep(v) {
      const j = list().find(x => x.id === v); if (!j) return; const t = `${j.firm} ${j.name}`, f = Firms.spot(j.firm)[0] || (/private equity|buyout/i.test(t) ? "private-equity" : /data analy|analytics/i.test(t) ? "data-analyst" : ""), p = place(j), d = p === "soon" ? j.opens : j.closes;
      Prep.begin({ goal: f ? { firm: f, stage: "test" } : {}, title: t.slice(0, 80), tip: `${p === "applied" ? "You've applied, so the test could come any day." : d && d >= today() ? `Applications ${p === "soon" ? "open" : "close"} ${j.guess ? "around " : ""}${longDate(d)}. Tests often come within days of applying.` : "Tests often come within days of applying."} Pick the day you want to be ready.` });
    }
  };
  return Object.assign(J, { Page, nudge, act, sync, dated, live, test: { clean, same, merge, place, prompt, KINDS } });
})();
