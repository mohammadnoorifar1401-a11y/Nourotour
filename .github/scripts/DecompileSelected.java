// Ghidra headless script: decompile a list of selected functions by address.
// Usage: -postScript DecompileSelected.java /path/to/targets.txt /path/to/out.txt
// targets.txt lines: 0xADDRESS<TAB>name
//@category Audit

import java.io.BufferedReader;
import java.io.FileReader;
import java.io.PrintWriter;

import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;

public class DecompileSelected extends GhidraScript {

    @Override
    public void run() throws Exception {
        String[] args = getScriptArgs();
        if (args.length < 2) {
            println("need args: targetsFile outFile");
            return;
        }
        DecompInterface di = new DecompInterface();
        di.toggleCCode(true);
        di.toggleSyntaxTree(true);
        di.openProgram(currentProgram);

        PrintWriter out = new PrintWriter(args[1], "UTF-8");
        try (BufferedReader br = new BufferedReader(new FileReader(args[0]))) {
            String line;
            while ((line = br.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty()) {
                    continue;
                }
                String[] parts = line.split("\\t", 2);
                String addrStr = parts[0];
                String name = parts.length > 1 ? parts[1] : addrStr;
                Address a = currentProgram.getAddressFactory().getDefaultAddressSpace()
                        .getAddress(addrStr);
                if (a == null) {
                    out.println("=== " + name + " @ " + addrStr + " : bad address");
                    continue;
                }
                Function f = getFunctionAt(a);
                if (f == null) {
                    try {
                        disassemble(a);
                    } catch (Exception e) {
                        // ignore
                    }
                    try {
                        f = createFunction(a, name);
                    } catch (Exception e) {
                        // ignore
                    }
                }
                if (f == null) {
                    out.println("=== " + name + " @ " + addrStr + " : no function");
                    continue;
                }
                out.println();
                out.println("================================================================");
                out.println("FUNCTION " + name + " @ " + a);
                out.println("================================================================");
                DecompileResults res = di.decompileFunction(f, 90, monitor);
                if (res != null && res.decompileCompleted()) {
                    out.println(res.getDecompiledFunction().getC());
                } else {
                    out.println("// decompile failed: " + (res == null ? "null" : res.getErrorMessage()));
                }
            }
        } finally {
            out.close();
            di.dispose();
        }
    }
}
