import re, gzip, os
from collections import Counter

src = open('work/out/dump.cs', encoding='utf-8', errors='replace').read()
blocks = re.split(r'(?=// Namespace: )', src)
print("total blocks", len(blocks))
names = []
for b in blocks:
    m = re.search(r'^// Namespace: (.*)$', b, re.M)
    ns = m.group(1).strip() if m else ''
    names.append(ns)
for k, v in Counter(names).most_common(80):
    print(v, repr(k))

# Find the block containing RollDiceResponse
for b in blocks:
    if 'struct RollDiceResponse' in b or 'class RollDiceResponse' in b:
        print("FOUND RollDiceResponse block, first lines:")
        print('\n'.join(b.splitlines()[:80]))
        break

with gzip.open('work/publish/audit/dump-full.cs.gz', 'wt', encoding='utf-8') as f:
    f.write(src)

kw = re.compile(r'(RollDice|DiceFace|DiceFaceType|RollAll|RollDiceResponse|RollDiceRequest|RandomEx|WeightedMember|GenerateRandom|Offline|OfflineMode|isOffline|ServerTime|PacketRes|PacketReq|NetReq|NetRes|Serializer|ServerConfig|ServerUrl|Host|Endpoint|ClassicMode|BoardClassic|GameController|RollAnimation|RollState)', re.I)
sel = []
for b in blocks:
    m = re.search(r'^// Namespace: (.*)$', b, re.M)
    ns = m.group(1).strip() if m else ''
    head = '\n'.join(b.splitlines()[:6])
    if kw.search(head) or kw.search(b[:2500]):
        sel.append(b)
joined = ''.join(sel)
print("selected blocks", len(sel), "chars", len(joined))
with gzip.open('work/publish/audit/selected-classes.cs.gz', 'wt', encoding='utf-8') as f:
    f.write(joined)
