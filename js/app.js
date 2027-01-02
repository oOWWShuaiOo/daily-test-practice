/* Putting it together: which page shows, clicks, keys, and starting up. */
(function () {
  "use strict";
  const { $ } = UI, main = $("main"), R = Runner, P = Pages, H = Hire;
  const RESULTS = ["results", "attempts", "weak", "days", "answers"], OLD = Object.assign(Object.create(null), { "": "home", today: "daily", practise: "practice", progress: "results", "t-hirevue": "video", "p-mat1": "mat" });
  let route = "home";

  /* ---------- pages ---------- */
  const read = () => { let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { /* a broken link: use it as it is */ } return OLD[h] !== undefined ? OLD[h] : h; };
  function page() {
    if (route === "session") return R.Session();
    if (route === "home") return P.Home(); if (route === "daily") return P.Daily(); if (route === "mydaily") return Climb.Page(); if (route === "offline") return Offline.Page(); if (route === "feedback") return Feedback.Page(); if (route === "practice") return Practice.All(); if (/^p-/.test(route)) return Practice.Page(route.slice(2)); if (route === "mat") return Mat.Page(); if (route === "tower") return Tower.Page(); if (route === "dress") return Dress.Page(); if (route === "challenge") return Duel.All(); if (/^d-/.test(route)) return Duel.One(route.slice(2)); if (/^r-/.test(route)) return Race.Page(route.slice(2)); if (Board.mine(route)) return Board.Page(route); if (route === "sources") return P.Sources(); if (route === "privacy") return Start.Privacy(); if (RESULTS.includes(route)) return P.Results(route);
    if (route === "tests" || /^k-/.test(route)) return P.Tests(); if (route === "firms") return P.FirmList(); if (/^firm-/.test(route)) return P.Firm(route.slice(5));
    if (Learn.mine(route)) return Learn.Page(route); if (Stories.mine(route)) return Stories.Page(route); if (/^prep(-|$)/.test(route)) return Prep.Page(route); if (route === "review") return P.Review(); if (route === "video") return H.Page(); if (/^v-\d+$/.test(route)) return H.Result(+route.slice(2));
    if (route.startsWith("t-")) return P.Test(route.slice(2)); if (route.startsWith("a-")) return P.Attempt(route.slice(2));
    return P.Missing();
  }
  /* pages that belong together have tabs at the top, in the place of the line that says where you are */
  const tabbed = html => { const t = Side.tabs(route); return !t ? html : route === "home" ? t + html : html.replace(/^\s*<nav class="crumbs"[\s\S]*?<\/nav>/, () => t); };
  /* top: 1 for a new page, "back" when you return to one, "tab" for another tab of the same section */
  function show(top, y) {
    if (route === "session" && !R.run) { route = "home"; history.replaceState(null, "", "#home"); }
    R.view = route === "session" ? "session" : "page";
    const box = top || route !== "session" ? null : CodeKeys.held(), was = document.activeElement, back = was && was.matches && was.matches("main button:focus-visible") ? [was.dataset.act, was.dataset.v] : null, scrolls = top ? [] : [...main.querySelectorAll(".scroll")].map(s => [s.scrollLeft, s.scrollTop]);
    const live = route === "video" && H.inside(), test = route === "session" || live; const went = Move.width(main.querySelector(".prog > i")), tab = Move.box(main.querySelector(".subnav [aria-current]")); main.className = `${test ? "session" : ""} ${top ? "enter" : ""} ${top === "back" || top === "tab" ? top : ""}`; document.body.classList.toggle("focus", test); let html; try { html = tabbed(page()); } catch (e) { console.error(e); main.innerHTML = Start.Broke(route, e); menu(top); return; } main.innerHTML = html; Clash.place(); Mat.fill(main); menu(top);
    [...main.querySelectorAll(".scroll")].forEach((s, i) => { if (scrolls[i]) [s.scrollLeft, s.scrollTop] = scrolls[i]; });
    if (route === "session") { Move.stretch(main.querySelector(".prog > i"), went); R.after(); R.keep(); } else P.charts(); if (route === "video" || /^[va]-/.test(route)) H.after();
    main.querySelectorAll(".subnav, .swipe").forEach(l => Move.row(l)); if (top) { Move.to(y || 0); if (top === "tab") Move.glide(main.querySelector(".subnav [aria-current]"), tab, "::after"); const n = main.querySelector(".score[data-n]"); if (n) UI.countUp(n); if (main.querySelector("[data-party]")) Pebble.party(); }
    if (CodeKeys.again(box)) return; const f = main.querySelector("[data-focus]") || (back && back[0] && [...main.querySelectorAll(`button[data-act="${back[0]}"]`)].find(b => b.dataset.v === back[1])); if (f && !(f.tagName === "INPUT" && !matchMedia("(pointer:fine)").matches)) f.focus({ preventScroll: true });
  }
  function menu(moved) {
    if (route === "session") return; const st = Study.streak(); Side.mark(route, moved);
    $("streak").hidden = !st.now; $("streakn").innerHTML = `${st.now}<span> day${st.now === 1 ? "" : "s"}</span>`; $("streak").classList.toggle("on", st.today);
    const n = Tower.count(); Tower.calm(); $("tall").hidden = !n; $("talln").textContent = n; Board.sync(); Agenda.wake();
  }
  const section = r => Side.part(r) || r;
  function open(to) {
    const was = route; Move.leave(); UI.toast();
    if (route === "session" && to !== "session" && R.run) { const say = R.saved(R.run); R.park(); UI.toast(say); } if (route === "video" && to !== "video") H.leave(); if (OLD[to] !== undefined) to = OLD[to];
    if (to === "session" && !R.run && R.last && R.parked[R.last]) return R.resume(R.last);
    if (to === "tests") P.seen.track = ""; if (to !== "tower") Tower.reset();
    if (to.startsWith("k-")) Object.assign(P.seen, { track: to.slice(2), find: "" }); if (P.seen.track && !TRACKS.some(t => t.id === P.seen.track)) P.seen.track = "";
    if (to.startsWith("a-") && to !== route) P.setOnly(""); if (/^r-/.test(route) && to !== route && to !== "session") Race.leave();
    if (/^c-/.test(to)) { const k = Duel.take(to.slice(2)); to = k ? "d-" + k : Duel.gone ? "d-gone" : "d-none"; history.replaceState(null, "", "#" + to); }
    if (Stories.mine(route) && to !== route) Stories.left(); if (Board.mine(route) && !Board.mine(to)) Board.left(); if (route === "privacy") Start.left(); if (to === "feedback") Feedback.came(route); route = to;
    const y = Move.arrive(), tab = was !== to && section(was) === section(to), top = main.querySelector(Side.tab(was) === Side.tab(to) ? ".steps2" : ".subnav");
    if (y !== null && !tab) show("back", y); else if (tab) show("tab", y !== null ? y : Math.min(scrollY, top ? Math.max(0, top.getBoundingClientRect().top + scrollY - 76) : 0)); else show(1);
  }
  R.show = show; H.show = top => { if (route === "video" || /^v-/.test(route)) show(top); };
  /* a mark came back: redraw only if it's on screen and he isn't recording or typing */
  let late = 0;
  H.changed = id => { const typing = document.activeElement && document.activeElement.tagName === "TEXTAREA"; if (H.busy()) return; if (typing) { late = id; return; } if (route === "v-" + id || (route === "video" && H.stage() === "after")) show(); };
  ["pointerup", "keyup"].forEach(n => addEventListener(n, () => { if (late) setTimeout(() => { if (late && document.activeElement.tagName !== "TEXTAREA") { const id = late; late = 0; H.changed(id); } }, 80); }));
  H.go = (to, again) => { if (again && route === to) return show(1); R.go(to); };
  /* spot: the number of a page you were on before (move.js), to come back to the same place on it */
  R.go = (to, spot) => { if (location.hash !== "#" + to) history[route === "session" && to !== "session" ? "replaceState" : "pushState"](spot ? { at: spot } : null, "", "#" + to); if (to === "session") { Move.leave(); UI.toast(); route = to; Move.arrive(); show(1); } else { if (route === "session" && !R.run) route = "leaving"; open(to); } };
  addEventListener("hashchange", () => { const to = read(); if (to !== route) open(to); });
  /* leaving a test puts the page you began on in the test's place, so it's there twice in a row. Going back skips one of them */
  addEventListener("popstate", () => { const to = read(); if (to !== route) return open(to); if (Start.WEB && Move.twice()) history.back(); });

  Mat.show = show; Duel.show = show; Race.show = show; Board.show = show; Feedback.show = show;
  /* the bank has arrived: put it in the menu, and draw this page again if it shows any of it */
  Mat.ready = () => { const at = document.activeElement, busy = at && at.id === "jump"; if (!busy) { Side.draw(); if (route !== "session") Side.mark(route, 1); } if (route === "session") Mat.fill(main); else if (/^(home|practice|p-|mat|firm-|a-|sources)/.test(route) && !(at && main.contains(at) && /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName))) show(); };
  main.addEventListener("toggle", e => { if (e.target.open) Mat.fill(e.target); }, true);
  Practice.show = show; Climb.show = show; Offline.show = show; Sync.show = show; Start.show = show; Agenda.show = show; Stories.show = show; Tower.show = show; Dress.show = show; Prep.go = to => R.go(to); Prep.show = show; Prep.start = (a, v) => act[a](v);

  /* ---------- clicks ---------- */
  const opts = () => Object.fromEntries([...main.querySelectorAll("[data-opt]")].map(s => [s.dataset.opt, s.value]));
  const firm = id => { const boxes = [...main.querySelectorAll("[data-step]")], leave = boxes.filter(b => !b.checked).map(b => b.dataset.step); if (boxes.length && leave.length === boxes.length) return; R.start(id, "real", { fresh: 1, leave }); };
  const act = {
    start(v) { const [mode, id] = v.split(":"), o = opts(); if (id === "speed") o.fresh = 1; if (o.level) { const p = Store.get("prefs"); p.level = o.level; Store.set("prefs", p); } R.start(id, mode, o); },
    again(v) { const [mode, id] = v.split(":"), e = (Store.get("attempts").list || []).find(a => route === "a-" + a.id), d = e && Store.get(e.slot), len = /^mix-/.test(id) && e && e.opt ? Practice.again(id.slice(4), e.opt) : id === "speed" && e ? { len: Math.round(e.secs), level: ((d.parts || [])[0] || {}).level } : {}; R.start(id, mode, Object.assign({ fresh: 1 }, len)); },
    block: v => R.startBlock(v), blockagain: v => R.startBlock(v, 1), weak: () => R.start("weak", "practice", { fresh: 1 }), "only-topic": v => Mat.drill(v) || R.start("weak", "practice", { fresh: 1, only: v.split(",") }),
    tapset(v) { Choices.set(v); show(); }, review: () => R.start("review", "practice", {}), retryall: () => R.start("retry", "practice", { fresh: 1 }), retry: v => R.start("retry", "practice", { fresh: 1, from: +v }), retryflag: v => R.start("retry", "practice", { fresh: 1, from: +v, flag: 1 }),
    speed: v => R.start("speed", "practice", { fresh: 1, len: v }), firm: v => (R.parked["real:" + v] ? R.resume("real:" + v) : firm(v)), firmnew: v => firm(v), hire: v => { H.pick(v); R.go("video"); },
    chart(v) { P.seen.chart = v; show(); }, kind(v) { P.seen.kind = v; show(); }, allruns() { P.seen.all = 1; show(); }, minis() { P.seen.minis = 1; show(); }, acc: v => P.acc(v), problem: v => R.start("b-code", "practice", { id: v, fresh: 1 }), stepfrom(v) { const [up, id] = v.split(":"); R.start("b-code", "practice", { id, trail: [up], fresh: 1 }); }, unflag(v) { Steps.flag(v, false); show(); }, flagit(v) { Steps.flag(v); show(); },
    resume: v => R.resume(v), discard: v => R.discard(v), quitbroken() { R.run = null; try { sessionStorage.removeItem("daily-practice:run2"); localStorage.removeItem("daily-practice:run2"); } catch (e) { /* a private window */ } R.go("home"); }, only(v) { P.setOnly(v); show(); }, clearfind() { P.seen.find = ""; location.hash === "#tests" ? open("tests") : (location.hash = "tests"); },
    talkone: v => R.start("b-talk", "practice", { fresh: 1, only: v }), learnt(v) { Learn.tick(v); show(); }, todayview(v) { P.seen.today = v; show(); },
    talkredo: v => P.talkredo(v), hear: () => Ears.again(), dictate: v => Ears.dictate(v), menu: () => Side.toggle(), help: () => $("help").showModal(), closehelp: () => $("help").close()
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-act]");
    if (b) { if (b.disabled) return; e.preventDefault(); if (/^[lx]-/.test(route) && /^(start|only-topic|speed|hire|talkone)$/.test(b.dataset.act)) Learn.tick(route.startsWith("l-") ? route.slice(2) : route, true); const f = act[b.dataset.act] || R.act[b.dataset.act] || H.act[b.dataset.act] || Prep.act[b.dataset.act] || Agenda.act[b.dataset.act] || Practice.act[b.dataset.act] || Climb.act[b.dataset.act] || Stories.act[b.dataset.act] || Mat.act[b.dataset.act] || Tower.act[b.dataset.act] || Dress.act[b.dataset.act] || Duel.act[b.dataset.act] || Race.act[b.dataset.act] || Board.act[b.dataset.act] || Offline.act[b.dataset.act] || Sync.act[b.dataset.act] || Start.act[b.dataset.act] || Feedback.act[b.dataset.act] || Clash.act[b.dataset.act] || Fall.act[b.dataset.act]; if (f) f(b.dataset.v); return; }
    const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); const to = a.hash.slice(1); if (location.hash === a.hash && route !== "session" && scrollY > 60) { Side.close(); return Move.up(); } if (location.hash !== a.hash) history.pushState(null, "", a.hash); open(OLD[to] !== undefined ? OLD[to] : to); return; }
    const td = e.target.closest("td[data-ref]"); if (td && route === "session") R.cellClick(td, e.shiftKey);
    if (e.target === $("help") || e.target === $("say") || e.target.id === "peek") e.target.close();
  });
  document.addEventListener("input", e => {
    const t = e.target; if (route === "session" && R.input(t)) return; if (Offline.input(t) || Sync.input(t) || Feedback.input(t)) return; if ((route === "video" || /^v-/.test(route)) && H.input(t)) return;
    if (Prep.input(t) || Stories.input(t) || Practice.input(t) || Mat.input(t) || (Duel.input(t) && (Race.input(t), Board.input(t), 1))) return;
    if (t.id === "find") { P.seen.find = t.value; $("found").innerHTML = P.found(); }
    if (t.id === "which") { P.seen.chart = t.value; show(); }
  });

  /* ---------- keys ---------- */
  const KEYS = { h: "home", d: "daily", p: "practice", n: "prep", l: "learn", t: "tests", f: "firms", v: "video", w: "review", r: "results", s: "tower", c: "challenge", b: "board" };
  document.addEventListener("keydown", e => {
    const t = e.target, typing = /^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === "INPUT" && !/checkbox|radio|range/.test(t.type)), k = e.key;
    if ($("help").open) { if (k === "?") { e.preventDefault(); $("help").close(); } return; }
    if ($("say").open) return;
    if (Tower.key(k)) return;
    if ((e.metaKey || e.ctrlKey) && k === "Enter" && t.id === "sql") { e.preventDefault(); if (Sql.ready()) R.act.runsql(t.dataset.db); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (typing) { if (k === "Enter" && t.tagName === "INPUT" && route === "session" && R.enter(t, e)) e.preventDefault(); else if (k === "Escape") t.blur(); return; }
    if (k === "?") { e.preventDefault(); return act.help(); }
    const pt = R.part();
    if (route === "session" && pt) {
      if (Games.running()) return; const set = pt.kind === "set" && pt.stage === "go" && !pt.wait, click = s => { const b = main.querySelector(s); if (b && !b.disabled) { e.preventDefault(); b.click(); return true; } };
      if (k === "Enter") { if (/^(BUTTON|A|SUMMARY)$/.test(t.tagName) && !/^(pick|slot|best|worst)$/.test(t.dataset.act || "")) return; return click(".nav .go") || click(".go"); }
      if (pt.kind === "sprint" && /^[1-4]$/.test(k)) return click(`#sopts button:nth-child(${k})`); if (!set) return; const q = pt.qs[pt.i], low = k.toLowerCase();
      if (/^[1-9]$/.test(k)) { const b = main.querySelectorAll('.q [data-act="pick"]')[+k - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
      if (low === "f") click('[data-act="flag"], .flagb'); else if (low === "s") click('[data-act="skip"]'); else if (low === "m") click('[data-act="clashsnd"]'); else if (low === "h") click('[data-act="hint"]');
      else if (k === "ArrowLeft" && t.type !== "range") R.jump(pt.i - 1); else if (k === "ArrowRight" && t.type !== "range" && (R.run.mode !== "real" || pt.back)) R.jump(pt.i + 1);
      return void q;
    }
    if (route === "video" && H.inside()) { if (k === "Enter" && t === document.body && H.stage() !== "rec") { const b = main.querySelector(".go"); if (b) { e.preventDefault(); b.click(); } } return; }
    if (k === "/") { e.preventDefault(); Side.search(); } else if (k === "m") Side.toggle(); else if (k === "Escape") Side.close();
    else if (KEYS[k]) { const to = KEYS[k]; if (route !== to) { history.pushState(null, "", "#" + to); open(to); } }
    else if (k === "Enter" && t === document.body) { const b = main.querySelector("[data-focus], .hero .go, .starts .go"); if (b) { e.preventDefault(); b.click(); } }
  });

  /* ---------- starting up ---------- */
  function boot(saved) {
    R.restore(saved); Store.listen(() => { R.reread(); const a = document.activeElement; if (route !== "session" && !H.inside() && !(a && main.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) show(); }, t => { $("sync").textContent = t; });
    const h = read() === "home" && Offline.first() ? "offline" : read(), had = R.run; if (h === "offline") history.replaceState(null, "", "#offline"); Side.draw(); $("flame").innerHTML = UI.icon("flame"); $("tallic").innerHTML = UI.icon("tower"); $("logo").innerHTML = Pebble.head("open"); if (h !== "session") { if (had) R.park(); open(h); } else { route = "session"; show(1); }
    Store.check(k => UI.notice(k === "full" ? "This browser has no room left, so your latest results aren't being saved. Delete old interview videos, or clear some space for websites in the browser's settings." : "This window doesn't let the app save anything, so your results go when you close it. A private window does that. Open the app in a normal window to keep them.")); Store.connect(); Mat.load();
    const use = n => (window.claude && window.claude.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
    use("sample").then(s => { if (s) { R.caps.sample = s; document.body.classList.add("claude"); } }); use("dictation").then(d => { d = d || Ears.browser(); R.caps.dictation = !!d; Ears.wire(d); if (route === "video" && !H.busy()) show(); }); use("downloads").then(d => { if (d) R.caps.downloads = d; });
    use("desktop").then(async d => { if (!d || !d.install) return; const b = $("install"); try { if (await d.install.state() === "available") { b.hidden = false; b.onclick = () => d.install.request().then(() => { b.hidden = true; }, () => {}); } } catch (e) { /* not offered here */ } });
  }
  let w = 0; new ResizeObserver(() => { if (Math.abs(main.clientWidth - w) > 4) { w = main.clientWidth; if (route !== "session") P.charts(); } }).observe(main);
  addEventListener("pagehide", () => { R.safe(); H.leave(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) R.safe(); });
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ run: R.run, ts: Date.now() }));
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
})();
