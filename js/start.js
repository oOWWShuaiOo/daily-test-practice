/* For someone who has just arrived: what the app is, what they're going for and how long they have each day. The daily is set up to match (climb.js).
   Also here: the privacy page, deleting everything, and a link for reporting a problem. */
window.Start = (function () {
  "use strict";
  const { $, esc, icon } = UI, WEB = !(window.claude && window.claude.use), S = { show: () => {} }, REPO = "https://github.com/oOWWShuaiOo/daily-test-practice";

  /* ---------- the first visit ---------- */
  const GOALS = [["trading", "Trading"], ["banking", "Banking"], ["consulting", "Consulting"], ["big4", "Big 4"], ["data", "Data"], ["any", "Not sure yet"]], TIMES = [["s", "25 min"], ["m", "40 min"], ["l", "70 min"]];
  /* which of the usual blocks to keep, and what to add to them: the topic and how many questions */
  const SET = {
    trading: { s: [["maths", "brain"]], m: [["maths", "num", "brain"]], l: [["maths", "num", "brain", "code", "talk"]] },
    banking: { s: [["num", "talk"]], m: [["maths", "num", "talk"], ["bank", 5]], l: [["maths", "num", "talk"], ["bank", 10], ["verbal", 10], ["logic", 5]] },
    consulting: { s: [["num", "talk"]], m: [["maths", "num", "talk"], ["judge", 5]], l: [["maths", "num", "talk"], ["case", 5], ["judge", 10], ["logic", 5]] },
    big4: { s: [["num"], ["verbal", 5], ["logic", 5]], m: [["num", "talk"], ["verbal", 10], ["logic", 5]], l: [["maths", "num", "talk"], ["verbal", 10], ["logic", 10], ["work", 6]] },
    data: { s: [["maths", "code"]], m: [["num", "code"], ["stats", 5]], l: [["maths", "num", "code", "talk"], ["stats", 5], ["data", 5]] },
    any: { s: [["maths", "num"]], m: [["maths", "num", "talk"], ["logic", 5]], l: [["maths", "num", "brain", "code", "talk"]] }
  };
  const SHORT = { bank: "banking technicals", verbal: "verbal reasoning", logic: "logic patterns", judge: "business judgement", case: "consulting cases", work: "work situations", stats: "statistics", data: "working with data" };
  let goal = "any", time = "m";
  const shape = () => { const [keep, ...more] = SET[goal][time]; return { off: Climb.USUAL.map(u => u[0]).filter(k => !keep.includes(k)), add: more.map(([id, n]) => ({ id, n, name: SHORT[id] || Practice.get(id).name })) }; };
  /* nothing saved at all yet */
  const fresh = () => Store.synced() && !Store.look("prefs").met && !Tower.count() && !Store.since() && !(Store.look("prep").list || []).length && !(Store.look("climb").add || []).length && !Object.keys(Runner.parked).length && !Hire.waiting();
  const met = () => { const p = Store.get("prefs"); p.met = 1; Store.set("prefs", p); };
  const low = t => (/^(SQL|Excel|Python)/.test(t) ? t : t[0].toLowerCase() + t.slice(1)), list = l => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
  const chips = (l, on, act, say) => `<p class="chips small" role="group" aria-label="${say}">${l.map(([v, t]) => `<button class="chip ${v === on ? "on" : ""}" data-act="${act}" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join("")}</p>`;
  function First() {
    const x = shape(), p = Climb.preview(x.off, x.add, UI.today());
    return `<header class="page"><h1>Practise for your online tests</h1><p class="lead">Free practice for graduate job tests and interviews. There's nothing to sign up for.</p></header>
    ${Pages.lookout(`<h2>What are you going for?</h2>${chips(GOALS, goal, "goal", "What you're going for")}<h3>How long do you have each day?</h3>${chips(TIMES, time, "goaltime", "Time each day")}
      <p class="yourday" role="status"><b>Your daily, about ${p.mins} minutes:</b> ${esc(list(p.names.map(low)))}.</p><p class="row"><button class="go" data-act="firstgo">Start my first practice</button><a class="btn quiet" href="#prep">I have a test date</a></p>`, "happy", { up: 1 })}`;
  }
  function begin() { const x = shape(); Climb.shape(x.off, x.add, goal); met(); const b = Plan.left(UI.today())[0]; if (b) Runner.startBlock(b); else S.show(1); }

  /* ---------- something's wrong ---------- */
  /* under a question once it's been answered */
  const wrong = (q, where) => (WEB && !q.bank ? `<p class="wrongq"><button class="quiet" data-act="saywrong" data-v="${esc(`${where || "Practice"}: ${String(Kinds.title(q)).slice(0, 600)}\nAnswer shown: ${String(Kinds.answer(q) || "").slice(0, 200)}`)}">${icon("flag")}Something wrong with this question?</button></p>` : "");
  /* a page that can't be drawn, because of a mistake in the app or something odd in what's saved: say so, and keep the rest of the app working */
  let slip = "";
  function Broke(route, e) {
    slip = `${route}: ${e && e.message}`; const home = route === "home", test = route === "session"; return `<section class="card mid">${Pebble.draw("oops")}<h1>This page couldn't open</h1><p class="lead">Something went wrong while it was being put together. The rest of the app still works, and everything you've done is still saved.</p><p class="row">${test ? `<button class="go" data-act="quitbroken">Leave this test</button>` : `<a class="btn go" href="${home ? "#practice" : "#home"}">${home ? "Practice by topic" : "Go home"}</a>`}${WEB ? `<button data-act="sayslip">Tell the person who makes it</button>` : ""}</p></section>`;
  }

  /* ---------- privacy ---------- */
  let sure = 0;
  function Privacy() {
    return `${Pages.crumbs([["Privacy"]])}<header class="page"><h1>Privacy</h1><p class="lead">There's no account, no ads and no tracking. What you do stays on your device, unless you use one of the parts below.</p></header>
    <section class="card"><h2>What stays on your device</h2><ul class="plain"><li>Your answers, scores, stories and plans are saved ${WEB ? "in this browser" : "in this browser and in your own Claude account"}. Nobody else can see them.</li><li>Videos from practice interviews are kept in this browser only. They're never uploaded.</li><li>If you clear your browser's data, they go too.</li></ul></section>
    <section class="card"><h2>What goes online, and when</h2><ul class="plain">
      <li><b>Live races and games:</b> the nickname you type, how your rock looks and how you're doing go to an online database (Google Firebase), so the others can see them. Anyone with the link can open that race.</li>
      <li><b>Leaderboard:</b> your nickname, your stone counts and how your rock looks. Leaving a board takes your line off it.</li>
      <li><b>Devices that update each other:</b> only if you turn it on. Your progress is locked with your code before it's sent, so nobody can read it without the code.</li>
      <li><b>Challenge links:</b> the scores are inside the link itself. Nothing is stored.</li>
      <li><b>Feedback:</b> the words you send, the page you were on and the kind of browser you use. Nobody can connect it to your name or your scores.</li>
      <li><b>Speech to text:</b> your browser does this. Some browsers, such as Chrome, send the sound to their own servers to do it.</li></ul></section>
    <section class="card"><h2>Who else is involved</h2><ul class="plain">${WEB ? "<li>The website is hosted by GitHub, and the online parts use Google Firebase. Like any website, they can see your internet address. Firebase also gives your browser a random number, so it knows which line is yours.</li>" : "<li>This version runs inside Claude. When Claude marks an answer, your words go to Claude through your own account.</li>"}<li>Use a nickname in place of your full name, and leave private details out of your answers.</li><li>The code is public, so you can <a href="${REPO}" target="_blank" rel="noopener">check how it works</a>.</li></ul></section>
    ${WEB ? `<section class="card"><h2>Delete everything</h2><p>This clears your scores, answers, stories, plans and videos from this browser, takes you off any leaderboard, and turns off updating your other devices. Other devices keep their own copy.</p>${sure === 2 ? `<p role="status"><b>Deleting…</b></p>` : sure ? `<p role="alert"><b>There's no way to get it back. Delete it all?</b></p><p class="row"><button class="danger" data-act="wipeyes">Yes, delete everything</button><button class="quiet" data-act="wipeno">Keep it</button></p>` : `<p class="row"><button data-act="wipeask">${icon("bin")}Delete everything here</button></p>`}</section>` : ""}`;
  }
  /* the nameless account the database gave this browser. Other pages on this address may have one too, so only this app's goes */
  async function stranger() {
    const N = "firebaseLocalStorageDb", T = "firebaseLocalStorage"; if (!indexedDB.databases || !(await indexedDB.databases()).some(d => d.name === N)) return;
    const db = await new Promise((ok, no) => { const q = indexedDB.open(N); q.onsuccess = () => ok(q.result); q.onerror = no; }); if (!db.objectStoreNames.contains(T)) return db.close();
    await new Promise(ok => { const t = db.transaction(T, "readwrite"), s = t.objectStore(T), q = s.getAllKeys(); q.onsuccess = () => q.result.filter(k => String(k).includes(window.RACE.apiKey)).forEach(k => s.delete(k)); t.oncomplete = t.onerror = ok; }); db.close();
  }
  async function wipe() {
    sure = 2; S.show(); const wait = ms => new Promise(r => setTimeout(r, ms)), safe = f => Promise.race([Promise.resolve().then(f).catch(() => {}), wait(4000)]);
    /* first the parts that are online, while the browser still knows who it is */
    const boards = Store.look("board").l || []; boards.forEach(c => { try { Board.act.boardleave(c); } catch (e) { /* that board has gone */ } });
    await Promise.all([safe(() => Sync.act.linkstop()), boards.length ? wait(2500) : 0]);
    await Promise.all([safe(Board.forget), safe(Race.forget), safe(Sync.forget)]);      /* and the nameless accounts the database gave this browser */
    await safe(() => new Promise(r => { const q = indexedDB.deleteDatabase("daily-practice-video"); q.onsuccess = q.onerror = q.onblocked = r; }));
    await safe(async () => { for (const k of await caches.keys()) if (k.startsWith("daily-practice")) await caches.delete(k); }); await safe(async () => { const here = new URL("./", document.baseURI).href; for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === here) await r.unregister(); }); await safe(stranger);
    try { sessionStorage.setItem("daily-practice:wipe", "1"); } catch (e) { /* a private window forgets by itself */ } history.replaceState(null, "", "#home"); location.reload();
  }
  return Object.assign(S, { WEB, fresh, First, Privacy, Broke, wrong, left() { sure = 0; }, act: {
    goal(v) { goal = v; S.show(); }, goaltime(v) { time = v; S.show(); }, firstgo: begin, sayslip: () => Feedback.tell("bug", `A page couldn't open. ${slip}`), wipeask() { sure = 1; S.show(); }, wipeno() { sure = 0; S.show(); }, wipeyes: wipe
  } });
})();
