/* The jokes in Avalanche and Drill Sergeant: what gets said when somebody is hit, slips or goes out, and the silly awards at the end. Only words and counting in here; gags.js and drill.js draw.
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

  /* ---------- Drill Sergeant. News is about the rocks, and shouts are what the sergeant himself says. {Bs} is "Your" or "Priya's" ---------- */
  const NEWS = {
    hit: ["{Bis} a donut now", "{B} got drilled", "{B} got a new window", "{B} sprung a leak", "{Bis} holier than before", "{B} got turned into a whistle", "{B} held on a second too long", "{B} stood in the wrong place", "{B} got a free ear piercing"],
    skip: ["{B} said \"not me\"", "{B} stepped aside", "{B} hid until it was over", "{B} ducked", "{B} pretended to be a rock"], bounce: ["{A} sent him straight back to {b}", "Return to sender: {b}", "{A} said no thanks. Back to {b}", "Straight back at {b}"], twice: ["{A} made it double for {b}", "Two helpings for {b}, from {a}", "{A} gave {b} extra homework"],
    out: ["{Bis} gravel now", "{B} went home in a bucket", "{Bis} somebody's driveway now", "{B} got drilled out of the circle", "{Bis} a wind chime now", "{B} went through the window"],
    clang: ["{Bs} hat took it for the team", "{Bs} hat died a hero", "Clang! {Bs} hat saved the day", "{Bs} hat has retired"],
    hat: ["{B} got a hard hat", "{B} dressed for work", "Safety first! {B} got a hat"],
    aim: ["{A} pointed at {b}", "{A} volunteered {b}", "{A} snitched on {b}", "{A} woke up and picked {b}", "{A} would like {b} to go next"],
    back: ["Revenge! {A} picked {b}", "{A} never forgot about {b}", "Payback time for {b}", "{A} held a grudge against {b}"],
    heart: ["{B} won a heart back", "{B} learned something! One heart back", "{B} got it this time. Heart back"], left: ["{B} went home early", "{B} ran away from the drill"]
  }, SHOUT = {
    you: ["YOU! Answer me!", "Eyes on the drill!", "Your turn, pebble!", "You there! Think!", "Front and centre!", "Dazzle me, rock!"], turn: ["{B}! Look at me!", "{B}! Step up!", "What's the answer, {b}?", "{B}! On the double!", "I smell fear, {b}"],
    two: ["FINAL TWO!", "Only one goes home!", "Last rock standing!"], again: ["Remember this one?", "Did you learn it?", "Second chance!"], ok: ["Hmph. Correct.", "Lucky.", "Fine. NEXT!", "Not bad, for gravel", "I'll allow it", "Who told you?", "Ugh. Right."], heart: ["You actually learned!", "I'm not crying"],
    hit: ["DRILL TIME!", "That's IT!", "I've had ENOUGH!", "Hold still!", "This may tickle", "BZZZT! You're it!"], wrong: ["WRONG! Again!", "Nope! Still you!", "Not even close!", "I'm not leaving!", "Wrong! I'm waiting!", "My gran knows that!"], clang: ["OW! My nose!", "Who gave you a hat?!", "My good nose!", "Hats are cheating!"], cards: ["Who gave you cards?!", "Hey! No swapping!", "Cheeky!", "Fine. NEXT!"], need: ["TWO from you!", "Double, please!"], end: ["We have a winner!", "At ease, soldier!", "I'm out of rocks!"],
    order: [[], ["ABOUT TURN!", "Other way round!"], ["DOUBLE TIME!", "Faster! FASTER!"], ["LIGHTS OUT!", "Who hit the lights?"], ["FREE CARDS!", "Cards for everyone!"], ["NO ORDER!", "Eeny, meeny..."]]
  };
  /* what to say about one thing that happened in the circle: w is the news line, say is the shout, how is good or bad when it's about you. nm gives a rock's name, or "you" */
  function drill(m, k, nm) {
    const b = nm(m.i), mine = b === "you", put = (l, a, c) => fill(pick(l, k), a, c).replace("{Bs}", () => (c === "you" ? "Your" : `${up(c || "")}'s`)), one = (n, how) => ({ w: put(NEWS[n], "", b), how: mine ? how : "" }), now = (hash(k + "t") % 10) < 4;
    /* he doesn't shout every time, because the turns go by quickly */
    if (m.k === "round") return m.first ? { say: put(SHOUT.two) } : m.o ? { say: put(SHOUT.order[m.o]) } : {}; if (m.k === "turn") return { say: m.need > 1 ? put(SHOUT.need) : m.again ? put(SHOUT.again) : mine || now ? put(SHOUT[mine ? "you" : "turn"], "", b) : "" };
    if (m.k === "ok") return m.back ? Object.assign(one("heart", "good"), { say: put(SHOUT.heart) }) : m.twice ? { w: put(NEWS.twice, b, nm(m.to)), how: nm(m.to) === "you" ? "bad" : mine ? "good" : "" } : { say: now ? put(SHOUT.ok) : "" }; if (m.k === "wrong") return { say: put(SHOUT.wrong) }; if (m.k === "hat") return one("hat", "good"); if (m.k === "left") return one("left", "bad");
    if (m.k === "clang") return Object.assign(one("clang", "good"), { say: put(SHOUT.clang) }); if (m.k === "hit") return Object.assign(one(m.out ? "out" : "hit", "bad"), { say: put(SHOUT.hit) });
    if (m.k === "card") { const to = nm(m.to); return m.card === 1 ? Object.assign(one("skip", "good"), { say: now ? put(SHOUT.cards) : "" }) : { w: put(NEWS[m.card === 2 ? "bounce" : m.grudge ? "back" : "aim"], b, to), how: to === "you" ? "bad" : mine ? "good" : "", say: now ? put(SHOUT.cards) : "" }; } return {};
  }
  const MEDALS = [
    ["donut", "Donut of the day", f => f.hit, 2, n => `Got drilled ${times(n)}`], ["sly", "Dirtiest tricks", f => f.did, 2, n => `Played ${n} cards on the others`], ["quick", "Fastest in the circle", f => f.quick, 3, n => `Answered in a flash ${times(n)}`], ["target", "Sergeant's favourite", f => f.got, 2, n => `Had him sent over ${times(n)}`],
    ["wild", "Wildest guesser", f => f.wild || [0], 2, n => `Got ${n} wrong with a drill in their face`], ["hat", "Safety first", f => f.hat, 1, n => `Saved by a hat ${times(n)}`], ["comeback", "Comeback rock", f => f.back, 1, () => "Learned one and won a heart back"], ["brain", "Biggest brain", f => f.ok, 3, n => `Got ${n} right under the drill`],
    /* only in games from before the rules changed */
    ["slow", "Slowcoach", f => f.late || [0], 1, n => `Ran out of time ${times(n)}`]
  ];
  function deal(list, f) { const got = new Set(), all = list.map(([id, , of, least]) => { const l = of(f), v = Math.max(...l); return v < least ? null : [id, l.map((x, i) => (x === v ? i : -1)).filter(i => i >= 0), v]; }).filter(Boolean), won = []; all.forEach(([id, l, v]) => { const i = l.find(x => !got.has(x)); if (i !== undefined && won.length < 5) { got.add(i); won.push([id, i, v]); } }); all.forEach(([id, l, v]) => { if (won.length < 3 && !won.some(w => w[0] === id)) won.push([id, l[0], v]); }); return won; }
  const medals = f => (f ? deal(MEDALS, f) : []), medal = id => { const p = MEDALS.find(x => x[0] === id); return p ? { n: p[1], say: p[4] } : null; };
  return { hash, short: way => SHORT[way] || "", hit, block, out, blank, count, awards, nemesis, prize, drill, medals, medal, times, pow: (k, id) => pick(POW[k] || POW[0], id + "p"), slip: id => pick(SLIP, id), ouch: (k, id) => pick(OUCH[k] || OUCH[0], id + "o"), test: { HIT, EVERYONE, BLOCK, EXIT, SHORT, fill, NEWS, SHOUT } };
})();
