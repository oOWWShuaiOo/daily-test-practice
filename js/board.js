/* The leaderboard: how many stones you and your friends have collected, all time and this week, and which hidden rocks each of you has found.
   A board is a room in the same online database as the live games (live.js), with a code that can't be guessed. Anyone with the link can join it.
   Each person writes one line: a nickname, how many stones, how many this week, and how their rock is dressed. Nothing else leaves the browser, and
   you can only write your own line (firebase/rules.json). Pages inside Claude can't connect to other sites, so there the board opens on the website, and
   the link carries your stones across. */
window.Board = (function () {
  "use strict";
  const { $, esc, icon } = UI, C = window.RACE && window.RACE.databaseURL ? window.RACE : null, D = { show: () => {}, on: !!C && !window.claude, away: !!C && !!window.claude };
  const ABC = "abcdefghjkmnpqrstuvwxyz23456789", CODE = /^[a-z2-9]{8}$/, MOST = 50, plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`, th = n => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");
  let net = null, opening = null, rest = 0, bad = "", busy = 0, view = "all", leaving = 0; const V = {}, stops = {};

  /* ---------- what's saved: a tag that's only for the board, which boards you're on, and who you've hidden ---------- */
  const doc = () => { const S = Store.get("board"); S.l = (S.l || []).filter(c => CODE.test(c)); return S; }, save = S => Store.set("board", S);
  function tag() { const S = doc(); if (/^[0-9a-f]{8}$/.test(S.tag || "")) return S.tag; const v = crypto.getRandomValues(new Uint32Array(1))[0]; S.tag = v.toString(16).padStart(8, "0"); save(S); return S.tag; }
  /* weeks are counted from Monday to Sunday, wherever you are */
  const week = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7); }, monday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return +d; };
  const here = () => ({ n: Tower.count(), w: (Store.get("attempts").list || []).filter(a => !a.in && a.at >= monday()).length, k: Wear.code() });
  /* your own numbers. If you came over from the app inside Claude, whichever count is higher */
  function me() { const x = here(), f = doc().from; if (f && f.n > x.n) { x.n = f.n; x.k = f.k; } if (f && f.t === week() && f.w > x.w) x.w = f.w; return x; }
  const line = () => { const x = me(); return { n: Duel.name() || "A friend", on: false, i: Math.min(999, x.n), d: false, s: Math.min(999, x.w), m: Math.min(999, Rocks.LIST.filter(r => r.from && r.from <= x.n).length), t: week(), b: x.k + tag() }; };

  /* ---------- the connection. The browser stays the same person here, so the line you wrote last week is still yours ---------- */
  function connect() {
    if (net) { net.B.goOnline(net.db); idle(); return Promise.resolve(net); } if (opening) return opening; if (navigator.onLine === false) return Promise.reject(new Error("offline")); const at = n => new URL(`firebase/${n}.js`, document.baseURI).href;
    opening = (async () => {
      const [A, U, B] = await Promise.all(["firebase-app", "firebase-auth", "firebase-database"].map(n => import(at(n)))), app = A.initializeApp(C, "board"), auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence] }); B.forceWebSockets(); const db = B.getDatabase(app);
      if (C.practice) { U.connectAuthEmulator(auth, C.practice.auth, { disableWarnings: true }); B.connectDatabaseEmulator(db, ...C.practice.db); }
      await auth.authStateReady(); net = { U, B, db, auth, uid: (auth.currentUser || (await U.signInAnonymously(auth)).user).uid }; idle(); return net;
    })(); opening.catch(() => { opening = null; }); return opening;
  }
  /* only so many people can be connected at once, so the line is put down when no board is on the screen. It's picked up again by connect */
  function idle() { clearTimeout(rest); rest = setTimeout(() => { if (!net) return; if (Object.keys(stops).length) return idle(); net.B.goOffline(net.db); }, 15000); }
  const forget = async () => { if (net) { const u = net.auth.currentUser; net.B.goOffline(net.db); if (u) await net.U.deleteUser(u); } };
  const ref = p => net.B.ref(net.db, "rooms/" + p), at = () => location.hash === "#board" || /^#b-/.test(location.hash), changed = () => { if (!at()) return; const a = document.activeElement; if (a && a.id === "duelname") return parts(); D.show(); };
  function watch(code) {
    if (stops[code]) return; stops[code] = () => {}; bad = ""; const slow = setTimeout(() => { if (V[code] === undefined) { bad = "net"; changed(); } }, 12000);
    connect().then(() => { stops[code] = net.B.onValue(ref(code), s => { clearTimeout(slow); bad = ""; V[code] = s.val(); mend(code); changed(); }, () => { bad = "net"; changed(); }); }, () => { delete stops[code]; bad = "net"; changed(); });
  }
  /* boards are kept until somebody deletes them. If one goes missing, the next person to look puts it back, and so does everyone else on it when they look */
  function mend(code) { const v = V[code], mine = doc().l.includes(code); if (!mine) return; if (!v) return make(code).catch(() => {}); if (!(v.players || {})[net.uid]) put(code).catch(() => {}); }
  const make = code => net.B.set(ref(code), { host: net.uid, set: "board", at: net.B.serverTimestamp(), players: { [net.uid]: line() } }), put = code => net.B.set(ref(`${code}/players/${net.uid}`), line());
  /* after anything that changes your line, on any page. It waits a moment, and does nothing if you aren't on a board */
  let timer = 0; function sync() { if (!D.on) return; const S = doc(); if (!S.l.length) return; const now = JSON.stringify(line()) + S.l.join(); if (now === S.sent) return; clearTimeout(timer); timer = setTimeout(() => { connect().then(() => Promise.all(doc().l.map(c => put(c).catch(() => { /* it has gone: it's mended when you look at it */ })))).then(() => { const T = doc(); T.sent = now; save(T); }, () => { /* no internet: the next page tries again */ }); }, 2500); }

  /* ---------- who's on it ---------- */
  function people(code) {
    const v = V[code], by = {}, mine = tag(), hide = doc().hide || []; if (!v || v.set !== "board") return [];
    Object.entries(v.players || {}).slice(0, 200).forEach(([id, p]) => {
      if (!p || p.d === true || !/^[\w-]{1,128}$/.test(id)) return; const b = String(p.b || ""), t = /^[0-9a-f]{14}$/.test(b) ? b.slice(6) : id, x = { t, me: t === mine || (!!net && id === net.uid), n: Duel.clean(p.n, 20) || "A friend", i: Math.max(0, +p.i || 0), w: +p.t === week() ? Math.max(0, +p.s || 0) : 0, k: /^[0-9a-f]{6}/.test(b) ? b.slice(0, 6) : "" }, o = by[t]; if (hide.includes(t) && !x.me) return;
      if (!o) by[t] = x; else { o.i < x.i && Object.assign(o, { i: x.i, k: x.k, n: x.n }); o.w = Math.max(o.w, x.w); o.me = o.me || x.me; }      /* the same person on two devices */
    });
    const l = Object.values(by), m = l.find(x => x.me); if (m) { const x = me(); Object.assign(m, { i: Math.max(m.i, x.n), w: Math.max(m.w, x.w), k: x.k, n: Duel.name() || m.n }); } return l.slice(0, MOST);
  }
  const score = x => (view === "week" ? x.w : x.i), ranked = code => people(code).sort((a, b) => score(b) - score(a) || b.i - a.i || a.n.localeCompare(b.n)), current = () => { const S = doc(); return S.l.includes(S.cur) ? S.cur : S.l[0]; };

  /* ---------- the page ---------- */
  const crumbs = () => Pages.crumbs([["Leaderboard"]]), url = code => `${Duel.site()}#b-${code}`, words = code => `I'm on ${plural(me().n, "stone")}. Join my leaderboard and see if you can catch me:\n${url(code)}`;
  const gems = n => { const l = Rocks.LIST.filter(r => r.from), got = l.filter(r => r.from <= n).length; return `<span class="bgems" role="img" aria-label="${got} of ${l.length} hidden rocks found">${l.map(r => `<i ${r.from <= n ? `style="--a:${r.high};--b:${r.low}" title="${r.name}"` : 'class="no"'}></i>`).join("")}</span>`; };
  /* everyone's tower next to each other. The tallest sets the scale. You are always one of them */
  function Towers(l) {
    const small = matchMedia("(max-width: 560px)").matches ? 4 : 6, top = l.slice(0, small), m = l.find(x => x.me); if (m && !top.includes(m)) top[small - 1] = m; const most = Math.max(1, ...top.map(score)), H = 9;
    return `<div class="btowers" aria-hidden="true">${top.map((x, j) => { const n = score(x), s = n ? Math.max(1, Math.round(n / most * H)) : 0; let g = ""; for (let i = 0; i < s; i++) g += Pebble.one(60 + Math.sin((i + j) * 1.7) * 4, 14 + (s - 1 - i) * 19 + 2, 42 - i * .8 + Math.sin(i * 2.3 + j) * 3, 12.5, Pebble.STONE[(i + j) % 6]); return `<div class="${x.me ? "me" : ""}" style="--d:${j * 70}ms"><b>${x.me ? "You" : esc(x.n)}</b><span class="brock">${Pebble.draw(l[0] === x && n ? "happy" : "open", Object.assign({ cls: "hop", free: 1 }, l[0] === x && n ? Object.assign(Wear.read(x.k), { prop: "crown" }) : Wear.read(x.k)))}</span>${s ? `<svg viewBox="0 0 120 ${s * 19 + 10}" style="--s:${s * 19 + 10}">${g}</svg>` : ""}<em>${n}</em></div>`; }).join("")}</div>`;
  }
  function Say(l) {
    const at = l.findIndex(x => x.me), m = l[at]; if (!m) return ""; const w = view === "week" ? " this week" : ""; if (l.length < 2) return `<h2>It's just you so far</h2><p>Send the link below to a friend, and their tower turns up next to yours.</p>`;
    const up = l.slice(0, at).reverse().find(x => score(x) > score(m)), n = l.filter(x => score(x) > score(m)).length + 1, tie = l.some(x => !x.me && score(x) === score(m)), next = l.find(x => !x.me && score(x) < score(m)); if (!score(l[0])) return `<h2>Nobody has a stone${w} yet</h2><p>Finish anything and you're in front.</p>`;
    return up ? `<h2>You're ${tie ? "joint " : ""}${th(n)} of ${l.length}${w}</h2><p>${plural(score(up) - score(m) + 1, "more stone")} and you pass ${esc(up.n)}.</p>` : tie ? `<h2>You're level at the top${w}</h2><p>One more stone puts you in front.</p>` : `<h2>You're in front${w}</h2><p>${next ? `${esc(next.n)} is ${plural(score(m) - score(next), "stone")} behind.` : "Keep going."}</p>`;
  }
  const Rows = l => `<ol class="blist">${l.map(x => { const n = l.filter(y => score(y) > score(x)).length + 1; return `<li class="${x.me ? "me" : ""} ${n < 4 && score(x) ? "p" + n : ""}"><i>${n}</i>${Duel.who(x.k, x.me ? "You" : esc(x.n))}${gems(x.i)}<span><b>${score(x)}</b> ${score(x) === 1 ? "stone" : "stones"}</span></li>`; }).join("")}</ol>`;
  const nameBox = (l, more) => `<label for="duelname">${l}</label><input id="duelname" maxlength="20" autocomplete="off" value="${esc(Duel.name())}" placeholder="First name or nickname">${more || ""}`, KEPT = "Friends on the board see your nickname, your rock, how many stones you have and which hidden rocks you've found. They don't see your answers or your scores.";
  const Invite = (code, first) => `<section class="card share"><h2>Add friends</h2><p>Anyone who opens this link can join. They don't need an account.</p>${nameBox("Your name on the board")}<label for="dueltext">Your message</label><textarea id="dueltext" rows="5" readonly>${esc(words(code))}</textarea><p class="row"><button class="${first ? "go" : ""}" data-act="duelcopy">Copy the message</button>${navigator.share ? `<button data-act="duelshare">Share</button>` : ""}<span class="tell" id="duelsaid" role="status"></span></p><p class="tell">${KEPT}</p></section>`;
  const Card = (art, h, p, more) => `<section class="card result withpeb"><div><h1>${h}</h1><p class="lead">${p}</p>${more}</div>${Pebble.draw(...art)}</section>`;
  const Head = code => { const S = doc(), others = c => people(c).filter(x => !x.me).map(x => x.n), nm = c => { const l = others(c); return l.length ? `With ${l.slice(0, 2).join(", ")}${l.length > 2 ? ` and ${l.length - 2} more` : ""}` : "Just you"; }; return `<header class="page bhead"><div><h1>Leaderboard</h1><p class="lead">Everything you finish is a stone. See who has collected the most.</p></div><p class="chips" role="group" aria-label="Which stones to count">${[["all", "All time"], ["week", "This week"]].map(([v, w]) => `<button class="chip ${view === v ? "on" : ""}" data-act="boardview" data-v="${v}" aria-pressed="${view === v}">${w}</button>`).join("")}</p></header>${S.l.length > 1 ? `<p class="chips bwhich" role="group" aria-label="Which board">${S.l.map(c => `<button class="chip ${c === code ? "on" : ""}" data-act="boardpick" data-v="${c}" aria-pressed="${c === code}">${esc(nm(c))}</button>`).join("")}</p>` : ""}`; };
  /* the last place you saw yourself in, for Home, which doesn't go online just to look */
  function note(l) { if (view === "week" || l.length < 2) return; const m = l.find(x => x.me), n = m && l.filter(x => x.i > m.i).length + 1, t = m ? (n === 1 ? `You're in front of ${plural(l.length - 1, "friend")}.` : `You're ${th(n)} of ${l.length}.`) : "", S = doc(); if (t && S.place !== t) { S.place = t; save(S); } }
  const place = () => { const S = doc(), t = S.l.length && S.place; return t || ""; };
  function Main(code) {
    const l = ranked(code), S = doc(), hid = (S.hide || []).length; note(l); return `<section class="card bcard"><div class="bsay" role="status">${Say(l)}</div>${Towers(l)}${Rows(l)}</section>${Invite(code, l.length < 2)}
    <details class="card bmore" ${leaving ? "open" : ""}><summary>Hide someone, or leave the board</summary>${l.filter(x => !x.me).length ? `<p>Hiding someone only changes what you see.</p><ul>${l.filter(x => !x.me).map(x => `<li><b>${esc(x.n)}</b><button class="quiet" data-act="boardhide" data-v="${x.t}">Hide</button></li>`).join("")}</ul>` : ""}${hid ? `<p><button class="quiet" data-act="boardshow">Show everyone you've hidden (${hid})</button></p>` : ""}<p class="row">${leaving ? `<span>Your name and stones come off the board.</span><button class="go" data-act="boardleave" data-v="${code}">Leave the board</button><button data-act="boardstay">Stay</button>` : `<button data-act="boardask">Leave this board</button>`}</p></details>`;
  }
  const Wait = h => `<section class="card mid" role="status">${Pebble.draw("open")}<h1>${h}</h1></section>`, Lost = () => Card(["think", { prop: "glasses" }], "The leaderboard can't connect", "Check your internet and try again. If that's fine, too many people may be on at once, so give it a few minutes. Your stones are safe in this browser.", `<p class="row"><button class="go" data-act="boardretry">Try again</button></p>`);
  /* the link that carries your count from the app inside Claude to the website */
  const carry = () => { const x = here(); return `${Duel.site()}#b-me.${x.n.toString(36)}.${x.w.toString(36)}.${week().toString(36)}.${x.k}.${tag()}.${encodeURIComponent(Duel.name())}`; };
  function arrive(s) { const p = s.split("."); if (p.length < 7 || !/^[0-9a-z]{1,3}$/.test(p[1]) || !/^[0-9a-z]{1,3}$/.test(p[2]) || !/^[0-9a-z]{1,4}$/.test(p[3]) || !/^[0-9a-f]{6}$/.test(p[4]) || !/^[0-9a-f]{8}$/.test(p[5])) return; const S = doc(); S.from = { n: Math.min(999, parseInt(p[1], 36)), w: Math.min(999, parseInt(p[2], 36)), t: parseInt(p[3], 36), k: p[4] }; S.tag = p[5]; save(S); const n = Duel.clean(p.slice(6).join("."), 20), q = Store.get("prefs"); if (n && !q.name) { q.name = n; Store.set("prefs", q); } }
  function Page(route) {
    if (route.startsWith("b-me")) { arrive(route.slice(2)); history.replaceState(null, "", "#board"); route = "board"; }
    if (D.away) { const n = Tower.count(); return `${crumbs()}${Card(["happy", { prop: "crown" }], "Leaderboard", "Add your friends and see who has collected the most stones, all time and this week.", `${nameBox("Your name on the board")}<p class="row"><a class="btn go" id="boardgo" href="${esc(carry())}" target="_blank" rel="noopener">Open the leaderboard</a></p><p class="tell">It opens on the website, because this version can't connect to other people. Your ${plural(n, "stone")}, your name and your rock go with you. Open it from here again whenever you want your count brought up to date.</p>`)}`; }
    if (!D.on) return `${crumbs()}${Card(["think", {}], "The leaderboard is switched off", "This copy of the app has no online database.", `<p class="row"><a class="btn" href="#home">Home</a></p>`)}`;
    const S = doc(), code = route.startsWith("b-") ? route.slice(2) : ""; if (code && !CODE.test(code)) return `${crumbs()}${Card(["think", { prop: "glasses" }], "This link doesn't work", "Part of it may be missing. Ask your friend to send it again.", `<p class="row"><a class="btn go" href="#board">Your leaderboard</a></p>`)}`;
    if (code && S.l.includes(code)) { S.cur = code; save(S); history.replaceState(null, "", "#board"); return Page("board"); }
    if (code) {
      watch(code); if (bad) return `${crumbs()}${Lost()}`; if (V[code] === undefined) return `${crumbs()}${Wait("Opening your friend's leaderboard…")}`; if (!V[code] || V[code].set !== "board") return `${crumbs()}${Card(["think", { prop: "glasses" }], "This board isn't there any more", "Ask your friend to open their leaderboard and send you the link again.", `<p class="row"><a class="btn go" href="#board">Start your own</a></p>`)}`;
      const l = ranked(code).filter(x => !x.me), who = l.slice(0, 3).map(x => esc(x.n)), n = me().n; return `${crumbs()}${Card(["happy", { prop: "crown" }], l.length ? `${who.length > 1 ? `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]} are` : `${who[0]} is`} collecting stones` : "Join the leaderboard", "Everything you finish in this app is a stone on your tower. Join the board and see who gets the highest.", `${nameBox("Your name on the board")}<p class="row"><button class="go" data-act="boardjoin" data-v="${code}" ${busy ? "disabled" : ""}>Join with ${plural(n, "stone")} <kbd>Enter</kbd></button><span class="tell" id="boarderr" role="status"></span></p><p class="tell">${KEPT}</p>`)}${l.length ? `<section class="card"><h2>Who's on it</h2>${Rows(l)}</section>` : ""}`;
    }
    const cur = current(); if (!cur) return `${crumbs()}${Card(["happy", { prop: "crown" }], "Leaderboard", "Add your friends and see who has collected the most stones, all time and this week.", `${nameBox("Your name on the board")}<p class="row"><button class="go" data-act="boardnew" ${busy ? "disabled" : ""}>Start a leaderboard <kbd>Enter</kbd></button><span class="tell" id="boarderr" role="status"></span></p><p class="tell">You get a link to send to your friends. ${KEPT}</p>`)}`;
    S.l.forEach(watch); if (bad) return `${crumbs()}${Lost()}`; if (V[cur] === undefined) return `${crumbs()}${Wait("Counting everyone's stones…")}`; return `${crumbs()}${Head(cur)}${Main(cur)}`;
  }
  /* new numbers have come in while you're typing your name: change everything except the box */
  function parts() { const c = current(), a = document.querySelector(".bcard"); if (!a || !c) return; const l = ranked(c); a.innerHTML = `<div class="bsay" role="status">${Say(l)}</div>${Towers(l)}${Rows(l)}`; }

  /* ---------- the buttons ---------- */
  const fail = () => { busy = 0; D.show(); if ($("boarderr")) $("boarderr").textContent = "That didn't go through. Check your internet and try again."; };
  const joined = code => { const S = doc(); S.l = S.l.filter(c => c !== code).concat(code).slice(-6); S.cur = code; save(S); busy = 0; view = "all"; };
  const act = {
    boardview(v) { view = v; D.show(); }, boardpick(v) { const S = doc(); S.cur = v; save(S); leaving = 0; D.show(); }, boardask() { leaving = 1; D.show(); }, boardstay() { leaving = 0; D.show(); }, boardretry() { bad = ""; Object.keys(stops).forEach(c => { if (V[c] === undefined) { stops[c](); delete stops[c]; } }); D.show(); },
    boardnew() { if (busy) return; busy = 1; const code = Array.from(crypto.getRandomValues(new Uint32Array(8)), v => ABC[v % ABC.length]).join(""); D.show(); connect().then(() => make(code)).then(() => { joined(code); D.show(1); }).catch(fail); },
    boardjoin(code) { if (busy) return; busy = 1; D.show(); connect().then(() => put(code)).then(() => { joined(code); history.replaceState(null, "", "#board"); Runner.go("board"); D.show(1); }).catch(fail); },
    boardhide(t) { const S = doc(); S.hide = (S.hide || []).filter(x => x !== t).concat(t).slice(-100); save(S); D.show(); }, boardshow() { const S = doc(); S.hide = []; save(S); D.show(); },
    boardleave(code) { const S = doc(); S.l = S.l.filter(c => c !== code); save(S); leaving = 0; if (stops[code]) { stops[code](); delete stops[code]; } delete V[code]; connect().then(() => { const mine = ref(`${code}/players/${net.uid}`); return net.B.remove(mine).catch(() => net.B.set(mine, { n: "-", on: false, i: 0, d: true, s: 0, m: 0, t: 0, b: "" })); }).catch(() => { /* the board has gone already */ }); D.show(1); }
  };
  /* your name goes to the board a moment after you stop typing. Duel.input has already saved it */
  let typing = 0; function input(t) { if (t.id !== "duelname" || !at()) return; if ($("boardgo")) $("boardgo").href = carry(); clearTimeout(typing); if (doc().l.length && D.on) typing = setTimeout(() => { parts(); sync(); }, 500); }
  function left() { leaving = 0; Object.keys(stops).forEach(c => { stops[c](); delete stops[c]; delete V[c]; }); }
  return Object.assign(D, { Page, place, forget, act, input, left, sync, mine: r => r === "board" || r.startsWith("b-"), test: { V, people, line, arrive, carry, week } });
})();
