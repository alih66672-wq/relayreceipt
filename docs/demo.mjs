export function sweep(step) {
  if (![5, 10, 15].includes(step)) throw new Error("Unsupported step");
  let min={millimeters:Infinity, angle:0};
  for (let angle=0;angle<=60;angle+=step) {
    const radians=angle*Math.PI/180;
    const millimeters=Math.hypot(48-34*Math.cos(radians),15-34*Math.sin(radians))-7;
    if(millimeters<min.millimeters) min={millimeters,angle};
  }
  return {...min,millimeters:Number(min.millimeters.toFixed(2))};
}
const notes="2D point-to-circle clearance; no collision, loads, solver or hardware test.\n";
export function original() {
  const first=sweep(10);
  return {"hinge_sweep.py":"step_deg = 10\n","model-notes.md":notes,"raw_results.csv":`angle_deg,clearance_mm\n${first.angle},${first.millimeters}\n`};
}
export function revised(step=5) {
  sweep(step);
  return {"hinge_sweep.py":`step_deg = ${step}\n`,"model-notes.md":notes};
}
export const baseline=Object.freeze(original());
export const edited=Object.freeze(revised());
export const compare=(before,after)=>Object.keys(before).map(path=>({path,state:!Object.hasOwn(after,path)?"unchecked":before[path]===after[path]?"unchanged":"changed"}));
const EN={
  language:"Interface language",kicker:"INTERACTIVE DEMO · NO SETUP",title:"Don’t start your work over.",lead:"Pick up an example Gemini handoff in ChatGPT. See what changed, review what’s still uncertain, then copy a handoff that any assistant can read.",
  try:"Try the simulation",code:"Source on GitHub ↗", check: "Check your files ↗",diagram:"Illustration of a desk-lamp hinge at two positions",caption:"Desk-lamp hinge · simplified geometry",step:"01 / HANDOFF LAB",work:"See what survives a handoff.",
  scene:"Desk-lamp hinge: live calculation",choose:"Change the angle step and see the file check respond. The browser recalculates the simplified model.",control:"Angle step",snapshots:"Source snapshot",before:"Original state",after:"After an edit",caution:"Model limits.",warn:"This is a geometric example, not a physical test or an approved safety limit.",packet:"Handoff packet",
  review:"The receiving assistant can see the assumptions, reported result, file status, and next step in one place.",copy:"Copy handoff",full:"Explore the full tool ↗",privacy:"No account. No uploads. This sample runs in your browser.",
  changed:"Changed",unchecked:"Unchecked",unchanged:"Unchanged",clean:"All 3 sample files match. This does not validate the model.",dirty:"1 file changed, 1 was not checked. Review both before using the old conclusion.",partial:"No tracked contents changed among the checked files; 1 file was not checked.",copied:"Handoff copied. Paste it in another chat.",selected:"Handoff selected. Use your device’s Copy command.",
  md:"# RelayReceipt · Desk-lamp hinge handoff\n\n- Goal: Continue a desk-lamp hinge clearance study in a second assistant.\n- Setup: 2D point-to-circle clearance; original sweep used 10° steps.\n- Calculated result from the original geometric sweep: {mm} mm at {angle}°. Not a physical measurement.\n- Safety limit: Not established. Do not use this result to set a safe operating angle.\n- Next step: Inspect the changed input and rerun checks with the actual model and raw results.\n\nFile freshness:"
};
const AR={
  language:"لغة الواجهة",kicker:"تجربة تفاعلية · بدون إعداد",title:"كمّل شغلك من وين وقفت.",lead:"جرّب تسليم شغل هندسي من Gemini إلى ChatGPT. شوف شنو تغيّر، وشنو بعده غير مؤكد، وانسخ الحزمة لأي مساعد.",
  try:"جرّب المحاكاة",code:"المشروع على GitHub ↗", check: "افحص ملفاتك ↗",diagram:"رسم توضيحي لمفصل مصباح مكتبي بوضعيتين",caption:"مفصل مصباح مكتبي · نموذج هندسي مبسّط",step:"٠١ / مختبر التسليم",work:"شوف شنو ينتقل بالشغل.",
  scene:"مفصل مصباح مكتبي: حساب مباشر",choose:"غيّر خطوة الزاوية وشوف شلون يتغيّر فحص الملفات. المتصفح يعيد حساب النموذج المبسّط.",control:"خطوة الزاوية",snapshots:"حالة الملفات",before:"الحالة الأصلية",after:"بعد التعديل",caution:"حدود النموذج.",warn:"هذا مثال هندسي مبسّط، مو اختبار على جهاز حقيقي أو تحديد لزاوية أمان.",packet:"حزمة التسليم",
  review:"الافتراضات والنتيجة المسجّلة وحالة الملفات والخطوة الجاية، كلها بمكان واحد.",copy:"انسخ الحزمة",full:"شوف الأداة الكاملة ↗",privacy:"بدون حساب وبدون رفع ملفات. المثال يشتغل داخل متصفحك.",
  changed:"تغيّر",unchecked:"ما انفحص",unchanged:"ما تغيّر",clean:"الملفات الثلاثة مطابقة للمثال الأول. هذا مو إثبات لصحة النموذج.",dirty:"ملف تغيّر وملف ما انفحص. راجعها قبل الاعتماد على الاستنتاج القديم.",partial:"الملفات اللي انفحصت ما تغيّرت، بس ملف واحد ما انفحص.",copied:"تم النسخ. الصق الحزمة بمحادثة ثانية.",selected:"حددنا لك النص. انسخه بخيار «نسخ» من جهازك.",
  md:"# RelayReceipt · حزمة تسليم نموذج مفصل مصباح\n\n- الهدف: إكمال دراسة الخلوص لمفصل مصباح مكتبي بمساعد ثاني.\n- الإعداد: حساب خلوص نقطة من دائرة في بعدين؛ خطوة الحساب الأصلي ١٠ درجات.\n- نتيجة الحساب الهندسي الأصلي: أقل خلوص محسوب {mm} ملم عند {angle} درجة. هذه ليست نتيجة قياس فعلي.\n- زاوية الأمان: غير مثبتة. لا تستخدم المثال لتحديد زاوية تشغيل آمنة.\n- الخطوة الجاية: راجع ملف المدخلات المتغيّر وأعد الفحص بالنموذج الفعلي والنتائج الخام.\n\nحالة الملفات:"
};
export function packet(locale,after=edited){
  const t=locale==="ar"?AR:EN;
  const first=sweep(10);
  return t.md.replace("{mm}",first.millimeters).replace("{angle}",first.angle)+"\n"+compare(baseline,after).map(f=>"- `"+f.path+"` — "+t[f.state]).join("\n")+"\n";
}
function boot(){
  const id=x=>document.getElementById(x);
  let locale="en",after=edited,step=5;
  function paint(){
    const t=locale==="ar"?AR:EN;
    document.documentElement.lang=locale; document.documentElement.dir=locale==="ar"?"rtl":"ltr";
    document.querySelectorAll("[data-ui]").forEach(el=>el.textContent=t[el.dataset.ui]);
    document.querySelector("[data-ui=check]")?.setAttribute("href",locale==="ar"?"check.html#ar":"check.html");
    document.querySelectorAll("[data-label]").forEach(el=>el.setAttribute("aria-label",t[el.dataset.label]));
    for(const k of ["en","ar"]) id(k).setAttribute("aria-pressed",String(k===locale));
    id("baseline").setAttribute("aria-pressed",String(after===baseline));
    id("edited").setAttribute("aria-pressed",String(after===edited));
    id("files").replaceChildren(...compare(baseline,after).map(f=>{
      const row=document.createElement("div");row.className="file";
      const path=document.createElement("code");path.dir="ltr";path.textContent=f.path;
      const tag=document.createElement("span");tag.className="chip "+f.state;tag.textContent=t[f.state];
      row.append(path,tag);return row;
    }));
    id("summary").textContent=after===baseline?t.clean:step===10?t.partial:t.dirty;
    id("step").value=String(step);
    const calculation=sweep(step);
    id("calculation").textContent=locale==="ar"
      ? `الحساب الحالي: أقل خلوص ${calculation.millimeters} ملم عند ${calculation.angle} درجة.`
      : `Current calculation: ${calculation.millimeters} mm minimum clearance at ${calculation.angle}°.`;
    id("packet").value=packet(locale,after); id("copymessage").textContent="";
  }
  for(const k of ["en","ar"]) id(k).addEventListener("click",()=>{locale=k;paint();});
  id("baseline").addEventListener("click",()=>{step=10;after=baseline;paint();});
  id("edited").addEventListener("click",()=>{step=5;after=edited;paint();});
  id("step").addEventListener("change",()=>{step=Number(id("step").value);after=revised(step);paint();});
  id("copy").addEventListener("click",async()=>{
    const t=locale==="ar"?AR:EN;
    try{await navigator.clipboard.writeText(id("packet").value);id("copymessage").textContent=t.copied;}
    catch{id("packet").focus();id("packet").select();id("copymessage").textContent=t.selected;}
  });
  paint();
}
if(typeof document!=="undefined")boot();
