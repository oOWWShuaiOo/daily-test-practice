/* Telling the person who makes this app what's broken, what's confusing and what would be better. Nobody needs an account for it.
   It goes into the online database as one line that can be added but not read, changed or taken out by anyone using the app (firebase/rules.json).
   It's read in the Firebase console, under "feedback". Each line says the day, the kind, the words, the page it's about and the browser. Nothing else is sent.
   At most five a day from one browser. What you've typed stays in the box until it has been sent.
   A page inside Claude can't connect to other sites, so there it opens on the website. */
window.Feedback = (function () {
  "use strict";
  const { $, esc, icon } = UI, KEY = "daily-practice:say", MOST = 1500, A_DAY = 5, D = { show: () => {} }, LIST = "https://github.com/oOWWShuaiOo/daily-test-practice/issues/new";
  const KINDS = [["bug", "Something's broken"], ["question", "A question looks wrong"], ["idea", "An idea"], ["other", "Something else"]];
  let S = { text: "", day: "", n: 0 }, kind = "", about = "", from = "", state = "", asked = "";
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* nothing typed yet */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* a private window */ } }, day = () => new Date().toISOString().slice(0, 10), open = () => $("say").open, draw = () => { if (open()) $("say").innerHTML = Form(1); else if (location.hash === "#feedback") D.show(); };
  /* the browser and the kind of device, in the browser's own words, and how wide the window is */
  const where = () => `${navigator.userAgent}, ${innerWidth} wide${matchMedia("(display-mode: standalone)").matches ? ", from the Home Screen" : ""}`.slice(0, 300);

  function Form(box) {
    const H = box ? "h2" : "h1", head = (h, p) => `<${H} id="sayh">${h}</${H}>${p ? `<p class="${box ? "" : "lead"}">${p}</p>` : ""}`, close = box ? `<button class="quiet" data-act="saydone">Close</button>` : "";
    if (state === "sent") return `${head("Thank you. It's sent", "Every one of these gets read, and they decide what's fixed next.")}<p class="row">${box ? `<button class="go" data-act="saydone">Close</button>` : `<a class="btn go" href="#home">Home</a>`}<button class="quiet" data-act="saymore">Send another</button></p>`;
    const bad = { shut: "It can't be sent from here right now. Your words are still in the box.", off: "There's no internet, so it hasn't been sent. Your words stay in the box until you're back online.", bad: "That didn't go through. Check your internet and try again.", many: "That's five today, which is the most this can take. Send the rest tomorrow, or copy it.", none: "Write a few words first." }[state] || "", other = state === "shut" || state === "many";
    return `${head("Send feedback", about ? "" : "What's broken, confusing or missing? It goes straight to the person who makes this app.")}
      ${about ? "" : `<p class="chips small" role="group" aria-label="What it's about">${KINDS.map(([v, t]) => `<button class="chip ${kind === v ? "on" : ""}" data-act="saykind" data-v="${v}" aria-pressed="${kind === v}">${t}</button>`).join("")}</p>`}
      ${about ? `<blockquote class="sayabout">${esc(about)}</blockquote>` : ""}
      <label for="saytext">${{ bug: "What were you doing, and what happened?", question: "What's wrong with it?", idea: "What would make it better?" }[kind] || "What would you like to say?"}</label><textarea id="saytext" rows="4" maxlength="${MOST}">${esc(S.text)}</textarea>
      ${bad ? `<p class="saybad" role="alert">${bad}</p>` : ""}
      <p class="row"><button class="go" data-act="saygo" ${state === "busy" ? "disabled" : ""}>${state === "busy" ? "Sending…" : "Send it"}</button>${other ? `<button data-act="saycopy">${asked || "Copy it"}</button><a class="btn quiet" href="${LIST}" target="_blank" rel="noopener">Post it on GitHub</a>` : ""}${close}</p>
      <p class="tell">It's sent with the page you were on and the browser you use. Your name, answers and scores aren't sent, so nobody can write back.</p>`;
  }
  function Page() {
    const C = Pages.crumbs([["Send feedback"]]); if (!Sync.can || window.claude) return `${C}<section class="card result withpeb"><div><h1>Send feedback</h1><p class="lead">It's sent from the website, because this version can't connect to other sites.</p><p class="row"><a class="btn go" href="${esc(Duel.site())}#feedback" target="_blank" rel="noopener">Open it on the website</a></p></div>${Pebble.draw("happy")}</section>`;
    return `${C}<section class="card result withpeb saycard ${state === "sent" ? "sent" : ""}"><div class="saypage">${Form()}</div>${Pebble.draw(state === "sent" ? "happy" : "open", state === "sent" ? { up: 1, cls: "hop" } : {})}</section>`;
  }
  async function send() {
    const t = S.text.trim(); if (state === "busy") return; if (t.length < 3) { state = "none"; draw(); return $("saytext").focus(); } if (navigator.onLine === false) { state = "off"; return draw(); } if (S.day !== day()) { S.day = day(); S.n = 0; } if (S.n >= A_DAY) { state = "many"; return draw(); } state = "busy"; draw();
    const v = Object.assign({ text: t.slice(0, MOST), kind: kind || "other", page: (from || "home").slice(0, 80), browser: where(), at: { ".sv": "timestamp" } }, about ? { about: about.slice(0, 900) } : {});
    /* if this browser's count was lost, the place may be taken already: then the next one is tried */
    for (;;) try { await Sync.put(`feedback/${S.day}-${S.n}-${await Sync.who()}`, v); S.n++; S.text = ""; state = "sent"; break; } catch (e) { if ((e.code === 401 || e.code === 403) && S.n < A_DAY - 1) { S.n++; continue; } if (e.code === 401 || e.code === 403) S.n = 0; state = e.code === 401 || e.code === 403 ? "shut" : navigator.onLine === false ? "off" : "bad"; break; }
    keep(); draw();
  }
  async function copy() { const t = `${S.text}\n\n${about ? about + "\n" : ""}Page: ${from || "home"}\nBrowser: ${where()}`; try { await navigator.clipboard.writeText(t); asked = "Copied"; } catch (e) { asked = "Select the text above and copy it"; } draw(); }
  /* from a question, or from a page that broke: the same box on top of what you were doing */
  function tell(k, what) { kind = k; about = String(what || "").slice(0, 900); from = (location.hash || "#home").slice(1); state = ""; asked = ""; const d = $("say"); d.innerHTML = Form(1); if (!d.open) d.showModal(); $("saytext").focus(); }
  const input = t => { if (t.id !== "saytext") return false; S.text = t.value; keep(); return true; };
  /* the page you came from, when it's opened from the bottom of a page */
  const came = was => { if (was !== "feedback") { from = was; about = ""; state = state === "busy" ? state : ""; asked = ""; } };
  return Object.assign(D, { Page, tell, input, came, act: { saykind(v) { kind = kind === v ? "" : v; draw(); }, saygo: send, saycopy: copy, saymore() { state = ""; kind = ""; about = ""; draw(); }, saydone() { $("say").close(); }, saywrong: v => tell("question", v) } });
})();
