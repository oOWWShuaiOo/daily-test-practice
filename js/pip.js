/* Pip, the kiwi who keeps you company: one drawing with a few moods, the hill it stands on, and the confetti. */
window.Pip = (function () {
  "use strict";
  let n = 0;
  const EYES = {
    open: `<g class="blink"><circle cx="99" cy="66" r="9.5" fill="#2b1d14"/><circle cx="139" cy="66" r="9.5" fill="#2b1d14"/><circle cx="102" cy="62" r="3.4" fill="#fff"/><circle cx="142" cy="62" r="3.4" fill="#fff"/><circle cx="96.500" cy="69.500" r="1.500" fill="#fff"/><circle cx="136.500" cy="69.500" r="1.500" fill="#fff"/></g>`,
    happy: `<path d="M90 69q9-12 18 0M130 69q9-12 18 0" class="ey"/>`,
    sleep: `<path d="M90 65q9 9 18 0M130 65q9 9 18 0" class="ey"/>`,
    think: `<g><circle cx="99" cy="66" r="10" fill="#fff"/><circle cx="139" cy="66" r="10" fill="#fff"/><circle cx="102" cy="61.500" r="6" fill="#2b1d14"/><circle cx="142" cy="61.500" r="6" fill="#2b1d14"/><circle cx="104" cy="59.500" r="2" fill="#fff"/><circle cx="144" cy="59.500" r="2" fill="#fff"/></g>`,
    oops: `<g><circle cx="99" cy="67" r="9.5" fill="#2b1d14"/><circle cx="139" cy="67" r="9.5" fill="#2b1d14"/><circle cx="101.500" cy="64" r="3" fill="#fff"/><circle cx="141.500" cy="64" r="3" fill="#fff"/><path d="M87 55l14-5M151 55l-14-5" class="ey thin"/></g>`
  };
  const PROP = {
    cap: `<g><path d="M84 33q32-16 66 0v12q-33-14-66 0z" fill="#2f4a86"/><path d="M117 6l54 20-54 20-54-20z" fill="#456bbd"/><path d="M63 26l54 20 54-20v5l-54 20-54-20z" fill="#2f4a86"/><path d="M117 26l40 9v17" fill="none" stroke="#ffc53d" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><circle cx="157" cy="55" r="5" fill="#ffc53d"/></g>`,
    phones: `<g><path d="M76 68q-3-46 43-46t43 46" fill="none" stroke="#5a49b8" stroke-width="7" stroke-linecap="round"/><rect x="66" y="56" width="19" height="30" rx="9" fill="#7c67e6"/><rect x="153" y="56" width="19" height="30" rx="9" fill="#7c67e6"/><path d="M76 84q2 20 26 22" fill="none" stroke="#5a49b8" stroke-width="4" stroke-linecap="round"/><circle cx="104" cy="106" r="5" fill="#7c67e6"/></g>`,
    glasses: `<g fill="rgb(255 255 255 / .25)" stroke="#2f4a86" stroke-width="4"><circle cx="99" cy="66" r="16"/><circle cx="139" cy="66" r="16"/><path d="M115 64q4-4 8 0" fill="none"/></g>`,
    zzz: `<g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" class="zz"><path d="M166 40h12l-12 14h12"/><path d="M184 16h9l-9 11h9"/></g>`,
    crown: `<g><path d="M92 34l-5-26 16 12 14-18 14 18 16-12-5 26q-25-9-50 0z" fill="#ffc53d"/><path d="M92 34q25-9 50 0l1-6q-26-9-52 0z" fill="#e39a12"/><circle cx="117" cy="19" r="4" fill="#ff7a90"/></g>`
  };
  /* mood: open, happy, sleep, think, oops. o: prop, up (wings in the air), cls */
  function draw(mood, o) {
    o = o || {}; const id = "pp" + (++n), up = o.up;
    return `<svg class="pipi ${o.cls || ""} ${mood}" viewBox="0 0 220 214" aria-hidden="true"><defs><clipPath id="${id}"><path d="M44 126c0-26 12-44 28-58 3-28 22-44 47-44s46 18 46 46c0 12-3 21-6 29 7 12 9 23 9 35 0 35-28 58-62 58s-62-26-62-66z"/></clipPath></defs>
      <ellipse cx="108" cy="204" rx="58" ry="7" class="sh"/>
      <g fill="none" stroke="#e88a2e" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M88 182v17M88 199l-13 3M88 199l12 3"/><path d="M128 182v17M128 199l-12 3M128 199l13 3"/></g>
      <g class="bod">
        ${up ? `<path d="M52 118C34 104 26 86 30 74c14 2 32 14 38 30z" fill="#8a5a34"/><path d="M162 116c18-14 26-32 22-44-14 2-31 14-37 30z" fill="#8a5a34"/>` : ""}
        <path d="M103 27q-4-12-13-14M112 24q0-13-6-20M121 24q5-10 14-13" fill="none" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/>
        <g clip-path="url(#${id})"><rect x="30" y="10" width="160" height="190" fill="#b67a48"/><path d="M20 100c10 60 60 84 150 74v40H20z" fill="#9c6539"/><ellipse cx="118" cy="150" rx="37" ry="40" fill="#f3d9b1"/><path d="M80 196c20 6 56 4 74-10v20H80z" fill="#e2bf90"/>
          <path d="M58 110l5 8 5-8M56 134l5 8 5-8M66 156l5 8 5-8M152 108l4 7 5-7" fill="none" stroke="#cf9663" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 44q12-16 34-17" fill="none" stroke="#d19a68" stroke-width="6" stroke-linecap="round"/></g>
        ${up ? "" : `<path d="M58 118c-12 10-14 26-8 38 12-4 20-16 20-32z" fill="#8a5a34"/>`}
        <ellipse cx="86" cy="83" rx="9" ry="6" fill="#ff9d8c" opacity=".8"/><ellipse cx="153" cy="83" rx="8" ry="6" fill="#ff9d8c" opacity=".8"/>
        ${EYES[mood] || EYES.open}
        <path d="M110 77c2-7 16-7 18 0 3 14 14 30 30 41 3 3 1 6-3 5-24-6-43-26-45-46z" fill="#ffd27a"/><path d="M110 77c2 20 21 40 45 46 2 .5 4 0 4.500-2-24-8-38-26-40-46-4-3-9-2-9.500 2z" fill="#f0b24e"/><circle cx="121" cy="79" r="1.600" fill="#a8702a"/>
        ${o.prop ? PROP[o.prop] : ""}
      </g></svg>`;
  }
  /* just the face, for the logo and small places */
  const head = (mood, cls) => draw(mood || "open", { cls: "face " + (cls || "") }).replace('viewBox="0 0 220 214"', 'viewBox="56 0 116 116"');

  /* ---------- the hill: day in the light theme, night in the dark one ---------- */
  const flower = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0 0v18" class="stem"/><g fill="${c}"><circle cx="0" cy="-6" r="5"/><circle cx="6" cy="-1" r="5"/><circle cx="4" cy="6" r="5"/><circle cx="-4" cy="6" r="5"/><circle cx="-6" cy="-1" r="5"/></g><circle r="4" fill="#ffd54a"/></g>`;
  const cloud = (x, y, s, c) => `<g class="cloud ${c}"><path transform="translate(${x} ${y}) scale(${s})" d="M14 40a14 14 0 010-28 20 20 0 0137-4 16 16 0 0125 10 11 11 0 01-2 22z"/></g>`;
  const scene = () => `<svg class="hill" viewBox="0 0 900 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle class="sun" cx="112" cy="74" r="38"/><g class="stars"><circle cx="90" cy="50" r="2.500"/><circle cx="240" cy="92" r="2"/><circle cx="420" cy="40" r="2.500"/><circle cx="560" cy="86" r="2"/><circle cx="660" cy="34" r="2.500"/><circle cx="850" cy="120" r="2"/><circle cx="330" cy="28" r="2"/></g>
      ${cloud(420, 34, 1.100, "a")}${cloud(800, 40, .85, "b")}${cloud(200, 26, .7, "b")}
      <path class="h1" d="M0 230c120-70 230-70 340-20s230 40 340-20 180-50 220-30v180H0z"/><path class="h2" d="M0 262c150-46 300-40 430-6s300 30 470-20v104H0z"/>
      <g class="tree"><path d="M690 214v-26M716 220v-20" /><circle cx="690" cy="176" r="20"/><circle cx="716" cy="190" r="15"/></g>
      <path class="h3" d="M0 296c220-34 480-26 900-4v48H0z"/>
      <g class="grass"><path d="M300 300q-2-14-10-20M302 300q2-16 0-24M304 300q4-12 12-18M560 302q-2-12-9-17M562 302q2-14 1-21M564 302q4-10 11-15M820 306q-2-12-9-17M822 306q2-14 1-21M824 306q4-10 11-15"/></g>
      ${flower(350, 304, "#ff8fa3")}${flower(640, 308, "#fff")}${flower(866, 300, "#b79bff")}</svg>`;

  /* ---------- the egg at the end of the day's path ---------- */
  const egg = open => (open
    ? `<svg class="egg" viewBox="0 0 120 120" aria-hidden="true"><path d="M20 74q0 38 40 38t40-38l-12 8-10-10-10 10-10-10-9 10-10-10-9 10z" fill="#fff6df"/><path d="M20 74q0 38 40 38t40-38l-4 2.500q-6 26-38 26-26 0-34-26z" fill="#f0dcae"/><g transform="translate(8 0) scale(.47)">${draw("happy").replace(/<svg[^>]*>|<\/svg>/g, "").replace(/<ellipse[^>]*class="sh"\/>/, "")}</g><path d="M20 74l9 8 9-10 10 10 9-10 10 10 10-10 10 10 13-8q0 38-40 38t-40-38z" fill="#fff6df"/><circle cx="42" cy="96" r="5" fill="#8fd694"/><circle cx="74" cy="98" r="6" fill="#ffb1bf"/></svg>`
    : `<svg class="egg" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 10c22 0 38 32 38 58 0 26-16 42-38 42S22 94 22 68c0-26 16-58 38-58z" fill="#fff6df"/><path d="M98 68c0 26-16 42-38 42-17 0-31-9-36-26 30 14 60 4 66-44 5 9 8 19 8 28z" fill="#f0dcae"/><circle cx="46" cy="44" r="6" fill="#8fd694"/><circle cx="70" cy="62" r="7.500" fill="#ffb1bf"/><circle cx="44" cy="82" r="7" fill="#9ed0ff"/><circle cx="74" cy="92" r="4.500" fill="#ffd54a"/><path d="M42 26q6-8 13-9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>`);

  /* ---------- a few words, never the same one twice in a row ---------- */
  const SAY = { good: ["Nice", "Got it", "Spot on", "That's it", "Lovely", "Yes"], bad: ["Not quite", "Close, but no", "Nearly", "Not this time"] };
  const say = (kind, i) => SAY[kind][i % SAY[kind].length];

  /* ---------- confetti for a new best or a strong score ---------- */
  function party() {
    if (UI.still() || !document.body.animate) return; const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
    const C = ["#ffc53d", "#ff7a90", "#5bc0ff", "#8ee05a", "#a78bfa"]; for (let i = 0; i < 46; i++) { const b = document.createElement("i"); b.style.cssText = `left:${Math.random() * 100}%;background:${C[i % 5]};${i % 3 ? "" : "border-radius:50%;"}`; box.appendChild(b); }
    document.body.appendChild(box); [...box.children].forEach(b => b.animate([{ transform: "translateY(-20px) rotate(0)" }, { transform: `translate(${Math.random() * 120 - 60}px, 105vh) rotate(${Math.random() * 900 - 450}deg)` }], { duration: 1500 + Math.random() * 1300, delay: Math.random() * 300, easing: "cubic-bezier(.3,.3,.6,1)", fill: "both" }));
    setTimeout(() => box.remove(), 3300);
  }
  return { draw, head, scene, egg, say, party };
})();
