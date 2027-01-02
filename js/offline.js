/* Using the app with no internet. On the website the app saves itself on your device: sw.js hands out the copies, and this file makes them.
     the pages, pictures and letters (about 3 MB)   on every visit, all at once, at most once an hour
     Python and SQL (about 15 MB)                   when you press the button, or by itself once the app is on your Home Screen
   A page inside Claude can't be saved like that, so there this page says how to get the website version, and carry.js moves your progress across. */
window.Offline = (function () {
  "use strict";
  const { $, esc, icon } = UI, KEEP = "daily-practice-1", MARK = "daily-practice:offline", HOUR = 36e5, CLAUDE = !!window.claude, D = { show: () => {} };
  const BIG = [["pyodide/pyodide.js", 14761], ["pyodide/pyodide.asm.js", 1229099], ["pyodide/pyodide.asm.wasm", 10088051], ["pyodide/python_stdlib.b64.txt", 3122496], ["pyodide/pyodide-lock.json", 106335], ["sqljs/sql-wasm.js", 63692], ["sqljs/sql-wasm.wasm", 688280]];
  const MORE = ["img/cheer.png", "img/icon-180.png", "img/icon-192.png", "img/icon-512.png", "manifest.json"], ALL = BIG.reduce((n, x) => n + x[1], 0) + 3.4e6;
  const can = !CLAUDE && "serviceWorker" in navigator && "caches" in window && isSecureContext, url = f => new URL(f, document.baseURI.split("#")[0]).href;
  const PHONE = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), installed = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  let S = { at: 0, big: 0 }, busy = 0, got = 0, bad = "", text = "", making = 0, said = "", back = "", wait = 0;
  try { Object.assign(S, JSON.parse(localStorage.getItem(MARK))); } catch (e) { /* first visit */ }
  const keep = () => { try { localStorage.setItem(MARK, JSON.stringify(S)); } catch (e) { /* private window */ } }, here = () => location.hash === "#offline", draw = () => { if (here()) D.show(); };

  /* ---------- saving ---------- */
  const one = async u => { const r = await fetch(u, { headers: { "x-fresh": "1" }, cache: "no-cache" }); if (r.status !== 200) throw new Error(u); return [u, r]; };
  /* every file this page is made of, in one go: if one of them fails, the copies from last time stay as they were */
  async function pages() {
    const own = [...document.querySelectorAll("script[src], link[rel=stylesheet]")].map(x => x.src || x.href).filter(u => u.startsWith(url("./")) && !/\/(pyodide|sqljs|firebase)\//.test(u)), list = [...new Set([url("./"), ...own, ...MORE.map(url)])];
    const files = await Promise.all(list.map(async u => { const [, r] = await one(u); return [u, new Response(await r.blob(), { headers: { "Content-Type": r.headers.get("Content-Type") || "" } })]; })), box = await caches.open(KEEP);
    await Promise.all(files.map(([u, r]) => box.put(u, r))); const had = await box.keys(); await Promise.all(had.filter(r => r.url.startsWith(url("./")) && !list.includes(r.url) && !/\/(pyodide|sqljs|firebase)\//.test(r.url)).map(r => box.delete(r)));
    S.at = Date.now(); keep();
  }
  async function letters() {
    const l = document.querySelector('link[href*="fonts.googleapis.com/css"]'); if (!l) return; const box = await caches.open(KEEP); if (await box.match(l.href)) return;
    const r = await fetch(l.href, { mode: "cors", credentials: "omit" }); if (r.status !== 200) return; const css = await r.clone().text(), part = css.split("/*").filter(x => /^ latin(-ext)? \*\//.test(x)).join("") || css;
    await Promise.all([...new Set((part.match(/https:\/\/fonts\.gstatic\.com\/[^)"']+/g) || []))].slice(0, 12).map(async u => { const f = await fetch(u, { mode: "cors", credentials: "omit" }); if (f.status === 200) await box.put(u, f); })); await box.put(l.href, r);
  }
  async function big() {
    const box = await caches.open(KEEP); let done = 0;
    for (const [f, n] of BIG) {
      if (!(await box.match(url(f)))) {
        const [, r] = await one(url(f)), read = r.body && r.body.getReader(), bits = []; let k = 0;
        if (read) for (;;) { const x = await read.read(); if (x.done) break; bits.push(x.value); k += x.value.length; step(done + Math.min(k, n)); }
        await box.put(url(f), new Response(read ? new Blob(bits) : await r.blob(), { headers: { "Content-Type": r.headers.get("Content-Type") || "application/octet-stream" } }));
      }
      step(done += n);
    }
    S.big = 1; keep();
  }
  function step(n) { got = (n + 3.4e6) / ALL; const b = here() && $("offbar"); if (b) { b.firstElementChild.style.width = Math.round(got * 100) + "%"; b.setAttribute("aria-valuenow", Math.round(got * 100)); $("offpc").textContent = Math.min(99, Math.round(got * 100)) + "%"; } }
  /* the copies can be cleared by the browser, so look before saying it's ready */
  async function look() { const box = await caches.open(KEEP), has = async l => (await Promise.all(l.map(f => box.match(url(f))))).every(Boolean); const at = (await has(["./", ...MORE])) ? S.at || 1 : 0, b = (await has(BIG.map(x => x[0]))) ? 1 : 0; if (at !== S.at || b !== S.big) { S = { at, big: b }; keep(); } }
  let line = Promise.resolve(); const save = all => { if (all) { if (busy === 2) return line; busy = 2; bad = ""; got = .02; draw(); } return (line = line.then(() => run(all))); };
  async function run(all) {
    if (!all && busy) return; busy = all ? 2 : 1;
    try { if (all && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); if (all || Date.now() - S.at > HOUR) await pages(); await letters().catch(() => { /* the letters fall back to the device's own */ }); if (all) await big(); }
    catch (e) { if (all) bad = e && e.name === "QuotaExceededError" ? "There isn't enough room on this device. Free up about 50 MB and try again." : "That didn't finish. Check your internet and try again. What's already saved is kept."; }
    busy = busy === 2 && !all ? 2 : 0; draw();
  }
  async function start() {
    if (!can) return; try { await navigator.serviceWorker.register("sw.js"); } catch (e) { return; }
    net(); await look().catch(() => {}); if (navigator.onLine) await save(installed() || !!S.big); else draw();
  }
  /* the line at the bottom of every page */
  function net() { if (!CLAUDE && !Sync.on()) $("sync").textContent = navigator.onLine ? "Saving in this browser" : "No internet. Still saving on this device"; }
  if (!CLAUDE) { addEventListener("offline", net); addEventListener("online", () => { net(); Board.sync(); }); }
  addEventListener("load", () => setTimeout(start, 600));
  /* the first time it opens from the Home Screen, it starts on this page */
  function first() { if (CLAUDE || !installed() || S.met) return false; S.met = 1; keep(); return !Tower.count(); }

  /* ---------- the page ---------- */
  const time = t => { const d = new Date(t); return `${UI.dayOf(t) === UI.today() ? "today" : "on " + UI.shortDate(UI.dayOf(t))} at ${d.toLocaleTimeString("en-NZ", { hour: "numeric", minute: "2-digit" })}`; };
  const list = l => `<ol class="howto">${l.map(x => `<li>${x}</li>`).join("")}</ol>`, HOMESCREEN = "Tap the three dots next to the address, then <b>Share</b>, then <b>Add to Home Screen</b>. On an older iPhone, start with the Share button.";
  function Saved() {
    if (!can) return `<section class="card"><h2>This window can't save it</h2><p>A private window forgets everything when you close it, and some older browsers can't save pages. Open it in a normal window in Safari or Chrome.</p></section>`;
    if (PHONE && !installed()) return `<section class="card offdo"><h2>Put it on your Home Screen first</h2>${list([HOMESCREEN, "Open it from your Home Screen while you have internet.", "It saves itself. Wait until it says <b>Ready</b>."])}<p class="tell">Safari and the Home Screen app keep separate progress, so use the one on your Home Screen.</p></section>`;
    if (busy === 2) return `<section class="card offdo"><h2>Saving it on this device</h2><div class="prog" id="offbar" role="progressbar" aria-label="Saved so far" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(got * 100)}"><i style="width:${Math.round(got * 100)}%"></i></div><p><b id="offpc">${Math.round(got * 100)}%</b> Keep this page open.</p></section>`;
    if (S.at && S.big) return `<section class="card offdo ok" role="status"><h2><i>${icon("check")}</i>Ready with no internet</h2><p>Open it the same way as always, and everything you do is kept on this device.${S.at > 1 ? ` Saved ${time(S.at)}.` : ""} It gets new versions by itself when you have internet.</p>${bad ? `<p class="tell">${bad}</p>` : ""}</section>`;
    return `<section class="card offdo"><h2>Save it on this device</h2><p>It's about 18 MB. After that the whole app works with no internet, Python and SQL too.</p>${bad ? `<p role="alert"><b>${bad}</b></p>` : ""}<p class="row"><button class="go" data-act="offsave" ${navigator.onLine ? "" : "disabled"}>${bad ? "Try again" : "Save it"}</button>${navigator.onLine ? "" : `<span class="tell">You need internet for this part.</span>`}</p></section>`;
  }
  function Get() {
    const site = `${Duel.site()}#offline`, link = `<a href="${site}" target="_blank" rel="noopener">${esc(site.replace(/^https:\/\/|#.*$/g, ""))}</a>`;
    return `<section class="card"><h2>Get the website version</h2><p>It's the same app. Do this while you have internet.</p><div class="two offhow"><div><h3>On your iPhone</h3>${list([`Open ${link} in Safari.`, HOMESCREEN, "Open it from your Home Screen and wait until it says <b>Ready</b>."])}</div><div><h3>On your laptop</h3>${list([`Open ${link} in Chrome or Safari.`, "Press <b>Save it</b> and wait until it says <b>Ready</b>.", "With no internet, open the same address again."])}</div></div></section>`;
  }
  function Move2(bare) {
    return `${bare ? "<div>" : `<section class="card"><h2>Take your progress with you</h2>`}<p>${CLAUDE ? "The website version starts empty. Copy your progress here and paste it there. When you're back, do the same the other way." : "Every device keeps its own progress. Copy it on one and paste it on the other, either way round. Nothing gets lost: what you did on both is added up."}</p>
      <div class="two"><div><h3>From here</h3><p class="row"><button class="${CLAUDE || (S.at && S.big && Tower.count()) ? "go" : ""}" data-act="offcopy" ${text ? "" : "disabled"}>${text ? "Copy my progress" : "Getting it ready…"}</button></p><p class="tell" id="offsaid" role="status">${said || `Then paste it ${CLAUDE ? "into the other version" : "on the other device"}, on this same page.`}</p><label class="sr" for="offtext">Your progress as text</label><textarea id="offtext" rows="3" readonly hidden></textarea></div>
      <div><h3><label for="offin">To here</label></h3><textarea id="offin" rows="2" placeholder="Paste your progress" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><p class="tell" id="offback" role="status">${back || "It's added as soon as you paste it."}</p></div></div>
      <p class="tell">It holds your answers and stories too, so only paste it into your own app. Videos and paused tests stay where they are.</p>${bare ? "</div>" : "</section>"}`;
  }
  function Page() {
    clearTimeout(wait); wait = setTimeout(ready, 60);
    return `${Pages.crumbs([["Use it offline"]])}<header class="page"><h1>Use it with no internet</h1><p class="lead">${CLAUDE ? "This page opens through Claude, so it always needs internet. The same app on its own website doesn't." : "Save the app on this device and it opens anywhere, even with no signal."}</p></header>
    ${CLAUDE ? Get() : Saved()}${Sync.Card()}${Sync.on() ? `<details class="card byhand"><summary>Move your progress by hand</summary>${Move2(1)}</details>` : Move2()}
    <section class="card"><h2>What still needs internet</h2><ul class="plain"><li>Live races, games with friends, and the leaderboard. Rock clash and Avalanche against the computer work.</li>${CLAUDE ? "<li>Claude's marks and comments, and turning speech into words. The website version has no marks from Claude. You can still record answers and watch them back." : "<li>Turning speech into words. You can still record answers and watch them back."}</li>${Mat.on ? "<li>The MAT question bank, which is only in this version.</li>" : ""}</ul></section>`;
  }
  /* the text is made before you press, because a browser only lets a page copy at the moment of the press */
  async function ready() { if (!here() || making) return; if (!Store.synced()) { wait = setTimeout(ready, 800); return; } making = 1; let t = ""; try { t = await Carry.pack(); } catch (e) { /* tried again the next time the page is drawn */ } making = 0; const b = document.querySelector('[data-act="offcopy"]'); text = t; if (b && t) { b.disabled = false; b.textContent = "Copy my progress"; } }
  async function copy() {
    let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { const t = $("offtext"); t.hidden = false; t.value = text; t.focus(); t.select(); try { ok = document.execCommand("copy"); } catch (x) { /* it's selected, so it can be copied by hand */ } if (ok) t.hidden = true; }
    said = ok ? `Copied. Now paste it ${CLAUDE ? "into the other version" : "on your other device"}, on this same page.` : `It's selected. Copy it, then paste it ${CLAUDE ? "into the other version" : "on your other device"}.`; if ($("offsaid")) $("offsaid").textContent = said;
  }
  async function bring(t) {
    const v = t.value; if (!v.trim()) return; $("offback").textContent = "Reading it…"; t.readOnly = true; for (let i = 0; i < 20 && !Store.synced(); i++) await new Promise(r => setTimeout(r, 500));
    try { if (!Store.synced()) throw new Error("wait"); const r = await Carry.take(v), s = n => `${n} ${n === 1 ? "stone" : "stones"}`; back = r.self ? `That was copied from this same ${CLAUDE ? "version" : "device"}. Copy it on the other one.` : !r.n ? "Nothing new in there. You already have all of it." : r.now > r.was ? `Done. You went from ${s(r.was)} to ${s(r.now)}.` : "Done. It's up to date."; said = ""; }
    catch (e) { back = e.message === "wait" ? "Your account couldn't be reached, so nothing was added. Try again in a minute." : e.message === "cut" ? "Part of the text is missing. Copy it again and paste all of it." : "That isn't progress from this app. Press Copy my progress on the other one first."; }
    text = ""; t.blur(); draw();
  }
  const input = t => (t.id === "offin" ? (bring(t), true) : false);
  return Object.assign(D, { Page, first, input, act: { offsave: () => save(1), offcopy: copy } });
})();
