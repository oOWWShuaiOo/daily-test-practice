/* The buttons under a code box: arrows to move around, line start and end, indent, undo and redo.
   They work on the Python box and the SQL box. Number and formula boxes get a left and a right button, one on
   each side, to move along the digits. Hold one down to keep going. On a phone they open the number keypad, and get a
   row with the signs that keypad hasn't got. Tapping any of these never closes the keyboard. */
window.CodeKeys = (function () {
  "use strict";
  const { $, esc, icon } = UI;
  const MOVES = [["left", "Left"], ["up", "Up a line"], ["down", "Down a line"], ["right", "Right"]];
  const MORE = [["home", "Start of line", "Start"], ["end", "End of line", "End"], ["in", "Indent", "Indent"], ["out", "Take out one indent", "Outdent"], ["undo", "Undo", "Undo"], ["redo", "Redo", "Redo"]];
  const html = id => `<div class="ckeys" role="toolbar" aria-label="Move around your code" aria-controls="${id}"><span class="pad4">${MOVES.map(([k, t]) => `<button type="button" data-key="${k}" data-for="${id}" title="${t}" aria-label="${t}">${icon(k)}</button>`).join("")}</span><span class="more6">${MORE.map(([k, t, s]) => `<button type="button" data-key="${k}" data-for="${id}" title="${t}">${esc(s)}</button>`).join("")}</span></div>`;

  /* a number box with its two buttons. The keyboard's own arrow keys do the same, so Tab skips these. */
  const side = (id, k, t) => `<button type="button" tabindex="-1" data-key="${k}" data-for="${id}" title="${t}" aria-label="${t}">${icon(k)}</button>`;
  const SIGNS = { num: [["−", "Minus"], ["/", "Over, for a fraction"], ["%", "Percent"]], sum: [["+", "Plus"], ["−", "Minus"], ["×", "Times"], ["÷", "Divided by"], ["(", "Open a bracket"], [")", "Close the bracket"]] };
  const digits = (id, box, open, signs) => (open === false ? box : `<div class="numbox">${side(id, "left", "Left one place")}${signs && !box.includes("inputmode") ? box.replace("<input ", '<input inputmode="decimal" ') : box}${side(id, "right", "Right one place")}${signs ? `<div class="signs">${SIGNS[signs].map(([c, t]) => `<button type="button" tabindex="-1" data-sign="${c}" data-for="${id}" aria-label="${t}">${c}</button>`).join("")}</div>` : ""}</div>`);

  /* the line the cursor is on, and how far along it is */
  const at = (v, p) => { const from = v.lastIndexOf("\n", p - 1) + 1, to = v.indexOf("\n", p); return { from, to: to < 0 ? v.length : to, col: p - from }; };
  let goal = -1;      /* the column to come back to when passing through a short line */
  function put(box, text) { if (!document.execCommand("insertText", false, text)) { box.setRangeText(text, box.selectionStart, box.selectionEnd, "end"); box.dispatchEvent(new Event("input", { bubbles: true })); } }
  /* four spaces in or out, for every line that's selected */
  function indent(box, out) {
    const v = box.value, s = box.selectionStart, n = box.selectionEnd, from = at(v, s).from, to = at(v, n).to, was = v.slice(from, to), now = was.split("\n").map(l => (out ? l.replace(/^ {1,4}/, "") : "    " + l)).join("\n");
    if (now === was) return; const first = now.split("\n")[0].length - was.split("\n")[0].length; box.setSelectionRange(from, to); if (now) put(box, now); else document.execCommand("delete");
    s === n ? box.setSelectionRange(Math.max(from, s + first), Math.max(from, s + first)) : box.setSelectionRange(from, from + now.length);
  }
  function press(box, key) {
    if (!box || box.disabled) return; if (document.activeElement !== box) box.focus({ preventScroll: true });
    const v = box.value, s = box.selectionStart, n = box.selectionEnd, to = p => box.setSelectionRange(p, p); if (key !== "up" && key !== "down") goal = -1;
    if (key === "left") to(s !== n ? s : Math.max(0, s - 1)); else if (key === "right") to(s !== n ? n : Math.min(v.length, n + 1));
    else if (key === "home") { const l = at(v, s), first = l.from + v.slice(l.from, l.to).search(/\S|$/); to(s === first ? l.from : first); } else if (key === "end") to(at(v, n).to);
    else if (key === "up") { const l = at(v, s); if (goal < 0) goal = l.col; if (!l.from) to(0); else { const u = at(v, l.from - 1); to(Math.min(u.from + goal, u.to)); } }
    else if (key === "down") { const l = at(v, n); if (goal < 0) goal = l.col; if (l.to >= v.length) to(v.length); else { const d = at(v, l.to + 1); to(Math.min(d.from + goal, d.to)); } }
    else if (key === "in" || key === "out") indent(box, key === "out"); else if (key === "undo" || key === "redo") document.execCommand(key);
    follow(box); box.dispatchEvent(new Event("cursor"));
  }
  function sign(box, c) { if (!box || box.disabled) return; if (document.activeElement !== box) box.focus({ preventScroll: true }); put(box, c); follow(box); }
  /* keep the cursor in view */
  function follow(box) {
    const c = getComputedStyle(box), h = parseFloat(c.lineHeight) || 24, l = at(box.value, box.selectionEnd), row = box.value.slice(0, l.from).split("\n").length - 1, y = row * h, pad = parseFloat(c.paddingTop);
    if (y < box.scrollTop) box.scrollTop = Math.max(0, y - pad); else if (y + h + pad * 2 > box.scrollTop + box.clientHeight) box.scrollTop = y + h + pad * 2 - box.clientHeight;
    const pen = follow.pen || (follow.pen = document.createElement("canvas").getContext("2d")); pen.font = c.font; const x = l.col * pen.measureText("0").width, w = box.clientWidth - pad * 2;
    if (x < box.scrollLeft) box.scrollLeft = Math.max(0, x - 40); else if (x > box.scrollLeft + w - 12) box.scrollLeft = x - w + 60;
  }
  let hold = 0;
  const stop = () => { clearTimeout(hold); hold = 0; };
  /* a phone closes its keyboard when you tap a button, unless the end of the tap is held back. It only opens one at the
     end of a tap too, so with no cursor in the box yet, the button waits until then */
  const KEYS = "[data-key], [data-sign]", use = b => (b.dataset.sign ? sign($(b.dataset.for), b.dataset.sign) : press($(b.dataset.for), b.dataset.key)); let first = null;
  document.addEventListener("touchend", e => {
    const b = e.target.closest && e.target.closest(KEYS); if (!b) return; if (e.cancelable) e.preventDefault(); stop();
    const was = first, t = e.changedTouches[0]; first = null; if (was === b && t && b.contains(document.elementFromPoint(t.clientX, t.clientY))) use(b);
  }, { passive: false });
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest(KEYS); if (!b || e.button) return; e.preventDefault(); first = null; if (e.pointerType === "touch" && document.activeElement !== $(b.dataset.for)) { first = b; return; } const go = () => use(b); go();
    if (/^(left|right|up|down|undo|redo)$/.test(b.dataset.key)) { stop(); const again = () => { if (!b.isConnected) return stop(); go(); hold = setTimeout(again, 55); }; hold = setTimeout(again, 380); }
  });
  ["pointerup", "pointercancel", "blur"].forEach(n => addEventListener(n, stop));
  document.addEventListener("click", e => { const b = e.target.closest(KEYS); if (b && e.detail === 0) use(b); });      /* from the keyboard */
  /* the box's own arrow keys and clicks start a new column to aim for */
  document.addEventListener("keydown", e => { if (/^(code|sql)$/.test(e.target.id || "")) goal = -1; });
  /* the number box you're typing in, so that a page drawn again can put you back in it. Pressing a button takes the cursor out first, so the last one counts for a moment */
  let last = null;
  const typing = () => { const a = document.activeElement; return a && a.matches("main input[id]:not([type=range], [type=radio], [type=checkbox])") ? { id: a.id, v: a.value, s: a.selectionStart, n: a.selectionEnd, t: performance.now() } : null; };
  document.addEventListener("pointerdown", () => { last = typing(); }, true); document.addEventListener("keydown", () => { last = null; }, true);
  const held = () => typing() || (last && performance.now() - last.t < 1500 ? last : null);
  function again(h) { const b = h && $(h.id); if (!b || b.disabled || b.tagName !== "INPUT") return false; b.focus({ preventScroll: true }); const same = b.value === h.v, end = b.value.length; try { b.setSelectionRange(same ? h.s : end, same ? h.n : end); } catch (e) { /* not a text box */ } return true; }
  /* the signs show under the box you're in. They stay when you leave it for a button, so that nothing moves under your finger */
  document.addEventListener("focusin", e => { const b = e.target.closest(".numbox"); if (b && e.target.tagName === "INPUT") { document.querySelectorAll(".numbox.on").forEach(x => { if (x !== b) x.classList.remove("on"); }); b.classList.add("on"); } });
  /* how much of the page the phone's keyboard covers, so the buttons at the bottom can sit on top of it */
  const view = window.visualViewport, root = document.documentElement;
  function lift() { const up = view && view.scale < 1.05 && typing() ? Math.round(root.clientHeight - view.height - view.offsetTop) : 0; root.style.setProperty("--kb", (up > 120 ? up : 0) + "px"); }
  if (view) { ["resize", "scroll"].forEach(n => view.addEventListener(n, lift)); ["focusin", "focusout"].forEach(n => document.addEventListener(n, () => setTimeout(lift, 60))); }
  return { html, digits, press, held, again, row: box => box.value.slice(0, box.selectionEnd).split("\n").length };
})();
