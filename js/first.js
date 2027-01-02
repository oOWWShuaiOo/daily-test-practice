/* Runs before everything else, and in old-style JavaScript so that even an old browser can read it.
   It finishes "Delete everything", says so if the browser is too old, and never leaves you on "Getting things ready…" for good. */
(function () {
  "use strict";
  var P = "daily-practice", W = P + ":wipe", waiting = "Getting things ready…", told = false;
  function clear(box) { var k = [], i; for (i = 0; i < box.length; i++) k.push(box.key(i)); for (i = 0; i < k.length; i++) if (k[i].indexOf(P) === 0) box.removeItem(k[i]); }
  /* the page saves itself as it closes, so what's left is cleared here, when it opens again */
  try { if (sessionStorage.getItem(W)) { clear(localStorage); clear(sessionStorage); } } catch (e) { /* a private window */ }

  function make(tag, text, o) { var e = document.createElement(tag), k; if (text) e.textContent = text; for (k in o || {}) e.setAttribute(k, o[k]); return e; }
  function report(what) { return "https://github.com/oOWWShuaiOo/daily-test-practice/issues/new?title=" + encodeURIComponent("Something went wrong") + "&body=" + encodeURIComponent("What I was doing:\n\n\nPage: " + (location.hash || "#home") + "\nBrowser: " + navigator.userAgent + (what ? "\nMessage: " + what : "")); }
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
    var b = make("div", "", { "class": "slip", role: "alert" }), p = make("p", "Something went wrong there. If the page looks stuck, load it again. Your answers are saved."), a = make("button", "Load it again"), x = make("button", "Close", { "class": "quiet" }); a.onclick = function () { location.reload(); }; x.onclick = function () { b.remove(); };
    var r = make("p", "", { "class": "row" }); r.appendChild(a); r.appendChild(make("a", "Report it", { "class": "btn quiet", href: report(e.message), target: "_blank", rel: "noopener" })); r.appendChild(x); b.appendChild(p); b.appendChild(r); document.body.appendChild(b);
  });
})();
