import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, realpath, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { checkedPath, MAX_FILE_BYTES, MAX_FILES, MAX_JSON_BYTES, validateManifest } from "./receipt.mjs";

export async function readBoundedJson(path) {
  const handle = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size > MAX_JSON_BYTES) throw new Error("JSON inputs must be regular files under 256 KiB");
    const buffer = Buffer.alloc(MAX_JSON_BYTES + 1);
    let used = 0;
    while (used < buffer.length) {
      const { bytesRead } = await handle.read(buffer, used, buffer.length - used, used);
      if (!bytesRead) break;
      used += bytesRead;
    }
    if (used > MAX_JSON_BYTES) throw new Error("JSON input is too large");
    return JSON.parse(buffer.subarray(0, used).toString("utf8"));
  } finally { await handle.close(); }
}
async function fingerprint(root, path, includeText = false) {
  let current = root;
  let handle;
  try {
    for (const part of path.split("/")) {
      current = resolve(current, part);
      if ((await lstat(current)).isSymbolicLink()) throw new Error("Symlink inputs are not allowed");
    }
    const physical = await realpath(current);
    if (physical !== root && !physical.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error("File escapes the selected root");
    handle = await open(physical, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
    const before = await handle.stat({ bigint: true });
    if (!before.isFile()) throw new Error("Only regular files may be fingerprinted");
    const limit = includeText ? 32 * 1024 : MAX_FILE_BYTES;
    if (before.size > BigInt(limit)) throw new Error(includeText ? "Source file exceeds 32 KiB" : "File exceeds 16 MiB");
    const hash = createHash("sha256");
    let count = 0;
    const chunks=[];
    for await (const chunk of handle.createReadStream({ autoClose: false, end: limit })) {
      count += chunk.length;
      if (count > limit) throw new Error("File exceeded its size limit while reading");
      if (includeText) chunks.push(chunk);
      hash.update(chunk);
    }
    const after = await handle.stat({ bigint: true });
    if (after.size !== before.size || after.mtimeNs !== before.mtimeNs || after.ctimeNs !== before.ctimeNs || before.size !== BigInt(count)) {
      throw new Error("File changed while being read; retry on a stable checkout");
    }
    const entry={path,status:"present",bytes:count,sha256:hash.digest("hex")};
    return includeText ? {...entry,text:new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))} : entry;
  } catch (error) {
    if (error.code === "ENOENT" && !handle) return { path, status: "missing" };
    throw error;
  } finally {
    if (handle) await handle.close();
  }
}
export async function captureManifest(root, inputs) {
  if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > MAX_FILES) throw new Error(`Choose 1–${MAX_FILES} explicit file paths`);
  const list = inputs.map(checkedPath);
  if (new Set(list).size !== list.length) throw new Error("Duplicate input paths");
  const base = await realpath(root);
  if (!(await stat(base)).isDirectory()) throw new Error("The selected root must be a directory");
  const result = [];
  for (const path of list) result.push(await fingerprint(base, path));
  return validateManifest(result);
}

export async function readTrackedExcerpts(root, receipt, paths) {
  if (!Array.isArray(paths)||paths.length<1||paths.length>6||new Set(paths).size!==paths.length)
    throw new Error("Select 1–6 distinct tracked text files");
  const base=await realpath(root);
  if (!(await stat(base)).isDirectory()) throw new Error("The selected root must be a directory");
  const tracked=new Map(receipt.manifest.map(item=>[item.path,item]));
  const results=[];
  let total=0;
  for(const path of paths.map(checkedPath)){
    const expected=tracked.get(path);
    if(expected?.status!=="present") throw new Error("A selected excerpt is not a present file in the receipt");
    const current=await fingerprint(base,path,true);
    if(current.status!=="present"||current.sha256!==expected.sha256||current.bytes!==expected.bytes)
      throw new Error("Source file changed or disappeared. Capture and review a new receipt first.");
    total+=current.bytes;
    if(total>64*1024) throw new Error("Selected excerpts exceed 64 KiB together");
    results.push({path,text:current.text});
  }
  return results;
}
