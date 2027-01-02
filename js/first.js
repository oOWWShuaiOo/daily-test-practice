/* Runs before everything else, and in old-style JavaScript so that even an old browser can read it.
   It finishes "Delete everything", says so if the browser is too old, and never leaves you on "Getting things ready…" for good. */
(function () {
  "use strict";
  var P = "daily-practice", W = P + ":wipe", waiting = "Getting things ready…", told = false;
  function clear(box) { var k = [], i; for (i = 0; i < box.length; i++) k.push(box.key(i)); for (i = 0; i < k.length; i++) if (k[i].indexOf(P) === 0) box.removeItem(k[i]); }
  /* the page saves itself as it closes, so what's left is cleared here, when it opens again */
  try { if (sessionStorage.getItem(W)) { clear(localStorage); clear(sessionStorage); } } catch (e) { /* a private window */ }

  /* The browser is told what this page may do: run only the code that came with the app, and talk only to the app's own online database.
     So even if a link or some pasted text got code onto the page, the browser wouldn't run it. Inside Claude, Claude has its own rules like these. */
  function rules() {
    var db = "asia-southeast1.firebasedatabase.app", to = "https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*." + db + " wss://*." + db, e = document.createElement("meta");
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) to += " http://127.0.0.1:* ws://127.0.0.1:*";      /* the practice database, for tests */
    e.httpEquiv = "Content-Security-Policy"; e.content = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' " + to + "; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"; document.head.appendChild(e);
  }
  if (!window.claude && window.parent === window && /^https?:$/.test(location.protocol)) rules();
  /* inside Claude, a page's own letters may not be allowed. Then they come from Google, as Claude does allow */
  function letters() { var e = document.createElement("link"); e.rel = "stylesheet"; e.href = "https://fonts.googleapis.com/css2?family=Nunito:wght@500..900&display=swap"; document.head.appendChild(e); }
  if (window.claude && document.fonts && document.fonts.load) document.fonts.load("700 16px Nunito").then(function (l) { if (!l.length) letters(); }, letters);

  function make(tag, text, o) { var e = document.createElement(tag), k; if (text) e.textContent = text; for (k in o || {}) e.setAttribute(k, o[k]); return e; }
  var S = window.CSS && CSS.supports, good = S && CSS.supports("color", "light-dark(#000, #fff)") && CSS.supports("container-type", "inline-size") && CSS.supports("selector(:has(a))");
  function old() { var b = make("p", "This browser is too old to show the app properly. Update it, or open this page in a newer Safari, Chrome, Edge or Firefox.", { role: "alert", style: "margin:0;padding:16px 20px;background:#fff3c4;color:#3b2f00;font:700 16px/1.5 system-ui,sans-serif" }); document.body.insertBefore(b, document.body.firstChild); }
  if (!good) { if (document.body) old(); else document.addEventListener("DOMContentLoaded", old); }

  /* a file didn't arrive, or something broke on the way in */
  function stuck() {
    var m = document.getElementById("main"); if (!m || m.textContent.replace(/\s+/g, " ").trim() !== waiting) return;
    var c = make("section", "", { "class": "card mid" }), b = make("button", "Load it again", { "class": "go" }), r = make("p", "", { "class": "row" }); m.innerHTML = ""; b.onclick = function () { location.reload(); };
    c.appendChild(make("h1", "The app didn't finish loading")); c.appendChild(make("p", "Check your internet, then load it again. Anything you've done before is still saved.", { "class": "lead" })); r.appendChild(b); c.appendChild(r); m.appendChild(c);
  }
  addEventListener("load", function () { setTimeout(stuck, 2500); });

  /* something broke later on: say so once, because a button that does nothing is worse */
  addEventListener("error", function (e) {
    if (told || !e.filename || e.filename.indexOf(location.origin + "/") !== 0 || !/\/js\/[\w-]+\.js/.test(e.filename) || /ResizeObserver/.test(e.message)) return; told = true;
    var b = make("div", "", { "class": "slip", role: "alert" }), p = make("p", "Something went wrong there. If the page looks stuck, load it again. Your answers are saved."), a = make("button", "Load it again"), x = make("button", "Close", { "class": "quiet" }), r0 = make("button", "Report it", { "class": "quiet" }); r0.onclick = function () { b.remove(); if (window.Feedback) Feedback.tell("bug", "Message: " + e.message); }; a.onclick = function () { location.reload(); }; x.onclick = function () { b.remove(); };
    var r = make("p", "", { "class": "row" }); r.appendChild(a); r.appendChild(r0); r.appendChild(x); b.appendChild(p); b.appendChild(r); document.body.appendChild(b);
  });
})();
