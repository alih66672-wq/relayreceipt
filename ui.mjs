import { arabic, messages, normalizeLocale, samples } from "./locale.mjs";
const byId=id=>document.getElementById(id);
const languageKey="relayreceipt.interface-language";
const labels=[...document.querySelectorAll("[data-ui],[data-placeholder],[data-label]")].flatMap(el=>[
  ...(el.dataset.ui?[{el,key:el.dataset.ui,en:el.textContent}]:[]),
  ...(el.dataset.placeholder?[{el,key:el.dataset.placeholder,attr:"placeholder",en:el.placeholder}]:[]),
  ...(el.dataset.label?[{el,key:el.dataset.label,attr:"aria-label",en:el.getAttribute("aria-label")}]:[])
]);
let locale="en", mode="compose", last, statusCode, errorCode, revision=0;
const keys=Object.keys(samples.en);
const simKeys=["setup","assumptions","results","safetyLimits","unverified"];
function setError(code) {
  errorCode=code;byId("error").hidden=!code;byId("error").textContent=code?messages[locale][code]:"";
}
function setStatus(code) {
  statusCode=code;byId("status").textContent=code?messages[locale][code]:"";
}
function applyLocale(language, persist=false) {
  locale=normalizeLocale(language);
  document.documentElement.lang=locale;
  document.documentElement.dir=locale==="ar"?"rtl":"ltr";
  document.title=messages[locale].title;
  for(const {el,key,en,attr} of labels) {
    const text=locale==="ar"?(arabic[key]??en):en;
    if(attr) el.setAttribute(attr,text); else el.textContent=text;
  }
  for(const option of ["en","ar"]) byId("lang-"+option).setAttribute("aria-pressed",String(option===locale));
  setStatus(statusCode);setError(errorCode);
  if(persist) try { localStorage.setItem(languageKey,locale); } catch {}
}
for(const option of ["en","ar"]) byId("lang-"+option).addEventListener("click",()=>applyLocale(option,true));
try { applyLocale(localStorage.getItem(languageKey)); } catch { applyLocale("en"); }
function invalidate(){
  last=undefined;byId("output").value="";byId("copy").disabled=true;byId("download").disabled=true;setStatus();
}
function change(){revision++;invalidate();setError();}
function switchMode(next){
  mode=next;byId("engineering").hidden=next!=="compose";
  for(const name of ["compose","import"]){
    byId(name).disabled=name!==next;byId(name).hidden=name!==next;
    byId("mode-"+name).setAttribute("aria-pressed",String(name===next));
  }
  change();
}
for(const name of ["compose","import"]) byId("mode-"+name).addEventListener("click",()=>switchMode(name));
byId("form").addEventListener("input",change);
byId("example").addEventListener("click",()=>{
  switchMode("compose");
  for(const key of keys) byId(key).value=samples[locale][key];
  byId("goal").focus();
});
const lines=s=>s.split(/\r?\n/u).map(x=>x.trim()).filter(Boolean);
byId("form").addEventListener("submit",async e=>{
  e.preventDefault();setError();invalidate();
  const build=byId("build");build.disabled=true;const snapshot=revision;
  try {
    const data=new FormData(e.currentTarget);let request;
    if(mode==="compose"){
      const brief=Object.fromEntries(keys.map(k=>[k,k==="goal"?data.get(k).trim():lines(data.get(k))]));
      const simulation=Object.fromEntries(simKeys.map(k=>[k,lines(data.get(k))]));
      if(Object.values(simulation).some(values=>values.length>0)) brief.simulation=simulation;
      request={brief};
    } else {
      try {
        request={receipt:JSON.parse(data.get("receipt"))};
        if(data.get("manifest").trim()) request.currentManifest=JSON.parse(data.get("manifest"));
      } catch { throw new Error("invalidJson"); }
    }
    if(data.get("excerpt")?.trim()) request.excerpt=data.get("excerpt");
    const response=await fetch("/preview",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(request)});
    const result=await response.json();
    if(!response.ok) throw new Error(/credential/i.test(result.error)?"credentials":/limit|characters|oversized|KiB|at most/i.test(result.error)?"tooLong":"failed");
    if(snapshot!==revision) return;
    last=result;byId("output").value=result.markdown;
    byId("copy").disabled=false;byId("download").disabled=false;setStatus("ready");
  } catch(error) {
    if(snapshot===revision)setError(Object.hasOwn(messages[locale],error.message)?error.message:"failed");
  } finally {build.disabled=false;}
});
byId("copy").addEventListener("click",async()=>{
  if(!last)return;
  try {await navigator.clipboard.writeText(last.markdown);setStatus("copied");}
  catch {byId("output").focus();byId("output").select();setStatus("selected");}
});
byId("download").addEventListener("click",()=>{
  if(!last)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(last.receipt,null,2)+"\n"],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download="handoff.receipt.json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
