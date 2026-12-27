/* The moving pictures for a rock clash (the rules are in clash.js).
   scene() is the strip above the questions: two mountains, a rock on each, rolling down towards one another. The faster a rock goes, the quicker the
   hill rushes past it, the bigger it gets and the harder it burns.
   smash() is the ending: they meet at the bottom, push, and the stronger one breaks the other.
   Everything is drawn on a canvas. With less movement switched on, on the device or in the app, both are still pictures. */
window.Roll = (function () {
  "use strict";
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t), calm = () => UI.still() || !!Store.get("prefs").still;
  const AWAY = 20;   // km/h, for a rock whose owner has left
  const FONT = `Nunito, "Avenir Next", system-ui, sans-serif`, pen = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  /* a colour part of the way along a list of them */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hue = (l, t) => { const x = lim(t, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)), a = rgb(l[i]), b = rgb(l[i + 1]); return `rgb(${a.map((v, j) => Math.round(mix(v, b[j], x - i))).join(",")})`; };
  const SKY = ["#7cc3ee", "#ffc46b", "#5a1a3c"], LOW = ["#e4f5ff", "#fff0c9", "#ff7a3d"], FAR = ["#a5c3dc", "#cf9f78", "#4a1c34"], TOP = ["#ffffff", "#9bd676", "#e8965a"], EARTH = ["#c4d9ea", "#5f9f4c", "#8c3f2a"], HAZE = ["255,255,255", "255,240,205", "255,150,80"];

  /* ---------- Pebble as a picture to draw with. k is how it's dressed (wear.js). Its middle is at MX, MY in a square BOX across, and the stone is RAD from
     middle to edge. o: bare (no hat), hat (only the hat), crown ---------- */
  const BOX = 340, MX = 170, MY = 237, RAD = 82, kept = new Map();
  function sprite(k, mood, px, o) {
    o = o || {}; const id = [k, mood, px, Object.keys(o)].join(); if (kept.has(id)) return kept.get(id); if (kept.size > 70) kept.clear();
    const w = Wear.read(k), look = o.bare || o.crown ? Object.assign({}, w.look, { hat: "" }) : w.look, W = Wear.layers({ hat: w.look.hat, coat: "", more: [] });
    const body = o.hat ? W.under + W.over : Pebble.draw(mood, { rock: w.rock, look, free: 1, prop: o.crown ? "crown" : "" }).replace(/^<svg[^>]*>|<\/svg>$/g, "").replace(/<ellipse[^>]*class="sh"\/>/, "");
    const s = { c: pen(px, px), hot: pen(px, px), hat: !!w.look.hat, ok: false }, im = new Image(); kept.set(id, s);
    im.onload = () => {
      s.c.getContext("2d").drawImage(im, 0, 0, px, px); const h = s.hot.getContext("2d"), z = px / BOX, g = h.createRadialGradient(MX * z, MY * z, RAD * .25 * z, MX * z, MY * z, RAD * 1.1 * z);
      h.drawImage(s.c, 0, 0); h.globalCompositeOperation = "source-atop"; g.addColorStop(0, "rgba(255,196,84,.3)"); g.addColorStop(.6, "rgba(255,112,30,.72)"); g.addColorStop(1, "rgba(214,34,8,.92)"); h.fillStyle = g; h.fillRect(0, 0, px, px); s.ok = true;
    };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-60 -100 ${BOX} ${BOX}">${body}</svg>`); return s;
  }
  /* a rock with its middle at x, y */
  function rock(c, s, x, y, r, ang, heat, o) {
    o = o || {}; const z = r / RAD; c.save(); c.translate(x, y); if (o.flip) c.scale(-1, 1); c.rotate(o.flip ? -ang : ang); if (o.wide) c.scale(o.wide, 2 - o.wide); if (o.a !== undefined) c.globalAlpha = o.a;
    if (!s.ok) { c.fillStyle = "#aab6c3"; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); } else { c.drawImage(o.pic || s.c, -MX * z, -MY * z, BOX * z, BOX * z); if (heat > .02 && !o.pic) { c.globalAlpha *= lim(heat * 1.05, 0, .82); c.drawImage(s.hot, -MX * z, -MY * z, BOX * z, BOX * z); } } c.restore();
  }
  function glow(c, x, y, r, heat) { if (heat < .04) return; const g = c.createRadialGradient(x, y, r * .5, x, y, r * 2.5); g.addColorStop(0, `rgba(255,170,60,${.75 * heat})`); g.addColorStop(.45, `rgba(255,96,24,${.36 * heat})`); g.addColorStop(1, "rgba(255,80,20,0)"); c.fillStyle = g; c.fillRect(x - r * 2.5, y - r * 2.5, r * 5, r * 5); }

  /* ---------- bits that fly: fire, dust, sparks and chips ---------- */
  const FIRE = ["#fff4bd", "#ffd24a", "#ff9a26", "#f0531f", "#8f2c22"];
  function bits() {
    let l = [];
    return {
      get n() { return l.length; }, clear() { l = []; }, add(k, x, y, vx, vy, r, life, o) { if (l.length < 520) l.push(Object.assign({ k, x, y, vx, vy, r, life, t: 0, g: 0, a: rnd(0, TAU), w: rnd(-8, 8) }, o)); },
      step(dt, floor) { l = l.filter(p => { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (floor && p.g && p.vy > 0) { const y = floor(p.x); if (p.y > y) { p.y = y; p.vy *= -.35; p.vx *= .6; p.w *= .5; } } return p.t < p.life; }); },
      draw(c, k) {
        for (const p of l) {
          if (k && p.k !== k) continue; const q = p.t / p.life;
          if (p.k === "fire") { c.globalAlpha = q > .7 ? (1 - q) / .3 : 1; c.fillStyle = FIRE[Math.min(4, Math.floor(q * 5))]; c.beginPath(); c.arc(p.x, p.y, Math.max(.5, p.r * (1 - q * .75)), 0, TAU); c.fill(); }
          else if (p.k === "dust") { c.globalAlpha = (1 - q) * .75; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r * (.6 + q * 1.3), 0, TAU); c.fill(); }
          else if (p.k === "spark") { c.globalAlpha = 1 - q * q; c.strokeStyle = q < .4 ? "#fff6cf" : "#ffb63c"; c.lineWidth = p.r; c.lineCap = "round"; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); }
          else { c.globalAlpha = q > .8 ? (1 - q) / .2 : 1; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.r, p.r * .5); c.lineTo(-p.r * .3, -p.r * .8); c.lineTo(p.r, -p.r * .2); c.lineTo(p.r * .5, p.r * .8); c.fill(); c.restore(); }
        } c.globalAlpha = 1;
      }
    };
  }

  /* ---------- things growing on the hill ---------- */
  function pine(c, h, leaf, snow) { c.fillStyle = "#6b4a33"; c.fillRect(-h * .04, -h * .2, h * .08, h * .22); [[.12, .3, .5], [.36, .24, .4], [.6, .17, .4]].forEach(([y, w, t], i) => { c.fillStyle = leaf; c.beginPath(); c.moveTo(-h * w, -h * y); c.lineTo(0, -h * (y + t)); c.lineTo(h * w, -h * y); c.fill(); if (snow) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-h * w * .5, -h * (y + t * .5)); c.lineTo(0, -h * (y + t)); c.lineTo(h * w * .5, -h * (y + t * .5)); c.lineTo(h * w * .16, -h * (y + t * .38)); c.lineTo(-h * w * .14, -h * (y + t * .52)); c.fill(); } }); }
  function lump(c, h, a, b) { c.fillStyle = a; c.beginPath(); c.moveTo(-h * .5, 2); c.lineTo(-h * .4, -h * .3); c.lineTo(-h * .08, -h * .52); c.lineTo(h * .3, -h * .38); c.lineTo(h * .5, 2); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(-h * .4, -h * .3); c.lineTo(-h * .08, -h * .52); c.lineTo(h * .3, -h * .38); c.lineTo(0, -h * .28); c.fill(); }
  function snag(c, h) { c.strokeStyle = "#4b2620"; c.lineCap = "round"; c.lineWidth = Math.max(2, h * .07); c.beginPath(); c.moveTo(0, 2); c.lineTo(h * .03, -h * .82); c.moveTo(h * .01, -h * .4); c.lineTo(-h * .24, -h * .68); c.moveTo(h * .02, -h * .52); c.lineTo(h * .24, -h * .78); c.stroke(); }
  function spire(c, h) { c.fillStyle = "#a9512f"; c.beginPath(); c.moveTo(-h * .26, 3); c.lineTo(-h * .16, -h * .7); c.lineTo(h * .02, -h); c.lineTo(h * .16, -h * .66); c.lineTo(h * .24, 3); c.fill(); c.fillStyle = "#d9743f"; c.beginPath(); c.moveTo(-h * .16, -h * .7); c.lineTo(h * .02, -h); c.lineTo(0, 3); c.lineTo(-h * .2, 3); c.fill(); }
  const grow = (c, it) => { const h = it.h; it.k === "snowpine" ? pine(c, h, "#4f8a83", 1) : it.k === "pine" ? pine(c, h, "#3f7f45") : it.k === "drift" ? lump(c, h * .8, "#dbe9f4", "#fff") : it.k === "stone" ? lump(c, h * .6, "#8f9aa5", "#b9c4ce") : it.k === "bush" ? lump(c, h * .6, "#4c8a3f", "#79b85c") : it.k === "snag" ? snag(c, h) : it.k === "spire" ? spire(c, h) : lump(c, h * .6, "#7a3424", "#c56a42"); };
  const PLANTS = [["snowpine", "snowpine", "drift"], ["pine", "pine", "bush", "stone"], ["snag", "spire", "ember", "spire"]], plant = (p, front) => { const l = PLANTS[p < .3 ? 0 : p < .66 ? 1 : 2]; return front ? l[l.length - 1] : l[Math.floor(Math.random() * l.length)]; };

  /* ---------- the strip above the questions. state() says how things stand: { left, total } in seconds, me and foe as { n name, k look, kmh, heat 0 to 1, off } ---------- */
  function scene(state) {
    const el = document.createElement("div"); el.className = "roll";
    el.innerHTML = `<canvas aria-hidden="true"></canvas><i class="rbal" aria-hidden="true"><b></b></i><div class="rhud"><p class="rside me"><b></b><span><i></i> km/h</span></p><p class="rclock" role="timer"></p><p class="rside foe"><b></b><span><i></i> km/h</span></p></div><p class="rbig" aria-hidden="true"></p>`;
    const cv = el.querySelector("canvas"), c = cv.getContext("2d"), put = (s, t) => { const e = el.querySelector(s); if (e.textContent !== t) { e.textContent = t; return e; } return null; };
    const side = flip => ({ flip, kmh: 0, ang: 0, off: 0, hop: 0, up: 0, surge: 0, items: [], front: [], next: 0, nextF: 60, says: [], fly: bits(), was: null, t: 0 }), A = side(false), B = side(true);
    let W = 0, H = 0, raf = 0, last = 0, shake = 0, px = 256, clock = 0, drawn = "";

    function size() { const w = el.clientWidth, h = el.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (w === W && h === H && cv.width === Math.round(w * d)) return; W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.setTransform(d, 0, 0, d, 0, 0); px = H * d > 300 ? 512 : 384; drawn = ""; }
    const face = (S, x) => sprite(x.k, S.oops > 0 ? "oops" : x.heat > .3 ? "fierce" : "happy", px);

    /* one mountain, drawn as if it were on the left. The other one is the same thing in a mirror. It gives back what's left to draw once the mist is there */
    function half(S, x, p, dt, begun) {
      const hw = W / 2, y0 = H * .36, y1 = H * .95, L = Math.hypot(hw, y1 - y0), a = Math.atan2(y1 - y0, hw), R = Math.min(H * .15, hw * .17) * (1 + .42 * x.heat), y = u => y0 + (y1 - y0) * u, still = !dt;
      const go = begun ? S.kmh * 3.1 * (1 + S.surge * .9) : 0; S.off += go * dt; S.surge = Math.max(0, S.surge - dt * 1.3); S.oops = Math.max(0, (S.oops || 0) - dt);
      const u = mix(.24, .66, Math.pow(p, 1.25)) + .05 * ease(S.surge), at = u * L; S.ang = begun ? S.ang + go * dt / R : still ? 0 : Math.sin(clock * 3.2 + (S.flip ? 1 : 0)) * .13;
      S.up += -1500 * dt; S.hop += S.up * dt; if (S.hop < 0) { S.hop = 0; S.up = S.up < -160 ? -S.up * .4 : 0; }
      const turn = Math.max(0, -Math.cos(S.ang)) * (x.hat ? .3 : .08) * R, lift = R * .97 + S.hop + (begun ? turn : 0), X = hw * u + Math.sin(a) * lift, Y = y(u) - Math.cos(a) * lift;
      const turned = () => { c.save(); if (S.flip) { c.translate(W, 0); c.scale(-1, 1); } }; turned();
      /* the top of the mountain, until it has gone past */
      const top = at - S.off - R * .7, peak = top > 0, tx = Math.cos(a) * top, ty = y0 + Math.sin(a) * top;
      while (S.next < S.off + L * .4) { if (S.next > 30) S.items.push({ d: S.next, k: plant(p), h: H * rnd(.16, .34) }); S.next += rnd(46, 120); }
      while (S.nextF < (S.off + L * .4) * 1.3) { S.front.push({ d: S.nextF, k: plant(p, 1), h: H * rnd(.12, .2) }); S.nextF += rnd(190, 420); }
      const place = (it, k, low) => { const s = at + it.d - S.off * k, v = s / L; if (v > 1.04) return true; if (v < -.25) return false; c.save(); c.globalAlpha = lim((1 - v) * 6, 0, 1); c.translate(Math.cos(a) * s, y0 + Math.sin(a) * s + low); grow(c, it); c.restore(); return true; };
      S.items = S.items.filter(it => place(it, 1, 3));
      /* the ground, with a pale edge */
      const path = d => { c.beginPath(); c.moveTo(-20, H + 20); if (peak) { c.lineTo(-20, ty + tx * .8 + 20 + d); c.lineTo(tx, ty + d); } else c.lineTo(-20, y0 - 20 * Math.tan(a) + d); c.lineTo(hw + 1, y1 + d); c.lineTo(hw + 1, H + 20); c.fill(); };
      c.fillStyle = hue(TOP, p); path(0); c.fillStyle = hue(EARTH, p); path(H * .05);
      /* marks on the slope that rush past */
      c.strokeStyle = "rgba(255,255,255,.34)"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); for (let i = 0; i < 9; i++) { const gap = L * 1.3 / 9, s = L * 1.15 - ((S.off + i * gap) % (L * 1.3)), low = H * (.11 + (i % 3) * .09), len = 10 + go * .045; if (peak && s < top + 30) continue; c.moveTo(Math.cos(a) * s, y0 + Math.sin(a) * s + low); c.lineTo(Math.cos(a) * (s + len), y0 + Math.sin(a) * (s + len) + low); } c.stroke();
      c.restore(); return () => { turned();
      /* what it kicks up, and fire once it's hot */
      if (dt) {
        const back = -Math.cos(a), rise = -Math.sin(a), v = go * .55 + 30; let n = (begun ? 8 + S.kmh * .16 : 0) * dt + S.t; for (; n > 1; n--) S.fly.add("dust", X - Math.sin(a) * R * .8 + rnd(-6, 6), Y + Math.cos(a) * R * .9, back * v + rnd(-30, 30), rise * v - rnd(10, 70), rnd(3, 7) * (H / 220), rnd(.35, .8), { c: hue(TOP, p) }); S.t = n;
        const f = x.heat > .1 ? (30 + 150 * x.heat) * dt * (1 + S.surge * 1.6) : 0; for (let i = Math.floor(f + Math.random()); i > 0 && f; i--) { const q = rnd(-1, 1); S.fly.add("fire", X + back * R * .45 + Math.sin(a) * q * R * .8, Y + rise * R * .45 - Math.cos(a) * q * R * .8, back * v * rnd(.7, 1.25), rise * v * rnd(.7, 1.25) - rnd(15, 60), R * rnd(.26, .52) * (.7 + x.heat * .5), rnd(.22, .5) + x.heat * .16); }
        S.fly.step(dt);
      }
      /* speed lines */
      if (dt && S.kmh > 60 && begun) { c.strokeStyle = `rgba(255,255,255,${lim((S.kmh - 60) / 260, 0, .5)})`; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 7; i++) { const s = Math.random() * L * .9, k = rnd(R * 1.5, H * .6), len = rnd(20, 50) + S.kmh * .25, sx = Math.cos(a) * s + Math.sin(a) * k, sy = y0 + Math.sin(a) * s - Math.cos(a) * k; c.moveTo(sx, sy); c.lineTo(sx - Math.cos(a) * len, sy - Math.sin(a) * len); } c.stroke(); }
      S.fly.draw(c, "dust"); glow(c, X, Y, R, x.heat * (1 + S.surge * .4)); S.fly.draw(c, "fire");
      const s = face(S, x); if (dt && S.kmh > 90) [2, 1].forEach(i => rock(c, s, X - Math.cos(a) * R * .3 * i, Y - Math.sin(a) * R * .3 * i, R, S.ang - i * .25, x.heat, { a: .16, flip: S.flip }));
      rock(c, s, X, Y, R, S.ang, x.heat, { flip: S.flip, a: x.off ? .55 : 1 }); S.fly.draw(c, "spark");
      S.front = S.front.filter(it => place(it, 1.3, H * .16)); c.restore();
      S.x = S.flip ? W - X : X; S.y = Y; S.r = R;
      S.says = S.says.filter(m => (m.t += dt || .016) < 1.1); S.says.forEach(m => { c.globalAlpha = lim((1.1 - m.t) * 3, 0, 1); c.font = `900 ${Math.round(H * .13)}px ${FONT}`; c.textAlign = "center"; c.lineWidth = 6; c.lineJoin = "round"; c.strokeStyle = "rgba(20,24,34,.85)"; c.fillStyle = m.good ? "#ffe27a" : "#ffb3ab"; const ty = Math.max(H * .3, S.y - S.r * 1.15) - m.t * H * .12, tx = lim(S.x, 50, W - 50); c.strokeText(m.w, tx, ty); c.fillText(m.w, tx, ty); c.globalAlpha = 1; });
      };
    }
    /* a change in speed: up makes it surge and flare, down makes it hit a bump */
    function change(S, x) {
      const was = S.was; S.was = x.kmh; if (was === null || was === x.kmh) return; const up = x.kmh > was; S.says.push({ t: 0, good: up, w: `${up ? "+" : "−"}${Math.abs(x.kmh - was)}` }); if (calm()) return;
      if (up) { S.surge = 1; shake = Math.max(shake, 3); } else { S.up = 330; S.oops = 1.1; const X = S.flip ? W - S.x : S.x; for (let i = 0; i < 12; i++) S.fly.add("dust", X + rnd(-10, 10), S.y + S.r * .8, rnd(-120, 60), rnd(-130, -20), rnd(4, 9), rnd(.4, .8), { c: "#cfd8df" }); }
    }
    function far(p) {
      c.fillStyle = hue(FAR, p); [[.02, .5, .04, .3], [.98, .5, .08, .3], [.3, .34, .34, .2], [.68, .36, .3, .22]].forEach(([x, w, y, cap], i) => { const X = W * x, Y = H * (y - p * (i < 2 ? .5 : .28) + .1), b = W * w * (i < 2 ? .62 : .5); c.globalAlpha = i < 2 ? 1 : .55; c.beginPath(); c.moveTo(X - b, H); c.lineTo(X - b * .1, Y + H * .05); c.lineTo(X, Y); c.lineTo(X + b * .13, Y + H * .07); c.lineTo(X + b, H); c.fill(); if (p < .6) { c.save(); c.globalAlpha *= 1 - p / .6; c.fillStyle = "#fff"; c.beginPath(); c.moveTo(X - b * cap, Y + H * cap); c.lineTo(X - b * .1, Y + H * .05); c.lineTo(X, Y); c.lineTo(X + b * .13, Y + H * .07); c.lineTo(X + b * cap, Y + H * cap); c.lineTo(X + b * cap * .4, Y + H * cap * .72); c.lineTo(X, Y + H * cap * 1.05); c.lineTo(X - b * cap * .5, Y + H * cap * .78); c.fill(); c.restore(); } }); c.globalAlpha = 1;
    }
    function paint(s, dt) {
      const begun = s.left <= s.total, p = begun ? lim(1 - s.left / s.total, 0, 1) : 0, end = begun && s.left < 10.5;
      [[A, s.me], [B, s.foe]].forEach(([S, x]) => { const to = x.off ? AWAY : x.kmh; S.kmh = dt ? S.kmh + ((begun ? to : 0) - S.kmh) * (1 - Math.exp(-dt * 3.5)) : to; change(S, x); });
      c.save(); shake = Math.max(0, shake - dt * 14) || 0; const j = dt && begun ? shake + (end ? 2.2 : 0) + Math.max(s.me.heat, s.foe.heat) * 1.1 : 0; c.clearRect(0, 0, W, H); if (j) c.translate(rnd(-j, j), rnd(-j, j));
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hue(SKY, p)); g.addColorStop(1, hue(LOW, p)); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
      c.fillStyle = `rgba(255,255,255,${mix(.75, .28, p)})`; c.beginPath(); c.arc(W * .5, H * mix(.2, .62, p), H * mix(.1, .3, p), 0, TAU); c.fill(); far(p);
      /* snow near the top, sparks in the air near the bottom */
      if (dt && (p < .34 || p > .66)) { c.fillStyle = p < .5 ? "rgba(255,255,255,.9)" : "rgba(255,196,96,.85)"; for (let i = 0; i < 22; i++) { const v = p < .5 ? 40 + i * 3 : -30 - i * 3; const y = (((i * 71 + clock * v) % H) + H) % H; c.beginPath(); c.arc((i * 137.5 + Math.sin(clock + i) * 14) % W, y, 1.3 + i % 3 * .7, 0, TAU); c.fill(); } }
      const rocks = [half(A, s.me, p, dt, begun), half(B, s.foe, p, dt, begun)];
      /* the bottom, hidden in the mist until they're nearly there */
      const m = hue(["#ffffff", "#fff0cd", "#ff9650"], p).slice(4, -1), r = Math.min(W * .3, H * .95), f = c.createRadialGradient(W / 2, H * 1.02, 0, W / 2, H * 1.02, r); f.addColorStop(0, `rgba(${m},1)`); f.addColorStop(.4, `rgba(${m},.86)`); f.addColorStop(1, `rgba(${m},0)`); c.globalAlpha = 1 - .55 * Math.pow(p, 3); c.fillStyle = f; c.fillRect(W / 2 - r, H * 1.02 - r, r * 2, r); c.globalAlpha = 1; rocks.forEach(f => f()); c.restore();
      if (end) { const beat = calm() ? .22 : .16 + .26 * Math.pow(1 - (1 - (s.left % 1)), 2), v = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62); v.addColorStop(0, "rgba(220,20,20,0)"); v.addColorStop(1, `rgba(220,20,20,${beat * 1.25})`); c.fillStyle = v; c.fillRect(0, 0, W, H); }
    }
    function words(s) {
      const begun = s.left <= s.total, left = Math.max(0, Math.ceil(s.left)), end = begun && left <= 10; put(".me b", s.me.n); put(".foe b", s.foe.off ? `${s.foe.n} left` : s.foe.n); put(".me i", String(Math.round(A.kmh))); put(".foe i", String(Math.round(B.kmh)));
      put(".rclock", UI.clockText(Math.min(left, s.total))); el.classList.toggle("end", end); el.classList.toggle("wait", !begun); const big = put(".rbig", !begun ? String(Math.max(1, Math.ceil(s.left - s.total))) : s.left > s.total - .8 ? "Go!" : end && left ? String(left) : ""); if (big && big.textContent && big.animate && !calm()) big.animate([{ transform: "scale(1.7)", opacity: .2 }, { transform: "scale(1)", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.9,.3,1.2)" });
      const a = s.me.kmh, b = s.foe.off ? 0 : s.foe.kmh; el.querySelector(".rbal b").style.width = `${a / (a + b || 1) * 100}%`;
    }
    function loop(t) {
      raf = 0; if (!el.isConnected) { last = 0; return; } const s = state(); raf = requestAnimationFrame(loop); if (!s || document.hidden) { last = t; return; } size(); if (!W) return; const dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; clock += dt;
      if (calm()) { const now = JSON.stringify([Math.ceil(s.left), s.me, s.foe, W, A.says.length + B.says.length ? t : 0, sprite(s.me.k, "happy", px).ok]); if (now !== drawn) { drawn = now; paint(s, 0); words(s); } return; }
      paint(s, dt); words(s);
    }
    /* put it in the page. It's the same one after every question, so it never starts again */
    return { el, into(box) { if (el.parentNode !== box) box.appendChild(el); if (!raf) raf = requestAnimationFrame(loop); } };
  }

  /* ---------- breaking a rock ---------- */
  /* cracks that run from where it was hit to the far side. dir is 1 when the other rock is on its right */
  function cracks(dir) {
    const l = [], run = (x, y, a, n, w) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { a += rnd(-.55, .55); const d = rnd(16, 30); x += Math.cos(a) * d; y += Math.sin(a) * d; p.push([x, y]); if (w > 3 && i > 0 && Math.random() < .55) run(x, y, a + (Math.random() < .5 ? -1 : 1) * rnd(.6, 1.1), 3, 2.6); } l.push({ p, w }); };
    for (let i = -2; i <= 2; i++) run(dir * 80, rnd(-8, 8), (dir > 0 ? Math.PI : 0) + i * .34, 7, i % 2 ? 4 : 5.5); return l;
  }
  function crack(s, l, q, hot, pic) {
    const px = s.c.width, z = px / BOX, c = pic.getContext("2d"); if (pic.width !== px) pic.width = pic.height = px; else c.clearRect(0, 0, px, px); c.drawImage(s.c, 0, 0); if (!s.ok) return pic; c.save(); c.globalCompositeOperation = "source-atop"; c.translate(MX * z, MY * z); c.scale(z, z); c.beginPath(); c.arc(0, 0, RAD + 8, 0, TAU); c.clip(); c.lineCap = c.lineJoin = "round";
    [["#2a1512", 1], [`rgba(255,226,140,${hot})`, .5]].forEach(([col, k]) => { if (k < 1 && !hot) return; c.strokeStyle = col; l.forEach(x => { const n = q * x.p.length; c.lineWidth = x.w * k * (.6 + q * .7); c.beginPath(); x.p.forEach((a, i) => { if (!i) return c.moveTo(...a); if (i - 1 > n) return; const b = x.p[i - 1], t = Math.min(1, n - i + 1); c.lineTo(mix(b[0], a[0], t), mix(b[1], a[1], t)); }); c.stroke(); }); }); c.restore(); return pic;
  }
  /* the pieces: every spot belongs to the nearest of a few points, which gives chunks that fit together */
  function pieces() {
    const at = [[rnd(-8, 8), rnd(-8, 8)]]; [[6, 40], [11, 74]].forEach(([n, r]) => { const o = rnd(0, 1); for (let i = 0; i < n; i++) { const a = (i + o + rnd(-.2, .2)) / n * TAU, d = r * rnd(.88, 1.1); at.push([Math.cos(a) * d, Math.sin(a) * d]); } });
    return at.map((a, i) => { let p = [[-MX, -MY], [MX, -MY], [MX, BOX - MY], [-MX, BOX - MY]]; at.forEach((b, j) => { if (i === j || !p.length) return; const nx = b[0] - a[0], ny = b[1] - a[1], m = (a[0] + b[0]) / 2 * nx + (a[1] + b[1]) / 2 * ny, f = q => q[0] * nx + q[1] * ny - m, o = []; p.forEach((q, k) => { const r = p[(k + 1) % p.length], u = f(q), v = f(r); if (u <= 0) o.push(q); if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const t = u / (u - v); o.push([mix(q[0], r[0], t), mix(q[1], r[1], t)]); } }); p = o; }); return { a, p }; }).filter(x => x.p.length > 2);
  }

  /* ---------- the ending. o: me and foe as { n, k, kmh, heat }, final() gives the other side's last speed as { ok, kmh, heat, left } once it's in, told(result) is
     called when it's decided (1 I won, 0 a draw, -1 I lost), done() when it's closed ---------- */
  function smash(o) {
    const el = document.createElement("div"); el.className = "smash"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "The clash"); const n = UI.esc;
    el.innerHTML = `<canvas aria-hidden="true"></canvas><p class="skm me"><b>${n(o.me.n)}</b><span><i>0</i> km/h</span></p><p class="skm foe"><b>${n(o.foe.n)}</b><span><i>0</i> km/h</span></p><div class="swords" aria-live="polite"></div><button class="skip">Skip</button>`;
    document.body.appendChild(el); document.body.classList.add("smashing"); const cv = el.querySelector("canvas"), c = cv.getContext("2d"), q = s => el.querySelector(s), was = document.activeElement, still = calm(), fly = bits(), front = bits();
    let W = 0, H = 0, R = 60, cx = 0, gy = 0, raf = 0, last = 0, ph = 0, t = 0, all = 0, res = null, foe = Object.assign({}, o.foe), shake = 0, white = 0, zoom = 1, shut = 0, parts = null, broke = null, ended = 0, rings = [], stones = [], fine = 2, slow = 0;
    const me = o.me, cr = [cracks(1), cracks(-1)], pic = [pen(8, 8), pen(8, 8)], RUSH = 1.25, HIT = .13, CRACK = 1, HOLD = .22;
    const spr = (x, mood, more) => sprite(x.k, mood, 768, more); [me, foe].forEach(x => { ["fierce", "scared", "oops"].forEach(m => spr(x, m)); spr(x, "scared", { bare: 1 }); spr(x, "oops", { bare: 1 }); spr(x, "", { hat: 1 }); spr(x, "happy", { crown: 1 }); });
    function size() { const w = el.clientWidth, h = el.clientHeight, d = Math.min(fine, devicePixelRatio || 1); if (w === W && h === H) return; W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + "px"; cv.style.height = h + "px"; c.setTransform(d, 0, 0, d, 0, 0); R = Math.min(W * .17, H * .15); cx = W / 2; gy = H * .74; }
    const ground = x => { const d = Math.max(0, Math.abs(x - cx) - R * 2.4), k = W / 2 - R * 2.4; return gy - Math.min(H * .62, k > 40 ? (gy - H * .2) * Math.pow(d / k, 1.6) : d * 2.4); };
    const big = x => R * (1 + .22 * x.heat);

    function back() {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#3b1235"); g.addColorStop(.45, "#b83a35"); g.addColorStop(.8, "#ff9a4a"); c.fillStyle = g; c.fillRect(-60, -60, W + 120, H + 120);
      const s = c.createRadialGradient(cx, gy, 0, cx, gy, H * .6); s.addColorStop(0, "rgba(255,236,170,.95)"); s.addColorStop(.3, "rgba(255,200,110,.5)"); s.addColorStop(1, "rgba(255,170,80,0)"); c.fillStyle = s; c.fillRect(-60, -60, W + 120, H + 120);
      [[-1, .24, .5, "#6e2038"], [1, .2, .52, "#6e2038"], [-1, .06, .3, "#481630"], [1, .1, .28, "#481630"]].forEach(([k, y, r, col]) => { const X = cx + k * W * (.5 - (r - .28) * .7); c.fillStyle = col; c.beginPath(); c.moveTo(X - W * r, H); c.lineTo(X - W * .05, H * (y + .05)); c.lineTo(X, H * y); c.lineTo(X + W * .06, H * (y + .08)); c.lineTo(X + W * r, H); c.fill(); });
      c.fillStyle = "rgba(255,206,120,.8)"; for (let i = 0; i < 34; i++) { c.beginPath(); c.arc((i * 173.3 + Math.sin(all * .9 + i) * 24) % W, H - ((i * 97 + all * (26 + i % 5 * 13)) % H), 1.2 + i % 3, 0, TAU); c.fill(); }
      const floor = d => { c.beginPath(); c.moveTo(-60, H + 60); for (let x = -60; x <= W + 60; x += 14) c.lineTo(x, ground(x) + d); c.lineTo(W + 60, H + 60); c.fill(); }; c.fillStyle = "#f0a062"; floor(0); c.fillStyle = "#94432c"; floor(R * .16); c.fillStyle = "#6d2d24"; floor(R * .75);
    }
    const trail = (x, r, dir, heat, dt, X, Y) => { for (let i = Math.floor((40 + 190 * heat) * dt + Math.random()); i > 0; i--) if (heat > .08) fly.add("fire", X - dir * r * .4 + rnd(-.3, .3) * r, Y + rnd(-.75, .75) * r, -dir * rnd(200, 520), rnd(-200, -20), r * rnd(.26, .52) * (.7 + heat * .5), rnd(.25, .6)); for (let i = Math.floor(60 * dt + Math.random()); i > 0; i--) fly.add("dust", X - dir * r * .4, Y + r * .9, -dir * rnd(60, 260), rnd(-150, -10), r * rnd(.08, .2), rnd(.4, .9), { c: "#f3c39a" }); };
    const burst = (n, x, y, v, up) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), d = rnd(.25, 1) * v; front.add("spark", x, y, Math.cos(a) * d, Math.sin(a) * d - (up || 0), rnd(2, 5), rnd(.3, .9), { g: 1500 }); } }, ring = (x, y) => rings.push({ x, y, t: 0 });
    /* the big moment: the loser comes apart, its hat goes up in the air, and the winner goes straight through */
    function shatter(L, dir, X, Y, r) {
      const z = r / RAD, k = H / 860; broke = pen(8, 8); crack(spr(L, "scared", { bare: 1 }), cr[L === me ? 0 : 1], 1, .9, broke);
      parts = pieces().map(({ a, p }) => { const s = Math.hypot(a[0], a[1]) || 1, out = rnd(280, 760) * k; return { p, z, x: X + a[0] * z, y: Y + a[1] * z, cx: a[0], cy: a[1], vx: (a[0] / s * out + dir * rnd(140, 620) * k), vy: a[1] / s * out * .8 - rnd(260, 880) * k, a: 0, w: rnd(-9, 9) }; });
      const C = Rocks.get(Wear.read(L.k).rock); for (let i = 0; i < 46; i++) front.add("chip", X + rnd(-.6, .6) * r, Y + rnd(-.6, .6) * r, rnd(-700, 700) * k + dir * 200, rnd(-1000, -100) * k, r * rnd(.04, .13), rnd(1.4, 3), { g: 1700 * k, c: i % 2 ? C.low : C.high });
      for (let i = 0; i < 34; i++) fly.add("dust", X + rnd(-1, 1) * r, Y + rnd(-.4, 1) * r, rnd(-420, 420) * k, rnd(-260, 20) * k, r * rnd(.25, .6), rnd(.7, 1.5), { c: i % 3 ? "#f3c39a" : "#fff0dc" }); burst(80, X, Y, 1300 * k, 200);
    }
    function pushPieces(dt) { const k = H / 860; parts.forEach(p => { if (p.off) return; p.vy += 1900 * k * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; const y = ground(p.x) - R * .12; if (p.y > y) { p.y = y; p.vy *= -.32; p.vx *= .62; p.w *= .45; const tilt = (ground(p.x + 8) - ground(p.x - 8)) / 16; if (Math.abs(tilt) > .05) { p.vx += tilt * 260 * k; p.w += tilt * .8; return; } if (Math.abs(p.vy) < 40) { p.vy = 0; if (Math.abs(p.vx) < 14) { p.vx = 0; p.w = 0; } } } }); }
    const chunk = p => { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(p.z, p.z); c.beginPath(); p.p.forEach((v, i) => c[i ? "lineTo" : "moveTo"](v[0] - p.cx, v[1] - p.cy)); c.closePath(); c.save(); c.clip(); c.drawImage(broke, -MX - p.cx, -MY - p.cy, BOX, BOX); c.restore(); c.strokeStyle = "rgba(42,21,18,.6)"; c.lineWidth = 2.6; c.lineCap = "round"; c.beginPath(); p.p.forEach((v, i) => { const w = p.p[(i + 1) % p.p.length]; if (Math.hypot(...v) < 80 && Math.hypot(...w) < 80) { c.moveTo(v[0] - p.cx, v[1] - p.cy); c.lineTo(w[0] - p.cx, w[1] - p.cy); } }); c.stroke(); c.restore(); };
    const speeds = f => { [[me, ".me i"], [foe, ".foe i"]].forEach(([x, s]) => { q(".skm" + s).textContent = String(Math.round(x.kmh * f)); }); };

    function decide() { const f = o.final(); if (!f.ok) return false; foe = Object.assign(foe, f.left ? { kmh: AWAY, heat: 0 } : { kmh: f.kmh, heat: f.heat }); res = f.left ? 1 : Math.sign(me.kmh - foe.kmh); foe.left = f.left; if (o.told) o.told(res); return true; }
    const to = k => { ph = k; t = 0; if (k > 1) el.classList.add("met"); };
    function frame(dt) {
      all += dt; t += dt; const l = big(me), r = big(foe), Y = x => ground(x); let lean = 0, slow = 1; white = Math.max(0, white - dt * 3.2); shake = Math.max(0, shake - dt * 42);
      const j = shake; c.save(); if (j) c.translate(rnd(-j, j), rnd(-j, j)); const want = ph < 1 ? 1 : ph < 3 ? 1.14 : ph < 5 ? 1.26 : 1; zoom += (want - zoom) * (1 - Math.exp(-dt * (ph === 5 ? 2.4 : 5))); c.translate(cx, gy - R); c.scale(zoom, zoom); c.translate(-cx, -(gy - R)); back();
      if (ph === 0) {
        const f = Math.pow(lim(t / RUSH, 0, 1), 1.75), xa = mix(-l * 1.6, cx - l, f), xb = mix(W + r * 1.6, cx + r, f), ya = Y(xa) - l, yb = Y(xb) - r; trail(me, l, 1, me.heat, dt, xa, ya); trail(foe, r, -1, foe.heat, dt, xb, yb); fly.step(dt); fly.draw(c, "dust"); glow(c, xa, ya, l, me.heat); glow(c, xb, yb, r, foe.heat); fly.draw(c, "fire");
        rock(c, spr(me, "fierce"), xa, ya, l, (xa - cx + l) / l, me.heat); rock(c, spr(foe, "fierce"), xb, yb, r, (xb - cx - r) / r, foe.heat); shake = Math.max(shake, 5 * f); if (t >= RUSH) { to(1); white = 1; shake = 30; ring(cx, gy - R); burst(110, cx, gy - R, 1150 * H / 860, 160); }
      } else if (ph < 5) {
        if (ph === 1 && t > HIT) to(2); const near = Math.abs(me.kmh - foe.kmh) <= 15; if (ph === 2 && t > (near ? 2.3 : 1.6) && decide()) to(3); if (ph === 3 && t > CRACK) { to(4); } if (ph === 4 && t > HOLD) { finish(l, r); c.restore(); return frame(0.001); }
        const p3 = ph === 3 ? ease(lim(t / CRACK, 0, 1)) : ph === 4 ? 1 : 0; lean = ph === 1 ? 0 : (1 - p3) * R * (.12 * Math.sin(all * 5.1) + .07 * Math.sin(all * 9.7)) + p3 * (res || 0) * R * .6; const jig = ph === 1 || ph === 4 ? 0 : 2.5 + p3 * 3, xa = cx + lean - l * .97 + rnd(-jig, jig), xb = cx + lean + r * .97 + rnd(-jig, jig), ya = gy - l + rnd(-jig, jig) * .5, yb = gy - r + rnd(-jig, jig) * .5;
        if (ph === 2 || ph === 3) { shake = Math.max(shake, 4 + p3 * 7); for (let i = Math.floor(210 * dt + Math.random()); i > 0; i--) { const a = -Math.PI / 2 + rnd(-1.25, 1.25), v = rnd(300, 1050) * H / 860; front.add("spark", cx + lean, gy - R + rnd(-.4, .5) * R, Math.cos(a) * v, Math.sin(a) * v, rnd(2, 4.5), rnd(.25, .7), { g: 1600 }); } trail(me, l, 1, me.heat * .7, dt, xa, ya); trail(foe, r, -1, foe.heat * .7, dt, xb, yb); }
        if (ph !== 1 && ph !== 4) { fly.step(dt); front.step(dt, ground); } speeds(ph === 1 ? 0 : ph === 2 ? ease(lim(t / 1.3, 0, 1)) : 1);
        fly.draw(c, "dust"); glow(c, xa, ya, l, me.heat); glow(c, xb, yb, r, foe.heat); fly.draw(c, "fire");
        [[me, xa, ya, l, 0, res === 1], [foe, xb, yb, r, 1, res === -1]].forEach(([x, X, y, rr, i, wins]) => { const hurt = ph >= 3 && !wins, s = spr(x, hurt ? (res === 0 ? "oops" : "scared") : "fierce"), k = ph === 1 ? 0 : hurt ? .3 + .7 * (Math.floor(p3 * 4) + Math.min(1, (p3 * 4 % 1) * 3)) / 4 * (res ? 1 : .45) : ph === 2 ? .24 * lim((t - .5) / .8, 0, 1) : .24; if (k > .02 && s.ok) { crack(s, cr[i], lim(k, 0, 1), hurt ? p3 : 0, pic[i]); rock(c, s, X, y, rr, 0, x.heat, { wide: .95 }); rock(c, s, X, y, rr, 0, 0, { pic: pic[i], wide: .95, a: hurt ? .92 : .8 }); } else rock(c, s, X, y, rr, 0, x.heat, { wide: .95 }); });
        const g = c.createRadialGradient(cx + lean, gy - R, 0, cx + lean, gy - R, R * .9); g.addColorStop(0, "rgba(255,255,230,.95)"); g.addColorStop(.3, "rgba(255,220,120,.5)"); g.addColorStop(1, "rgba(255,190,80,0)"); c.fillStyle = g; c.fillRect(cx + lean - R, gy - R * 2, R * 2, R * 2); front.draw(c);
        if (ph === 4) { c.fillStyle = "rgba(24,4,20,.42)"; c.fillRect(-60, -60, W + 120, H + 120); }
      } else after(dt, l, r);
      rings = rings.filter(x => (x.t += dt) < .7); rings.forEach(x => { const f = x.t / .7; c.strokeStyle = `rgba(255,255,255,${(1 - f) * .9})`; c.lineWidth = R * .2 * (1 - f); c.beginPath(); c.arc(x.x, x.y, R * .6 + f * W * .55, 0, TAU); c.stroke(); }); c.restore();
      if (white > .01) { c.fillStyle = `rgba(255,255,255,${white * .88})`; c.fillRect(0, 0, W, H); }
    }
    let win = null, lose = null, dir = 0, from = 0;
    function finish(l, r) {
      to(5); white = 1; shake = 38; ring(cx, gy - R); speeds(1); if (res) { win = res > 0 ? me : foe; lose = res > 0 ? foe : me; dir = res; from = cx + res * R * .6 - dir * big(win); const lr = big(lose); shatter(lose, dir, cx + res * R * .6 + dir * lr * .97, gy - lr, lr); } else { burst(90, cx, gy - R, 1200, 200); for (let i = 0; i < 40; i++) front.add("chip", cx, gy - R, rnd(-600, 600), rnd(-900, -100), R * rnd(.04, .11), rnd(1.4, 2.6), { g: 1700, c: i % 2 ? "#8c99a9" : "#c3cdd7" }); [me, foe].forEach((x, i) => crack(spr(x, "oops"), cr[i], .85, 0, pic[i])); }
      if (res > 0) { const C = ["#f3c64f", "#f09a84", "#6fb7e6", "#8fc7b6", "#b09ae8", "#ffffff"]; stones = Array.from({ length: 70 }, (_, i) => ({ x: rnd(0, W), y: rnd(-H * .9, -20), v: rnd(190, 420), r: rnd(5, 11), w: rnd(-5, 5), c: C[i % 6] })); }
    }
    function after(dt, l, r) {
      front.step(dt, ground); fly.step(dt); const hop = (at, h) => { const x = t - at; return x > 0 && !still ? Math.abs(Math.sin(x * 5.4)) * h * Math.max(.14, Math.exp(-x * .8)) : 0; };
      if (!res) {
        const f = 1 - Math.pow(1 - lim(t / .8, 0, 1), 3), d = R * 1.15 * f, up = Math.sin(lim(t / .8, 0, 1) * Math.PI) * R * .5; fly.draw(c, "dust"); [[me, -1, l, 0], [foe, 1, r, 1]].forEach(([x, k, rr, i]) => { const s = spr(x, "oops"), X = lim(cx + k * (rr + d), rr * 1.3, W - rr * 1.3), sway = still ? 0 : Math.sin(all * 2 + i) * .04; rock(c, s, X, gy - rr - up, rr, k * .16 * f + sway, 0, { pic: s.ok ? pic[i] : 0 }); });
      } else {
        const wr = big(win), lr = big(lose), f = 1 - Math.pow(1 - lim(t / 1, 0, 1), 2.4), X = mix(from, cx + dir * R * 1.25, f), done = t > 1, y = gy - wr - hop(1.1, wr * .55), tx = cx - dir * R * 1.2, tr = lr * .4, pop = lim((t - 1.2) / .35, 0, 1), up = pop * (1 + .35 * Math.sin(pop * Math.PI));
        pushPieces(dt); fly.draw(c, "dust"); parts.forEach(p => { if (p.y < gy - R * .7 || p.vy) chunk(p); else p.low = 1; }); parts.forEach(p => { if (p.low && !p.vy) chunk(p); });
        if (pop > 0) rock(c, spr(lose, "oops", { bare: 1 }), tx, gy - tr * up + (still ? 0 : Math.sin(all * 3) * 1.5), tr * Math.max(.05, up), 0, 0);
        const hs = spr(lose, "", { hat: 1 }); if (hs.hat) { const h = lim(t / 1.75, 0, 1), sx = cx + dir * R * 1.6, z = mix(lr, tr, ease(h)); rock(c, hs, mix(sx, tx, h), mix(gy - lr, gy - tr, h) - Math.sin(h * Math.PI) * H * .4, z, (1 - h) * -dir * 9, 0); }
        glow(c, X, y, wr, win.heat * (done ? .35 : 1)); if (!done) { trail(win, wr, dir, win.heat, dt, X, y); fly.draw(c, "fire"); } rock(c, spr(win, done ? "happy" : "fierce", done ? { crown: 1 } : undefined), X, y, wr, done ? 0 : dir * TAU * f, done ? win.heat * Math.max(0, .5 - (t - 1) * .5) : win.heat);
      }
      front.draw(c); stones.forEach(s => { s.y += s.v * dt; if (s.y > H + 20) { if (t > 6) return; s.y = -20; } c.save(); c.translate(s.x, s.y); c.rotate(all * s.w); c.fillStyle = s.c; c.beginPath(); c.ellipse(0, 0, s.r, s.r * .72, 0, 0, TAU); c.fill(); c.restore(); }); if (t > .75) say();
    }
    function say() {
      if (ended) return; ended = 1; const f = foe.n, kph = v => `${Math.round(v)}\u00a0km/h`, head = res > 0 ? `You smashed ${n(f)}'s rock!` : res < 0 ? `${n(f)}'s rock smashed yours` : "It's a draw", why = foe.left ? `${n(f)} left before the end, so nobody was pushing it.` : res ? `${kph(res > 0 ? me.kmh : foe.kmh)} beats ${Math.round(res > 0 ? foe.kmh : me.kmh)}.` : `Both rocks cracked at ${kph(me.kmh)}.`;
      q(".swords").innerHTML = `<h2>${head}</h2><p>${why}</p><button class="go">See the scores <kbd>Enter</kbd></button>`; q(".skip").hidden = true; q(".swords .go").onclick = close; q(".swords .go").focus({ preventScroll: true });
    }
    function close() { if (shut) return; if (res === null) { const f = o.final(); foe = Object.assign(foe, { kmh: f.kmh, heat: f.heat }); if (o.told) o.told(f.left ? 1 : Math.sign(me.kmh - f.kmh)); } shut = 1; cancelAnimationFrame(raf); clearTimeout(raf); removeEventListener("keydown", key, true); document.body.classList.remove("smashing"); el.remove(); if (was && was.isConnected && was.focus) was.focus({ preventScroll: true }); if (o.done) o.done(); }
    /* only Esc skips it, because Enter may still be on its way from the last answer */
    function key(e) { e.stopImmediatePropagation(); if (["Enter", " ", "Escape"].includes(e.key)) { e.preventDefault(); if (!e.repeat && (ended || e.key === "Escape")) close(); } else if (e.key === "Tab") { e.preventDefault(); const b = q(".swords .go") || q(".skip"); b.focus(); } }
    /* everything has already happened: the winner standing in the pieces */
    function picture() { if (shut) return; size(); const ready = [me, foe].every(x => ["fierce", "oops"].every(m => spr(x, m).ok) && spr(x, "scared", { bare: 1 }).ok && spr(x, "happy", { crown: 1 }).ok); if (!ready || !decide()) { raf = setTimeout(picture, 150); return; } finish(big(me), big(foe)); front.clear(); fly.clear(); rings = []; stones = []; if (parts) for (let i = 0; i < 240; i++) pushPieces(1 / 60); const show = () => { size(); white = shake = 0; zoom = 1; t = 3; frame(0); }; show(); speeds(1); addEventListener("resize", function f() { if (shut) return removeEventListener("resize", f); show(); }); }
    function loop(now) { raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; } size(); const gone = last ? (now - last) / 1000 : .016, dt = Math.min(.05, gone); last = now; frame(dt);
      /* an older computer that can't keep up gets a slightly softer picture, so it still moves smoothly */
      slow = gone < .4 ? slow * .92 + gone * .08 : slow; if (slow > .03 && fine > .8) { fine = fine > 1 ? 1 : .75; slow = 0; W = 0; }
    }
    addEventListener("keydown", key, true); q(".skip").onclick = close; q(".skip").focus({ preventScroll: true }); if (still) picture(); else raf = requestAnimationFrame(loop); return { el, close };
  }
  /* get the pictures ready a little early, so the ending starts without a wait */
  const ready = k => { ["fierce", "scared", "oops"].forEach(m => sprite(k, m, 768)); ["scared", "oops"].forEach(m => sprite(k, m, 768, { bare: 1 })); sprite(k, "", 768, { hat: 1 }); sprite(k, "happy", 768, { crown: 1 }); };
  return { scene, smash, ready, calm };
})();
