"""Disassemble selected IL2CPP methods (AArch64) with capstone and annotate call targets.

Reads script.json produced by Il2CppDumper, resolves method RVAs, disassembles the
machine code in libil2cpp.so and writes an annotated listing.
"""
import json
import re
import sys
import gzip

from elftools.elf.elffile import ELFFile
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM, CS_ACLASS_ARM64, CS_GRP_CALL, CS_GRP_JUMP, CS_GRP_RET

SO_PATH = sys.argv[1]
SCRIPT_JSON = sys.argv[2]
OUT_PATH = sys.argv[3]

# Patterns (regex) of methods to disassemble
PATTERNS = [
    r'^dominoshared\.DominoLogic\.DominoHandler\$\$(GenerateRandomDomino|\.cctor)$',
    r'^dominoshared\.Utility\$\$(GenerateDominoData|UpdateDominoData|NextFloat|HasRollRetry|CalculateGameReward)$',
    r'^Paeezan\.BSShared\.RandomEx\$\$(Get|GetWithMinMax|GetRandomInt|\.cctor)$',
    r'^Paeezan\.BSShared\.RandomEx\$\$GetRandomMember',
    r'^Paeezan\.BSShared\.RandomEx\$\$GetWeightedRandomMembers',
    r'^Paeezan\.BSShared\.RandomEx\$\$GetRandomMembers',
    r'^Assets\.Scripts\.Gameplay\.Board\$\$(RollOrResetRequest|RollDominoes|DoRollOrResetOnClickedLogic|UpdateDominosFromServer|StartRollResponseTimeoutTimer|SendRollResultFetchRequest|RequestRollRetry|PVEMoreRollsClicked|Roll|OnSubmit|SendScoreToServer|RollAnimationIsFinished)$',
    r'^Assets\.Scripts\.Gameplay\.Board\.<RollAnimationIsFinished>d__203\$\$MoveNext$',
    r'^Assets\.Scripts\.Gameplay\.Board\.<StartRollResponseTimeoutTimer>d__213\$\$MoveNext$',
    r'^NetReqHandler\$\$(UpdateGameState|sendFetchRollResultRequest|UpdateGameRollRequest|SendStartGameRequest)$',
    r'^NetReqHandler\$\$sendRequestToServer<RollDiceRequest>',
    r'^NetResHandler\$\$(RollDiceRcieved|RollAllDiceRcieved)$',
    r'^DiceRoller\$\$(Roll|RollAllRequest|RollAll|RollResponseRecieved|RollAllResponseRecieved|RollAllCountUps|UpdateProgress)$',
    r'^DiceRoller\.<RollAllCountUps>d__86\$\$MoveNext$',
    r'^Domino\$\$(GenerateDominoValues|SetDominoValue)$',
    r'^PVEGamePopup\$\$(OnPurchaseMoreRollsClickec|IsMoreRollsAdAvailable|GrantMoreRollsAdReward)$',
    r'^Board\$\$(RollAnimationIsFinished|SendScoreToServer)$',
]

rx = [re.compile(p) for p in PATTERNS]

with open(SCRIPT_JSON, encoding='utf-8') as f:
    sj = json.load(f)

methods = sj['ScriptMethod']
addr2name = {}
selected = []
for m in methods:
    a = m['Address']
    n = m['Name']
    addr2name.setdefault(a, n)
    if any(r.search(n) for r in rx):
        selected.append(m)

# Also add names for nearby addresses (sorted array for nearest lookup)
sorted_addrs = sorted(addr2name)

with open(SO_PATH, 'rb') as f:
    elf = ELFFile(f)
    segs = []
    for s in elf.iter_segments():
        if s['p_type'] == 'PT_LOAD':
            segs.append((s['p_vaddr'], s['p_filesz'], s['p_offset']))
    data = f.read() if False else None
    # re-open for raw reading
with open(SO_PATH, 'rb') as f:
    raw = f.read()

def va_to_off(va):
    for v, sz, off in segs:
        if v <= va < v + sz:
            return off + (va - v)
    return None

md = Cs(CS_ARCH_ARM64, CS_MODE_ARM)
md.detail = True

def nearest_name(va):
    import bisect
    i = bisect.bisect_right(sorted_addrs, va) - 1
    if i >= 0:
        d = va - sorted_addrs[i]
        if d <= 0x40:
            return '%s (+0x%x)' % (addr2name[sorted_addrs[i]], d)
    return None

out = []
for m in sorted(selected, key=lambda x: x['Address']):
    va = m['Address']
    name = m['Name']
    sig = m.get('Signature', '')
    off = va_to_off(va)
    out.append('')
    out.append('=' * 100)
    out.append('METHOD %s  VA=0x%x  file_off=%s' % (name, va, hex(off) if off else 'N/A'))
    out.append('SIG %s' % sig)
    out.append('=' * 100)
    if off is None:
        out.append('(no mapping)')
        continue
    code = raw[off:off + 4000]
    count = 0
    for ins in md.disasm(code, va):
        line = '  0x%08x  %-8s %s' % (ins.address, ins.mnemonic, ins.op_str)
        # annotate call/jump targets
        try:
            if ins.group(CS_GRP_CALL) or ins.group(CS_GRP_JUMP):
                for op in ins.operands:
                    if op.type == 2:  # ARM64_OP_IMM
                        tgt = op.imm
                        nm = addr2name.get(tgt) or nearest_name(tgt)
                        if nm:
                            line += '    ; -> %s' % nm
        except Exception:
            pass
        out.append(line)
        count += 1
        # crude function end: RET and we already emitted at least 4 insns and next insn is far (padding)
        if ins.mnemonic == 'ret' and count > 1:
            # peek: stop at first ret only if followed by padding zeros in raw
            nxt = ins.address + ins.size
            o2 = va_to_off(nxt)
            if o2:
                pad = raw[o2:o2 + 8]
                if pad.strip(b'\x00') == b'' or pad == b'':
                    break
            if count > 12:
                # long functions: continue anyway until next ret; allow up to 3 rets (switch stubs)
                pass

with gzip.open(OUT_PATH, 'wt', encoding='utf-8') as f:
    f.write('\n'.join(out))
print('wrote', OUT_PATH, 'methods', len(selected), 'lines', len(out))
