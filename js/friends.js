/* "Play with friends" on Home: three little pictures, one for each thing you can do together. */
window.Friends = (function () {
  "use strict";
  const { esc } = UI, plain = { hat: "", coat: "", more: [] };
  /* a rock standing on the point x, y of the picture, w wide, turned by r */
  const put = (cls, x, y, w, r, mood, o) => `<g transform="translate(${x} ${y})"><g class="fr ${cls}"><g transform="rotate(${r} 0 ${-w * .45})">${Pebble.draw(mood, Object.assign({ free: 1 }, o)).replace("<svg", `<svg x="${-w / 2}" y="${-w * .94}" width="${w}" height="${w * .973}"`)}</g></g></g>`;
  const rock = (cls, x, y, w, r, mood, rock) => put(cls, x, y, w, r, mood, { rock, look: plain }), mine = (cls, x, y, w, r, mood, more) => put(cls, x, y, w, r, mood, Object.assign(Wear.read(Wear.code()), more));
  const heap = (x, n, j) => { let g = ""; for (let i = 0; i < n; i++) g += Pebble.one(x + Math.sin(i * 1.9 + j) * 2, 118 - (n - 1 - i) * 13, 27 - i * .6, 8.4, Pebble.STONE[(i * 5 + j) % 6]); return g; };
  const PIC = {
    fall: () => `<svg viewBox="0 0 320 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#fff" opacity=".8"><circle cx="26" cy="18" r="1.6"/><circle cx="74" cy="34" r="1.2"/><circle cx="196" cy="14" r="1.6"/><circle cx="250" cy="36" r="1.3"/><circle cx="296" cy="16" r="1.8"/><circle cx="140" cy="10" r="1.1"/></g><path d="M0 130V44q60 6 120 34t200 40v12z" fill="#dcebf8"/><path d="M0 130V62q70 8 130 32t190 32v4z" fill="#fff"/><g fill="#fff"><circle cx="16" cy="38" r="17"/><circle cx="40" cy="48" r="13"/><circle cx="2" cy="26" r="14"/><circle cx="62" cy="58" r="9"/></g>${rock("a", 82, 50, 44, -20, "scared", "amber")}${mine("b", 152, 86, 60, 10, "happy")}${rock("c", 232, 106, 48, 26, "scared", "quartz")}</svg>`,
    clash: () => `<svg viewBox="0 0 320 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 130V30q70 58 160 82 90-24 160-82v100z" fill="#7a5a86"/><path d="M0 130V52q78 48 160 66 82-18 160-66v78z" fill="#5d4470"/><g class="spark" fill="#ffd84a"><path d="M160 44l7 17 17-8-8 17 18 7-18 7 8 17-17-8-7 17-7-17-17 8 8-17-18-7 18-7-8-17 17 8z"/><path d="M160 60l4 9 9-4-4 9 10 4-10 4 4 9-9-4-4 9-4-9-9 4 4-9-10-4 10-4-4-9 9 4z" fill="#fff"/></g>${mine("l", 84, 92, 62, 16, "fierce")}${rock("r", 236, 92, 62, -16, "fierce", "ruby")}</svg>`,
    board: () => `<svg viewBox="0 0 320 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 130v-22q90-20 170-8t150-6v36z" fill="#7cc06a"/><path d="M0 130v-10q120-14 320-2v12z" fill="#6bb15b"/>${heap(86, 1, 1)}${heap(160, 3, 3)}${heap(234, 2, 0)}${rock("one", 86, 106, 48, 0, "open", "emerald")}${mine("two", 160, 81, 52, 0, "happy")}${rock("three", 234, 94, 48, 0, "open", "amber")}</svg>`
  };
  function Band() {
    const at = Board.place(), l = [["fall", "#challenge", "playwith", "Avalanche", "Up to 8 rocks. The last one rolling wins."], ["clash", "#challenge", "playwith", "Rock clash", "Two rocks, two mountains, one big smash."], ["board", "#board", "", "Leaderboard", at || "See who has collected the most stones."]];
    return `<section class="friends"><div class="top"><h2>Play with friends</h2><a class="more" href="#challenge">All the games</a></div><ul>${l.map(([k, h, a, t, s]) => `<li><a class="fcard f-${k}" href="${h}" ${a ? `data-act="${a}" data-v="${k}"` : ""}><span class="fpic" aria-hidden="true">${PIC[k]()}</span><b>${t}</b><small>${esc(s)}</small></a></li>`).join("")}</ul></section>`;
  }
  return { Band };
})();
