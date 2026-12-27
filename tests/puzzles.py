"""Works out the answers in js/extra-puzzles.js a second way: plays the games out to the end, lists every case, or runs the story many times.
Reads the samples file made by puzzles.js. Numbers come from the words of each question, so a wrong word shows up too."""
import json, re, sys, math, itertools, random, functools
from fractions import Fraction as Fr
import numpy as np
d = json.load(open(sys.argv[1])); rng = np.random.default_rng(7); RUNS = 400_000
WORD = dict(two=2, three=3, four=4, five=5, six=6, seven=7, one=1, half=1, quarter=2, eighth=3, sixteenth=4)
def N(s): return [float(x.replace(',', '')) for x in re.findall(r'(?<![\w.])\d[\d,]*(?:\.\d+)?', s.replace('$', ' '))]
def I(s): return [int(x) for x in N(s)]
sys.setrecursionlimit(20000); C = {}
def c(k):
    def go(f): C[k] = functools.lru_cache(None)(f); return f
    return go
def only(l, q): return l[0] if len(l) == 1 else ('more than one winning move', l, q)
S, P, H, T = 'Strategy games|', 'Surprising chances|', 'Shapes and cutting|', 'Number tricks|'

@c(S + '0')
def _(q):
    n = I(q)[0]; k = I(q)[2] ; win = [False]                                    # win[i]: the player to move with i left wins
    for i in range(1, n + 1): win.append(any(not win[i - t] for t in range(1, min(k, i) + 1)))
    return only([t for t in range(1, k + 1) if not win[n - t]], q)
@c(S + '1')
def _(q):
    n = I(q)[0]; k = I(q)[2]; win = [True]                                      # nobody left to move: the other one took the last match and lost
    for i in range(1, n + 1): win.append(any(not win[i - t] for t in range(1, min(k, i) + 1)))
    return only([t for t in range(1, k + 1) if not win[n - t]], q)
@c(S + '2')
def _(q):
    _, k, n = I(q); win = {n: False}
    for i in range(n - 1, -1, -1): win[i] = any(i + t <= n and not win[i + t] for t in range(1, k + 1))
    return only([t for t in range(1, k + 1) if not win[t]], q)
@functools.lru_cache(None)
def nim(a, b): return any(not nim(a - t, b) for t in range(1, a + 1)) or any(not nim(a, b - t) for t in range(1, b + 1))
@c(S + '3')
def _(q): a, b = I(q); return only([t for t in range(1, b + 1) if not nim(a, b - t)] + [-t for t in range(1, a + 1) if not nim(a - t, b)], q)
@c(S + '4')
def _(q):
    n, g = WORD[q.split()[0].lower()], I(q)[0]; pay = [g]                       # pay[0] is the oldest
    for k in range(2, n + 1):
        need = -(-k // 2) - 1; price = sorted((p + 1, i) for i, p in enumerate(pay))[:need]; new = [0] * k
        for p, i in price: new[i + 1] = p
        new[0] = g - sum(new); pay = new
    return pay[0]
@c(S + '5')
def _(q):
    n, (v, _, top) = WORD[q.split()[0].lower()], I(q)
    def best(share):                                                           # your best bid when everybody else bids this share of their value
        b = np.linspace(0, v, 40001); return float(b[np.argmax((v - b) * np.minimum(1, b / (share * top)) ** (n - 1))])
    share = .99
    for _ in range(12): share = best(share) / v                                 # keep answering each other until nobody wants to change
    return share * v
@c(S + '6')
def _(q):
    eaten = False                                                               # no wolves: safe
    for k in range(1, I(q)[0] + 1): eaten = not eaten                            # a wolf eats only if it would be safe as the sheep with one wolf fewer
    return 'The sheep is eaten' if eaten else 'The sheep is safe'

@c(P + '0')
def _(q):
    n, k = I(q)[0], 12 if 'month' in q else 7; st = {0: Fr(1)}
    for _ in range(n):
        nx = {}
        for a, p in st.items(): nx[a] = nx.get(a, 0) + p * Fr(a, k); nx[a + 1] = nx.get(a + 1, 0) + p * Fr(k - a, k)
        st = nx
    return 1 - st[n]
@c(P + '1')
def _(q):
    n = I(q)[0]; e = Fr(0)
    for have in range(n - 1, -1, -1): e = (1 + Fr(n - have, n) * e) / Fr(n - have, n)
    return e
@c(P + '2')
def _(q): l = list(itertools.permutations(range(I(q)[0]))); return Fr(sum(all(x != i for i, x in enumerate(p)) for p in l), len(l))
@c(P + '3')
def _(q): l = [sum(x) for x in itertools.product((0, 1), repeat=I(q)[0])]; return Fr(sum(a == b for a in l for b in l), len(l) ** 2)
@c(P + '4')
def _(q): a, b = I(q); return Fr(sum(math.comb(a, i) * math.comb(b, j) for i in range(a + 1) for j in range(b + 1) if i > j), 2 ** (a + b))
@c(P + '5')
def _(q):
    x = np.sort(rng.random((RUNS, I(q)[0])), axis=1); gap = np.diff(np.concatenate([x, x[:, :1] + 1], axis=1), axis=1); return float((gap.max(axis=1) >= .5).mean())
@c(P + '6')
def _(q):
    k, most = I(q)[:2]; p = N(q)[2] / 100 if '%' in q else .5; f = functools.lru_cache(None)(lambda a, b: 0 if k in (a, b) and a + b < most else 1 if a + b == most - 1 else p * f(a + 1, b) + (1 - p) * f(a, b + 1)); return f(0, 0)
@c(P + '7')
def _(q): p, n = N(q)[0] / 100, I(q)[1]; return sum(math.prod(p if t else 1 - p for t in x) for x in itertools.product((0, 1), repeat=n) if sum(x) % 2 == 0)
@c(P + '8')
def _(q):
    a, b = I(q); f = functools.lru_cache(None)(lambda r, u: Fr(1) if r == 0 else Fr(0) if u == 0 else Fr(r, r + u) * f(r - 1, u) + Fr(u, r + u) * f(r, u - 1)); return f(a, b)
@c(P + '9')
def _(q):
    if 'cars' in q: L = I(q)[0]; x = rng.random((RUNS * 4, 2)); return float(abs(x[:, 0] - x[:, 1]).mean() * L)
    n, L = I(q); return float(rng.random((RUNS * 4, n)).max(axis=1).mean() * L)
@c(P + '10')
def _(q):
    k, x = I(q)[-2:]; rule = lambda m: m + Fr(m, k) - 1                          # a fair rule is right on average, whatever the real number is
    for real in (k, k + 7, 40, 173): assert sum(rule(m) * Fr(math.comb(m - 1, k - 1), math.comb(real, k)) for m in range(k, real + 1)) == real
    return rule(x)

@c(H + '0')
def _(q):
    n = I(q)[0]; want = 0 if 'no paint' in q else 1 if 'one side' in q else 2; return sum(sum((a in (0, n - 1)) for a in p) == want for p in itertools.product(range(n), repeat=3))
@functools.lru_cache(None)
def snaps(a, b):
    if a * b == 1: return 0
    l = {1 + snaps(i, b) + snaps(a - i, b) for i in range(1, a // 2 + 1)} | {1 + snaps(a, i) + snaps(a, b - i) for i in range(1, b // 2 + 1)}; assert len(l) == 1; return l.pop()
@c(H + '1')
def _(q): return snaps(*sorted(I(q)[:2]))
@c(H + '2')
def _(q): a, b = I(q)[:2]; return sum((a - i + 1) * (b - j + 1) for i in range(1, a + 1) for j in range(1, b + 1))
@c(H + '3')
def _(q): n = I(q)[0]; return sum((j - i) not in (1, n - 1) for i in range(n) for j in range(i + 1, n))
@c(H + '4')
def _(q): n = I(q)[0]; return 1 + n + sum(1 for _ in itertools.combinations(range(n), 2))   # one piece, plus one for each cut, plus one for each crossing
def ants(pos, way, L, v):
    """really turns them round, one meeting at a time"""
    t = 0; a = sorted([list(x) for x in zip(pos, way)])
    while a:
        ev = [((L - x) if w > 0 else x) / v for x, w in a if (w > 0) or (w < 0)]; meet = [(a[i + 1][0] - a[i][0]) / (2 * v) for i in range(len(a) - 1) if a[i][1] > 0 > a[i + 1][1]]
        ends = [a[0][0] / v] * (a[0][1] < 0) + [(L - a[-1][0]) / v] * (a[-1][1] > 0); dt = min(ends + meet); t += dt
        for x in a: x[0] += x[1] * v * dt
        for i in range(len(a) - 1):
            if a[i][1] > 0 > a[i + 1][1] and a[i + 1][0] - a[i][0] < 1e-7: a[i][1], a[i + 1][1] = -1, 1
        a = [x for x in a if not (x[0] <= 1e-7 and x[1] < 0) and not (x[0] >= L - 1e-7 and x[1] > 0)]
    return t
@c(H + '5')
def _(q):
    n, L, v = I(q)[:3]; r = random.Random(n); m = 0
    for i in range(60): pos = [r.uniform(0, L) for _ in range(min(n, 9))]; way = [r.choice((-1, 1)) for _ in pos]; pos[0], way[0] = (0, 1) if i % 2 else (pos[0], way[0]); m = max(m, ants(pos, way, L, v))
    return m
@c(H + '6')
def _(q):
    D, a, b, s = N(q)[:4]; x, y, far, at, to = 0, D, 0, 0, 1
    for _ in range(400): t = (y - at) / (s + b) if to else (at - x) / (s + a); far += s * t; at += s * t * (1 if to else -1); x += a * t; y -= b * t; to = 1 - to
    return far
@c(H + '7')
def _(q): a, b = I(q); d_, L = min(a, b), max(a, b); return len({p % L for p in range(0, L + 1, d_)}) if 'round' in q else len(range(0, L + 1, d_))
@c(H + '8')
def _(q):
    a, t, b = I(q); cuts = lambda k: 0 if k == 1 else 1 + cuts(k - 1); return Fr(t, cuts(a)) * cuts(b)
@c(H + '9')
def _(q): x = I(q)[0]; r = 6371000. if 'Earth' in q else .11 if 'football' in q else 40.; return ((2 * math.pi * r + x) / (2 * math.pi) - r) * 100

@c(T + '0')
def _(q): a, b = I(q); return 2 / (Fr(1, a) + Fr(1, b))
@c(T + '1')
def _(q):
    n = I(q)[0]; part = Fr(1, 2 ** next(v for w, v in WORD.items() if re.search(rf'did they cover (?:an? )?{w}\b', q))); size = Fr(1)
    while size > part: size /= 2; n -= 1
    return n
@functools.lru_cache(None)
def text(n): return ''.join(map(str, range(1, n + 1)))
@c(T + '2')
def _(q): l = I(q); s = text(l[1]); return sum(int(ch) * s.count(ch) for ch in '123456789') if 'add up' in q else s.count(str(l[2]))
@functools.lru_cache(None)
def big(n): return max([n] + [i * big(n - i) for i in range(1, n)])
@c(T + '3')
def _(q): return big(I(q)[0])
@c(T + '4')
def _(q): a, n = I(q); return int(str(a ** n)[-1])
@c(T + '5')
def _(q):
    w, a, b = N(q); dry, lo, hi = w * (1 - a / 100), 0, w
    for _ in range(100): m = (lo + hi) / 2; lo, hi = (m, hi) if (m - dry) / max(m, 1e-9) < b / 100 else (lo, m)
    return lo
@c(T + '6')
def _(q):
    col, n = [WORD[w] for w in re.findall(r'\b(one|two|three|four|five|six)\b', q)][:2]; most = {0: 0}   # most[p]: the most socks you can hold with p pairs
    for _ in range(col): most = {p: max(most[a] + s for a in most for s in range(2 * n + 2) if a + s // 2 == p) for p in range(n + 1) if any(a <= p for a in most)}
    return 1 + max(v for p, v in most.items() if p < n)
@c(T + '7')
def _(q): _, n, s = I(q); return only([x for x in range(1, n + 1) if sum(range(1, n + 1)) - x == s], q)
@c(T + '8')
def _(q):
    seen = set(); a, b = I(q)[:2]
    for _ in range(300):
        x, y = a, b
        while x + y > 1: two = random.sample('B' * x + 'W' * y, 2); w = two.count('W'); x, y = (x - 1, y) if w == 0 else (x + 1, y - 2) if w == 2 else (x - 1, y)
        seen.add('White' if y else 'Black')
    return seen.pop() + ', every time' if len(seen) == 1 else seen

bad, done = [], 0
for k, qs in d['fresh'].items():
    _, name, i = k.split('|'); f = C.get(f'{name}|{i}')
    if name + '|' not in (S, P, H, T): continue
    if not f: bad.append(('no check', k)); continue
    slack = {P + '5': .004, P + '9': .05, H + '5': 1e-3, S + '5': .02}.get(f'{name}|{i}', 0)
    for q in qs:
        done += 1; v = f(q['q'])
        if q['k'] == 'mc': ok = q['opts'][q['a']] == v
        else: ok = not isinstance(v, (tuple, str)) and abs(float(v) - q['val']) <= max(1e-6, slack, .004 if name + '|' == P and i != '10' else 0) and re.sub(r'[^\d./]', '', q['ans'].split('≈')[0]) != ''
        if not ok: bad.append((k, q['q'], 'app', q.get('val', q.get('a')), 'here', v))
        said = q['ans'].split('≈')[-1] if q['k'] == 'type' else ''; n = [float(Fr(x.replace(',', ''))) for x in re.findall(r'[\d,.]+(?:/\d+)?', said)]
        if n and abs(n[0] - q['val']) > max(.006 * abs(q['val']), .006, .5 if 'about' in said and abs(q['val']) > 5 else 0): bad.append((k, 'shown answer', said, q['val']))
# the ones written once
def tri(): x = np.sort(rng.random((RUNS * 4, 2)), axis=1); return float((np.max([x[:, 0], x[:, 1] - x[:, 0], 1 - x[:, 1]], axis=0) < .5).mean())
def curse(): w = rng.random(RUNS) * 100; return max(range(0, 151, 5), key=lambda b: float(((1.5 * w - b) * (w <= b)).mean()))
def hats():
    worst = 100
    for t in range(200):
        h = [random.randint(0, 1) for _ in range(100)] if t else [1] * 100; said = [sum(h[1:]) % 2]     # 1 is red, h[0] is at the back
        for i in range(1, 100): said.append((said[0] - sum(said[1:i]) - sum(h[i + 1:])) % 2)
        worst = min(worst, sum(a == b for a, b in zip(said[1:], h[1:])))
    return worst
def hands(): g = [(11 * t) % 43200 for t in range(86400)]; return sum(g[t] > g[t + 1] for t in range(86399)) + 1    # the last one is midnight
def empties():
    full, empty, drunk = 15, 0, 0
    while full: drunk += full; empty += full; full, empty = empty // 3, empty % 3
    return drunk
fixed = {'You snap a stick': (tri, .004), 'A seller knows': (curse, 0), 'A hundred people': (hats, 0), 'How many times a day': (hands, 0), 'A shop swaps': (empties, 0)}
for q in d['extra']['chance2']:
    if isinstance(q, dict):
        for w, (f, slack) in fixed.items():
            if q['q'].startswith(w):
                done += 1; v = f()
                if abs(v - q['val']) > slack + 1e-9: bad.append((q['q'], q['val'], v))
print(done, 'puzzles checked, bad', len(bad)); seen = set()
for b in bad:
    if b[0] not in seen: seen.add(b[0]); print('BAD', b)
sys.exit(1 if bad else 0)
