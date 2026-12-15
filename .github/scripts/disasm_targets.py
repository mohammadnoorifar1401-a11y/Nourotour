"""Disassemble selected AArch64 methods (from targets.txt) inside libil2cpp.so.

Output: gzipped text listing with call-target annotations resolved via script.json.
Usage: disasm_targets.py libil2cpp.so script.json targets.txt out.txt.gz
"""
import bisect
import gzip
import json
import sys

from capstone import Cs, CS_GRP_CALL, CS_GRP_JUMP
try:
    from capstone import CS_ARCH_ARM64, CS_MODE_ARM
except ImportError:  # capstone 4.x
    from capstone.arm64 import CS_ARCH_ARM64, CS_MODE_ARM
from elftools.elf.elffile import ELFFile

SO_PATH, SCRIPT_JSON, TARGETS_TXT, OUT_PATH = sys.argv[1:5]

with open(SCRIPT_JSON, encoding='utf-8') as f:
    sj = json.load(f)

addr2name = {}
for m in sj['ScriptMethod']:
    addr2name.setdefault(int(m['Address']), m['Name'])
for m in sj.get('ScriptMetadataMethod', []):
    addr2name.setdefault(int(m['Address']), 'META:' + m.get('Name', ''))
for i, a in enumerate(sj.get('Addresses', [])):
    addr2name.setdefault(int(a), 'ADDR#%d' % i)

sorted_addrs = sorted(addr2name)

targets = []
with open(TARGETS_TXT, encoding='utf-8') as f:
    for line in f:
        line = line.strip()
        if not line:
            continue
        a, n = line.split('\t', 1)
        targets.append((int(a, 16), n))

# map VA -> next known method address (to bound the function size)
all_method_addrs = sorted(int(m['Address']) for m in sj['ScriptMethod'])


def next_method(va):
    i = bisect.bisect_right(all_method_addrs, va)
    if i < len(all_method_addrs):
        return all_method_addrs[i]
    return va + 0x2000


with open(SO_PATH, 'rb') as f:
    elf = ELFFile(f)
    segs = []
    for s in elf.iter_segments():
        if s['p_type'] == 'PT_LOAD':
            segs.append((s['p_vaddr'], s['p_filesz'], s['p_offset']))
with open(SO_PATH, 'rb') as f:
    raw = f.read()


def va_to_off(va):
    for v, sz, off in segs:
        if v <= va < v + sz:
            return off + (va - v)
    return None


def nearest_name(va):
    i = bisect.bisect_right(sorted_addrs, va) - 1
    if i >= 0:
        d = va - sorted_addrs[i]
        if d <= 0x60:
            return '%s (+0x%x)' % (addr2name[sorted_addrs[i]], d)
    return None


md = Cs(CS_ARCH_ARM64, CS_MODE_ARM)
md.detail = True
out = []
for va, name in targets:
    off = va_to_off(va)
    nxt = next_method(va)
    size = max(0x40, min(0x8000, nxt - va))
    out.append('')
    out.append('=' * 110)
    out.append('METHOD %s  VA=0x%X  size~0x%X  file_off=%s' % (name, va, size, hex(off) if off is not None else 'N/A'))
    out.append('=' * 110)
    if off is None:
        out.append('(unmapped)')
        continue
    code = raw[off:off + size]
    for ins in md.disasm(code, va):
        line = '  0x%08X  %-10s %s' % (ins.address, ins.mnemonic, ins.op_str)
        try:
            if ins.group(CS_GRP_CALL) or ins.group(CS_GRP_JUMP):
                for op in ins.operands:
                    if op.type == 2:  # ARM64_OP_IMM
                        tgt = op.imm
                        nm = addr2name.get(tgt) or nearest_name(tgt)
                        if nm:
                            line += '   ; -> %s' % nm
        except Exception as e:
            pass
        out.append(line)

with gzip.open(OUT_PATH, 'wt', encoding='utf-8') as f:
    f.write('\n'.join(out))
print('disassembled', len(targets), 'methods, lines', len(out))
