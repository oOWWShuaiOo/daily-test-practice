/* The jokes in Avalanche: what gets said when somebody is hit, slips or goes out, and the silly awards at the end. Only words and counting in here; gags.js draws.
   Which line comes up depends only on the event itself, so everyone in a game reads the same joke. */
window.Jokes = (function () {
  "use strict";
  /* 0 meteor, 1 lightning, 2 ice, 3 slime, 4 rocket, 5 sent back. {A} did it, {B} got it. Capitals start a sentence, {Bis} is "You're" or "Priya is" */
  const HIT = [
    ["{A} smashed {b}", "{B} got flattened", "{Bis} a pancake now", "{A} dropped a meteor on {b}", "{A} squashed {b} like a bug"],
    ["{A} fried {b}", "{A} turned {b} into toast", "{Bis} extra crispy now", "{B} got zapped", "{B} got a free haircut"],
    ["{A} froze {b}", "{A} put {b} in the freezer", "{Bis} an ice block now", "{B} got iced"],
    ["{B} got slimed", "{A} sneezed on {b}", "{A} slimed {b}", "{Bis} covered in goo"],
    ["{A} left {b} in the smoke", "{B} got a face full of smoke", "{B} lost both eyebrows"],
    ["{A} sent it back to {b}", "Return to sender! {B} got hit", "{B} got a taste of that"]
  ];
  const EVERYONE = [["{A} smashed everybody", "Meteors for everybody, thanks to {a}"], ["{A} fried everybody", "Toast for everybody, thanks to {a}"], ["{A} froze everybody", "{A} opened the freezer"], ["{A} slimed everybody", "Slime for everybody, thanks to {a}"], ["{A} smoked everybody", "Bye eyebrows, thanks to {a}"]];
  const BLOCK = ["{A} said no thanks", "Not today! {A} blocked it", "{A} blocked it", "{A} brought an umbrella"];
  /* going out. One list for each way in exits.js, and a short one for the result page */
  const EXIT = {
    beam: ["{B} got beamed up by aliens", "{B} left with the aliens"], hole: ["{B} got turned into spaghetti", "{B} got slurped up by a black hole"], moon: ["{Bis} part of the moon now", "{B} got smacked into the moon"],
    chomp: ["{B} got eaten by a cloud", "{B} made a good snack for a cloud"], ash: ["{Bis} a pile of ash now", "{B} got a bit overcooked"], fell: ["{B} looked down", "{B} forgot you can't stand on a cloud"],
    snowman: ["{Bis} a snowman now", "{B} came out as a snowman"], penguin: ["A penguin took {b} home", "{Bis} a penguin's pet now"], ball: ["{B} got rolled up in a snowball", "{Bis} mostly snowball now"],
    plant: ["{B} got eaten by a plant", "{B} fed the plants"], frog: ["A frog had {b} for lunch", "{B} looked tasty to a frog"], jelly: ["{Bis} stuck in jelly now", "{B} went for a slimy swim"], glass: ["{B} didn't see the glass", "Somebody wipe {b} off the screen"],
    pancake: ["{Bis} a pancake now", "{B} forgot to duck", "{B} needed one more roll"], dice: ["{B} got chopped into blocks", "{B} came apart a bit"], squeeze: ["{Bis} an accordion now", "{B} got folded up"], nail: ["{B} got hammered into the road", "{Bis} part of the road now"]
  }, SHORT = { beam: "Beamed up by aliens", hole: "Slurped up by a black hole", moon: "Smacked into the moon", chomp: "Eaten by a cloud", ash: "Burnt to a crisp", fell: "Fell through a cloud", snowman: "Turned into a snowman", penguin: "Taken home by a penguin", ball: "Rolled up in a snowball", plant: "Eaten by a plant", frog: "Eaten by a frog", jelly: "Stuck in slime", glass: "Splatted on the glass", pancake: "Flattened by the gate", dice: "Chopped up by the gate", squeeze: "Folded up by the gate", nail: "Hammered into the road by the gate" };
  const POW = [["SMASH!", "BONK!"], ["ZAP!", "BZZT!"], ["BRRR!", "CLUNK!"], ["SPLAT!", "SPLOSH!"], ["POOF!", "WHOOSH!"], ["BOING!", "BONK!"]], SLIP = ["WHOOPS!", "SLIP!"];
  /* what the poor rock says */
  const OUCH = [["Ow!", "Rude!", "My back!", "Who threw that?"], ["My hair!", "I smell toast", "Not cool!", "Bzzt!"], ["S-so c-cold!", "B-b-brr!", "I can't feel my face"], ["Ewww!", "It's in my mouth!", "Is that snot?", "Gross!"], ["My eyebrows!", "Cough, cough!"], ["Hey, that was mine!", "Oops!"], ["Who left that there?", "I meant to do that", "Whoops!"], ["My hair!", "Bad cloud!", "I smell toast"]];

  const hash = s => { let h = 2166136261; for (const x of String(s)) h = Math.imul(h ^ x.charCodeAt(0), 16777619); return (h ^ (h >>> 13)) >>> 0; }, pick = (l, k) => l[hash(k) % l.length];
  const list = l => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : l[0] || ""), up = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
  /* people are given as names, and "you" is always the word you */
  const fill = (t, a, b) => { const B = [].concat(b || []), n = list(B), many = B.length > 1 || n === "you"; return up(t.replace("{A}", () => up(a || "")).replace("{a}", () => a || "").replace("{Bis}", () => (n === "you" ? "You're" : `${up(n)} ${many ? "are" : "is"}`)).replace("{B}", () => up(n)).replace("{b}", () => n)); };
  const hit = (e, a, b, all) => fill(pick((all ? EVERYONE : HIT)[e.kind] || HIT[0], e.id || e.t), a, b), block = (k, a) => fill(pick(BLOCK, k), a), out = (way, k, name) => fill(pick(EXIT[way] || EXIT.glass, k + "," + way), "", name);

  /* ---------- the silly awards. f counts what has happened to each rock: hit[kind][rock], did[rock], blk, slip, and on (who has been getting you) ---------- */
  const N = 8, zero = () => Array(N).fill(0), blank = () => ({ hit: Array.from({ length: 6 }, zero), did: zero(), blk: zero(), slip: zero(), on: zero() });
  function count(f, m, me) { if (m.k === "hit") { f.hit[m.e.kind][m.i]++; f.did[m.e.from]++; if (m.i === me) f.on[m.e.from]++; } else if (m.k === "block") f.blk[m.i]++; else if (m.k === "slip" || m.k === "bolt") f.slip[m.i]++; }
  const times = n => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
  const PRIZES = [
    ["bully", "Biggest bully", f => f.did, 2, n => `Hit other rocks ${times(n)}`], ["slime", "Slimiest rock", f => f.hit[3], 1, n => `Got slimed ${times(n)}`], ["banana", "Banana magnet", f => f.slip, 2, n => `Got ${n} wrong and slipped`],
    ["toast", "Burnt toast", f => f.hit[1], 1, n => `Got zapped ${times(n)}`], ["pancake", "Pancake of the day", f => f.hit[0], 1, n => `Got flattened ${times(n)}`], ["ice", "Frozen dinner", f => f.hit[2], 1, n => `Got frozen ${times(n)}`],
    ["wall", "Brick wall", f => f.blk, 1, n => `Blocked ${n === 1 ? "an attack" : `${n} attacks`}`], ["bag", "Punching bag", f => f.hit.reduce((a, l) => a.map((v, i) => v + l[i])), 2, n => `Got hit ${times(n)}`]
  ];
  /* up to five, and nobody gets two until everyone who has earned one has one. Gives [id, rock, number] */
  const awards = f => (f ? deal(PRIZES, f) : []);
  const nemesis = f => { if (!f) return null; const v = Math.max(...f.on); return v > 1 ? [f.on.indexOf(v), v] : null; }, prize = id => { const p = PRIZES.find(x => x[0] === id); return p ? { n: p[1], say: p[4] } : null; };

  function deal(list, f) { const got = new Set(), all = list.map(([id, , of, least]) => { const l = of(f), v = Math.max(...l); return v < least ? null : [id, l.map((x, i) => (x === v ? i : -1)).filter(i => i >= 0), v]; }).filter(Boolean), won = []; all.forEach(([id, l, v]) => { const i = l.find(x => !got.has(x)); if (i !== undefined && won.length < 5) { got.add(i); won.push([id, i, v]); } }); all.forEach(([id, l, v]) => { if (won.length < 3 && !won.some(w => w[0] === id)) won.push([id, l[0], v]); }); return won; }
  return { hash, short: way => SHORT[way] || "", hit, block, out, blank, count, awards, nemesis, prize, times, pow: (k, id) => pick(POW[k] || POW[0], id + "p"), slip: id => pick(SLIP, id), ouch: (k, id) => pick(OUCH[k] || OUCH[0], id + "o"), test: { HIT, EVERYONE, BLOCK, EXIT, SHORT, fill } };
})();
