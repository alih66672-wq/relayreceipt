#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { captureManifest, readBoundedJson, readTrackedExcerpts } from "./files.mjs";
import { appendSourceExcerpt, compareReceipt, createReceipt, renderReceipt, validateReceipt } from "./receipt.mjs";

const usage = `RelayReceipt · lightweight AI handoffs with file freshness checks

  relayreceipt capture --brief BRIEF.json --out HANDOFF.json [--root DIR] -- PATH...
  relayreceipt manifest [--root DIR] [--out CURRENT.json] -- PATH...
  relayreceipt verify --receipt HANDOFF.json [--root DIR | --manifest CURRENT.json]
  relayreceipt render --receipt HANDOFF.json [--manifest CURRENT.json]
  relayreceipt share --receipt HANDOFF.json [--root DIR] [--out HANDOFF.md] -- PATH...

share: explicitly includes text from matching tracked files; never uploads.

capture / manifest: reads only explicit paths; receipt output won't overwrite.
verify: 0 = matches; 2 = changed or unchecked; 1 = invalid input or I/O error.
MCP: npm run mcp (local stdio) or npm run mcp:http (loopback HTTP).
`;
const flags = {
  capture: ["brief", "out", "root"], manifest: ["root", "out"],
  verify: ["receipt", "root", "manifest"], render: ["receipt", "manifest"], share: ["receipt", "root", "out"]
};
function print(value) { process.stdout.write(typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n"); }
async function jsonOut(value, path) {
  if (path) await writeFile(path, JSON.stringify(value,null,2)+"\n", {flag:"wx",mode:0o600});
  else print(value);
}
async function main() {
  const [action, ...args] = process.argv.slice(2);
  if (!action || ["--help", "-h", "help"].includes(action) || args.includes("--help")) { print(usage); return; }
  if (!Object.hasOwn(flags, action)) throw new Error("Unknown command. Run --help.");
  const { values: v, positionals } = parseArgs({
    args, strict:true, allowPositionals:true, options:Object.fromEntries(flags[action].map(k => [k, {type:"string"}]))
  });
  if (action === "capture" || action === "manifest") {
    if (action === "capture" && (!v.brief || !v.out)) throw new Error("capture needs --brief and --out");
    const manifest = action === "capture" && !positionals.length ? [] : await captureManifest(v.root ?? ".", positionals);
    return jsonOut(action === "capture" ? createReceipt({brief: await readBoundedJson(v.brief), manifest}) : manifest, v.out);
  }
  if (action==="share") {
    if (!v.receipt) throw new Error("share requires --receipt");
    const receipt=validateReceipt(await readBoundedJson(v.receipt));
    const entries=await readTrackedExcerpts(v.root??".",receipt,positionals);
    let markdown=renderReceipt(receipt)+"\n## Explicitly selected source excerpts\n";
    for(const entry of entries) markdown=appendSourceExcerpt(markdown,entry.path,entry.text);
    if (v.out) await writeFile(v.out,markdown,{flag:"wx",mode:0o600}); else print(markdown);
    return;
  }
  if (!v.receipt || positionals.length || (v.root && v.manifest)) throw new Error("Pass --receipt and no positional paths; choose either --root or --manifest");
  const receipt = validateReceipt(await readBoundedJson(v.receipt));
  const manifest = v.manifest ? await readBoundedJson(v.manifest) : action === "verify"
    ? (receipt.manifest.length ? await captureManifest(v.root ?? ".", receipt.manifest.map(x => x.path)) : []) : undefined;
  if (action === "render") return print(renderReceipt(receipt, manifest));
  const result = compareReceipt(receipt, manifest);
  print(result);
  if (result.status !== "matches") process.exitCode = 2;
}
main().catch(err => { console.error("relayreceipt:", err.code ?? err.message); process.exitCode = 1; });
