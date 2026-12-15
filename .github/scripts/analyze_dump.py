import re
import gzip
from collections import Counter

src = open('work/out/dump.cs', encoding='utf-8', errors='replace').read()
blocks = re.split(r'(?=// Namespace: )', src)
print("total blocks", len(blocks))
names = []
rel = []
for b in blocks:
    m = re.search(r'^// Namespace: (.*)$', b, re.M)
    ns = m.group(1).strip() if m else ''
    names.append(ns)
    if ns == '' or ns.startswith('Assets') or 'Paeez' in ns or 'Battleship' in ns:
        rel.append(b)
joined = ''.join(rel)
with gzip.open('work/publish/audit/dump-csharp-relevant.cs.gz', 'wt', encoding='utf-8') as f:
    f.write(joined)
print("relevant chars", len(joined), "of", len(src))
for k, v in Counter(names).most_common(60):
    print(v, repr(k))

kw = re.compile(r'(Dice|Roll|Random|Seed|Shuffle|Generate|Probab|Chance|Luck|Shans)', re.I)
hits = [line for line in src.splitlines() if kw.search(line)]
with gzip.open('work/publish/audit/dump-keyword-hits.txt.gz', 'wt', encoding='utf-8') as f:
    f.write('\n'.join(hits))
print("keyword hit lines", len(hits))
