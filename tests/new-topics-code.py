"""Runs every query, program and coding problem in extra-data.js, and compares with the answer given."""
import json, sqlite3, io, contextlib, copy
d = json.load(open(__import__('sys').argv[1])); bad = []
def run(src):
    o = io.StringIO()
    with contextlib.redirect_stdout(o): exec(src, {})
    return o.getvalue().strip()
n = 0
for k, l in d['fresh'].items():
    if k.startswith('cs|'):
        for q in l:
            n += 1; r = run(q['ex']['text'])
            if r != str(q['val']) or q['ans'] != r: bad.append((q['ex']['text'], r, q['val']))
for q in d['extra']['cs']:
    if isinstance(q, dict):
        n += 1; r = run(q['ex']['text']); right = q['opts'][q['a']]
        if r.replace('\n', ', then ') != right: bad.append((q['ex']['text'], r, right))
print(n, 'programs', bad); bad = []
db = sqlite3.connect(':memory:'); db.execute('create table orders(id int, customer text, city text, amount int)'); db.execute('create table customers(name text, joined int)')
db.executemany('insert into orders values(?,?,?,?)', [(1,'Ana','Perth',40),(2,'Ben','Perth',10),(3,'Ana','Sydney',30),(4,'Cy','Sydney',None),(5,'Ben','Perth',20)]); db.executemany('insert into customers values(?,?)', [('Ana',2024),('Ben',2025),('Cy',2025),('Dee',2026)])
for q in d['extra']['dataq']:
    if isinstance(q, dict) and 'sql' in q: r = db.execute(q['sql']).fetchall(); print(len(r), r[:5], '|', q['q'], '=>', q['opts'][q['a']])
for p in d['code']:
    g = {}; exec(p['solution'], g)
    for t in p['tests']:
        r = g[p['fn']](*copy.deepcopy(t['args']))
        if r != t['expected'] or type(r) != type(t['expected']): bad.append((p['id'], t, r))
    compile(p['starter'], p['id'], 'exec')
print(len(d['code']), 'problems', bad)
