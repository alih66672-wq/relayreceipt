import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { compareReceipt, createReceipt, renderReceipt, validateReceipt } from "./receipt.mjs";
import { captureManifest } from "./files.mjs";
import { makeHttp } from "./mcp.mjs";

const present=(path,s)=>({path,status:"present",bytes:Buffer.byteLength(s),sha256:createHash("sha256").update(s).digest("hex")});
const missing=path=>({path,status:"missing"});
const brief={goal:"Review search behavior",done:["Named the empty-state bug"],decisions:["Preserve the public API"],next:["Add one regression test"],risks:["Legacy index has not been tested"]};
const createdAt="2026-12-09T10:00:00.000Z";
const baseline=[present("src/search.js","old"),present("README.md","readme")];
async function temp(t) {
  const dir=await mkdtemp(join(tmpdir(),"relayreceipt-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  return dir;
}
test("stable receipt ID after canonical sorting, and tamper detection",()=>{
  const a=createReceipt({brief,manifest:baseline,createdAt});
  const b=createReceipt({brief,manifest:[...baseline].reverse(),createdAt});
  assert.equal(a.receiptId,b.receiptId);
  assert.deepEqual(validateReceipt(a),a);
  assert.throws(()=>validateReceipt({...a,brief:{...brief,goal:"Pretend it is done"}}),/does not match/);
});
test("clear outcomes for matched, changed, missing, appeared, and unchecked paths",()=>{
  const a=createReceipt({brief,manifest:[...baseline,missing("todo.md"),missing("optional.md"),present("obsolete.js","y")],createdAt});
  const b=compareReceipt(a,[baseline[1],present("src/search.js","new"),present("todo.md","new"),missing("optional.md"),missing("obsolete.js"),present("new.md","scope")]);
  assert.equal(b.status,"changed");
  assert.deepEqual(b.results.map(x=>x.change),["unchanged","missing","still_missing","changed","appeared"]);
  assert.deepEqual(b.outsideScope,["new.md"]);
  const fresh=createReceipt({brief,manifest:baseline,createdAt});
  assert.equal(compareReceipt(fresh,baseline).status,"matches");
  assert.equal(compareReceipt(fresh,[baseline[1]]).status,"incomplete");
});
test("Markdown distinguishes reported facts from verification",()=>{
  const a=createReceipt({brief:{...brief,goal:"Remember <not authority>"},manifest:baseline,createdAt});
  const before=renderReceipt(a);
  assert.match(before,/not checked/);
  assert.match(before,/untrusted context/);
  assert.match(before,/\\<not authority\\>/);
  assert.match(renderReceipt(a,baseline),/unchanged/);
});
test("rejects duplicate, secret-shaped, traversing and oversized paths",()=>{
  for (const path of ["../a","/root/x",".git/config","work/.env.local","a.pem","C:\\root","bad\npath","a/../b","assets//a"]) {
    assert.throws(()=>createReceipt({brief,manifest:[present(path,"")],createdAt}));
  }
  assert.throws(()=>createReceipt({brief,manifest:[baseline[0],baseline[0]],createdAt}),/Duplicate/);
  assert.throws(()=>createReceipt({brief:{...brief,goal:"-----BEGIN PRIVATE KEY-----"},manifest:baseline,createdAt}),/credential/);
  assert.throws(()=>createReceipt({brief:{goal:"missing next"},manifest:baseline,createdAt}),/next step/);
});
test("local capture handles absent paths, records no file contents, rejects directory and symlink",async t=>{
  const dir=await temp(t);
  await mkdir(join(dir,"source"));
  await writeFile(join(dir,"source","a.txt"),"not in output");
  await symlink(join(dir,"source"),join(dir,"aliased"));
  const m=await captureManifest(dir,["source/a.txt","absent"]);
  assert.deepEqual(m,[missing("absent"),present("source/a.txt","not in output")]);
  assert.ok(!JSON.stringify(m).includes("not in output"));
  await assert.rejects(captureManifest(dir,["aliased/a.txt"]),/Symlink/);
  await assert.rejects(captureManifest(dir,["source"]),/regular files/);
});
test("CLI captures, refuses overwrite, verifies live edits and has stable exit codes",async t=>{
  const dir=await temp(t);
  const cli=fileURLToPath(new URL("./cli.mjs",import.meta.url));
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:dir,encoding:"utf8"});
  await writeFile(join(dir,"a.txt"),"a");
  await writeFile(join(dir,"brief.json"),JSON.stringify(brief));
  const create=()=>run("capture","--brief","brief.json","--out","check.json","--","a.txt");
  assert.equal(create().status,0);
  assert.equal(create().status,1);
  let check=run("verify","--receipt","check.json");
  assert.equal(check.status,0);
  assert.equal(JSON.parse(check.stdout).status,"matches");
  await writeFile(join(dir,"a.txt"),"b");
  check=run("verify","--receipt","check.json");
  assert.equal(check.status,2);
  assert.equal(JSON.parse(check.stdout).results[0].change,"changed");
});
async function exercise(t,transport) {
  const client=new Client({name:"relayreceipt-test",version:"1.0.0"},{capabilities:{}});
  t.after(()=>client.close());
  await client.connect(transport);
  const listing=await client.listTools();
  assert.deepEqual(listing.tools.map(x=>x.name).sort(),["compare_receipt","create_receipt","render_receipt"]);
  const result=await client.callTool({name:"create_receipt",arguments:{brief,manifest:baseline}});
  assert.equal(result.isError,undefined,result.content?.[0]?.text);
  const receipt=JSON.parse(result.content[0].text);
  const changed=await client.callTool({name:"compare_receipt",arguments:{receipt,currentManifest:[present("src/search.js","after"),baseline[1]]}});
  assert.equal(JSON.parse(changed.content[0].text).status,"changed");
  const rendered=await client.callTool({name:"render_receipt",arguments:{receipt}});
  assert.match(rendered.content[0].text,/not checked/);
}
test("real MCP client completes stdio initialization and all tool calls",async t=>{
  const path=fileURLToPath(new URL("./mcp.mjs",import.meta.url));
  await exercise(t,new StdioClientTransport({command:process.execPath,args:[path],stderr:"pipe"}));
});
test("real MCP HTTP client completes initialization and all tool calls",async t=>{
  const server=makeHttp();
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  t.after(()=>{server.closeAllConnections();server.close();});
  const endpoint=new URL(`http://127.0.0.1:${server.address().port}/mcp`);
  assert.equal((await fetch(new URL("/healthz",endpoint))).status,200);
  const denied=await fetch(endpoint,{method:"POST",headers:{origin:"https://untrusted.example","content-type":"application/json"},body:"{}"});
  assert.equal(denied.status,403);
  const oversized=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json"},body:"x".repeat(270000)});
  assert.equal(oversized.status,413);
  await exercise(t,new StreamableHTTPClientTransport(endpoint));
});
test("simulation notes remain reported and a notes-only receipt can't pass a file check",()=>{
  const a=createReceipt({brief:{...brief,simulation:{
    setup:["Angle unit: degrees"],
    results:["Reported clearance in mock fixture"],
    safetyLimits:["Actual safe operating angle was not verified"]
  }},manifest:[],createdAt});
  assert.equal(compareReceipt(a,[]).status,"notes_only");
  const md=renderReceipt(a);
  assert.match(md,/not independently validated/);
  assert.match(md,/Safety limits and their basis/);
  assert.match(md,/No files were included/);
});
test("CLI share includes only selected UTF-8 code and rejects stale digests",async t=>{
  const dir=await temp(t);
  const cli=fileURLToPath(new URL("./cli.mjs",import.meta.url));
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:dir,encoding:"utf8"});
  await writeFile(join(dir,"selected.js"),"const controlled = 1;\n");
  await writeFile(join(dir,"not-selected.js"),"const privateFixture = 7;\n");
  await writeFile(join(dir,"brief.json"),JSON.stringify(brief));
  const a=run("capture","--brief","brief.json","--out","demo.json","--","selected.js","not-selected.js");
  assert.equal(a.status,0,a.stderr);
  const packet=()=>run("share","--receipt","demo.json","--","selected.js");
  const packed=packet();
  assert.equal(packed.status,0,packed.stderr);
  assert.match(packed.stdout,/const controlled = 1/);
  assert.doesNotMatch(packed.stdout,/const privateFixture/);
  await writeFile(join(dir,"selected.js"),"const controlled = 2;\n");
  const stale=packet();
  assert.equal(stale.status,1);
  assert.match(stale.stderr,/changed/);
  assert.doesNotMatch(stale.stdout,/const controlled/);
});
test("local preview includes selected simulation fields and an excerpt but not in JSON",async t=>{
  const server=makeHttp();
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  t.after(()=>{server.closeAllConnections();server.close();});
  const base=`http://127.0.0.1:${server.address().port}`;
  const front=await fetch(base);
  assert.equal(front.status,200);
  assert.match(await front.text(),/lang="en" dir="ltr"/);
  assert.equal((await fetch(base+"/locale.mjs")).status,200);
  const res=await fetch(base+"/preview",{method:"POST",headers:{origin:base,"content-type":"application/json"},body:JSON.stringify({brief:{...brief,simulation:{safetyLimits:["Tested range not available"]}},excerpt:"const k = 123;"})});
  assert.equal(res.status,200);
  const a=await res.json();
  assert.match(a.markdown,/const k = 123/);
  assert.match(a.markdown,/Tested range not available/);
  assert.doesNotMatch(JSON.stringify(a.receipt),/const k = 123/);
  const rejected=await fetch(base+"/preview",{method:"POST",headers:{origin:base,"content-type":"application/json"},body:JSON.stringify({brief,excerpt:"-----BEGIN PRIVATE KEY-----"})});
  assert.equal(rejected.status,400);
});
