/* Checks saved progress that comes from outside: text somebody pasted, or what another device sent.
   It's made by this same app, but anyone can write a piece of text and ask you to paste it. So before any of it is kept:
     questions            may only have plain writing tags in them, such as <b> and <code>, and nothing that runs or that can be pressed
     words people wrote   stay exactly as they are. Every page writes them out as plain text
     everything else      (names of tests, numbers, dates) loses the signs that could break out of a page's own code
   A question or an answer from this app comes through unchanged: tests/…/guard.mjs checks that, and hostile.mjs tries to get code in. */
window.Guard = (function () {
  "use strict";
  const KEY = /^[^<>"'`\\]{1,120}$/, NOT = ["__proto__", "constructor", "prototype"];
  const TAGS = /^(html|head|body|p|b|i|em|strong|small|span|code|pre|kbd|sub|sup|br|ul|ol|li|div|h3|h4|table|thead|tbody|tr|th|td|u|s|mark)$/, ACTS = /^(on|data-|style|id$|name|href|src|xlink|form|action|contenteditable|tabindex|autofocus|popover|is$)/;
  /* words typed by a person, or written by Claude about them */
  const WORDS = new Set("text draft name story parts reply note notes opening worked do line why change fixed gaps firm role reason better look sql f codes solved q by said title".split(" ")), ALL = new Set(["codes", "solved", "look"]), ASK = new Set(["qs", "pool", "exs", "tabs"]);
  const dull = s => (/[<>"`]|^\s*(java|vb)script:/i.test(s) ? s.replace(/^\s*(java|vb)script:/i, "").replace(/</g, "‹").replace(/>/g, "›").replace(/"/g, "”").replace(/`/g, "’") : s);
  function html(s) {
    if (!s.includes("<")) return s; let bad = /<[!?]/.test(s); if (!bad) { const d = new DOMParser().parseFromString(s, "text/html"); bad = [...d.querySelectorAll("*")].some(e => !TAGS.test(e.localName) || [...e.attributes].some(a => ACTS.test(a.name))); } return bad ? s.replace(/</g, "&lt;") : s;
  }
  function walk(x, name, ask) {
    if (typeof x === "string") return ask ? html(x) : WORDS.has(name) ? x : dull(x); if (Array.isArray(x)) return x.map(y => walk(y, name, ask || ASK.has(name))); if (!x || typeof x !== "object") return x;
    const o = {}, inside = ask || ASK.has(name) || name === "q"; for (const k of Object.keys(x)) if (KEY.test(k) && !NOT.includes(k)) o[k] = walk(x[k], ALL.has(name) ? name : k, inside); return o;
  }
  return { progress: docs => walk(docs, "", false), html, dull };
})();
