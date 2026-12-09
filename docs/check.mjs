import {sha256, validateReceipt, compareReceipt, renderReceipt, MAX_JSON_BYTES, MAX_FILE_BYTES} from './browser-receipt.mjs';
const $=id=>document.getElementById(id);
const lang={
 en:{kicker:'RELAYRECEIPT / PRIVATE FILE CHECK',title:'Check before you continue.',lead:'Load a RelayReceipt JSON file, choose the current copies, and see what changed since the handoff. Your files stay on this device.',receipt:'1. Load your receipt',path:'Use the JSON receipt from the CLI or the local RelayReceipt app. This page doesn’t need your chat history.',choose:'Choose receipt JSON',paste:'Or paste receipt JSON',load:'Load receipt',clear:'Clear loaded data',check:'2. Compare current files',scope:'For each tracked path, choose the matching file yourself. Unselected files stay unchecked. This compares bytes, not the quality of your work.',copy:'Copy checked handoff',preview:'Preview Markdown',back:'Back to the example ↗',footer:'No account. No uploads. No browser storage.',unchanged:'Unchanged',changed:'Changed',appeared:'Appeared',unchecked:'Unchecked',thinking:'Checking…',error:'Not checked',bad:'Couldn’t load that receipt. Use an unedited RelayReceipt v1 JSON file under 256 KB.',ready:'Receipt loaded. Select the current copies to check.',cleared:'Loaded data cleared.',tooBig:'Choose a file up to 16 MB.',wrong:'Choose a file with this path’s filename:',readFail:'Couldn’t read this file.',copyOk:'Copied. Review the handoff before sharing it.',copyFail:'Clipboard blocked. Copy the text in Preview Markdown.',notes:'Notes-only receipt. There are no tracked files.',tally:(c,n)=>c+' of '+n+' paths checked'},
 ar:{kicker:'RelayReceipt / فحص محلي للملفات',title:'شيّك قبل لا تكمّل.',lead:'افتح حزمة RelayReceipt بصيغة JSON، واختَر نسخ الملفات الحالية حتى تعرف شنو تغيّر من وقت التسليم. ملفاتك تبقى على جهازك.',receipt:'١. افتح حزمة التسليم',path:'استخدم ملف JSON من السكربت أو واجهة RelayReceipt المحلية. ما تحتاج سجل المحادثة.',choose:'اختَر ملف JSON',paste:'أو الصق نص JSON',load:'افتح الحزمة',clear:'امسح البيانات المفتوحة',check:'٢. قارن الملفات الحالية',scope:'لكل مسار بالحزمة، اختَر الملف المقابل بإيدك. الملف اللي ما تختاره يبقى بدون فحص. المقارنة للمحتوى، مو لجودة الشغل.',copy:'انسخ الحزمة ويا نتيجة الفحص',preview:'عاين نص الحزمة',back:'ارجع للمثال ↗',footer:'بلا حساب، بلا رفع، وبلا تخزين بالمتصفح.',unchanged:'ما تغيّر',changed:'تغيّر',appeared:'ظهر',unchecked:'ما انفحص',thinking:'دا ينفحص…',error:'ما انفحص',bad:'ما گدرت أفتح الحزمة. استعمل ملف RelayReceipt JSON أصلي بالإصدار الأول وحجمه أقل من ٢٥٦ كيلوبايت.',ready:'انفتحت الحزمة. اختَر النسخ الحالية للفحص.',cleared:'انمسحت البيانات المفتوحة.',tooBig:'اختَر ملف ما يزيد حجمه على ١٦ ميغابايت.',wrong:'اختَر ملف اسمه نفس آخر جزء من هالمسار:',readFail:'ما گدرت أقرا هالملف.',copyOk:'تم النسخ. راجع الحزمة قبل لا تشاركها.',copyFail:'ما تم النسخ التلقائي. انسخ النص من المعاينة.',notes:'هاي حزمة ملاحظات، ما بيها ملفات للفحص.',tally:(c,n)=>'انفحص '+c+' من '+n+' مسارات'}
};
let ui='en', receipt=null, current=new Map(), rows=[], epoch=0, refresh=0, notice='', details='', pending=0;
const t=()=>lang[ui];
function say(key,value=''){notice=key;details=value;$('notice').textContent=key?t()[key]+(value?' '+value:''):'';}
function drawRow(row){
 const state=row.status||'unchecked';row.out.dataset.state=state;row.out.textContent=t()[state];
 row.input.setAttribute('aria-label',t().choose+': '+row.path);
}
function setLang(key){
 ui=key; document.documentElement.lang=key; document.documentElement.dir=key==='ar'?'rtl':'ltr';
 for(const btn of ['en','ar']) $(btn).setAttribute('aria-pressed',String(btn===key));
 for(const el of document.querySelectorAll('[data-i]')) el.textContent=t()[el.dataset.i];
 for(const row of rows) drawRow(row);
 say(notice,details); report();
}
async function report(){
 const tick=++refresh;
 if (!receipt){$('markdown').value='';$('count').textContent='';$('copy').disabled=true;return;}
 $('copy').disabled=true;
 const items=[...current.values()];
 try{
  const [check,markdown]=await Promise.all([compareReceipt(receipt,items),renderReceipt(receipt,items)]);
  if(tick!==refresh)return;
  check.results.forEach(({path,change},i)=>{if(!rows[i].blocked){rows[i].status=change;drawRow(rows[i]);}});
  $('count').textContent=rows.length?t().tally(current.size,rows.length):t().notes;
  $('markdown').value=markdown; $('copy').disabled=pending>0;
 }catch{if(tick===refresh)say('bad');}
}
function reset(keepInput=false){
 epoch++; receipt=null;current=new Map();rows=[];pending=0;
 $('rows').replaceChildren();
 if(!keepInput){$('receipt').value='';$('pasted').value='';$('preview').open=false;}
 report();
}
async function load(readText){
 reset(true);say('');const at=epoch;
 try{
  const text=await readText();
  if(new TextEncoder().encode(text).byteLength>MAX_JSON_BYTES) throw Error();
  const incoming=await validateReceipt(JSON.parse(text));
  if(at!==epoch)return;
  receipt=incoming;rows=receipt.manifest.map(buildRow);
  $('rows').replaceChildren(...rows.map(row=>row.el)); say('ready'); await report();
 }catch{if(at===epoch)say('bad');}
}
function buildRow({path}){
 const el=document.createElement('div');el.className='file-row';
 const name=document.createElement('bdi');name.textContent=path;
 const input=document.createElement('input');input.type='file';
 const out=document.createElement('output');out.setAttribute('role','status');
 const row={path,el,input,out,status:'unchecked',blocked:false};drawRow(row);el.append(name,out,input);
 input.addEventListener('change',async()=>{
  const at=epoch, file=input.files[0];current.delete(path);say('');
  if(!file){row.blocked=false;report();return;}
  if(file.name!==path.split('/').at(-1)||file.size>MAX_FILE_BYTES){
   row.blocked=true;row.status='error';drawRow(row);
   say(file.size>MAX_FILE_BYTES?'tooBig':'wrong',file.size>MAX_FILE_BYTES?'':path);
   input.value='';report();return;
  }
  input.disabled=true;pending++;row.blocked=true;row.status='thinking';drawRow(row);report();
  try{
   const digest=await sha256(await file.arrayBuffer());
   if(at!==epoch)return;
   current.set(path,{path,status:'present',sha256:digest,bytes:file.size});row.blocked=false;
  }catch{
   if(at!==epoch)return;
   row.status='error';drawRow(row);say('readFail');
  }finally{
   if(at===epoch){input.disabled=false;pending--;report();}
  }
 });
 return row;
}
$('receipt').addEventListener('change',()=>{
 const file=$('receipt').files[0]; if(!file)return;
 $('pasted').value='';
 load(()=>{if(file.size>MAX_JSON_BYTES)throw Error();return file.text();});
});
$('open').addEventListener('click',()=>{$('receipt').value='';load(()=>$('pasted').value);});
$('clear').addEventListener('click',()=>{reset();say('cleared');});
$('copy').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText($('markdown').value);say('copyOk');}
 catch{$('preview').open=true;$('markdown').focus();$('markdown').select();say('copyFail');}
});
for(const key of ['en','ar']) $(key).addEventListener('click',()=>setLang(key));
setLang(location.hash==='#ar'?'ar':'en');
