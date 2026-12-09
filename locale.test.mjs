import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { arabic, normalizeLocale } from "./locale.mjs";

test("all visible labels and accessibility names have Arabic equivalents", async()=>{
  const html=await readFile(new URL("./index.html",import.meta.url),"utf8");
  const keys=new Set([...html.matchAll(/data-(?:ui|label|placeholder)="([^"]+)"/gu)].map(m=>m[1]));
  assert.ok(keys.size > 40);
  for(const key of keys) assert.match(arabic[key]??"",/\p{Script=Arabic}/u,key);
  assert.match(html,/<html lang="en" dir="ltr">/u);
  assert.equal(normalizeLocale(null),"en");
  assert.equal(normalizeLocale("ar"),"ar");
});
test("clicking language buttons changes direction and UI without clearing notes or packet", async t=>{
  class El {
    constructor(dataset={},text="",attrs={}){this.dataset=dataset;this.textContent=text;this.attrs=attrs;this.events={};this.value="";this.placeholder=attrs.placeholder;}
    addEventListener(name,fn){this.events[name]=fn;}
    getAttribute(name){return this.attrs[name];}
    setAttribute(name,value){this.attrs[name]=value;}
  }
  const docs=new Map();
  const title=new El({ui:"headline"},"Pick up where you left off");
  const output=new El({label:"packet",placeholder:"outputPH"},"",{"aria-label":"Handoff packet",placeholder:"Your packet will appear here."});
  const goal=new El();goal.value="حزمة محفوظة";
  docs.set("output",output);docs.set("goal",goal);
  const dom={documentElement:{},title:"",getElementById(id){if(!docs.has(id))docs.set(id,new El());return docs.get(id);},querySelectorAll(){return [title,output];}};
  const saved=new Map();
  const originalDoc=globalThis.document;
  const storage=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"document",{value:dom,configurable:true});
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)}});
  t.after(()=>{if(originalDoc===undefined)delete globalThis.document;else Object.defineProperty(globalThis,"document",{value:originalDoc,configurable:true});if(storage)Object.defineProperty(globalThis,"localStorage",storage);else delete globalThis.localStorage;});
  await import("./ui.mjs");
  assert.equal(dom.documentElement.dir,"ltr");
  output.value="Existing packet";
  dom.getElementById("lang-ar").events.click();
  assert.equal(dom.documentElement.lang,"ar");
  assert.equal(dom.documentElement.dir,"rtl");
  assert.equal(title.textContent,arabic.headline);
  assert.equal(output.attrs["aria-label"],arabic.packet);
  assert.equal(output.attrs.placeholder,arabic.outputPH);
  assert.equal(saved.get("relayreceipt.interface-language"),"ar");
  assert.equal(goal.value,"حزمة محفوظة");
  assert.equal(output.value,"Existing packet");
  dom.getElementById("lang-en").events.click();
  assert.equal(dom.documentElement.dir,"ltr");
  assert.equal(title.textContent,"Pick up where you left off");
  assert.equal(output.attrs["aria-label"],"Handoff packet");
  assert.equal(output.value,"Existing packet");
});
