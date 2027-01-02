/* Saved data. Each day is one document, plus "stats" (results by question type), "code" and "talk".
   Documents live in the viewer's private part of the page's database, with a copy in this browser
   so nothing is lost if the database can't be reached. The newer copy (by ts) wins, and when both changed since they last agreed, they're put together.
   Several tabs share the browser's copy: each takes in what the others saved before it writes. */
window.Store = (function () {
  "use strict";
  const KEY = "daily-practice:v1";
  let docs = {}, plain = false, col = null, ready = false, alone = !(window.claude && window.claude.use), onChange = () => {}, onStatus = () => {}, seenBy = () => {};
  const writing = {}, again = {}, tries = {}, late = new Set(), sent = {}, BASE = KEY + ":base", parse = t => { try { const x = JSON.parse(t); return x && typeof x === "object" ? x : {}; } catch (e) { return {}; } };
  let last = null, heavy = [], bad = "", base = {}, asked = 0, onTrouble = () => {};
  try { last = localStorage.getItem(KEY); docs = parse(last); base = parse(localStorage.getItem(BASE)); } catch (e) { bad = "blocked"; }

  const copy = x => JSON.parse(JSON.stringify(x)), views = new WeakMap();
  /* for pages that only read: one copy, kept until the document changes, so drawing a page doesn't copy it a hundred times. Never change what this gives you. */
  const look = id => { const d = docs[id]; if (!d || plain) return {}; if (!views.has(d)) views.set(d, copy(d)); return views.get(d); };
  /* what another tab saved since this one last looked. Whatever is newer there comes in */
  function adopt(text) { let n = 0; Object.entries(parse(text)).forEach(([id, d]) => { if (d && (!docs[id] || (d.ts || 0) > (docs[id].ts || 0))) { docs[id] = d; n++; } }); last = text; return n; }
  function catchUp() { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { return; } if (t !== last && t !== null && adopt(t)) { onChange(); seenBy("put"); } }
  /* a full browser: the oldest full answers go first, a few at a time. Their scores stay. Inside Claude the account still has them */
  const light = () => JSON.stringify(heavy.length ? Object.fromEntries(Object.entries(docs).filter(([k]) => !heavy.includes(k))) : docs);
  function lighten() { const l = Object.keys(docs).filter(k => /^att-/.test(k) && !heavy.includes(k)).sort((a, b) => (docs[a].ts || 0) - (docs[b].ts || 0)); if (l.length <= 3) return false; heavy = heavy.concat(l.slice(0, Math.min(4, l.length - 3))); return true; }
  function keepLocal() {
    try { const t = localStorage.getItem(KEY); if (t !== last && t !== null) adopt(t); } catch (e) { return trouble("blocked"); }
    for (;;) { try { const t = light(); localStorage.setItem(KEY, t); last = t; return trouble(""); } catch (e) { if (!lighten()) return trouble("full"); } }
  }
  const WORD = { blocked: "Not saving: this window doesn't let the app keep anything", full: "Not saving: this browser has no room left" };
  function trouble(k) { const was = bad; bad = k; if (bad && !(col && ready)) { onStatus(WORD[bad]); if (was !== bad) onTrouble(bad); } else if (was && !bad && !col) onStatus("Saving in this browser"); }
  const keepBase = () => { try { localStorage.setItem(BASE, JSON.stringify(base)); } catch (e) { /* only used to tell who changed what */ } };
  const told = () => onStatus(late.size ? `Saved in this browser. ${navigator.onLine === false ? "You're offline." : "Your account couldn't be reached."}` : "Saved to your account");

  async function push(id) {
    if (!col || !ready) return;
    if (writing[id]) { again[id] = true; return; }
    writing[id] = true;
    try {
      const d = copy(docs[id]), ts = d.ts || 0; (sent[id] = sent[id] || new Set()).add(ts); await col.doc(id).set(d);
      base[id] = ts; keepBase(); tries[id] = 0; late.delete(id); told();
    } catch (e) {
      late.add(id); told(); const n = tries[id] = (tries[id] || 0) + 1;
      if (n < 9 && !again[id]) setTimeout(() => push(id), Math.min(90000, 2000 * 2 ** n) + Math.random() * 3000);
    }
    writing[id] = false;
    if (again[id]) { again[id] = false; push(id); }
  }

  async function connect() {
    if (!window.claude || !window.claude.use) return;
    let db, user, uid;
    try {
      [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
      uid = user && await user.id();
    } catch (e) { alone = true; return; }
    if (!db || !uid) { alone = true; return; }
    try {                                    /* another person on this browser: don't mix their scores in */
      const who = localStorage.getItem(KEY + ":who");
      if (who && who !== uid) { docs = {}; base = {}; last = localStorage.getItem(KEY); keepLocal(); keepBase(); onChange(); }
      localStorage.setItem(KEY + ":who", uid);
    } catch (e) { /* private window */ }
    col = db.collection("data/users/" + uid);
    col.onSnapshot(snap => {
      const known = Object.keys(base).length > 0, since = id => base[id] || 0; let changed = false, both = 0; const there = {}, mine = {}, yours = {};
      snap.docs.forEach(d => {
        const id = d.id, body = d.data(), ts = there[id] = body.ts || 0, own = docs[id], my = own ? own.ts || 0 : -1;
        /* changed here and on another device since the two last agreed */
        if (own && known && ts !== my && ts > since(id) && my > since(id) && !(sent[id] && sent[id].has(ts)) && !/^(carry|link|outbox|inbox-)/.test(id)) { both++; mine[id] = own; yours[id] = copy(body); return; }
        if (ts > my) { docs[id] = copy(body); changed = true; } if (!snap.metadata.fromCache && (ts >= my)) base[id] = ts; mine[id] = yours[id] = docs[id];
      });
      if (both && !snap.metadata.fromCache) {
        /* the same joining as between two copies of the app. Anything it has no rule for comes from whichever is newer */
        const out = window.Carry ? Carry.merge(mine, yours, 0, 0) : {}, now = Date.now();
        Object.keys(yours).forEach(id => { if (out[id]) docs[id] = Object.assign({}, out[id], { ts: now }); else if (yours[id] !== mine[id] && (yours[id].ts || 0) > (mine[id].ts || 0)) docs[id] = yours[id]; base[id] = there[id]; }); Object.keys(out).forEach(id => { docs[id] = Object.assign({}, out[id], { ts: now }); }); changed = true;
        if (ready) Object.keys(docs).forEach(id => { if ((docs[id].ts || 0) > (there[id] || 0)) push(id); });
      }
      if (!snap.metadata.fromCache) keepBase();
      if (!snap.metadata.fromCache && !ready) {
        ready = true; told();
        Object.keys(docs).forEach(id => { if (!(id in there) || (docs[id].ts || 0) > there[id]) push(id); });
      }
      if (changed) { keepLocal(); onChange(); seenBy("inbox-"); }
    }, () => { ready = false; if (!bad) onStatus("Saved in this browser. Your account couldn't be reached."); });
  }
  /* another tab saved something, or cleared it all with "Delete everything" */
  addEventListener("storage", e => { if (e.key !== KEY) return; if (e.newValue === null) { if (!alone) return; try { sessionStorage.setItem("daily-practice:wipe", "1"); } catch (x) { /* a private window */ } return location.reload(); } catchUp(); });
  /* a tab that was asleep may have missed that */
  addEventListener("pageshow", catchUp); document.addEventListener("visibilitychange", () => { if (!document.hidden) { catchUp(); late.forEach(id => { tries[id] = 0; push(id); }); } }); addEventListener("online", () => late.forEach(id => { tries[id] = 0; push(id); }));
  /* ask the browser not to clear this by itself when it runs short of room */
  const hold = () => { if (asked++ || !alone || !navigator.storage || !navigator.storage.persist) return; navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {}); };

  return {
    connect, look,
    /* for carry.js, which moves everything between two copies of the app. synced: what's in the account has arrived, or there isn't one */
    all: () => copy(docs), synced: () => alone || ready,
    async put(more) { const ids = Object.keys(more); ids.forEach(id => { docs[id] = copy(more[id]); }); keepLocal(); onChange(); seenBy("put"); for (const id of ids) await push(id); },
    get: id => (docs[id] && !plain ? copy(docs[id]) : {}),
    set(id, body) { if (plain) return; body.ts = Math.max(Date.now(), ((docs[id] || {}).ts || 0) + 1); docs[id] = copy(body); const h = heavy.indexOf(id); if (h >= 0) heavy.splice(h, 1); keepLocal(); push(id); seenBy(id); if (id === "attempts") hold(); },
    /* the names of the documents that start like this */
    names: pre => Object.keys(docs).filter(k => k.startsWith(pre)),
    /* is it really being kept? "" when it is */
    bad: () => (bad && !(col && ready) ? WORD[bad] : ""),
    /* can this window keep anything at all? */
    check(f) { onTrouble = f; try { localStorage.setItem(KEY + ":try", "1"); localStorage.removeItem(KEY + ":try"); if (bad === "blocked") bad = ""; } catch (e) { const k = e && e.name === "QuotaExceededError" && localStorage.length ? "full" : "blocked"; if (k === "blocked") { bad = ""; trouble(k); } } },
    /* run f as if nothing was saved, so that a challenge is the same for everyone */
    fair(f) { plain = true; try { return f(); } finally { plain = false; } },
    /* the first day there is */
    since: () => Object.keys(docs).reduce((a, k) => (k.startsWith("day-") && (!a || k.slice(4) < a) ? k.slice(4) : a), ""),
    days: () => Object.keys(docs).filter(k => k.startsWith("day-")).sort().map(k => Object.assign({ date: k.slice(4) }, copy(docs[k]))),
    listen(change, status) { onChange = change; onStatus = status; },
    /* for sync.js: told the name of each document that changes */
    watch(f) { seenBy = f; }
  };
})();

/* When each written question was last seen, so that the ones he hasn't had for longest come first.
   Saved as { n, q: { key: n at the time } }. The key is short: a few letters made from the text. */
window.Seen = (function () {
  "use strict";
  const key = t => { let h = 7; const s = String(t); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  const all = () => Store.look("seen").q || {};
  /* oldest first. Questions never seen stay at the front, in the order given */
  const order = (list, text) => { const q = all(); return list.map((x, i) => [x, q[key(text(x))] || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]); };
  function mark(keys) { const S = Store.get("seen"), q = S.q || {}, n = (S.n || 0) + 1; keys.forEach(k => { q[k] = n; }); if (keys.length) Store.set("seen", { n, q }); }
  /* for drawing with weights: 60 for new ones, then 20 down to 1 for the newest */
  function weights(list, text) { const q = all(), t = list.map(x => q[key(text(x))] || 0), old = [...new Set(t.filter(x => x))].sort((a, b) => a - b); return x => { const v = t[list.indexOf(x)]; return v ? 20 - 19 * (old.indexOf(v) / Math.max(1, old.length - 1)) : 60; }; }
  return { key, order, mark, weights };
})();
