/* The tests, interviews and application dates in your own calendar, so you can choose which ones to get ready for.
   Only inside Claude, through your own Google Calendar link, and only after you press the button. The app reads titles and dates and never writes to the calendar.
   What's saved is your choices (the document "agenda": on, and no = the ones you said no to), not the events. */
window.Agenda = (function () {
  "use strict";
  const { esc, icon, today, addDays, fromIso, shortDate, longDate } = UI, SERVER = "Google Calendar", TOOL = "list_events", AHEAD = 180, FRESH = 10 * 6e4;
  const A = { show: () => {} }, doc = () => Store.look("agenda"), here = () => !!(window.claude && window.claude.use);
  /* mcp: undefined while we wait, null if this window can't do it. got: the events that matter, or null. */
  let mcp, stop = null, got = null, at = 0, bad = "", busy = 0, whole = 0, nos = 0;

  /* ---------- what an event is about ---------- */
  const SKIP = /\b(prep(are|aration)?|practi[cs]e|mock|study (for|session|group)|revis(e|ion)|webinar|info(rmation)? session|follow(ing)? up)\b/i, SUBJECT = /\b[A-Z]{4}\d{5}\b/, PAPERS = /\b(cv|resume|transcripts?|cover letter|references?)\b.*\bdue\b|\bdue\b.*\b(cv|resume|transcripts?|cover letter)\b/i;
  const VIDEO = /hire ?vue|video interview|one[- ]way|pre-?recorded|spark ?hire|vidcruiter|sonru/i, LIVE = /interview|super ?day|assessment (cent(re|er)|day)|case workshop|final round|phone screen/i;
  const TEST = /online (assessment|test|case)|\bOA\b|hacker ?rank|codility|codesignal|testgorilla|pymetrics|psychometric|aptitude|watson glaser|\bshl\b|korn ferry|(numerical|verbal|logical|cognitive|coding|abstract|maths?|situational judg\w+) (reasoning )?(test|assessment|challenge)/i, TESTISH = /\b(test|assessment|solve|challenge)\b/i;
  const APPLY = /\b(grad(uate)?s?|intern(ship)?s?|vacation|cadet(ship)?|applications?|apps?|eoi|expressions? of interest|program(me)?s?|analyst|associate|trader|kickstarter)\b/i, OPEN = /\bopens?\b|\bopening\b/i, CLOSE = /\bdeadlines?\b|\bclos(es?|ing)\b|\bdue\b/i;
  const WHAT = { test: "Online test", video: "Video interview", live: "Interview", open: "Opens", close: "Closes" }, STAGE = { test: "test", video: "video", live: "live" };
  function kindOf(t, firms) {
    if (SKIP.test(t) || SUBJECT.test(t)) return ""; if (PAPERS.test(t)) return firms.length || APPLY.test(t) ? "close" : ""; if (VIDEO.test(t)) return "video"; if (LIVE.test(t)) return "live"; if (TEST.test(t) || (firms.length && TESTISH.test(t))) return "test";
    if (!firms.length && !APPLY.test(t)) return ""; const o = t.search(OPEN), c = t.search(CLOSE); return o < 0 && c < 0 ? "" : c < 0 || (o >= 0 && o < c) ? "open" : "close";
  }
  const pad = n => String(n).padStart(2, "0"), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function read(e) {
    if (!e || typeof e !== "object" || e.status === "cancelled" || typeof e.summary !== "string") return null; const s = e.start || {}, name = e.summary.trim().slice(0, 160), d = s.dateTime ? new Date(s.dateTime) : null;
    const date = d ? (isNaN(d) ? "" : iso(d)) : /^\d{4}-\d\d-\d\d$/.test(s.date || "") ? s.date : ""; if (!date || date < today()) return null;
    const firms = Firms.spot(name), kind = kindOf(name, firms); if (!kind) return null; const short = name.replace(/^\s*(deadlines?( reminder)?|grad apps? open|check if open|reminder)\s*(\(est\.?\))?\s*(this week)?\s*:\s*/i, "").trim() || name;
    return { key: String(e.id || name).slice(0, 120), kind, name: short[0].toUpperCase() + short.slice(1), date, time: d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : "", firms, guess: /\best\.?(\b|\))|estimate/i.test(name) || /\bestimate|last (cycle|round)\b/i.test(String(e.description || "").slice(0, 400)) };
  }

  /* ---------- reading the calendar ---------- */
  const ask = more => Object.assign({ startTime: today() + "T00:00:00", endTime: addDays(today(), AHEAD) + "T00:00:00", pageSize: 250, orderBy: "startTime" }, more), OPTS = { cache: { staleTime: FRESH, gcTime: 864e5 } };
  const body = r => { let x = r && r.payload; if (typeof x === "string") { try { x = JSON.parse(x); } catch (e) { x = null; } } return x && typeof x === "object" ? x : {}; };
  async function take(r) {
    let x = body(r), l = [].concat(x.events || []); try { for (let i = 0; i < 3 && x.nextPageToken; i++) { x = body(await mcp.callTool(SERVER, TOOL, ask({ pageToken: x.nextPageToken }), OPTS)); l = l.concat(x.events || []); } } catch (e) { /* the first pages will do */ }
    const seen = {}; got = l.map(read).filter(e => e && !seen[e.key + e.date] && (seen[e.key + e.date] = 1)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); at = (r.cache && r.cache.storedAt) || Date.now(); bad = ""; busy = 0; draw();
  }
  /* a wobble keeps what's on screen. Losing the right to read takes it away. */
  function fail(e) { const c = (e && e.code) || ""; busy = 0; if (/^(needs_reauth|server_not_connected|selection_required|server_not_found|not_in_manifest|blocked_by_policy|approval_required|not_granted|capability_|consent_required|held_export|user_changed)/.test(c)) got = null; bad = c || "upstream_error"; draw(); }
  const SAY = { needs_reauth: "Google Calendar needs you to sign in again. In Claude, open Settings, then Connectors, and reconnect it.", server_not_connected: "Google Calendar isn't connected to your Claude account. In Claude, open Settings, then Connectors, and add it.", selection_required: "You have more than one Google Calendar connected, and Claude needs to know which one to use. Press the button and pick one.", not_in_manifest: "This page isn't allowed to read your calendar. Press the button to be asked again. If nothing happens, reload the page.", approval_required: "Claude needs your OK to read the calendar.", blocked_by_policy: "Your calendar can't be read from this page.", held_export: "Your calendar can't be read from here." };
  const say = () => SAY[bad] || (/not_granted|capability/.test(bad) ? "Your calendar can't be read from this window. Open the app on claude.ai." : "The calendar didn't answer. Try again in a minute.");
  let drawn = ""; function draw() { const s = JSON.stringify([got, bad, busy]); if (s === drawn) return; drawn = s; if (/^#?(home|prep(-new)?)?$/.test(location.hash.slice(1))) { const a = document.activeElement; if (!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) A.show(); } }
  const link = () => (mcp !== undefined ? Promise.resolve(mcp) : window.claude.use("mcp").catch(() => null).then(m => (mcp = m || null)));
  function watch() { if (!stop && mcp) stop = mcp.watchTool(SERVER, TOOL, ask(), e => (e.type === "data" ? take(e.result) : fail(e.error)), OPTS); }
  /* each time a page opens: carry on reading if you've said yes before */
  function wake() { if (!here() || !doc().on || stop || mcp === null) return; stop = () => {}; link().then(m => { stop = null; if (m) watch(); else fail({ code: "not_granted" }); }); }
  /* the button. The question from Claude only comes up for a call like this one. */
  async function join() {
    if (busy) return; busy = 1; bad = ""; draw(); const m = await link(); if (!m) return fail({ code: "not_granted" });
    try { const r = await m.callTool(SERVER, TOOL, ask(), { cache: { staleTime: 0, gcTime: 864e5, refresh: true } }); const x = Store.get("agenda"); x.on = 1; Store.set("agenda", x); await take(r); watch(); } catch (e) { fail(e); }
  }
  function leave() { if (stop) { stop(); stop = null; } got = null; bad = ""; const x = Store.get("agenda"); x.on = 0; Store.set("agenda", x); if (mcp && mcp.invalidate) mcp.invalidate(SERVER).catch(() => {}); A.show(); }

  /* ---------- what to show ---------- */
  const ago = t => { const w = UI.when(t); return /^(Today|Yesterday)$/.test(w) ? w.toLowerCase() : w; }, no = k => !!(doc().no || {})[k], tests = () => (got || []).filter(e => STAGE[e.kind]), dates = () => (got || []).filter(e => !STAGE[e.kind]), days = d => Math.round((fromIso(d) - fromIso(today())) / 864e5);
  const inDays = d => { const n = days(d); return n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`; }, clock = t => (t ? ", " + new Date("2026-01-01T" + t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "");
  /* the plan that's already there for it: made from this event, or for the same firm and the same step */
  const planOf = e => Prep.active().find(p => p.from === e.key) || (e.firms.length === 1 && Prep.active().find(p => p.goal.firm === e.firms[0] && p.goal.stage === e.kind)) || null;
  const open = () => tests().filter(e => !no(e.key) && !planOf(e));
  const mark = e => (e.firms.length ? Pages.badge(Firms.find(e.firms[0]).name) : `<i class="mono-b" aria-hidden="true">${icon({ test: "tests", video: "video", live: "talk" }[e.kind] || "cal")}</i>`);
  function row(e) {
    const p = planOf(e), moved = p && (p.due !== e.date || (e.time && p.time !== e.time)); return `<li>${mark(e)}<div><b>${esc(e.name)}</b><small>${WHAT[e.kind]}, ${shortDate(e.date)}${clock(e.time)}, ${inDays(e.date)}</small>${moved ? `<small class="odd">Your plan says ${p.nodate ? "no date yet" : shortDate(p.due) + clock(p.time)}.</small>` : ""}</div><p class="row">${p ? `${moved ? `<button data-act="agmove" data-v="${esc(e.key)}">Use the calendar's date</button>` : ""}<a class="btn" href="#prep-${p.id}">See the plan</a>` : `<button data-act="agplan" data-v="${esc(e.key)}">Prep for it</button><button class="quiet" data-act="agno" data-v="${esc(e.key)}">No thanks</button>`}</p></li>`;
  }
  function dateRow(e) {
    const j = e.firms.length === 1 && Jobs.dated(e.firms[0], e.kind), other = j && j !== e.date; return `<li><div><b>${esc(e.name)}</b><small>${WHAT[e.kind]} ${shortDate(e.date)}${e.guess && !(j && !other) ? ", a guess" : ""}</small>${other ? `<small class="odd">The checked date is ${shortDate(j)}.</small>` : ""}</div><button class="quiet" data-act="agplan" data-v="${esc(e.key)}" aria-label="Prep for ${esc(e.name)}">Prep</button></li>`;
  }
  function Card() {
    if (!here() || mcp === null && !doc().on) return ""; const head = more => `<section class="card agcal"><div class="top"><h2 class="withic">${icon("cal")}From your calendar</h2>${more || ""}</div>`;
    if (!doc().on || (bad && !got)) return `${head()}<p>${bad ? esc(say()) : "Link your Google Calendar and your coming tests and interviews show up here. For each one you choose if you want to prep for it."}</p><p class="row"><button data-act="agjoin" ${busy ? "disabled" : ""}>${busy ? "Asking your calendar…" : bad ? "Try again" : "Link my calendar"}</button>${bad && doc().on ? `<button class="quiet" data-act="agleave">Unlink it</button>` : ""}</p>${bad ? "" : `<p class="tell">It reads titles and dates, and never changes your calendar.</p>`}</section>`;
    if (!got) return `${head()}<p class="tell" role="status">Reading your calendar…</p></section>`;
    const l = tests().filter(e => !no(e.key)), out = tests().filter(e => no(e.key)), D = dates(), few = whole ? D : D.slice(0, 3);
    return `${head(`<button class="quiet" data-act="agleave">Unlink</button>`)}${l.length ? `<ul class="calrows">${l.map(row).join("")}</ul>` : `<p>${out.length ? "Nothing else coming up." : "No tests or interviews in the next six months. Put one in your calendar when the invite comes, and it shows up here."}</p>`}
    ${out.length ? `<p class="row"><button class="quiet" data-act="agnos">${nos ? "Hide" : "Show"} the ${out.length === 1 ? "one" : out.length} you said no to</button></p>${nos ? `<ul class="calrows">${out.map(e => `<li>${mark(e)}<div><b>${esc(e.name)}</b><small>${WHAT[e.kind]}, ${shortDate(e.date)}</small></div><p class="row"><button data-act="agyes" data-v="${esc(e.key)}">Put it back</button></p></li>`).join("")}</ul>` : ""}` : ""}
    ${D.length ? `<h3>Application dates in your calendar</h3><p class="tell">Tests often come within days of applying, so you can start early.</p><ul class="caldates">${few.map(dateRow).join("")}</ul>${D.length > 3 ? `<p class="row"><button class="quiet" data-act="agwhole">${whole ? "Show fewer" : `Show all ${D.length}`}</button></p>` : ""}` : ""}
    <p class="tell">${bad ? `${esc(say())} This is from ${ago(at)}.` : `Updated ${Date.now() - at < 9e5 ? "just now" : `${ago(at)} at ${new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`}.`}</p></section>`;
  }
  /* one line on Home: a test that's close and has no plan yet */
  function nudge() { const e = open().find(x => days(x.date) <= 30); return e ? `<section class="card calnudge">${mark(e)}<div><p class="mode">In your calendar</p><h2>${esc(e.name)}</h2><p>${longDate(e.date)}${clock(e.time)}, ${inDays(e.date)}. Do you want to prep for it?</p></div><p class="row"><button data-act="agplan" data-v="${esc(e.key)}">Prep for it</button><button class="quiet" data-act="agno" data-v="${esc(e.key)}">No thanks</button></p></section>` : ""; }

  const find = k => (got || []).find(e => e.key === k), choose = f => { const x = Store.get("agenda"); x.no = x.no || {}; f(x.no); Store.set("agenda", x); A.show(); };
  const act = {
    agjoin: join, agleave: leave, agno: k => choose(n => { n[k] = 1; }), agyes: k => choose(n => { delete n[k]; }), agwhole() { whole = whole ? 0 : 1; A.show(); }, agnos() { nos = nos ? 0 : 1; A.show(); },
    agmove(k) { const e = find(k), p = e && planOf(e); if (p) { Prep.move(p.id, e.date, e.time); A.show(); } },
    agplan(k) {
      const e = find(k); if (!e) return; const real = STAGE[e.kind], j = !real && e.firms.length === 1 && Jobs.dated(e.firms[0], e.kind), goal = e.firms.length === 1 ? { firm: e.firms[0], stage: real || "test" } : e.kind === "video" ? { kind: "video" } : {};
      Prep.begin({ goal, title: e.name, due: real ? e.date : "", time: real ? e.time : "", from: real ? e.key : "", tip: real ? `Your calendar says ${longDate(e.date)}${clock(e.time)}. I'll have you ready a day early.` : `Applications ${e.kind === "open" ? "open" : "close"} ${longDate(j || e.date)}. Tests often come within days of applying, so pick the day you want to be ready.` });
    }
  };
  return Object.assign(A, { Card, nudge, wake, act, test: { read, kindOf } });
})();
