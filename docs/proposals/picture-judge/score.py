# Prints the tables in ../picture-judge.md from results.json and targets.json.
# results.json: for each target, each model's three readings, each the union of
# fault names over the target's pictures. Run: python3 score.py
import json, os
here = os.path.dirname(os.path.abspath(__file__))
T = {t['tag']: t for t in json.load(open(os.path.join(here, 'targets.json')))}
R = json.load(open(os.path.join(here, 'results.json')))
models = list(next(iter(R.values())))
MODELS = models + ['both']

def flags(m, t):
    if m == 'both':
        return flags(models[0], t) and flags(models[1], t)
    return sum(bool(r) for r in R[t][m]) >= 2  # majority of three readings

def pct(a, b):
    return f"{a}/{b} ({round(100 * a / b) if b else 0}%)"

print('## Any fault named, by majority of three readings')
print('| | ' + ' | '.join(MODELS) + ' |\n|---|' + '---|' * len(MODELS))
for kind in ('faulty', 'fine', 'after'):
    ts = [t for t in R if T[t]['kind'] == kind]
    print(f'| {kind} | ' + ' | '.join(pct(sum(flags(m, t) for t in ts), len(ts)) for m in MODELS) + ' |')

print('\n## Single readings')
print('| | ' + ' | '.join(models) + ' |\n|---|' + '---|' * len(models))
for kind in ('faulty', 'fine', 'after'):
    ts = [t for t in R if T[t]['kind'] == kind]
    print(f'| any fault, {kind} | ' + ' | '.join(pct(sum(bool(r) for t in ts for r in R[t][m]), 3 * len(ts)) for m in models) + ' |')
ts = [t for t in R if T[t]['kind'] == 'faulty']
print('| its own fault named, faulty | ' + ' | '.join(pct(sum(T[t]['fault'] in r for t in ts for r in R[t][m]), 3 * len(ts)) for m in models) + ' |')

print('\n## Pairs: the faulty target flagged and its after target not ("both": both models flag the target)')
pairs = [(f"faulty-{T[t]['case']}", t) for t in R if T[t]['kind'] == 'after' and f"faulty-{T[t]['case']}" in R]
for m in MODELS:
    sep = [f for f, a in pairs if flags(m, f) and not flags(m, a)]
    same = [f for f, a in pairs if flags(m, f) and flags(m, a)]
    rev = [f for f, a in pairs if flags(m, a) and not flags(m, f)]
    print(f'- {m}: {len(sep)} of {len(pairs)} told apart {sep}; both flagged {same}; only after flagged {rev}')
each = [f for f, a in pairs if all(flags(m, f) and not flags(m, a) for m in models)]
print(f'- each model on its own: {len(each)} of {len(pairs)} told apart {each}')

print('\n## By fault (faulty targets; readings that named any fault / its own fault, of 3 per target)')
print('| fault | targets | ' + ' | '.join(models) + ' |\n|---|---|' + '---|' * len(models))
for f in sorted({T[t]['fault'] for t in ts}):
    fs = [t for t in ts if T[t]['fault'] == f]
    cells = []
    for m in models:
        a = sum(bool(r) for t in fs for r in R[t][m]); e = sum(f in r for t in fs for r in R[t][m])
        cells.append(f'{a} / {e} of {3 * len(fs)}')
    print(f'| {f} | {len(fs)} | ' + ' | '.join(cells) + ' |')

print('\n## Names given on fine targets (false alarms, all readings)')
for m in models:
    c = {}
    for t in R:
        if T[t]['kind'] == 'fine':
            for r in R[t][m]:
                for n in r: c[n] = c.get(n, 0) + 1
    print(f'- {m}: ' + ', '.join(f'{n} {k}' for n, k in sorted(c.items(), key=lambda x: -x[1])))

P = json.load(open(os.path.join(here, 'pictures.json')))
print('\n## Disagreement between the three readings of one picture')
for m in models:
    ps = P[m]
    a = sum(len({bool(r) for r in v}) > 1 for v in ps.values())
    s = sum(len({tuple(r) for r in v}) > 1 for v in ps.values())
    print(f'- {m}: fault or none differs on {pct(a, len(ps))} pictures; the set of names differs on {pct(s, len(ps))}')

print('\n## Stricter: both models, by majority of three, give the same name on the same picture')
from collections import Counter
def named(m, pic):
    c = Counter(n for r in P[m][pic] for n in set(r))
    return {n for n, k in c.items() if k >= 2}
strict = {}
for pic in P[models[0]]:
    agreed = set.intersection(*(named(m, pic) for m in models))
    if agreed: strict.setdefault(pic.split('__')[2], set()).update(agreed)
for kind in ('faulty', 'fine', 'after'):
    ks = [t for t in R if T[t]['kind'] == kind]
    hit = sorted((t for t in ks if t in strict), key=lambda t: int(t.split('-')[1]))
    print(f'- {kind}: {pct(len(hit), len(ks))} ' + ', '.join(f"{t} {'/'.join(sorted(strict[t]))}" for t in hit))
own = [t for t in strict if T[t]['kind'] == 'faulty' and T[t]['fault'] in strict[t]]
print(f'- faulty with its own fault named: {sorted(own)}')
apart = [f for f, a in pairs if f in strict and a not in strict]
print(f'- pairs: faulty doubted and its after not: {apart}')
