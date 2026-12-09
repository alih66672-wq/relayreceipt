export const preferredLocale = "en";
export function normalizeLocale(language) { return language === "ar" ? "ar" : preferredLocale; }

export const arabic = {
  local:"يعمل محليًا", language:"لغة الواجهة", eyebrow:"تسليم الشغل بين المساعدات", headline:"كمّل من وين وقفت",
  intro:"جمّع هدفك وقراراتك والخطوة الجاية بحزمة وحدة. انسخها إلى حساب ChatGPT ثاني، أو إلى Claude أو Gemini.",
  notice:"المحادثة والملفات ما تنتقل تلقائيًا. ارفق أي ملفات يحتاجها المساعد بالمحادثة الثانية.",
  one:"١ / حضّر الحزمة", brief:"مختصر الشغل", mode:"طريقة التحضير", compose:"كتابة مختصر", import:"استيراد إيصال",
  goal:"شنو هدفك؟", goalPH:"مثلاً: تجهيز نموذج لموقع بيع رقمي", done:"شنو خلّصت؟", linePH:"كل نقطة بسطر",
  decisions:"شنو قررت؟", decisionPH:"كل قرار بسطر", next:"شنو الخطوة الجاية؟", nextPH:"أول خطوة يبدأ بيها المساعد الثاني",
  risks:"شنو بعده غير مؤكد؟", optional:"اختياري", risksPH:"معلومة ناقصة أو افتراض ما انفحص",
  receipt:"إيصال التسليم (JSON)", receiptPH:"الصق كائن RelayReceipt بصيغة JSON",
  manifest:"بصمات الملفات الحالية (JSON)", manifestPH:"الصق قائمة بصمات حديثة حتى تكتشف الملفات المتغيّرة",
  engineering:"تفاصيل محاكاة هندسية", setup:"المدخلات والوحدات وإعداد النموذج", assumptions:"الفرضيات وشروط الحدود",
  results:"النتيجة والاستنتاج المسجّل", safetyLimits:"زاوية أو حدود الأمان: محسوبة لو مفترضة؟", unverified:"شنو يحتاج مراجعة؟",
  simulationNote:"الأداة تنقل ملاحظاتك. ما تحسب حدود الأمان ولا تتحقق من صحة المحاكاة.",
  code:"أضف مقتطف كود", excerpt:"يُضاف للنص المنسوخ فقط، مو لإيصال JSON", excerptPH:"الصق مقتطفًا تختاره (الحد ٣٢ كيلوبايت)",
  codeNote:"أضف فقط الكود المسموح تشاركه، واحذف كلمات السر والمعلومات الخاصة.",
  build:"جهّز حزمة التسليم", example:"حمّل مثال", two:"٢ / واصل من حساب ثاني", packet:"حزمة التسليم",
  review:"راجع الحزمة واحذف أي معلومات خاصة قبل ما تنسخها.", outputPH:"راح تظهر حزمة التسليم هنا.",
  copy:"انسخ الحزمة", download:"نزّل JSON", footer:"RelayReceipt · ما تحتاج حساب، وملاحظاتك ما تنحفظ تلقائيًا."
};
export const messages = {
  en:{
    title:"RelayReceipt · Handoff builder", ready:"Packet ready. Nothing was sent anywhere.",
    copied:"Copied. Paste your packet into the other chat.", selected:"Text selected. Copy it using your device’s menu.",
    invalidJson:"Check the receipt or manifest JSON format.", failed:"Could not build the handoff. Check your entries.",
    credentials:"A field appears to contain a credential. Remove it before continuing.",
    tooLong:"Each field has a size limit. Shorten long entries and try again."
  },
  ar:{
    title:"RelayReceipt · حزمة التسليم", ready:"الحزمة جاهزة. ما انرسلت لأي مكان.",
    copied:"تم النسخ. الصق الحزمة بالمحادثة الثانية.", selected:"النص محدد هسه. انسخه من قائمة جهازك.",
    invalidJson:"تأكّد من صيغة JSON بالإيصال أو بقائمة البصمات.", failed:"تعذّر تجهيز الحزمة. راجع المدخلات.",
    credentials:"أكو شي يشبه كلمة سر أو مفتاح وصول. احذفه قبل ما تكمّل.",
    tooLong:"بعض المدخلات أطول من الحد. اختصرها وجرّب مرة ثانية."
  }
};
export const samples = {
  en:{goal:"Prepare a demo of a digital products store",done:"Chose the target customer\nDrafted a description",decisions:"Don't connect live payments before validating demand",next:"Build a demo product page and a launch checklist",risks:"Pricing is still open"},
  ar:{goal:"أجهّز نموذج قابل للتجربة لموقع منتجات رقمية",done:"حددت الزبون المستهدف\nكتبت وصف المنتج",decisions:"ما نربط دفع حقيقي قبل ما نختبر الطلب",next:"جهّز صفحة منتج تجريبية وقائمة تحقق للنشر",risks:"بعدني ما حددت سعر البيع"}
};
