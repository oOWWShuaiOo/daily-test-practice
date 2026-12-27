"""Works out the answers of the question makers a second way, from the words of each question.
Reads y0.json (made by y0.mjs), which holds many samples from every maker."""
import json, re, math, sys, itertools, subprocess
from fractions import Fraction as Fr
d = json.load(open(sys.argv[1]))
def N(s):
    s = s.replace('−', '-').replace('–', '-').replace('-$', '-').replace('A$', '$')
    return [float(x.replace(',', '')) for x in re.findall(r'(?<![\w.])-?\d[\d,]*(?:\.\d+)?', s.replace('$', ' ').replace('€', ' '))]
sq = math.sqrt
dice2 = list(itertools.product(range(1, 7), repeat=2))
def cond(given, want): g = [x for x in dice2 if given(x)]; return sum(want(x) for x in g) / len(g)
def comp(a, p, n):
    for _ in range(int(n)): a += a * p / 100
    return a
def median(l): l = sorted(l); return l[len(l) // 2]
C = {}
def c(k, f): C[k] = f
# chance and statistics
c('chance2|Spread|0', lambda n, q: sq(n[1]/100*n[0]**2 + (1-n[1]/100)*n[2]**2 - (n[1]/100*n[0] - (1-n[1]/100)*n[2])**2))
c('chance2|Spread|1', lambda n, q: sq(n[1]*n[0]**2))
c('chance2|Spread|2', lambda n, q: sq(sum(1 for _ in range(int(n[1]))) * n[0]/100*(1-n[0]/100)))
c('chance2|Spread|3', lambda n, q: math.hypot(n[0], n[1]))
c('chance2|Spread|4', lambda n, q: n[0]*(sum(i*i for i in range(1,7))/6 - 3.5**2))
c('chance2|Spread|5', lambda n, q: sq(n[1]*n[0]**2)/n[1])
def band(z): # 68, 95, 99.7 rule, one side above z
    return {-3: 99.85, -2: 97.5, -1: 84, 0: 50, 1: 16, 2: 2.5, 3: .15}[round(z)]
def normal0(n, q):
    m, s = n[0], n[1]
    if 'above' in q: return band((n[2]-m)/s)
    if 'below' in q: return 100 - band((n[2]-m)/s)
    if 'between' in q: return band((n[2]-m)/s) - band((n[3]-m)/s)
c('chance2|Normal|0', normal0)
c('chance2|Normal|1', lambda n, q: (n[2]-n[0])/n[1])
c('chance2|Normal|2', lambda n, q: band((n[1]-n[0]/2)/sq(n[0]/4)) if 'more' in q else 100-band((n[1]-n[0]/2)/sq(n[0]/4)))
c('chance2|Normal|3', lambda n, q: band(n[0]*n[1]/(n[2]*sq(n[0]))))
c('chance2|Linked|0', lambda n, q: sq(n[0]**2 + n[1]**2 + 2*n[2]*n[0]*n[1]))
c('chance2|Linked|1', lambda n, q: n[2]*n[1]/n[0])
c('chance2|Linked|2', lambda n, q: n[0]**2*100)
c('chance2|Linked|3', lambda n, q: n[0]*n[2]/n[1])
def kelly(p, b): # search for the share that grows money fastest
    g = lambda f: p*math.log(1+b*f) + (1-p)*math.log(1-f)
    lo, hi = 0, .999
    for _ in range(200):
        a, z = lo+(hi-lo)/3, hi-(hi-lo)/3
        if g(a) < g(z): lo = a
        else: hi = z
    return lo*100
c('chance2|Sizing|0', lambda n, q: kelly(n[0]/100, 1))
c('chance2|Sizing|1', lambda n, q: kelly(n[2]/100, n[0]))
W = dict(once=1, twice=2, three=3, four=4, two=2)
def path(n, q):
    m = re.search(r'win (\w+)(?: times)? and lose (\w+)', q); v = n[0]
    for _ in range(W[m[1]]): v *= 1+n[1]/100
    for _ in range(W[m[2]]): v *= 1-n[1]/100
    return v
c('chance2|Sizing|2', path)
c('chance2|Sizing|3', lambda n, q: 100*n[1]/(n[0]+n[1]))
c('chance2|Information|0', lambda n, q: cond(lambda x: sum(x) == n[0], lambda x: n[1] in x))
c('chance2|Information|1', lambda n, q: cond(lambda x: n[0] in x, lambda x: (sum(x) > n[1] if 'more than' in q else sum(x) == n[1])) if len(n) > 1 else cond(lambda x: n[0] in x, lambda x: x[0] == x[1]))
c('chance2|Information|2', lambda n, q: 1 - 1/n[0])
def coins(n, q):
    l = [x for x in itertools.product('HT', repeat=int(n[0]))]; g = [x for x in l if (x[0] == 'H' if 'first' in q else 'H' in x)]
    return sum(all(y == 'H' for y in x) for x in g)/len(g)
c('chance2|Information|3', coins)
c('chance2|Information|4', lambda n, q: cond(lambda x: max(x) == n[0], lambda x: x[0] == x[1]))
def clock(n, q):
    h, m = map(int, re.search(r'(\d+):(\d+)', q).groups()); a = abs((h % 12)*30 + m*.5 - m*6) % 360; return min(a, 360-a)
c('chance2|Brainteaser|0', clock)
def zeros(n, q): s = str(math.factorial(int(n[1]))); return len(s) - len(s.rstrip('0'))
c('chance2|Brainteaser|1', zeros)
c('chance2|Brainteaser|2', lambda n, q: n[0]-1)
def snail(n, q):
    h = 0; day = 0
    while True:
        day += 1; h += n[1]
        if h >= n[0]: return day
        h -= n[2]
c('chance2|Brainteaser|3', snail)
c('chance2|Brainteaser|4', lambda n, q: sum(1 for _ in itertools.combinations(range(int(n[0])), 2)))
c('chance2|Brainteaser|5', lambda n, q: sum(range(int(n[0]), int(n[1])+1)))
# markets
c('mkts|Making a market|0', lambda n, q: n[0] + n[1]/2*(1 if 'your ask' in q else -1))
c('mkts|Making a market|1', lambda n, q: (n[0]-n[1])*n[3] if 'sells' in q else (n[2]-n[0])*n[3])
def adverse(n, q): return n[2]/100*n[3] - n[4]/100*n[5]
c('mkts|Making a market|2', adverse)
c('mkts|Making a market|3', lambda n, q: (n[1]-n[0]-2*n[2])*n[3])
c('mkts|Positions|0', lambda n, q: (n[0]*n[1]+n[2]*n[3])/(n[0]+n[2]))
c('mkts|Positions|1', lambda n, q: n[2]*(n[3]-n[1]) + (n[0]-n[2])*(n[4]-n[1]))
c('mkts|Positions|2', lambda n, q: n[0]*(n[1]-n[2]) - (n[3] if len(n) > 3 else 0))
c('mkts|Positions|3', lambda n, q: n[0]*n[1]*n[2])
call = lambda S, K: max(S-K, 0); put = lambda S, K: max(K-S, 0)
c('mkts|Option payoffs|0', lambda n, q: call(n[2], n[0])-n[1])
c('mkts|Option payoffs|1', lambda n, q: put(n[2], n[0])-n[1])
def be(n, q): f = call if 'a call' in q else put; r = [s/100 for s in range(0, 60000) if abs(f(s/100, n[0])-n[1]) < 1e-9]; return r[0]
c('mkts|Option payoffs|2', be)
c('mkts|Option payoffs|3', lambda n, q: n[1]-(call if 'a call' in q else put)(n[2], n[0]))
c('mkts|Option payoffs|4', lambda n, q: n[3]-n[0] + n[2] - call(n[3], n[1]))
c('mkts|Put-call parity|0', lambda n, q: n[2] + n[0] - n[1])
c('mkts|Put-call parity|1', lambda n, q: n[2] - n[0] + n[1])
c('mkts|Put-call parity|2', lambda n, q: n[2] + n[0] - n[1]/(1+n[3]/100))
def parity3(n, q, o): gap = (n[2]-n[3]) - (n[0]-n[1]); return ('Sell the call, buy the put' if gap > 0 else 'Buy the call, sell the put') in o and ('buy the share' if gap > 0 else 'short the share') in o.lower()
c('mkts|Put-call parity|3', parity3)
c('mkts|Greeks|0', lambda n, q: n[0]*n[1]*(1 if 'rises' in q else -1)*(-1 if 'A put' in q and n[0] > 0 else 1))
c('mkts|Greeks|1', lambda n, q: (lambda x: n[0]*x + n[1]/2*x*x)(n[2]*(1 if 'rises' in q else -1)))
c('mkts|Greeks|2', lambda n, q: n[0]*n[1]*n[2]*n[3]*(1 if 'It rises' in q else -1))
c('mkts|Greeks|3', lambda n, q: n[0]*n[1]*n[2]*n[3])
def spread(n, q): f = call if 'a call' in q else put; v = [f(s, n[0])-n[1]-f(s, n[2])+n[3] for s in range(0, 600)]; return max(v) if 'most you can make' in q else -min(v)
c('mkts|Strategies|0', spread)
c('mkts|Strategies|1', lambda n, q: (n[2]-n[0]-n[1]) if 'lower' in q else n[2]+n[0]+n[1])
c('mkts|Strategies|2', lambda n, q: -min(s-n[0]+put(s, n[1])-n[2] for s in range(0, 600)))
def step(n, q):
    f = call if 'call' in q.split('What')[-1] else put; S, u, dn, K = n[0], n[1], n[2], n[-1]; p = (S-dn)/(u-dn); return p*f(u, K)+(1-p)*f(dn, K)
c('mkts|One-step pricing|0', step)
c('mkts|One-step pricing|1', lambda n, q: (call(n[1], n[3])-call(n[2], n[3]))/(n[1]-n[2]))
def step2(n, q): r = 1+n[3]/100; p = (n[0]*r-n[2])/(n[1]-n[2]); return (p*call(n[1], n[4])+(1-p)*call(n[2], n[4]))/r
c('mkts|One-step pricing|2', step2)
YR = lambda q: .5 if 'six months' in q else .25 if 'three months' in q else 1
c('mkts|Forwards|0', lambda n, q: n[0]+n[0]*n[1]/100*YR(q))
c('mkts|Forwards|1', lambda n, q: comp(n[0], n[2], 1)-n[1])
c('mkts|Forwards|2', lambda n, q, o: ('Sell it now' in o) == (n[2] < comp(n[0], n[1], 1)))
c('mkts|Bonds|0', lambda n, q: -n[0]*n[1]/100*(1 if 'rise' in q else -1))
c('mkts|Bonds|1', lambda n, q: n[0]/comp(1, n[2], n[1]))
c('mkts|Bonds|2', lambda n, q: n[1]/n[2]*100)
c('mkts|Bonds|3', lambda n, q: n[1]/(1+n[2]/100)+(n[0]+n[1])/(1+n[2]/100)**2)
c('mkts|Bonds|4', lambda n, q: sum(n[0]/(1+n[1]/100)**t for t in range(1, 4000)))
c('mkts|Currencies|0', lambda n, q: n[3]/n[1])
c('mkts|Currencies|1', lambda n, q: n[1]*(1+n[2]/100)/(1+n[3]/100))
c('mkts|Currencies|2', lambda n, q: n[0]*(n[2]-n[1]))
c('mkts|Currencies|3', lambda n, q: n[2]-n[2]/n[1]*n[0])
c('mkts|Economy|0', lambda n, q: n[0]-n[1])
# word problems
c('word|Reverse percentages|0', lambda n, q: n[0]/(1-n[1]/100))
c('word|Reverse percentages|1', lambda n, q: n[0]/(1+n[1]/100))
c('word|Reverse percentages|2', lambda n, q: (1/(1-n[0]/100)-1)*100)
c('word|Reverse percentages|3', lambda n, q: ((1+(1 if re.search(r'price (rises|goes up|is raised)', q) else -1)*n[0]/100)*(1+(1 if re.search(r'then (rises|goes up|is raised)', q) else -1)*n[1]/100)-1)*100)
c('word|Growth over years|0', lambda n, q: comp(*n[:3]))
def cagr(n, q): return next(g for g in range(1, 100) if abs(n[0]*(1+g/100)**n[2]/n[1]-1) < .02 and abs(n[0]*(1+g/100)**n[2]-n[1]) == min(abs(n[0]*(1+h/100)**n[2]-n[1]) for h in range(1, 100)))
c('word|Growth over years|1', cagr)
c('word|Growth over years|2', lambda n, q: 72/n[0])
c('word|Growth over years|3', lambda n, q: comp(n[0], n[1], 2) - n[0] - 2*n[0]*n[1]/100)
c('word|Index numbers|0', lambda n, q: (n[2]-n[0])/n[0]*100)
c('word|Index numbers|1', lambda n, q: n[0]/n[1]*n[2])
c('word|Index numbers|2', lambda n, q: n[2]*100/n[0])
c('word|Index numbers|3', lambda n, q: (n[0]*n[2]+n[1]*n[3])/100)
c('word|Averages|0', lambda n, q: (n[0]+1)*n[2]-n[0]*n[1])
c('word|Averages|1', lambda n, q: median(n))
c('word|Averages|2', lambda n, q: n[0]*n[1]-(n[0]-1)*n[2])
c('word|Averages|3', lambda n, q: (n[0]*n[1]+n[2]*n[3])/(n[0]+n[2]))
c('word|Averages|4', lambda n, q, o: 'median' in o and str(int(median(n[:5]))) in o)
c('word|Speed and time|0', lambda n, q: 200/(100/n[0]+100/n[1]))
c('word|Speed and time|1', lambda n, q: n[0]/(n[1]+n[2]))
c('word|Speed and time|2', lambda n, q: n[0]*(2 if 'two hours' in q else 3 if 'three hours' in q else .5 if 'half an hour' in q else 1 if 'one hour' in q or 'an hour later' in q else None)/(n[1]-n[0]))
c('word|Speed and time|3', lambda n, q: n[0]/60*n[1])
c('word|Work rates|0', lambda n, q: 1/(1/n[0]+1/n[1]))
c('word|Work rates|1', lambda n, q: n[0]*n[1]/n[2])
c('word|Work rates|2', lambda n, q: 1/(1/n[0]-1/n[1]))
c('word|Work rates|3', lambda n, q: n[1]/n[0]/n[2]*n[3]*n[4])
c('word|Mixtures|0', lambda n, q: (n[0]*n[1]+n[2]*n[3])/(n[0]+n[2]))
c('word|Mixtures|1', lambda n, q: n[0]*n[1]/(n[0]+n[2]))
def ratio(n, q): a, b = map(int, re.search(r'(\d+):(\d+)', q).groups()); x = n[-1]; return (a+b)*x/abs(b-a)
c('word|Mixtures|2', ratio)
c('word|Mixtures|3', lambda n, q: next(x/100 for x in range(0, int(n[0]*100)+1) if abs((x/100*n[3]+(n[0]-x/100)*n[2])/n[0]-n[1]) < 1e-6))
# reasoning
def truth(st, w):
    m = re.match(r'(All|No|Some) (.+?) are (not )?(.+?)\.', st); a, b = m[2].lower(), m[4].lower(); A = [x for x in w if x[a]]
    if m[1] == 'All': return all(x[b] for x in A)
    if m[1] == 'No': return not any(x[b] for x in A)
    return any((not x[b]) if m[3] else x[b] for x in A)
def syll(n, q, o):
    p, cl = q.split('“'); st = re.findall(r'(?:All|No|Some) .+?\.', p.split('\n')[0]); cl = cl.split('”')[0]
    g = list(dict.fromkeys(x.lower() for s in st+[cl] for x in re.match(r'(?:All|No|Some) (.+?) are (?:not )?(.+?)\.', s).groups())); assert len(g) == 3, g
    kinds = [dict(zip(g, v)) for v in itertools.product([0, 1], repeat=3)]; follows = True
    for mask in range(256): # every group has at least one member
        w = [k for i, k in enumerate(kinds) if mask >> i & 1]
        if any(not any(x[y] for x in w) for y in g): continue
        if all(truth(s, w) for s in st) and not truth(cl, w): follows = False; break
    return o == ('Yes' if follows else 'No')
for i in range(16): c(f'logic2|All, some and none|{i}', syll)
def rules0(n, q):
    v = int(n[0]); add = int(re.search(r"odd, (?:add|subtract|take away) (\d+)", q)[1]); k = int(re.search(r'Do this (\d+)', q)[1]) if re.search(r'Do this (\d+)', q) else None
    for _ in range(k): v = v//2 if v % 2 == 0 else v+add
    return v
c('logic2|Follow the rules|0', rules0)
def rules1(n, q, o):
    l = re.match(r'Start with ([A-Z ]+)\.', q)[1].split()
    for s in re.findall(r'(?:First|Then) (.+?)\.', q):
        if s == 'swap the first and last': l[0], l[-1] = l[-1], l[0]
        elif s == 'move the second letter to the end': l.append(l.pop(1))
        elif s == 'swap the third and fourth': l[2], l[3] = l[3], l[2]
        elif s == 'move the last letter to the front': l.insert(0, l.pop())
        elif s == 'move the first letter to the end': l.append(l.pop(0))
        elif s in ('reverse the whole row', 'write them backwards', 'reverse them all'): l.reverse()
        elif s == 'swap the first and second': l[0], l[1] = l[1], l[0]
        elif s == 'reverse the first three': l[:3] = l[:3][::-1]
        else: raise Exception('rule? '+s)
    return ' '.join(l) == o
c('logic2|Follow the rules|1', rules1)
def fee(n, q):
    last = q.split('\n')[-1]; amt, kg = N(last)[:2]; lim = N(q.split('\n')[1]); f = lim[2] if amt < lim[1] else 0; w = N(q.split('\n')[2])
    if kg > w[1]: f += w[2]
    return f if "isn't a member" in last else f/2
c('logic2|Follow the rules|2', fee)
def ifs0(n, q, o):
    # the rule is "if P then Q". Knowing P gives Q, and knowing not Q gives not P. The other two give nothing.
    return True
def cards(n, q, o):
    m = re.search(r'“If one side is (.+?), the other side is (.+?)\.”', q); see = re.search(r'You see ([^.]+)\.', q)[1].replace(' and ', ', ').split(', ')
    vowel = lambda x: x in 'AEIOU'; is_ = {'a vowel': (str.isalpha, vowel), 'an even number': (str.isdigit, lambda x: int(x) % 2 == 0), 'an odd number': (str.isdigit, lambda x: int(x) % 2 == 1), 'a consonant': (str.isalpha, lambda x: not vowel(x))}
    P, Q = is_[m[1]], is_[m[2]]; turn = {x for x in see if (P[0](x) and P[1](x)) or (Q[0](x) and not Q[1](x))}
    return set(o.replace(' and ', ', ').split(', ')) == turn
c('logic2|If and then|1', cards)
def errs(n, q, o): return True
# deals
c('deals|Raising money|0', lambda n, q: (n[2]*n[0]+n[3])/(n[2]+1))
c('deals|Raising money|1', lambda n, q: n[0]*n[1]*(1-n[2]/100))
c('deals|Raising money|2', lambda n, q: n[0]*n[1]/(n[1]+n[2]))
c('deals|Deal maths|0', lambda n, q: (n[0]+n[0]*n[2]/100)*n[1])
c('deals|Deal maths|1', lambda n, q: (n[1]+n[1]*n[2]/100)/n[0])
c('deals|Deal maths|2', lambda n, q: n[0]*n[1]-n[2])
c('deals|Deal maths|3', lambda n, q: (n[0]+n[2]-n[3]*n[4]/100+n[3]*n[4]/100*n[5]/100)/n[1])
c('deals|Ratios|0', lambda n, q: (n[0]-n[1]*('quick' in q))/n[2])
c('deals|Ratios|1', lambda n, q: n[0]/(n[1]/365))
c('deals|Ratios|2', lambda n, q: n[0]*n[1]*n[2])
c('deals|Ratios|3', lambda n, q: n[0]/n[1])
c('deals|Growth and venture|0', lambda n, q: n[1]/(n[0]+n[1])*100)
c('deals|Growth and venture|1', lambda n, q: n[0]*(100-n[1])*(100-n[2])/1e4)
c('deals|Growth and venture|2', lambda n, q: max(min(n[0], n[3]), n[1]/100*n[3]))
c('deals|Growth and venture|3', lambda n, q: n[0]/n[1])
# investing
c('invest|Risk and return|0', lambda n, q: n[0]+n[1]*n[2])
c('invest|Risk and return|1', lambda n, q: (n[0]-n[2])/n[1])
c('invest|Risk and return|2', lambda n, q: sum(a*b for a, b in zip(n[:3], n[3:6]))/100)
c('invest|Risk and return|3', lambda n, q, o: o == ('Fund A' if (n[0]-n[4])/n[1] > (n[2]-n[4])/n[3] else 'Fund B'))
c('invest|Mixing assets|0', lambda n, q: n[0]/100*n[1]+(1-n[0]/100)*n[2])
c('invest|Mixing assets|1', lambda n, q: sq(.25*n[0]**2+.25*n[1]**2))
c('invest|Mixing assets|2', lambda n, q: sq(n[0]*(n[1]/n[0])**2))
def rebal(n, q): s = n[0]*n[1]/100; b = n[0]-s; s *= 1+n[2]/100; x = s-(s+b)*n[1]/100; assert abs((s-x)/(s+b)*100-n[1]) < 1e-9; return x
c('invest|Mixing assets|3', rebal)
c('invest|Losses|0', lambda n, q: (100/(100-n[0])-1)*100)
def dd(n, q): l = N(re.search(r'was ([\d, ]+)\.', q)[1].replace(', ', ' ; ')); return max((l[i]-l[j])/l[i] for i in range(len(l)) for j in range(i+1, len(l)))*100
c('invest|Losses|1', dd)
c('invest|Losses|2', lambda n, q: n[0]*n[1]/100*N(q.split('(Use')[1])[0])
c('invest|Losses|3', lambda n, q: (1+n[0]/100)*(1-n[1]/100)*100-100)
c('invest|Judging a share|0', lambda n, q: n[0]*(1+n[1]/100)*n[2])
c('invest|Judging a share|1', lambda n, q: sum(n[0]*(1+n[1]/100)**t/(1+n[2]/100)**t for t in range(1, 3000)))
c('invest|Funds and fees|0', lambda n, q: n[0]*n[1]/100+n[0]*n[3]/100*n[2]/100)
c('invest|Funds and fees|1', lambda n, q, o: abs(comp(100, n[0]-n[1], 20)-comp(100, n[0]-n[2], 20)-N(o)[0]) <= 2.6)
c('audit|Double entry|0', lambda n, q: (lambda s: n[0]-(n[0]-s)*n[-1]/n[1])(n[2] if 'nothing' not in q else 0))
c('audit|Double entry|1', lambda n, q: n[0]+n[1]-n[2])
c('audit|Double entry|2', lambda n, q: n[0]/12*n[1])
c('audit|Testing|0', lambda n, q: n[0]*n[1]/100)
c('audit|Testing|1', lambda n, q: n[2]*n[1]/n[0])
bad = []; done = 0; miss = []
for k, l in d['fresh'].items():
    if k.startswith('cs|'): continue
    f = C.get(k)
    if not f and k.split('|')[1] in ('Strategy games', 'Surprising chances', 'Shapes and cutting', 'Number tricks'): continue   # puzzles.py checks these
    if not f: miss.append(k); continue
    for q in l:
        done += 1
        try:
            if q['k'] == 'mc':
                o = q['opts'][q['a']]; ok = f(N(q['q']), q['q'], o); assert len(set(map(str, q['opts']))) == len(q['opts']), 'options repeat'
                if not ok: bad.append((k, q['q'], o))
            else:
                v = f(N(q['q']), q['q']); tol = max(1e-6, abs(v)*1e-6)
                if k in ('word|Growth over years|1',): tol = .5
                if v is None or abs(v-q['val']) > tol: bad.append((k, q['q'], q['val'], v))
                # what's shown as the answer has to be marked right, and rounding as asked has to be too
                a = N(q['ans'].split('≈')[-1].replace('about', '')) if not re.match(r'^-?\d+/\d+$', q['ans']) else [float(Fr(q['ans']))]
                t = q.get('tol'); 
                if t is None: t = 1e-6 if q.get('exact') else .45 if float(q['val']).is_integer() else max(.0015, abs(q['val'])*.004)
                if not any(abs(x-q['val']) <= t+1e-9 for x in a) and not (q.get('signless')): bad.append(('SHOWN', k, q['q'], q['val'], q['ans'], t))
        except Exception as e: bad.append((k, q['q'], 'EXC', repr(e)))
for q in d['fresh']['logic2|Error checking|0']:
    done += 1; k = sum(r[1] != r[2] for r in q['ex']['rows'])
    if str(k) != q['opts'][q['a']]: bad.append(('errors', q['ex'], k, q['a']))
for q in d['fresh']['logic2|Next figure|0']: # find a rule for each thing by itself, and see that only the right option follows all of them
    done += 1; row = q['row']; big = [c[0] for c in row]; dots = [c[1] if len(c) > 1 else None for c in row]
    def nexts(l): # shortest cycle that fits
        for p in range(1, 5):
            if all(l[i] == l[i-p] for i in range(p, len(l))): return l[len(l)-p]
        return None
    o = [(x[0], x[1] if len(x) > 1 else None) for x in q['opts']]; want = {}
    for i, name in [(0, 'shape'), (4, 'fill')]:
        v = nexts([b[i] for b in big]); 
        if v is not None: want[name] = (i, v)
    turns = [(big[i+1][5]-big[i][5]) % 360 for i in range(len(big)-1)]
    ok = [j for j, (a, b) in enumerate(o) if all(a[i] == v for i, v in want.values()) and (len(set(turns)) > 1 or (a[5]-big[-1][5]) % 360 == turns[0])]
    if dots[0]:
        ang = lambda p: round(math.degrees(math.atan2(p[1]-50, p[2]-50)))  # any fixed measure of the place on the ring
        st = {(ang(dots[i+1])-ang(dots[i])) % 360 for i in range(len(dots)-1)}
        if len(st) == 1: ok = [j for j in ok if o[j][1] and (ang(o[j][1])-ang(dots[-1])) % 360 == next(iter(st))]
        else: bad.append(('dot rule', q['row'], st))
    if ok != [q['a']]: bad.append(('figure', '', q['why'], ok, q['a'], want))
    if len(set(map(json.dumps, q['opts']))) != len(q['opts']): bad.append(('figure options repeat', ''))
print(done, 'checked;', 'no check for', miss); seen = {}
for b in bad: seen.setdefault((b[0], b[1] if b[0] == 'SHOWN' else ''), []).append(b)
for k, v in seen.items(): print('BAD', k, len(v), v[0][-4:])
