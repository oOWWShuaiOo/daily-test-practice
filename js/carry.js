/* Moving your progress between two copies of the app, such as the one inside Claude and the one saved on your phone.
   One copy turns everything it has saved into a piece of text (pack). The other one reads it (take) and keeps what both of them have.
   Each copy has its own tag, and remembers when it last took something in from each of the others. That shows what changed since:
     only one of them changed it   that one counts
     both of them changed it       they're put together: every attempt from both, and the higher number where they disagree
   Videos aren't in it. They stay where they were recorded. */
window.Carry = (function () {
  "use strict";
  const ATT = 40, VID = 60, RQ = 80, OK = /^(day-\d{4}-\d\d-\d\d|(att|rq|vi)-\d{1,3}|attempts|stats|code|talk|prefs|review|video|seen|prep|climb|stories|learn|duels|mat|board)$/;
  const obj = x => !!x && typeof x === "object" && !Array.isArray(x), size = x => JSON.stringify(x || "").length, when = x => (obj(x) ? x.up || x.at || 0 : 0);
  /* this copy's tag, and when it last heard from each of the others. Inside Claude it's saved with your account, so your phone and laptop count as one copy there */
  function me() { const d = Store.get("carry"); d.seen = d.seen || {}; if (!/^[0-9a-f]{8}$/.test(d.id || "")) { d.id = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, "0"); Store.set("carry", d); } return d; }

  /* ---------- to text and back ---------- */
  const through = async (bytes, how) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(how)).arrayBuffer());
  const to64 = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, from64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  async function raw() {
    const m = me(), docs = {}, at = Date.now(); Object.entries(Store.all()).forEach(([id, d]) => { if (OK.test(id)) docs[id] = d; });
    const bytes = new TextEncoder().encode(JSON.stringify({ at, id: m.id, seen: m.seen, docs })), zip = window.CompressionStream ? 1 : 0; return { at, id: m.id, zip, b: zip ? await through(bytes, new CompressionStream("gzip")) : bytes };
  }
  async function open(b, zip) { const x = JSON.parse(new TextDecoder().decode(zip ? await through(b, new DecompressionStream("gzip")) : b)); if (!obj(x) || !obj(x.docs) || !(x.at > 0)) throw new Error("what"); x.docs = Guard.progress(x.docs); return x; }
  async function pack() { const r = await raw(); return `PEBBLE${r.zip}:${to64(r.b)}:END`; }
  async function unpack(text) {
    const m = /PEBBLE([01]):([A-Za-z0-9+/=\s]+):END/.exec(text); if (!m) throw new Error(/PEBBLE[01]:/.test(text) ? "cut" : "what"); return open(from64(m[2].replace(/\s+/g, "")), m[1] === "1");
  }

  /* ---------- putting two versions of one document together ---------- */
  /* a is the fuller one. Anything with its own time, such as a block of a day or a story, comes whole from whichever is newer */
  function blend(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
      if (![...a, ...b].every(obj)) return a.length >= b.length ? a : b; const name = x => (x.id !== undefined ? "i" + x.id : x.at ? "t" + x.at : JSON.stringify(x)), m = new Map(a.map(x => [name(x), x]));
      b.forEach(x => { const k = name(x); m.set(k, m.has(k) ? blend(m.get(k), x) : x); }); return [...m.values()];
    }
    if (obj(a) && obj(b)) {
      if (when(a) && when(b)) return when(b) > when(a) ? Object.assign({}, a, b) : Object.assign({}, b, a);
      const o = {}; new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { o[k] = !(k in b) ? a[k] : !(k in a) ? b[k] : blend(a[k], b[k]); }); return o;
    }
    return typeof a === "number" && typeof b === "number" ? Math.max(a, b) : a === undefined || a === null || a === "" ? b : a;
  }
  /* two numbered lists, attempts or video interviews. a keeps its numbers. Anything only b has is added, with a new number if a already used it.
     The full answers live in their own documents (att-7 holds number 7, 47, 87 …), so they move along */
  function join(a, b, A, B, pre, slots) {
    const name = x => [x.at, x.test || x.firm, x.in ? 1 : 0].join("|"), have = new Map((a.list || []).map(x => [name(x), x])), used = new Set((a.list || []).map(x => x.id)), to = {}, more = [], out = {}; let n = Math.max(a.n || 0, b.n || 0);
    const slot = id => `${pre}-${id % slots}`, mine = x => (!x.slot || x.slot.startsWith(pre + "-")), put = (id, d) => { const s = slot(id), o = out[s]; if (!o || o.at < d.at || (o.id === id && o.ts < d.ts)) out[s] = Object.assign({}, d, { id }); };
    (b.list || []).filter(x => !x.in).forEach(x => { const o = have.get(name(x)); if (o) { to[x.id] = o.id; return; } const id = used.has(x.id) ? ++n : x.id; used.add(id); to[x.id] = id; more.push(Object.assign({}, x, { id }, x.slot && mine(x) ? { slot: slot(id) } : {})); });
    (b.list || []).filter(x => x.in && to[x.in] && !have.has(name(x))).forEach(x => { const id = to[x.in]; more.push(Object.assign({}, x, { id: Math.round((id + x.id - x.in) * 100) / 100, in: id, slot: slot(id) })); });
    const full = (docs, x) => { const d = docs[slot(x.id)]; return d && d.id === x.id ? d : null; };
    (a.list || []).forEach(x => { const d = !x.in && mine(x) && full(A, x); if (d) put(x.id, d); }); (b.list || []).forEach(x => { const d = !x.in && mine(x) && full(B, x); if (d) put(to[x.id], d); });
    const rest = blend(Object.assign({}, a, { list: 0 }), Object.assign({}, b, { list: 0 }));
    return { doc: Object.assign(rest, { n, list: (a.list || []).concat(more).sort((x, y) => x.at - y.at || (x.in ? 0 : 1) - (y.in ? 0 : 1)).slice(pre === "att" ? -500 : -VID) }), to, out };
  }
  /* the review list: 80 places at most, one document for each question */
  function lists(a, b, A, B) {
    const items = Object.assign({}, a.items), out = {}, used = new Set(Object.values(items).map(x => x.slot)); Object.entries(items).forEach(([id, x]) => { const d = A["rq-" + x.slot]; if (d && d.id === id) out["rq-" + x.slot] = d; });
    Object.entries(b.items || {}).forEach(([id, x]) => { const d = B["rq-" + x.slot]; if (items[id] || !d || d.id !== id) return; let s = 0; while (used.has(s)) s++; if (s >= RQ) return; used.add(s); items[id] = Object.assign({}, x, { slot: s }); out["rq-" + s] = d; });
    return { doc: Object.assign({}, b, a, { items, done: Math.max(a.done || 0, b.done || 0) || undefined }), out };
  }

  /* the same things in another order count as the same */
  const flat = x => (Array.isArray(x) ? (x.every(obj) ? x.map(y => JSON.stringify(flat(y))).sort() : x.map(flat)) : obj(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, flat(x[k])])) : x);

  /* ---------- the whole lot. me: what's here, you: what came in, theirs: up to when they had seen mine, mine: up to when I had seen theirs ---------- */
  function merge(me, you, theirs, mine) {
    const out = {}, now = Date.now(), put = (id, d) => { out[id] = Object.assign({}, d, { ts: now }); }, ts = d => d.ts || 0, even = x => JSON.stringify(flat(Object.assign({}, x, { ts: 0 }))), same = (a, b) => even(a) === even(b);
    /* which of the two comes first: the longer one, then the newer one. Both copies get the same answer, so two that are online together end up the same */
    const first = (a, b, n) => (n(a) - n(b) || ts(a) - ts(b) || (even(a) < even(b) ? -1 : 1)) >= 0, long = x => (x.list || []).length;
    const side = id => (!you[id] ? "me" : !me[id] ? "you" : ts(you[id]) <= mine || same(me[id], you[id]) ? "me" : ts(me[id]) <= theirs ? "you" : "both");
    /* videos belong to the device that made them, so the numbers here stay as they are, and the ones coming in change */
    let map = null; if (side("video") === "both") { const v = join(me.video, you.video, me, you, "vi", VID); map = v.to; put("video", v.doc); Object.entries(v.out).forEach(([id, d]) => put(id, d)); }
    const yours = d => (map && d && d.list ? Object.assign({}, d, { list: d.list.map(x => (x.video && map[x.video] ? Object.assign({}, x, { video: map[x.video], slot: "vi-" + map[x.video] % VID }) : x)) }) : d);
    if (side("attempts") === "both") { const a = me.attempts, b = yours(you.attempts), swap = !first(a, b, long), j = swap ? join(b, a, you, me, "att", ATT) : join(a, b, me, you, "att", ATT); put("attempts", j.doc); Object.entries(j.out).forEach(([id, d]) => put(id, d)); }
    if (side("review") === "both") { const a = me.review, b = you.review, swap = !first(a, b, size), l = swap ? lists(b, a, you, me) : lists(a, b, me, you); put("review", l.doc); Object.entries(l.out).forEach(([id, d]) => put(id, d)); }
    const index = { att: "attempts", vi: "video", rq: "review" }, joined = Object.assign({}, out);      /* those brought their own documents along */
    Object.keys(you).forEach(id => {
      if (!OK.test(id) || !obj(you[id]) || out[id]) return; const k = index[id.split("-")[0]]; if (k && joined[k]) return; const s = side(id); if (s === "me") return;
      if (s === "you" || k) { if (s === "you" || ts(you[id]) > ts(me[id])) put(id, you[id]); return; }
      const a = Object.assign({}, me[id], { ts: 0 }), b = Object.assign({}, you[id], { ts: 0 }); put(id, first(me[id], you[id], size) ? blend(a, b) : blend(b, a));
    });
    if (map && out.attempts && !joined.attempts) put("attempts", yours(you.attempts)); Object.keys(out).forEach(id => { if (me[id] && same(out[id], me[id])) delete out[id]; }); return out;
  }
  const take = async text => add(await unpack(text));
  async function add(x) {
    const m = me(), was = Tower.count(); if (x.id === m.id) return { was, now: was, n: 0, self: 1 };
    const out = merge(Store.all(), x.docs, +(x.seen || {})[m.id] || 0, m.seen[x.id] || 0); m.seen[x.id] = Math.max(m.seen[x.id] || 0, x.at);
    /* what that copy had already taken in from others is in here now too */
    Object.entries(obj(x.seen) ? x.seen : {}).forEach(([k, t]) => { if (/^[0-9a-f]{8}$/.test(k) && k !== m.id && +t > 0) m.seen[k] = Math.max(m.seen[k] || 0, +t); }); out.carry = m; m.ts = Date.now();
    await Store.put(out); return { was, now: Tower.count(), n: Object.keys(out).length - 1 };
  }
  /* when anything that travels last changed */
  const newest = () => Object.entries(Store.all()).reduce((t, [id, d]) => (OK.test(id) ? Math.max(t, d.ts || 0) : t), 0);
  return { pack, take, merge, raw, open, add, newest, me, to64, from64 };
})();
