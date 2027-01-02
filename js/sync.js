/* Keeping your progress the same on all your devices, by itself.
   Your devices share a code of 16 letters and numbers. Everything is locked with it on your device before it goes anywhere, so the online database only holds text that nobody can read.
     online   saves/<address made from the code>/at/<device>   when that device last sent something
              saves/<address made from the code>/d/<device>    what it sent: the same thing that "Copy my progress" makes, locked
   Each device writes only its own line and reads the others, so two of them can never write over each other. carry.js puts them together.
   It looks when the app opens, when the internet comes back, when you come back to the window, and once a minute while it's open.
   A page inside Claude can't connect to other sites. There the locked text is left in your own saved data (the documents "outbox" and "inbox-<device>"), and a daily check carries it over: tools/carry-over.mjs.
   Kept on the device: the code, how far each of the others was read (heard), and when this one last sent (sent). */
window.Sync = (function () {
  "use strict";
  const { $, esc, icon } = UI, C = window.RACE, CLAUDE = !!window.claude, KEY = "daily-practice:link", S = { show: () => {} }, MIN = 6e4;
  const can = !!C && !!(window.crypto && crypto.subtle) && !!window.AbortController, here = () => location.hash === "#offline", draw = () => { if (here()) S.show(); }, sleep = ms => new Promise(r => setTimeout(r, ms));
  let L = {}, busy = 0, again = 0, timer = 0, state = "", err = "", shown = 0, typed = "";
  if (!CLAUDE) try { L = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* a private window */ }
  const link = () => (CLAUDE ? Store.look("link") : L), on = () => can && !!link().code;
  function save(o) { if (CLAUDE) { Store.set("link", Object.assign(Store.get("link"), o)); return; } Object.assign(L, o); try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) { /* a private window */ } }

  /* ---------- the code, and locking with it ---------- */
  const AB = "0123456789abcdefghjkmnpqrstvwxyz", tidy = t => String(t || "").toLowerCase().replace(/[^a-z0-9]/g, "").replace(/o/g, "0").replace(/[il]/g, "1").replace(/u/g, "v"), good = c => /^[0-9a-hjkmnp-tv-z]{16}$/.test(c), nice = c => c.toUpperCase().match(/.{4}/g).join("-");
  const fresh = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => AB[b & 31]).join(""), enc = t => new TextEncoder().encode(t), made = {};
  const key = c => (made[c] = made[c] || (async () => {
    const k = await crypto.subtle.importKey("raw", enc(c), "PBKDF2", false, ["deriveBits"]), b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc("daily-practice"), iterations: 200000 }, k, 384));
    return { id: [...b.subarray(0, 16)].map(x => x.toString(16).padStart(2, "0")).join(""), aes: await crypto.subtle.importKey("raw", b.subarray(16, 48), "AES-GCM", false, ["encrypt", "decrypt"]) };
  })());
  async function lock(k, dev, r) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc(dev) }, k.aes, r.b)), o = new Uint8Array(13 + c.length); o[0] = r.zip; o.set(iv, 1); o.set(c, 13); return Carry.to64(o); }
  async function unlock(k, dev, t) { const o = Carry.from64(t), b = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: o.subarray(1, 13), additionalData: enc(dev) }, k.aes, o.subarray(13))); return Carry.open(b, o[0] === 1); }

  /* ---------- talking to the database ---------- */
  const at = C ? new URL(C.databaseURL) : null, place = (p, t) => `${at.origin}/${p}.json?${at.searchParams.get("ns") ? `ns=${at.searchParams.get("ns")}&` : ""}auth=${encodeURIComponent(t)}`, door = n => `${C.practice ? C.practice.auth + "/" : "https://"}${n}?key=${C.apiKey}`;
  async function ask(u, o) { const a = new AbortController(), t = setTimeout(() => a.abort(), 25000); try { const r = await fetch(u, Object.assign({ signal: a.signal }, o)), j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error("no"), { code: r.status }); return j; } finally { clearTimeout(t); } }
  /* an account with no name, only so that the database knows it's the app asking */
  async function pass(anew) {
    if (!anew && L.tok && L.until > Date.now() + MIN) return L.tok; let j = null;
    if (L.renew) try { j = await ask(door("securetoken.googleapis.com/v1/token"), { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(L.renew)}` }); j = { t: j.id_token, r: j.refresh_token, s: j.expires_in }; } catch (e) { if (!e.code) throw e; j = null; }
    if (!j) { j = await ask(door("identitytoolkit.googleapis.com/v1/accounts:signUp"), { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"returnSecureToken":true}' }); j = { t: j.idToken, r: j.refreshToken, s: j.expiresIn }; }
    save({ tok: j.t, renew: j.r, until: Date.now() + j.s * 1000 }); return j.t;
  }
  /* the number the database knows this browser by. It's inside the pass */
  const who = async () => JSON.parse(atob((await pass()).split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).user_id;
  async function forget() { if (!L.renew) return; await ask(door("identitytoolkit.googleapis.com/v1/accounts:delete"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: await pass() }) }); save({ tok: "", renew: "", until: 0 }); }
  async function call(p, method, body) { const go = async t => ask(place(p, t), { method: method || "GET", body: body === undefined ? undefined : JSON.stringify(body) }); try { return await go(await pass()); } catch (e) { if (e.code !== 401) throw e; return go(await pass(1)); } }

  /* ---------- one round: take in what the others sent, then send what's new here ---------- */
  const fits = dev => /^[0-9a-f]{8}$/.test(dev), testing = () => document.body.classList.contains("focus");
  async function read(k, dev, text, when) { const heard = Object.assign({}, link().heard), x = await unlock(k, dev, text), r = await Carry.add(x); heard[dev] = when; save({ heard }); return r; }
  async function round() {
    const k = await key(L.code), me = Carry.me().id, all = (await call(`saves/${k.id}/at`)) || {}; let n = 0, got = 0;
    for (const dev of Object.keys(all).filter(d => fits(d) && d !== me)) { n++; if (all[dev] === (L.heard || {})[dev]) continue; const t = await call(`saves/${k.id}/d/${dev}`); if (typeof t !== "string") continue; try { const r = await read(k, dev, t, all[dev]); got += r.now - r.was; } catch (e) { const heard = Object.assign({}, L.heard); heard[dev] = all[dev]; save({ heard }); } }
    if (!all[me] || Carry.newest() > (L.sent || 0)) { const r = await Carry.raw(), d = await lock(k, r.id, r); await call(`saves/${k.id}`, "PATCH", { [`at/${r.id}`]: r.at, [`d/${r.id}`]: d }); save({ sent: r.at }); }
    save({ last: Date.now(), others: n }); return got;
  }
  async function go() {
    clearTimeout(timer); if (!on() || CLAUDE) return; if (busy) { again = 1; return; } if (navigator.onLine === false) { state = "off"; tell(); return; }
    if (testing()) return later(MIN / 2); busy = 1; state = "busy"; tell();
    try { await round(); state = "ok"; err = ""; } catch (e) { state = e.code === 401 || e.code === 403 ? "shut" : navigator.onLine === false ? "off" : "bad"; }
    busy = 0; tell(); if (again) { again = 0; later(3000); } else later(state === "ok" || state === "off" ? MIN : 2 * MIN);
  }
  function later(ms) { clearTimeout(timer); timer = setTimeout(() => { if (document.hidden) return; CLAUDE ? leave() : go(); }, ms); }

  /* ---------- inside Claude: leave it in the outbox, and take in what was brought ---------- */
  async function leave() {
    if (!on() || busy || !Store.synced() || testing()) return on() && later(MIN / 2); busy = 1;
    try {
      const l = link(), k = await key(l.code); for (const [id, d] of Object.entries(Store.all())) { const dev = id.slice(6); if (!/^inbox-/.test(id) || !fits(dev) || !d.at || d.at === (link().heard || {})[dev]) continue; try { await read(k, dev, d.d, d.at); save({ last: Date.now() }); } catch (e) { save({ heard: Object.assign({}, link().heard, { [dev]: d.at }) }); } }
      const box = Store.look("outbox"); if (box.id !== k.id || Carry.newest() > (box.at || 0)) { const r = await Carry.raw(), d = await lock(k, r.id, r); if (d.length < 24e4) Store.set("outbox", { id: k.id, dev: r.id, at: r.at, d, heard: link().heard || {} }); }
    } catch (e) { /* tried again the next time something changes */ }
    busy = 0; draw();
  }

  /* ---------- turning it on and off ---------- */
  async function begin(code) { err = ""; typed = ""; save({ code, heard: {}, sent: 0, last: 0, others: 0 }); draw(); CLAUDE ? await leave() : await go(); }
  async function join() {
    const t = $("linkin"), c = tidy(t ? t.value : typed); typed = t ? t.value : typed; if (!good(c)) { err = c.length < 16 ? `That's ${c.length} of the 16 letters and numbers.` : "That isn't a code from this app. Check it on your other device."; return draw(); }
    if (CLAUDE) return begin(c); if (navigator.onLine === false) { err = "You need internet for this part."; return draw(); }
    state = "busy"; err = "Looking…"; draw(); try { const k = await key(c), l = await call(`saves/${k.id}/at`); if (!l) { err = "Nothing is saved under that code. Check it on your other device, and that it's turned on there."; state = ""; return draw(); } } catch (e) { err = e.code ? "The online part isn't switched on yet." : "That didn't work. Check your internet and try again."; state = ""; return draw(); }
    return begin(c);
  }
  async function stop() {
    const c = link().code; if (!c) return; clearTimeout(timer); const me = Carry.me().id; save({ code: "", heard: {}, sent: 0 }); state = ""; draw();
    if (CLAUDE) { Store.set("outbox", {}); return; } try { const k = await key(c); await call(`saves/${k.id}`, "PATCH", { [`at/${me}`]: null, [`d/${me}`]: null }); } catch (e) { /* it stays locked, and nothing more is sent */ }
  }

  /* ---------- what the page says ---------- */
  const time = t => { const d = new Date(t); return `${UI.dayOf(t) === UI.today() ? "today" : "on " + UI.shortDate(UI.dayOf(t))} at ${d.toLocaleTimeString("en-NZ", { hour: "numeric", minute: "2-digit" })}`; };
  function line() {
    const l = link(); if (CLAUDE) return l.last ? `Your other devices were last added ${time(l.last)}.` : "Your other devices are added the next morning.";
    if (state === "off") return `No internet right now. ${l.last ? "It catches up by itself when you're back online." : "It starts by itself when you're online."}`; if (state === "shut") return "The online part isn't switched on yet. Nothing is lost, and it keeps trying."; if (state === "bad") return "It couldn't get through. It tries again by itself in a minute or two.";
    if (state === "busy" && !l.last) return "Starting…"; return l.last ? `Last updated ${time(l.last)}.${l.others ? "" : " No other device has used the code yet."}` : "Starting…";
  }
  /* the line at the bottom of every page, and the one on this page, without drawing everything again */
  function tell() { if ($("linkline")) $("linkline").textContent = line(); if (on() && !CLAUDE) $("sync").textContent = state === "off" ? "No internet. Your other devices catch up later" : state === "ok" ? "Saved on all your devices" : state === "busy" ? "Updating your devices…" : "Saved on this device"; }
  function Card() {
    if (!can) return ""; const l = link();
    if (l.code) return `<section class="card linked"><h2 class="withic">${icon("sync")}Your devices update each other</h2><p id="linkline" role="status">${line()}</p>${CLAUDE ? "<p>Pages in Claude can't connect to other sites, so Claude carries your progress across, once each morning.</p>" : ""}
      <p class="linkcode"><span>Your code</span><b>${shown ? nice(l.code) : "••••-••••-••••-••••"}</b><button data-act="linkshow">${shown ? "Hide" : "Show"}</button><button data-act="linkcopy">Copy</button></p><p class="tell" id="linksaid" role="status">Open this page on your other device and type the code in. Keep it to yourself, because it opens your progress.</p>
      <p class="row">${CLAUDE ? "" : `<button class="quiet" data-act="linknow">Update now</button>`}<button class="quiet" data-act="linkstop">Turn it off on this device</button></p></section>`;
    return `<section class="card linked"><h2 class="withic">${icon("sync")}Let your devices update each other</h2><p>${CLAUDE ? "Pages in Claude can't connect to other sites, so this version can't update the moment you're online. Claude can carry your progress across instead, once each morning." : "Your score, answers and stories stay the same on every device where this is on. With no internet it waits, and catches up by itself when you're back online."}</p>
      <div class="two"><div><h3>${CLAUDE ? "Got no code yet?" : "First device"}</h3><p class="row"><button data-act="linkon">Turn it on</button></p><p class="tell">You get a code for your other devices.</p></div>
      <div><h3><label for="linkin">Got a code already?</label></h3><p class="row linkrow"><input id="linkin" maxlength="24" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(typed)}"><button data-act="linkjoin">Join</button></p>${err ? `<p class="tell" role="alert">${err}</p>` : ""}</div></div>
      <p class="tell">Your progress is locked with the code before it leaves this device, so nobody else can read it.</p></section>`;
  }
  async function copy() { const c = nice(link().code); let ok = false; try { await navigator.clipboard.writeText(c); ok = true; } catch (e) { shown = 1; draw(); } if ($("linksaid")) $("linksaid").textContent = ok ? "Copied. Paste it on this page on your other device." : "Copy the code above by hand."; }

  function wake() {
    if (!can) return; Store.watch(id => { if (/^(outbox|link|carry|pa-.*)$/.test(id) || !on()) return; if (/^inbox-/.test(id)) return later(500); later(CLAUDE ? 2 * MIN : MIN / 4); });
    if (CLAUDE) { document.addEventListener("visibilitychange", () => { if (document.hidden) leave(); else later(1500); }); sleep(4000).then(() => later(1)); return; }
    addEventListener("online", () => later(1200)); addEventListener("offline", () => { state = "off"; tell(); }); document.addEventListener("visibilitychange", () => { if (on()) document.hidden ? Carry.newest() > (L.sent || 0) && !testing() && go() : later(400); });
    if (on()) { state = navigator.onLine ? "busy" : "off"; tell(); later(900); }
  }
  addEventListener("load", wake);
  const input = t => { if (t.id !== "linkin") return false; typed = t.value; return true; };
  return Object.assign(S, { Card, can, who, forget, put: (p, v) => call(p, "PUT", v), on, go, input, line, act: { linkon: () => begin(fresh()), linkjoin: join, linkstop: stop, linknow: go, linkcopy: copy, linkshow() { shown = !shown; draw(); } }, test: { key, lock, unlock, tidy, good, nice, leave } });
})();
