/* Moving around: every page remembers how far down you were, so going back puts you where you left.
   The highlight in the menu, the bottom bar and the tabs slides to its new place, the menu slides shut,
   and lists open and close smoothly. All of it is off when the device asks for less movement. */
window.Move = (function () {
  "use strict";
  const KEY = "daily-practice:spots", root = document.documentElement, EASE = "cubic-bezier(.2, .8, .25, 1)";
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("still");

  /* ---------- how far down each page was. Each step in the browser's history has its own number ---------- */
  let spots = {}, at = "", n = 0;
  try { history.scrollRestoration = "manual"; } catch (e) { /* not allowed here */ }
  try { spots = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { /* private window */ }
  const tag = () => { let s = null; try { s = history.state; } catch (e) { /* not allowed here */ } return s && s.at ? s.at : ""; };
  const save = () => { try { const k = Object.keys(spots); k.slice(0, Math.max(0, k.length - 80)).forEach(x => { delete spots[x]; }); sessionStorage.setItem(KEY, JSON.stringify(spots)); } catch (e) { /* private window */ } };
  const leave = () => { if (at) { delete spots[at]; spots[at] = Math.round(scrollY); } };
  /* the page we've come to: its place from last time, or null if it's new */
  function arrive() {
    const was = at; at = tag(); if (at) return at === was || spots[at] === undefined ? null : spots[at];
    at = Date.now().toString(36) + (++n).toString(36); try { history.replaceState({ at }, "", location.hash || undefined); } catch (e) { /* not allowed here */ } return null;
  }
  const twice = () => !!at && tag() === at;
  addEventListener("pagehide", () => { leave(); save(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) { leave(); save(); } });
  /* the page moves a little when the lettering arrives, so go to the place once more, unless you've scrolled by then */
  let own = 0; ["wheel", "touchstart", "keydown", "mousedown"].forEach(k => addEventListener(k, () => { own++; }, { passive: true, capture: true }));
  function to(y) { scrollTo(0, y); const f = document.fonts, was = own, page = location.hash; if (y && f && f.status === "loading") f.ready.then(() => { if (own === was && location.hash === page) scrollTo(0, y); }); }
  const up = () => scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });

  /* ---------- a highlight that slides from where it was ---------- */
  const box = a => { if (!a) return null; const r = a.getBoundingClientRect(); return r.width ? r : null; };
  function glide(a, from, part) {
    const to = box(a); if (!from || !to || calm() || !a.animate) return; const x = from.left - to.left, y = from.top - to.top; if (Math.abs(x) + Math.abs(y) < 2) return;
    try { a.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${part === "::after" ? 1 : from.height / to.height})` }, { transform: "none" }], { duration: 280, easing: EASE, pseudoElement: part }); } catch (e) { /* an older browser: it just appears */ }
  }
  /* the progress bar grows from where it was. The page is drawn afresh for each question, so it needs a push */
  const width = el => (el ? el.getBoundingClientRect().width : null);
  function stretch(el, from) { const to = width(el); if (from === null || to === null || calm() || !el.animate || Math.abs(to - from) < 1) return; el.animate([{ width: from + "px" }, { width: to + "px" }], { duration: 420, easing: EASE }); }
  /* a list opening or closing */
  function fold(el, on) {
    if (el.going) { el.going.cancel(); el.going = null; } if (calm() || !el.animate) { el.hidden = !on; return; }
    el.hidden = false; const h = el.scrollHeight, shut = { height: "0px", opacity: 0, marginBottom: "0px", overflow: "clip" }, open = { height: h + "px", opacity: 1, overflow: "clip" }, g = el.animate(on ? [shut, open] : [open, shut], { duration: 220, easing: EASE });
    el.going = g; g.onfinish = () => { el.going = null; if (!on) el.hidden = true; };
  }
  /* a row that scrolls sideways: bring the picked one into view */
  function row(l, smooth) { const a = l && l.querySelector("[aria-current], .on"); if (!a || l.scrollWidth <= l.clientWidth + 2) return; const r = a.getBoundingClientRect(), b = l.getBoundingClientRect(); if (r.left < b.left + 12 || r.right > b.right - 28) l.scrollTo({ left: l.scrollLeft + r.left - b.left - (b.width - r.width) / 2, behavior: smooth && !calm() ? "smooth" : "auto" }); }
  /* drag the menu shut with a finger */
  function drag(el, done) {
    let x0 = 0, y0 = 0, x = 0, on = 0;
    el.addEventListener("touchstart", e => { on = document.body.classList.contains("out") && e.touches.length === 1 ? 1 : 0; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; x = 0; }, { passive: true });
    el.addEventListener("touchmove", e => { if (!on) return; const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0; if (on === 1) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { on = 0; return; } if (dx > -10) return; on = 2; } x = Math.min(0, dx); el.style.transform = `translateX(${x}px)`; }, { passive: true });
    ["touchend", "touchcancel"].forEach(k => el.addEventListener(k, () => { if (on !== 2) return; on = 0; if (x < -70 && k === "touchend") done(x); else { if (!calm()) el.animate([{ transform: `translateX(${x}px)` }, { transform: "none" }], { duration: 180, easing: EASE }); el.style.transform = ""; } }));
  }
  return { calm, leave, arrive, twice, to, up, box, glide, width, stretch, fold, row, drag };
})();
