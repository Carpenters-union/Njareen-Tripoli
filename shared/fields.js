/* تعريف حقول استمارة الورشة. لإضافة خيار أو تعديله غيّر القوائم هنا وسيتغير في التطبيق والمنصة والتقارير معًا. */
(function () {
  const MUNICIPALITIES = ["طرابلس المركز", "حي الأندلس", "أبو سليم", "سوق الجمعة", "عين زارة", "تاجوراء", "جنزور", "قصر بن غشير", "السواني", "أخرى"];
  const ACTIVITIES = ["أثاث منزلي", "مطابخ وخزائن", "أبواب ونوافذ", "ديكور وتجهيز محلات", "أثاث مكتبي", "أسقف وقوالب بناء", "ترميم وصيانة", "حفر وخراطة", "أخرى"];
  const MACHINES = ["منشار صينية", "منشار شريط", "ربّوح (ممساح)", "ثخانة (تخانة)", "فريزة", "ماكينة تلبيس حواف", "ماكينة CNC", "مخرطة خشب", "ضاغط هواء", "صنفرة"];
  const NEEDS = ["استقرار الكهرباء", "توفر الأخشاب والمواد", "أسعار المواد الخام", "عمالة ماهرة", "تمويل وقروض", "آلات حديثة", "تدريب وتأهيل", "تسويق المنتجات", "تجديد التراخيص", "مقر مناسب"];
  const SAFETY = ["طفاية حريق", "شفط غبار", "كمامات ونظارات", "إسعافات أولية", "مخرج طوارئ"];

  const STEPS = [
    { id: "base", title: "الورشة وصاحبها", short: "الورشة", fields: [
      { k: "name", label: "اسم الورشة", type: "text", req: 1, max: 80 },
      { k: "owner", label: "اسم صاحب الورشة", hint: "الاسم الرباعي", type: "text", req: 1, max: 80 },
      { k: "national_id", label: "الرقم الوطني", hint: "12 رقمًا", type: "digits", req: 1, max: 12, re: /^\d{12}$/, err: "الرقم الوطني يتكون من 12 رقمًا" },
      { k: "phone", label: "رقم الهاتف", hint: "مثال: 0912345678", type: "phone", req: 1, max: 14, re: /^09\d{8}$/, err: "اكتب رقمًا من 10 أرقام يبدأ بـ 09" },
      { k: "whatsapp", label: "رقم واتساب", hint: "إذا كان مختلفًا عن الهاتف", type: "phone", max: 14, re: /^09\d{8}$/, err: "اكتب رقمًا من 10 أرقام يبدأ بـ 09" }
    ] },
    { id: "place", title: "موقع الورشة", short: "الموقع", fields: [
      { k: "municipality", label: "البلدية", type: "one", req: 1, opts: MUNICIPALITIES },
      { k: "area", label: "المحلة أو المنطقة", type: "text", req: 1, max: 80 },
      { k: "address", label: "العنوان وأقرب نقطة دالة", type: "area", max: 200 },
      { k: "gps", label: "الموقع على الخريطة", hint: "اضغط الزر وأنت داخل الورشة", type: "gps" }
    ] },
    { id: "work", title: "النشاط والمقر", short: "النشاط", fields: [
      { k: "activities", label: "ماذا تنتج الورشة؟", hint: "يمكن اختيار أكثر من نشاط", type: "many", req: 1, opts: ACTIVITIES },
      { k: "founded", label: "سنة التأسيس", type: "digits", max: 4, re: /^(19[3-9]\d|20\d\d)$/, err: "اكتب السنة بأربعة أرقام، مثل 2015", maxYear: 1 },
      { k: "space", label: "مساحة الورشة بالمتر المربع", type: "digits", max: 5 },
      { k: "tenure", label: "ملكية المقر", type: "one", opts: ["ملك", "إيجار", "أخرى"] },
      { k: "power", label: "نوع الكهرباء", type: "one", opts: ["أحادي الطور", "ثلاثي الأطوار"] },
      { k: "generator", label: "هل يوجد مولد كهرباء؟", type: "one", opts: ["نعم", "لا"] }
    ] },
    { id: "team", title: "العمالة والآلات", short: "العمالة", fields: [
      { k: "w_libyan", label: "عمال ليبيون", hint: "مع صاحب الورشة إن كان يعمل فيها", type: "count" },
      { k: "w_foreign", label: "عمال غير ليبيين", type: "count" },
      { k: "w_trainee", label: "متدربون", type: "count" },
      { k: "machines", label: "عدد الآلات في الورشة", type: "counts", opts: MACHINES }
    ] },
    { id: "legal", title: "التراخيص والاحتياجات", short: "التراخيص", fields: [
      { k: "license_no", label: "رقم رخصة النشاط", hint: "اتركه فارغًا إذا لم توجد رخصة", type: "text", max: 40 },
      { k: "license_expiry", label: "تاريخ انتهاء الرخصة", type: "date" },
      { k: "commercial_reg", label: "رقم السجل التجاري", type: "text", max: 40 },
      { k: "safety", label: "وسائل السلامة المتوفرة", type: "many", opts: SAFETY },
      { k: "needs", label: "أهم احتياجات الورشة", hint: "تساعد النقابة على ترتيب أولوياتها", type: "many", opts: NEEDS },
      { k: "notes", label: "ملاحظات للنقابة", type: "area", max: 500 }
    ] }
  ];
  const PHOTOS = [
    /* max: أطول ضلع بالبكسل، kb: أقصى حجم للصورة المحفوظة */
    { k: "photo_front", label: "صورة واجهة الورشة", max: 640, kb: 25 },
    { k: "photo_license", label: "صورة الرخصة", max: 1000, kb: 50 },
    { k: "photo_receipt", label: "صورة إيصال الدفع", max: 1000, kb: 50 }
  ];
  const STATUS = {
    pending:    { t: "قيد المراجعة", c: "st-wait", i: "◷" },
    approved:   { t: "معتمدة", c: "st-ok", i: "✓" },
    needs_info: { t: "تحتاج استكمال", c: "st-info", i: "!" },
    rejected:   { t: "مرفوضة", c: "st-no", i: "✕" }
  };
  const LICENSE = {
    valid:   { t: "سارية", c: "st-ok", i: "✓" },
    soon:    { t: "تنتهي قريبًا", c: "st-wait", i: "◷" },
    expired: { t: "منتهية", c: "st-no", i: "✕" },
    nodate:  { t: "دون تاريخ انتهاء", c: "st-info", i: "!" },
    none:    { t: "دون رخصة", c: "st-mute", i: "–" }
  };
  const pad = n => String(n).padStart(2, "0");
  const U = {
    h: s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    digits: s => String(s ?? "").replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776),
    phone(s) { let p = U.digits(s).replace(/\D/g, ""); if (p.startsWith("00218")) p = p.slice(5); else if (p.startsWith("218")) p = p.slice(3); if (p.length === 9 && p[0] === "9") p = "0" + p; return p; },
    today() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; },
    date(s) { if (!s) return "غير مسجل"; const d = String(s).length === 10 ? new Date(s + "T00:00:00") : new Date(s); return isNaN(d) ? "غير مسجل" : `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; },
    num: n => Number(n || 0).toLocaleString("en-US"),
    workers: d => ["w_libyan", "w_foreign", "w_trainee"].reduce((a, k) => a + (Number(d[k]) || 0), 0),
    license(d) {
      if (!d.license_no) return "none";
      if (!d.license_expiry) return "nodate";
      const days = (new Date(d.license_expiry + "T00:00:00") - new Date(U.today() + "T00:00:00")) / 864e5;
      return days < 0 ? "expired" : days <= (window.NJ_CONFIG.LICENSE_WARN_DAYS || 60) ? "soon" : "valid";
    },
    badge: (map, k) => { const s = map[k] || { t: k, c: "", i: "" }; return `<span class="badge ${s.c}"><i aria-hidden="true">${s.i}</i>${U.h(s.t)}</span>`; },
    show(f, d) {
      const v = d[f.k];
      if (f.type === "count") return U.num(v);
      if (f.type === "many") return (v || []).join("، ") || "غير مسجل";
      if (f.type === "counts") return Object.entries(v || {}).filter(e => e[1] > 0).map(e => `${e[0]}: ${e[1]}`).join("، ") || "غير مسجل";
      if (f.type === "date") return U.date(v);
      if (f.type === "gps") return v ? `${v.lat}, ${v.lng}` : "غير مسجل";
      return v ? String(v) : "غير مسجل";
    }
  };
  window.NJ = { STEPS, PHOTOS, STATUS, LICENSE, MUNICIPALITIES, ACTIVITIES, MACHINES, NEEDS, SAFETY, U, FIELDS: STEPS.flatMap(s => s.fields) };
})();
