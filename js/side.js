/* The menu: search, then five places and nothing else, the same five in the sidebar and in the bar on phones. Pages that belong together are tabs at the top of the page.
   Three shapes, by window width:
     full  a sidebar next to the page (760px and up). The button in the top bar, or M, folds it to a rail.
     rail  a slim strip of icons with names (560 to 760px, or folded)
     bar   the same icons along the bottom (phones)
   In the last two, the button opens the full sidebar over the page. */
window.Side = (function () {
  "use strict";
  const { $, esc, icon } = UI, KEY = "daily-practice:menu", WIDE = matchMedia("(min-width: 760px)"), MID = matchMedia("(min-width: 560px)");
  /* [page, its name here, its short name in the rail and the bottom bar] */
  const MAIN = [["home", "Home"], ["practice", "Practise"], ["video", "Interviews"], ["challenge", "Friends"], ["results", "Progress"]];
  /* the pages inside each place: [page, its name on the tab, its name in the search] */
  const TABS = {
    home: [["home", "Home"], ["daily", "Daily practice"], ["prep", "Test planner"], ["jobs", "Applications"]],
    practice: [["practice", "By topic", "Practice by topic"], ["tests", "Tests"], ["firms", "By firm", "Tests by firm"], ["learn", "Learn"], ["review", "Mistakes", "Review mistakes"]],
    video: [["video", "Video interview"], ["stories", "Your stories"], ["examples", "Examples", "Example answers"]],
    challenge: [["challenge", "Games", "Play with friends"], ["board", "Leaderboard"]],
    results: [["results", "Results"], ["tower", "Your tower"], ["dress", "Dress up", "Dress up Pebble"]]
  };
  /* pages one step further in, shown as buttons under the heading */
  const MORE = { offline: ["home", "Use it offline"], formulas: ["learn", "Formulas"], attempts: ["results", "Past attempts"], weak: ["results", "Weakest topics"], days: ["results", "Past days"], mydaily: ["daily", "What's in your daily"], answers: ["results", "Past interviews"] };
  const shows = h => h !== "jobs" || Jobs.live();      /* on the website, only once there's something on it */
  const tabOf = to => (MORE[to] ? MORE[to][0] : to), part = to => Object.keys(TABS).find(k => TABS[k].some(t => t[0] === tabOf(to))) || "";
  function tabs(to) {
    const p = part(to), at = tabOf(to); if (!p) return "";
    return `<nav class="subnav" aria-label="${MAIN.find(m => m[0] === p)[1]}">${TABS[p].filter(t => shows(t[0])).map(([h, t]) => `<a href="#${h}" ${h === at ? `aria-current="${h === to ? "page" : "true"}"` : ""}>${t}${h === "review" ? `<b class="due" hidden></b>` : h === "daily" ? `<b class="ofday"></b>` : ""}</a>`).join("")}</nav>`;
  }
  let kept = { slim: false }, route = "home", out = false, spots = [], going = null;
  try { const x = JSON.parse(localStorage.getItem(KEY)); if (x) kept = { slim: !!x.slim }; } catch (e) { /* first visit, or a private window */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* private window */ } };
  const mode = () => (WIDE.matches ? (kept.slim ? "rail" : "full") : MID.matches ? "rail" : "bar");
  const shown = () => TESTS.filter(t => !t.hidden);

  /* ---------- drawing it once ---------- */
  function draw() {
    $("menu").innerHTML = `<div class="mfind"><label class="find">${icon("search")}<input id="jump" type="search" placeholder="Find anything" aria-label="Find a topic, test or firm" autocomplete="off" spellcheck="false"><kbd>/</kbd></label><button class="quiet shut" data-act="menu" aria-label="Close the menu">${icon("cross")}</button></div>
      <div class="mlist"><div id="hits" hidden></div><div id="tree">${MAIN.map(([h, t]) => `<a href="#${h}">${icon(h)}<span>${t}</span></a>`).join("")}</div></div><div id="again" hidden></div>`;
    $("dock").innerHTML = MAIN.map(([h, t]) => `<a href="#${h}">${icon(h)}<span>${t}</span></a>`).join("");
    spots = Object.values(TABS).flat().filter(t => shows(t[0])).map(([h, t, n]) => [h, n || t, "Page"]).concat(Object.entries(MORE).map(([h, [, t]]) => [h, t, "Page"]), [["sources", "How real is this?", "Sources"]], Practice.all().map(t => ["p-" + t.id, `Practise ${t.name}`, "Practice by topic", ""]), Firms.LIST.map(f => ["firm-" + Firms.slug(f.name), f.name, "Firm"]), Learn.spots().slice(1), Stories.spots(), shown().map(t => ["t-" + t.id, t.name, TRACKS.find(k => k.id === t.track).name, `${t.like} ${t.firms.join(" ")}`]), Practice.all().flatMap(t => t.subs.map(x => ["p-" + t.id, x.n, `Practise, ${t.name}`, x.s, `${t.id}:${x.id}`])))
      .map(([h, t, sub, more, one]) => ({ h, t, sub, one, a: t.toLowerCase(), b: `${t} ${sub} ${more || ""}`.toLowerCase() }));
    fit();
  }

  /* ---------- which shape ---------- */
  function fit() {
    const m = mode(), wide = m === "full"; if (wide) out = false; document.body.dataset.menu = m; document.body.classList.toggle("out", out); $("shade").hidden = !out; $("menu").hidden = !wide && !out;
    ["col", "dock"].forEach(k => { $(k).inert = out; }); const b = $("menubtn"), on = wide || out; b.setAttribute("aria-expanded", on); b.title = m === "bar" ? "Search" : `${on ? "Hide" : "Show"} the menu (M)`; b.setAttribute("aria-label", m === "bar" ? "Search" : "Menu"); if (b.dataset.m !== m) { b.dataset.m = m; b.innerHTML = icon(m === "bar" ? "search" : "side"); } requestAnimationFrame(more);
  }
  function toggle() {
    if (WIDE.matches && !out) { kept.slim = !kept.slim; keep(); return fit(); }
    if (out) { close(); return $("menubtn").focus({ preventScroll: true }); }
    out = !out; fit(); if (out && mode() === "bar") return $("jump").focus(); if (out) { const a = $("menu").querySelector("[aria-current]") || $("tree").querySelector("a"); a.focus({ preventScroll: true }); reveal(); } else $("menubtn").focus({ preventScroll: true });
  }
  /* the page under it is ready at once, while the menu slides away */
  function close(from) {
    if (!out || going) return; const end = () => { going = null; out = false; $("menu").style.transform = ""; fit(); }; if (Move.calm() || !$("menu").animate) return end();
    ["col", "dock"].forEach(k => { $(k).inert = false; }); $("shade").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).onfinish = e => e.target.cancel();
    going = $("menu").animate([{ transform: `translateX(${typeof from === "number" ? from : 0}px)` }, { transform: "translateX(-104%)" }], { duration: 200, easing: "cubic-bezier(.4, 0, .8, .6)", fill: "forwards" }); going.onfinish = () => { const g = going; end(); g.cancel(); };
  }
  /* on a wide window a folded sidebar can still open over the page for one search */
  function search() { if ($("menu").hidden) { out = true; fit(); } $("jump").focus(); $("jump").select(); }

  /* ---------- where we are ---------- */
  /* the sidebar and the slim strip both scroll when the window is short. This shows there's more below */
  const boxes = () => [$("dock"), $("menu").querySelector(".mlist")].filter(Boolean), more = () => boxes().forEach(b => b.classList.toggle("lower", document.body.dataset.menu !== "bar" || b !== $("dock") ? b.scrollHeight - b.scrollTop - b.clientHeight > 12 : false));
  function reveal() { const slim = $("menu").hidden, box = slim ? $("dock") : $("menu").querySelector(".mlist"), a = box && box.querySelector("[aria-current]"); more(); if (!a || !box.clientHeight) return; const r = a.getBoundingClientRect(), b = box.getBoundingClientRect(); if (r.top < b.top + 8 || r.bottom > b.bottom - 8) box.scrollTop += r.top - b.top - b.height / 3; }
  function mark(to, moved) {
    const page = /^[tk]-/.test(to) ? "tests" : /^p-|^mat$/.test(to) ? "practice" : /^firm-/.test(to) ? "firms" : /^v-/.test(to) ? "video" : /^a-/.test(to) ? "results" : /^x-|^examples$/.test(to) ? "examples" : Learn.mine(to) ? "learn" : Stories.mine(to) ? "stories" : /^prep/.test(to) ? "prep" : Board.mine(to) ? "board" : /^[dr]-/.test(to) ? "challenge" : to, up = part(page) || page; route = to;
    const seen = moved && ["menu", "dock"].map(k => Move.box($(k).querySelector("[aria-current]")));
    document.querySelectorAll("#tree a, #dock a").forEach(a => { const h = a.hash.slice(1); h === up ? a.setAttribute("aria-current", h === to ? "page" : "true") : a.removeAttribute("aria-current"); });
    const due = Study.due().length; document.querySelectorAll(".due").forEach(b => { b.textContent = due || ""; b.hidden = !due; b.setAttribute("aria-label", `${due} due`); });
    const P = Plan.planFor(UI.today()), done = P.rows.length - Plan.left(UI.today(), P).length; document.querySelectorAll(".ofday").forEach(b => { b.innerHTML = Plan.done(UI.today(), P) ? icon("check") : P.kind === "rest" && !done ? "Off" : `${done}/${P.rows.length}`; b.classList.toggle("full", Plan.done(UI.today(), P)); b.setAttribute("aria-label", `${done} of ${P.rows.length} blocks done today`); });
    const run = Object.entries(Runner.parked).sort((a, b) => b[1].at - a[1].at)[0], w = Hire.waiting(), box = $("again"), show = to !== "home" && !(/^v(-|ideo)/.test(to) && w) && (run || w); box.hidden = !show;
    if (show) box.innerHTML = run ? `<button data-act="resume" data-v="${esc(run[0])}"><span><small>Continue</small><b>${esc(Pages.titleOf(run[1]))}</b></span>${icon("right")}</button>` : `<a class="btn" href="#video"><span><small>Continue</small><b>Video interview, ${esc(w.firm)}</b></span>${icon("right")}</a>`;
    if (moved) { if (document.activeElement === $("jump")) $("jump").blur(); if ($("jump").value) { $("jump").value = ""; find(); } close(); reveal(); ["menu", "dock"].forEach((k, i) => Move.glide($(k).querySelector("[aria-current]"), seen[i], "::before")); }
  }

  /* ---------- search ---------- */
  function find() {
    const s = $("jump").value.trim().toLowerCase(), box = $("hits"); box.hidden = !s; $("tree").hidden = !!s; if (!s) return; const w = s.split(/\s+/);
    const l = spots.filter(x => w.every(y => x.b.includes(y))).map(x => [x, x.a.startsWith(s) ? 0 : x.a.split(/\s+/).some(y => y.startsWith(s)) ? 1 : w.every(y => x.a.includes(y)) ? 2 : 3]).sort((a, b) => a[1] - b[1]).slice(0, 12);
    box.innerHTML = l.length ? l.map(([x]) => `<a href="#${x.h}" ${x.one ? `data-act="pone" data-v="${x.one}"` : ""}><span>${esc(x.t)}<small>${esc(x.sub)}</small></span></a>`).join("") : `<p>Nothing matches “${esc($("jump").value.trim())}”. Try a firm, or a topic like “bonds”.</p>`;
  }
  function keys(e) {
    const k = e.key, box = e.target.id === "jump"; if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === "Escape") { e.preventDefault(); e.stopPropagation(); if ($("jump").value) { $("jump").value = ""; find(); $("jump").focus(); } else if (out) { close(); $("menubtn").focus({ preventScroll: true }); } else e.target.blur(); return; }
    if (k === "Enter" && box) { const a = $("hits").querySelector("a"); e.preventDefault(); e.stopPropagation(); if ($("jump").value.trim() && a) a.click(); return; }
    if (k !== "ArrowDown" && k !== "ArrowUp") return; const l = [$("jump"), ...$("menu").querySelectorAll(".mlist a")].filter(a => a.offsetParent), i = l.indexOf(e.target) + (k === "ArrowDown" ? 1 : -1); if (l.indexOf(e.target) < 0 || !l[i]) return; e.preventDefault(); e.stopPropagation(); l[i].focus();
  }
  $("menu").addEventListener("keydown", keys); $("menu").addEventListener("input", e => { if (e.target.id === "jump") { e.stopPropagation(); find(); } }); $("shade").addEventListener("click", () => close()); Move.drag($("menu"), close); ["menu", "dock"].forEach(k => $(k).addEventListener("scroll", more, { capture: true, passive: true })); addEventListener("resize", () => requestAnimationFrame(more));
  [WIDE, MID].forEach(m => m.addEventListener("change", () => { out = false; fit(); }));
  return { draw, mark, toggle, close, search, tabs, part, tab: tabOf, name: h => (MAIN.find(m => m[0] === h) || [])[1], mode, get out() { return out; } };
})();
