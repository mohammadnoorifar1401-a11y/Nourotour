"""Scan AArch64 code in libil2cpp.so for BL/B instructions and report callers of
interesting methods (RNG, roll, network handlers).

Usage: find_callers.py libil2cpp.so script.json out.txt.gz
"""
import bisect
import gzip
import json
import re
import struct
import sys

from elftools.elf.elffile import ELFFile

SO_PATH, SCRIPT_JSON, OUT_PATH = sys.argv[1:4]

INTEREST = re.compile(
    r'^('
    r'dominoshared\.DominoLogic\.DominoHandler\$\$|'
    r'dominoshared\.Utility\$\$(GenerateDominoData|UpdateDominoData|NextFloat|GenerateDominoData|CalculateGameReward)|'
    r'Paeezan\.BSShared\.RandomEx\$\$|'
    r'Paeezan\.BSShared\.RewardTools\$\$|'
    r'Assets\.Scripts\.Gameplay\.Board\$\$(Roll|DoRollOrResetOnClickedLogic|RollOrResetRequest|RollDominoes|SendRollResultFetchRequest|RequestRollRetry|PVEMoreRollsClicked)|'
    r'BoardClassic\$\$|'
    r'DiceRoller\$\$(Roll|RollAllRequest|RollAll|RollResponseRecieved|RollAllResponseRecieved)|'
    r'NetReqHandler\$\$(UpdateGameState|sendFetchRollResultRequest|UpdateGameRollRequest|SendStartGameRequest)|'
    r'NetResHandler\$\$(RollDiceRcieved|RollAllDiceRcieved)|'
    r'PVEGamePopup\$\$|'
    r'Paeezan\.BSShared\.TimeModule\$\$'
    r')'
)

with open(SCRIPT_JSON, encoding='utf-8') as f:
    sj = json.load(f)

methods = []
for m in sj['ScriptMethod']:
    methods.append((int(m['Address']), m['Name']))
methods.sort()
starts = [a for a, _ in methods]
name_at = dict(methods)

def func_of(addr):
    i = bisect.bisect_right(starts, addr) - 1
    if i >= 0:
        return methods[i][0], methods[i][1]
    return None, None

interesting = {a: n for a, n in methods if INTEREST.search(n)}
print('interesting targets:', len(interesting))

with open(SO_PATH, 'rb') as f:
    elf = ELFFile(f)
    segs = []
    for s in elf.iter_segments():
        if s['p_type'] == 'PT_LOAD' and (s['p_flags'] & 1):
            segs.append((s['p_vaddr'], s['p_filesz'], s['p_offset']))
with open(SO_PATH, 'rb') as f:
    raw = f.read()

callers = {}  # target -> set of caller (addr,name)

for va, size, off in segs:
    chunk = raw[off:off + size]
    n = len(chunk) // 4
    words = struct.unpack_from('<%dI' % n, chunk, 0)
    for i, w in enumerate(words):
        op = w & 0xFC000000
        if op == 0x94000000 or op == 0x14000000:  # BL / B
            imm = w & 0x03FFFFFF
            if imm & 0x02000000:
                imm -= 0x04000000
            pc = va + i * 4
            tgt = pc + imm * 4
            if tgt in interesting:
                ca, cn = func_of(pc)
                callers.setdefault(tgt, set()).add((ca, cn))

out = []
for tgt in sorted(callers, key=lambda t: interesting[t]):
    out.append('TARGET 0x%X %s' % (tgt, interesting[tgt]))
    for ca, cn in sorted(callers[tgt]):
        out.append('    caller 0x%X %s' % (ca, cn))
    out.append('')

# also list interesting targets with no callers
called = set(callers)
for tgt in sorted(interesting, key=lambda t: interesting[t]):
    if tgt not in called:
        out.append('TARGET 0x%X %s   (no direct BL/B callers found)' % (tgt, interesting[tgt]))

with gzip.open(OUT_PATH, 'wt', encoding='utf-8') as f:
    f.write('\n'.join(out))
print('callers written:', len(out), 'lines;', len(callers), 'targets called')
