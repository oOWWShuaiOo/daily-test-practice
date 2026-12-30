/* The end of Avalanche: the gate into the village. While the last two are still playing it's a long way down the road and gets bigger, with its bars coming down
   a notch at a time. When time's up the picture closes in on the rocks and they race for it. Then the gate comes at them, fixed to the road. The one in front rolls right through
   and out of the other side, and the bars land on the one behind.
   Everything is measured from the middle of the gateway on the ground, in units of u, which is about the height of the opening. */
window.Gate = (function () {
  "use strict";
  const { TAU, lim, mix, ease, blaze, glow, rock, sprite, tongue } = Roll.kit, { R, down, poly, disc } = Places;
  /* seconds: how long they race before anything is decided, from then until the bars land, and until the party starts */
  const RACE = 1.5, SLAM = 2.15, PARTY = 5.2, STOP = .13, SLOW = 1.05, LAND = SLOW + (SLAM - SLOW) * .55, DIVE = 1.2, ROLL = 1.5;
  /* the opening: where it meets the ground at the near end and the far end, and how tall it is there */
  const NEAR = [-.33, .132], FAR = [.36, -.144], HN = .95, HF = .84, FLAT = .4;
  const STONE = ["#a18fa9", "#93809c", "#ad9bb3", "#8a7793"], DARK = "#5b4968";

  function make(e, P) {
    const c = e.c, S = e.S; let go = null, slam = 0, thump = 0, scrape = 0, creak = 0, from = [], cracks = [], q0 = 0;
    const unit = () => Math.min(e.H * (e.big ? .5 : .56), e.W * .57), tall = () => (e.H > e.W ? 1.95 : 1.52), lane = () => e.H * (e.H > e.W ? .73 : .79), ROAD = .585, home = () => e.W * (e.W < 620 ? .43 : .47);

    /* the stonework is painted once at full size, then made smaller to fit */
    const stamp = (name, w, h, u, x, y, paint) => { const k = unit() * (e.big ? 1 : .62); c.drawImage(P.bake(name, w * k, h * k, paint), x - w * u / 2, y - h * u, w * u, h * u); };

    /* ---------- the gate itself ---------- */
    function tower(g, w, h, k) {
      const x0 = w * .1, bw = w * .8, y0 = h * .09, row = bw * .2, side = .7; g.save(); g.beginPath(); g.rect(x0, y0, bw, h - y0); g.clip(); g.fillStyle = DARK; g.fillRect(0, 0, w, h);
      for (let j = 0, y = y0; y < h; j++, y += row) for (let i = -1; i < 4; i++) { const q = bw / 2.6, x = x0 + (i + (j % 2) * .5) * q; g.fillStyle = STONE[Math.floor(R(i + j * 5, 300 + k) * 4)]; g.beginPath(); g.roundRect(x + q * .035, y + row * .05, q * .93, row * .9, row * .16); g.fill(); g.fillStyle = "rgba(255,226,210,.17)"; g.fillRect(x + q * .1, y + row * .1, q * .74, row * .13); }
      g.fillStyle = "rgba(38,18,58,.46)"; g.fillRect(x0 + bw * side, 0, bw, h); g.fillStyle = down(g, [[0, "rgba(255,170,120,.24)"], [.35, "rgba(255,170,120,0)"], [.8, "rgba(30,10,50,0)"], [1, "rgba(30,10,50,.5)"]], 0, h); g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,205,160,.3)"; g.fillRect(x0, 0, bw * .035, h);
      g.fillStyle = "#5f8f4a"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x0 + bw * R(i, 310 + k), h * (.985 - .04 * R(i, 311)), bw * .11, h * .012, 0, 0, TAU); g.fill(); } g.restore();
      /* the top: a ledge and three blocks */
      const lip = (x, y, a, b) => { g.fillStyle = "#a593ad"; g.fillRect(x, y, a, b); g.fillStyle = "rgba(38,18,58,.44)"; g.fillRect(x + a * side, y, a * (1 - side), b); g.fillStyle = "rgba(255,226,205,.4)"; g.fillRect(x, y, a, b * .16); }; lip(w * .02, y0 - h * .005, w * .96, h * .032); [0, 1, 2].forEach(i => lip(w * (.02 + i * .36), h * .025, w * .24, h * .062)); g.fillStyle = "rgba(30,12,50,.4)"; g.fillRect(x0, y0 + h * .027, bw, h * .013);
      /* a lit window, and a long red banner with a pebble on it */
      const wx = w * .36, wy = h * .2, ww = w * .16, wh = h * .075; g.fillStyle = "#3a2446"; g.beginPath(); g.moveTo(wx - ww * .7, wy + wh * 1.1); g.lineTo(wx - ww * .7, wy); g.quadraticCurveTo(wx, wy - wh * .75, wx + ww * .7, wy); g.lineTo(wx + ww * .7, wy + wh * 1.1); g.fill(); g.fillStyle = down(g, ["#fff3bd", "#ffb84d"], wy - wh * .4, wy + wh); g.beginPath(); g.moveTo(wx - ww * .45, wy + wh * .92); g.lineTo(wx - ww * .45, wy); g.quadraticCurveTo(wx, wy - wh * .5, wx + ww * .45, wy); g.lineTo(wx + ww * .45, wy + wh * .92); g.fill(); g.fillStyle = "#3a2446"; g.fillRect(wx - ww * .05, wy - wh * .4, ww * .1, wh * 1.4);
      const bx = w * .2, by = h * .36, a = w * .32, b = h * .24; g.fillStyle = "#4b2c3f"; g.fillRect(bx - w * .02, by - h * .008, a + w * .04, h * .012); g.fillStyle = down(g, ["#e8513f", "#b3282f"], by, by + b); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + a, by); g.lineTo(bx + a, by + b); g.lineTo(bx + a / 2, by + b * .84); g.lineTo(bx, by + b); g.fill(); g.fillStyle = "#ffd166"; g.fillRect(bx, by + b * .06, a, b * .035); g.beginPath(); g.ellipse(bx + a / 2, by + b * .4, a * .28, b * .15, 0, 0, TAU); g.fill(); g.fillStyle = "#b3282f"; g.beginPath(); disc(g, bx + a * .42, by + b * .38, a * .035); disc(g, bx + a * .58, by + b * .38, a * .035); g.fill();
    }
    const TW = [.42, .34], flagOn = (x, y, h, k) => { c.strokeStyle = "#4b3350"; c.lineWidth = Math.max(1.5, h * .05); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); c.fillStyle = "#ef5a47"; const w = i => Math.sin(e.clk * 6 + k + i * 1.3) * h * .05; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + h * .3, y - h * 1.02 + w(1), x + h * .66, y - h * .76 + w(2)); c.quadraticCurveTo(x + h * .3, y - h * .62 + w(1), x, y - h * .52); c.fill(); };
    const torch = (x, y, s, k) => { P.light(x, y - s, s * 5, "255,180,80", .5 + .08 * Math.sin(e.clk * 11 + k)); c.fillStyle = "#3a2440"; poly(c, [[x - s * .3, y], [x + s * .3, y], [x + s * .12, y + s * 1.3], [x - s * .12, y + s * 1.3]]); tongue(c, x, y + s * .1, s * .42, s * 1.7, Math.sin(e.clk * 9 + k) * s * .22, 1); };
    /* a point on the bars: a goes from the near end to the far end, h from the ground to the top */
    const at = (f, a, h) => [f.x + f.u * mix(NEAR[0], FAR[0], a), f.y + f.u * (mix(NEAR[1], FAR[1], a) - h * mix(HN, HF, a))];
    function bars(f, shut, a0, a1) {
      const lo = 1 - shut, w = Math.max(2.4, f.u * .034), L = []; for (let i = 0; i <= 6; i++) { const a = (i + .15) / 6.3; if (a >= a0 && a < a1) L.push([at(f, a, 1.08), at(f, a, lo + .05), a]); } const across = []; for (let h = lo + .075; h < 1.05; h += .185) across.push([at(f, a0, h), at(f, a1, h)]);
      c.lineCap = "butt"; [["#1c1226", 1.25, 0], ["#4d3f5e", .85, 0], ["#8d7ea3", .24, -.24]].forEach(([col, k, o]) => { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); across.forEach(([p, q]) => { c.moveTo(p[0], p[1] + o * w); c.lineTo(q[0], q[1] + o * w); }); L.forEach(([p, q]) => { c.moveTo(p[0] + o * w, p[1]); c.lineTo(q[0] + o * w, q[1]); }); c.stroke(); });
      L.forEach(([, q]) => { const s = w * 1.15; c.fillStyle = "#1c1226"; poly(c, [[q[0] - s, q[1] - s * .3], [q[0] + s, q[1] - s * .3], [q[0], q[1] + f.u * .062]]); c.fillStyle = "#a99cbb"; poly(c, [[q[0] - s * .55, q[1] - s * .1], [q[0] + s * .1, q[1] - s * .1], [q[0], q[1] + f.u * .044]]); });
      const p = at(f, a0, lo + .075), q = at(f, a1, lo + .075); c.strokeStyle = "#1c1226"; c.lineWidth = w * 2; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); c.strokeStyle = "#6a5a80"; c.lineWidth = w * 1.4; c.stroke(); c.strokeStyle = "rgba(210,195,235,.6)"; c.lineWidth = w * .3; c.beginPath(); c.moveTo(p[0], p[1] - w * .5); c.lineTo(q[0], q[1] - w * .5); c.stroke();
    }
    /* everything behind the lane the rocks are in: the wall going off into the distance, the far tower and the far half of the bars */
    function behind(f, shut) {
      const { x, y, u } = f, H = tall(); stamp("wall", 1.5, 1.1, u, x + u * 1.28, y - u * .19, (g, w, h) => { const t = i => [w * i, h * mix(.1, .62, i)], b = i => [w * i, h * mix(1, .93, i)]; g.save(); g.beginPath(); [t(0), t(1), b(1), b(0)].forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.closePath(); g.clip(); g.fillStyle = "#4e3c5c"; g.fillRect(0, 0, w, h); for (let j = 0; j < 9; j++) for (let i = 0; i < 15; i++) { const a = (i + (j % 2) * .5) / 14, d = 1 / 14, y0 = i2 => mix(t(i2)[1], b(i2)[1], j / 9), y1 = i2 => mix(t(i2)[1], b(i2)[1], (j + .88) / 9); g.fillStyle = ["#84718e", "#79668a", "#8e7b97"][Math.floor(R(i + j * 15, 330) * 3)]; poly(g, [[w * a, y0(a)], [w * (a + d * .92), y0(a + d)], [w * (a + d * .92), y1(a + d)], [w * a, y1(a)]]); } const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, "rgba(40,16,60,.5)"); s.addColorStop(.3, "rgba(40,16,60,.18)"); s.addColorStop(1, "rgba(200,110,120,.42)"); g.fillStyle = s; g.fillRect(0, 0, w, h); g.restore(); for (let i = 0; i < 9; i++) { const a = (i + .1) / 9, d = .6 / 9, m = h * mix(.09, .04, a); g.fillStyle = "#84718e"; poly(g, [[w * a, t(a)[1] - m], [w * (a + d), t(a + d)[1] - m], [w * (a + d), t(a + d)[1] + 1], [w * a, t(a)[1] + 1]]); g.fillStyle = "rgba(255,214,190,.35)"; poly(g, [[w * a, t(a)[1] - m], [w * (a + d), t(a + d)[1] - m], [w * (a + d), t(a + d)[1] - m * .8], [w * a, t(a)[1] - m * .8]]); } });
      P.light(x + u * .35, y - u * .1, u * .95, "255,206,120", .5, .55); const h = H * u * .9; flagOn(x + u * .5, y - u * .2 - h + u * .02, u * .24, 1); stamp("tower1", TW[1], H * .9, u, x + u * .5, y - u * .2, (g, w, q) => tower(g, w, q, 1)); torch(x + u * .3, y - u * .72, u * .045, 2); bars(f, shut, .5, 1.01);
    }
    /* everything in front of it: the near half of the bars, the arch and the near tower */
    function ahead(f, shut) {
      const { x, y, u } = f, H = tall(), n = at(f, 0, 1), m = at(f, 1, 1), arch = () => { c.beginPath(); c.moveTo(n[0] - u * .1, n[1] - u * .24); c.lineTo(m[0] + u * .02, m[1] - u * .21); c.lineTo(m[0] + u * .02, m[1] + u * .1); c.quadraticCurveTo(mix(n[0], m[0], .78), m[1] - u * .05, mix(n[0], m[0], .48), mix(n[1], m[1], .5) - u * .05); c.quadraticCurveTo(mix(n[0], m[0], .16), n[1] - u * .05, n[0] - u * .02, n[1] + u * .17); c.closePath(); };
      bars(f, shut, -.01, .5); c.save(); c.translate(-u * .004, u * .04); c.fillStyle = "#2f1d3d"; arch(); c.fill(); c.restore(); c.fillStyle = down(c, ["#b3a1b9", "#8c7996"], m[1] - u * .24, n[1] + u * .1); arch(); c.fill(); c.save(); c.clip(); c.strokeStyle = "rgba(60,40,76,.55)"; c.lineWidth = Math.max(1, u * .008); c.beginPath(); const sl = (m[1] - n[1]) / (m[0] - n[0]); for (let j = 0; j < 4; j++) { const y0 = n[1] - u * (.24 - j * .1); c.moveTo(n[0] - u * .1, y0); c.lineTo(m[0] + u * .1, y0 + (m[0] - n[0] + u * .2) * sl); for (let i = 0; i < 8; i++) { const a = n[0] - u * .1 + (i + (j % 2) * .5) * u * .12, b = y0 + (a - n[0] + u * .1) * sl; c.moveTo(a, b); c.lineTo(a, b + u * .1); } } c.stroke(); c.restore();
      for (let i = 0; i < 4; i++) { const a = (i + .12) / 4, b = a + .16, q = i2 => [mix(n[0], m[0], i2), mix(n[1] - u * .24, m[1] - u * .21, i2)], s = q(a), t = q(b); c.fillStyle = "#a593ad"; poly(c, [[s[0], s[1] - u * .085], [t[0], t[1] - u * .08], [t[0], t[1] + 2], [s[0], s[1] + 2]]); c.fillStyle = "rgba(255,226,205,.4)"; poly(c, [[s[0], s[1] - u * .085], [t[0], t[1] - u * .08], [t[0], t[1] - u * .066], [s[0], s[1] - u * .071]]); }
      /* a shield over the middle */
      const sx = mix(n[0], m[0], .48), sy = mix(n[1], m[1], .5) - u * .17, s = u * .095; c.fillStyle = "#3a2446"; c.beginPath(); c.moveTo(sx - s * 1.15, sy - s * 1.1); c.lineTo(sx + s * 1.15, sy - s * 1.3); c.quadraticCurveTo(sx + s * 1.1, sy + s * .7, sx, sy + s * 1.35); c.quadraticCurveTo(sx - s * 1.1, sy + s * .8, sx - s * 1.15, sy - s * 1.1); c.fill(); c.fillStyle = "#ffcf57"; c.beginPath(); c.moveTo(sx - s * .92, sy - s * .9); c.lineTo(sx + s * .92, sy - s * 1.07); c.quadraticCurveTo(sx + s * .88, sy + s * .55, sx, sy + s * 1.08); c.quadraticCurveTo(sx - s * .88, sy + s * .62, sx - s * .92, sy - s * .9); c.fill(); c.fillStyle = "#8a7793"; c.beginPath(); c.ellipse(sx, sy - s * .1, s * .56, s * .46, -.1, 0, TAU); c.fill(); c.fillStyle = "#2f1d3d"; c.beginPath(); disc(c, sx - s * .2, sy - s * .14, s * .08); disc(c, sx + s * .2, sy - s * .17, s * .08); c.fill();
      const h = H * u; c.fillStyle = "rgba(30,10,46,.35)"; c.beginPath(); c.ellipse(x - u * .5, y + u * .2, u * .27, u * .045, 0, 0, TAU); c.fill(); flagOn(x - u * .52, y + u * .2 - h + u * .02, u * .28, 0); stamp("tower0", TW[0], H, u, x - u * .5, y + u * .2, (g, w, q) => tower(g, w, q, 0)); torch(x - u * .3, y - u * .48, u * .055, 0);
    }

    /* ---------- on the way there. p goes from 0 to 1 over the round ---------- */
    const place = (s, x) => { const k = lim((s - .22) / .78, 0, 1); return { x, y: mix(e.H * ROAD, lane(), k), u: unit() * s }; }, notch = v => { const n = 14, i = Math.floor(v * n), f = v * n - i; return (i + ease(lim((f - .72) / .28, 0, 1))) / n; };
    const size = p => mix(.3, .56, Math.pow(p, 1.4)), drops = p => .1 + .34 * notch(p);
    function coming(p) { const f = place(size(p), e.W * mix(.86, .84, p)), s = drops(p); behind(f, s); ahead(f, s); }

    /* ---------- the race, and the landing ---------- */
    /* what the clock says, in story time. It slows right down as the bars come down, and stops for a moment when they land */
    const story = q => (q < SLOW ? q : q < SLAM + STOP ? SLOW + (q - SLOW) * .55 : LAND + STOP * .55 + (q - SLAM - STOP));
    /* how fast the road goes by after that, and how much of it is left before they stop. The gate is that far away, so it never slides on the road */
    const pass = g => 1 - ease(lim(g / ROLL, 0, 1)), left = g => { const x = lim(g / ROLL, 0, 1); return ROLL * (.5 - x + x * x * x - x * x * x * x / 2); };
    function finale(v, dt) {
      const { W, H, clk } = e, still = !dt, win = v.rocks.find(x => x.out === 1), l = v.rocks.filter(x => !v.last8[x.i]), lost = l.filter(x => x.out > 1);
      if (!from.length || (go === null && v.u < .05)) { from = v.rocks.map(x => ({ x: S[x.i].x, y: S[x.i].y, r: S[x.i].r })); go = null; slam = thump = scrape = 0; cracks = Array.from({ length: 9 }, (_, i) => { let a = i / 9 * TAU + R(i, 340) * .5, d = 0; const o = [[0, 0]]; for (let j = 0; j < 4; j++) { d += .1 + .13 * R(i * 5 + j, 341); a += (R(i * 5 + j, 342) - .5) * .7; o.push([Math.cos(a) * d, Math.sin(a) * d * .34]); } return o; }); }
      if (win && go === null) go = still ? -99 : Math.max(RACE, v.u); if (still && win) go = -99;
      const q = go === null ? -1 : v.u - go, g = q < 0 ? -1 : story(q), U = unit(), Y = lane(), X = home(), r = U * .165, after = q - SLAM; q0 = q;
      /* fast enough that the gate is still out of sight when the race is decided. Before that, the last of the far-off gate goes by as the picture closes in */
      const V = Math.max(W - X + U * .85, H * 1.25) / left(0), near = ease(lim(v.u / .5, 0, 1)), f = g < 0 ? place(mix(.56, 1, near), mix(W * .84, W + U * .9, near)) : place(1, X + V * left(g));
      /* how far down the bars are. They stop just above the winner, then drop on whoever is next */
      const stopAt = 1 - (r * 2.12 / U) / ((HN + HF) / 2), end = 1 - (r * 2 * FLAT * .8 / U) / ((HN + HF) / 2), hop = after > STOP && after < STOP + .5 ? .1 * Math.sin((after - STOP) / .5 * Math.PI) : 0;
      const shut = g < 0 ? drops(1) : g < LAND - .1 ? mix(drops(1), stopAt, ease(lim(g / 1.1, 0, 1))) : g < LAND ? mix(stopAt, stopAt + .02, (g - LAND + .1) / .1) : mix(stopAt + .02, end, lim((g - LAND) / .06, 0, 1)) - hop;
      const run = still ? 0 : V * (g < 0 ? 1 : pass(g) * (q > SLOW ? .55 : 1)); if (dt) e.off += run * dt;
      /* the camera leans in for the landing */
      const lean = W < 620 ? .05 : .16, rest = W < 620 ? 0 : .06, zoom = still || g < .5 ? 1 : after < 0 ? 1 + lean * ease(lim((q - .7) / 1.4, 0, 1)) : 1 + mix(lean, rest, ease(lim((after - .5) / 1.2, 0, 1))); c.save(); c.translate(X, Y - U * .25); c.scale(zoom, zoom); c.translate(-X, U * .25 - Y);
      P.back[4](1); P.frame(.5);
      if (after > 0) { c.strokeStyle = "rgba(26,12,40,.8)"; c.lineJoin = "round"; const k = still ? 1 : 1 - Math.pow(1 - lim(after / .16, 0, 1), 3); cracks.forEach((o, i) => { c.lineWidth = Math.max(2, U * (i % 2 ? .012 : .018)); c.beginPath(); o.forEach(([a, b], j) => c[j ? "lineTo" : "moveTo"](f.x + a * U * k * 1.5, f.y + b * U * k * 1.5)); c.stroke(); }); P.light(f.x, f.y, U * .8, "20,8,34", .55, .3); }
      behind(f, shut);
      /* where each rock is */
      const edge = Math.min(W - r * (W < 620 ? 1.5 : 1.8), X + U * 1.02), begin = W * (W < 620 ? .3 : .27), HIT = LAND;
      l.forEach((x, j) => {
        const z = S[x.i], w = x === win, n = lost.indexOf(x), jig = Math.sin(clk * 2.2 + j * 2.6) * W * .045, x0 = begin + jig * (1 - ease(lim((g - .1) / .5, 0, 1))) + (go !== null && !still ? (w ? 1 : -1) * W * .04 * ease(lim(g / .5, 0, 1)) : 0); let tx = x0, dy = (j % 2 ? 1 : -1) * U * .085 * (1 - ease(lim(g / .7, 0, 1)));
        if (g >= 0) { if (w) tx = g < DIVE ? mix(x0, X, Math.pow(g / DIVE, 2.2)) : X + (edge - X) * (1 - Math.exp(-(g - DIVE) * 4)); else if (x.out > 1) { tx = mix(x0, X, Math.pow(lim(g / HIT, 0, 1), 1.9)) - n * r * .5; } }
        const b = still ? 1 : ease(lim(v.u / .7, 0, 1)), o = from[x.i], was = z.x, ox = o && o.x ? o.x : tx, oy = o && o.y ? o.y : Y; z.r = mix(o && o.r ? o.r : r, r, b) * (x.me ? 1.04 : 1); z.x = mix(ox, tx, b); z.up = go === null || g < .7 ? Math.abs(Math.sin(clk * 7 + j * 1.7)) * r * .16 : w && q > SLAM + 1 && !still ? Math.abs(Math.sin((q - SLAM - 1) * 5)) * r * .7 : 0; z.y = mix(oy, Y + dy - z.r * .94, b) - z.up; z.show = 1; z.gone = 0; z.d = x.d;
        const go1 = dt ? run + (z.x - was) / dt : 0; if (dt && !(x.out > 1 && g >= HIT)) z.a += lim(go1, -2600, 2600) * dt / z.r * .8; if (still || (w && q > SLAM + .9)) z.a += (Math.round(z.a / TAU) * TAU - z.a) * (still ? 1 : 1 - Math.exp(-dt * 7)); z.heat = go === null || g < HIT ? .52 : Math.max(0, .52 - (g - HIT) * .8); z.tone = 1;
        if (dt && g < HIT && Math.random() < dt * 34) e.fly.add("dust", z.x - z.r * .7, Y + dy, -run * .4 - Math.random() * 60, -Math.random() * 60, z.r * mix(.14, .34, Math.random()), .6, { c: "#c9a6b4" }); if (dt && g < HIT && Math.random() < dt * 26) e.fly.add("fire", z.x - z.r * mix(.6, 1.6, Math.random()), z.y + (Math.random() - .5) * z.r, -run * .5, -40, z.r * .18, .4, { tone: 1 });
      });
      if (dt) { e.fly.step(dt); e.front.step(dt); } e.fly.draw(c);
      const draw = x => { const z = S[x.i], w = x === win; c.fillStyle = "rgba(20,10,40,.36)"; c.beginPath(); c.ellipse(z.x, z.y + z.up + z.r * .95, z.r * .9, z.r * .2, 0, 0, TAU); c.fill(); if (z.heat > .1) P.light(z.x - z.r * .4, z.y + z.up + z.r * .98, z.r * 2.7, "255,150,60", .42, .26); if (x.me) P.light(z.x, z.y, z.r * 2.5, "255,226,122", .5); if (z.heat > .1) { glow(c, z.x, z.y, z.r, z.heat * .7, 1); blaze(c, z.x, z.y, z.r, 0, z.heat, 1, clk + x.i, 1.1); } rock(c, sprite(x.k, w && q > SLAM ? "happy" : x.out > 1 && g > .55 ? "scared" : "fierce", e.px), z.x, z.y, z.r, z.a, z.heat * .7, { tone: 1 }); };
      /* the one that's caught: it goes flat as the bars come down on it, and pops up a little each time they bounce */
      const flat = x => {
        const z = S[x.i], n = lost.indexOf(x), t = still ? 9 : after, k = lim((g - HIT) / .06, 0, 1), up = hop * 2.6 * (n ? 0 : 1), sy = mix(1, FLAT, k) + up, sx = mix(1, 1.55, k) - up * .7, gy = Y + n * r * .1; z.x = X - n * r * .5; z.y = gy - z.r * sy; z.up = 0; c.fillStyle = "rgba(20,10,40,.4)"; c.beginPath(); c.ellipse(z.x, gy, z.r * sx * 1.05, z.r * .22, 0, 0, TAU); c.fill(); if (x.me) P.light(z.x, gy - z.r * .3, z.r * 2.6, "255,226,122", .45, .6);
        if (t > .95 && !n) { const h = U * .34 * (still ? 1 : 1 - Math.pow(1 - lim((t - .95) / .35, 0, 1), 3)) * (1 + (still ? 0 : .12 * Math.sin(lim((t - .95) / .7, 0, 1) * Math.PI * 3) * Math.exp(-(t - .95) * 4))), fx = z.x + z.r * .75, fy = gy - z.r * .3, wv = i => Math.sin(clk * 5 + i) * h * .05; c.strokeStyle = "#7a4a34"; c.lineWidth = Math.max(2.5, U * .014); c.lineCap = "round"; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - h); c.stroke(); c.fillStyle = "#fff"; c.strokeStyle = "#cfc4dc"; c.lineWidth = Math.max(1, U * .005); c.beginPath(); c.moveTo(fx, fy - h); c.quadraticCurveTo(fx + h * .3, fy - h * 1.06 + wv(0), fx + h * .62, fy - h * .95 + wv(1.4)); c.lineTo(fx + h * .6, fy - h * .56 + wv(1.6)); c.quadraticCurveTo(fx + h * .3, fy - h * .66 + wv(.2), fx, fy - h * .56); c.closePath(); c.fill(); c.stroke(); }
        c.save(); c.translate(z.x, gy); c.scale(sx, Math.max(.12, sy)); rock(c, sprite(x.k, "oops", e.px), 0, -z.r * .94, z.r, 0, 0, {}); c.restore();
        if (t > .2 && !n) for (let i = 0; i < 4; i++) { const w = clk * 3.2 + i * TAU / 4, a = z.x + Math.cos(w) * z.r * 1.15, b = gy - z.r * (sy * 1.9 + .42) + Math.sin(w) * z.r * .22, m = z.r * .17; c.fillStyle = "#ffd94a"; c.strokeStyle = "#7a4a00"; c.lineWidth = Math.max(1, m * .2); c.beginPath(); for (let j = 0; j < 10; j++) { const d = j * Math.PI / 5 - Math.PI / 2, o = j % 2 ? m * .45 : m; c[j ? "lineTo" : "moveTo"](a + Math.cos(d) * o, b + Math.sin(d) * o); } c.closePath(); c.stroke(); c.fill(); }
      };
      const caught = g >= HIT, order = l.slice().sort((a, b) => (a === win ? 1 : 0) - (b === win ? 1 : 0)); const early = order.filter(x => !(x === win && S[x.i].x > f.x + r * .3)); early.forEach(x => (caught && x.out > 1 ? flat(x) : draw(x))); const through = order.filter(x => !early.includes(x)); ahead(f, shut); through.forEach(draw);
      /* sounds and bits, once each */
      if (dt) {
        if (go !== null && g < 1.1) { const n = Math.floor(v.u * 3.2); if (n !== creak) { creak = n; Sound.creak(); } }
        if (g > DIVE - .02 && !scrape && win) { scrape = 1; const z = S[win.i]; e.sparks(26, z.x, z.y - z.r, 380, 1); Sound.slow(); e.kick(6); }
        if (g >= HIT && !slam) { slam = 1; e.kick(44); e.flash(.7, "255,244,220"); Sound.quiet(); Sound.gate(); Sound.crunch(); if (lost.some(x => x.me)) setTimeout(() => Sound.sad(), 900); e.ring(X, Y - r, r * 1.5, "255,236,200"); e.pow("CRUNCH!", X - U * .02, Y - U * .5); e.spray(26, X, Y - r * .4, 620, ["#a593ad", "#6f5d78", "#d9c7d4", "#ffd9a0"], r * .16); e.sparks(26, X, Y - r * .6, 560, 1); for (let i = 0; i < 46; i++) { const a = Math.random() * 2 - 1; e.front.add("dust", X + a * U * .5, Y + (Math.random() - .4) * U * .12, a * H * mix(.3, 1.1, Math.random()), -Math.random() * H * .22, U * mix(.03, .1, Math.random()), mix(.5, 1.3, Math.random()), { c: i % 3 ? "#d8b8b4" : "#a68aa6" }); } for (let i = 0; i < 16; i++) e.front.add("dust", X + (Math.random() - .5) * U * .8, Y - U * mix(.7, 1.1, Math.random()), 0, H * .1, U * mix(.02, .05, Math.random()), 1.1, { c: "#cdb6c4", g: H * .9 }); }
        if (after > STOP + .5 && !thump) { thump = 1; e.kick(16); Sound.thud(.8); Sound.squeak(); e.spray(8, X, Y - r * .2, 300, ["#a593ad", "#6f5d78"], r * .11); }
      }
      e.front.draw(c); P.front[4](dt); if (q > SLOW && after < .1 && !still) { const k = lim((q - SLOW) / .3, 0, 1); c.fillStyle = `rgba(10,4,24,${.9 * k})`; const b = H * .075 * k; c.restore(); c.fillRect(-60, -60, W + 120, b + 60); c.fillRect(-60, H - b, W + 120, b + 60); c.save(); } c.restore();
      return { zoom, X, Y: Y - U * .25, run, hit: slam };
    }
    return { coming, finale, stand(x, y, u) { const f = { x, y, u }; behind(f, .97); ahead(f, .97); }, reset() { if (from.length) { from = []; go = null; slam = 0; q0 = 0; } }, get party() { return go === null ? 1e9 : Math.max(0, go) + PARTY; }, get landed() { return go !== null && q0 > SLAM + .3; } };
  }
  return { make };
})();
