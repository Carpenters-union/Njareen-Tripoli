(function () {
  const { U, STEPS, PHOTOS, STATUS } = NJ, h = U.h, S = NJApi.store, root = document.getElementById("app");
  const DK = "nj_draft", MK = "nj_mine", total = STEPS.length + 1;
  const read = (k, d) => { try { return JSON.parse(S.get(k)) || d; } catch { return d; } };
  const fresh = () => ({ token: NJApi.uuid(), data: {}, photos: {}, step: 0, started: false });
  let draft = read(DK, null) || fresh(), mines = [].concat(read(MK, [])), busy = false;
  const keep = () => { draft.started = true; if (!S.set(DK, JSON.stringify(draft))) S.set(DK, JSON.stringify({ ...draft, photos: {} })); };
  const toast = m => { document.querySelector(".toast")?.remove(); const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 4000); };
  const bar = NJApi.live ? "" : `<div class="demo-bar">نسخة تجريبية: البيانات تبقى في هذا المتصفح ولا تصل إلى النقابة</div>`;
  const wipe = () => { root.onclick = root.oninput = root.onchange = null; };

  /* ---------- الرئيسية ---------- */
  function home(msg) {
    wipe(); const ios = /iphone|ipad/i.test(navigator.userAgent), standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    const m = mines.length, live = mines.some(x => !x.gone);
    const card = mines.map(({ row: m, token, gone }) => gone ? `<section class="card off"><header><b>${h(m.data.name)}</b></header><dl><dt>الحالة</dt><dd>محذوف</dd><dt>رقم الطلب</dt><dd>${h(m.ref_no)}</dd></dl></section><p class="note bad">حذفت إدارة النقابة هذا الطلب. تواصل معها لمعرفة السبب، ويمكنك التسجيل من جديد.</p><p style="margin:-6px 0 26px"><button class="btn ghost wide" data-a="forget" data-t="${token}">إزالة البطاقة من الهاتف</button></p>` : `<section class="card"><header><b>${h(m.data.name)}</b><img src="../logo/emblem-light.svg" alt=""></header>
      <dl><dt>الحالة</dt><dd>${U.badge(STATUS, m.status)}</dd><dt>رقم الطلب</dt><dd>${h(m.ref_no)}</dd>${m.membership_no ? `<dt>رقم العضوية</dt><dd>${h(m.membership_no)}</dd>` : ""}<dt>صاحب الورشة</dt><dd>${h(m.data.owner)}</dd><dt>البلدية</dt><dd>${h(m.data.municipality)}</dd></dl></section>
      ${m.admin_note && m.status !== "approved" ? `<p class="note ${m.status === "rejected" ? "bad" : ""}"><b>ملاحظة النقابة:</b> ${h(m.admin_note)}</p>` : ""}<p style="margin:-6px 0 26px"><button class="btn ${m.status === "needs_info" ? "" : "ghost"} wide" data-a="edit" data-t="${token}">${m.status === "needs_info" ? "استكمال البيانات" : "تعديل بيانات الورشة"}</button></p>`).join("");
    const cont = draft.started && !draft.editing;
    root.innerHTML = `${bar}<header class="hero"><img class="flag" src="../shared/flag-libya.svg" alt="علم ليبيا"><img src="../logo/emblem-light.svg" alt=""><h1>نقابة النجارين</h1><p>طرابلس</p></header><div class="joint"></div>
      <main class="body">${msg ? `<p class="note bad">${h(msg)}</p>` : ""}${card}
      ${m ? `<div class="stack">${live ? `<button class="btn wide" data-a="refresh">تحديث حالة الطلب</button>` : ""}<button class="btn ghost wide" data-a="another">${cont ? (live ? "متابعة تسجيل الورشة الأخرى" : "متابعة التسجيل") : live ? "تسجيل ورشة أخرى" : "تسجيل من جديد"}</button></div>`
        : `<h2>سجّل ورشتك لدى النقابة</h2><p class="lead">ستحتاج إلى الرقم الوطني ورقم الرخصة إن وُجدت، وصورة إيصال الدفع. تُحفظ إجاباتك أثناء الكتابة، فيمكنك التوقف والعودة لاحقًا.</p>
          <div class="stack"><button class="btn honey wide" data-a="start">${cont ? "متابعة التسجيل" : "بدء التسجيل"}</button>${cont ? `<button class="btn ghost wide" data-a="restart">البدء من جديد</button>` : ""}</div>`}
      ${!standalone && window.NJ_BIP ? `<p style="margin-top:18px"><button class="btn ghost wide" data-a="install">تثبيت التطبيق على الهاتف</button></p>` : !standalone && ios ? `<p class="lead" style="margin-top:18px">لتثبيت التطبيق على آيفون: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</p>` : ""}
      ${window.NJ_CONFIG.ORG_PHONE ? `<p class="lead" style="margin-top:18px">للاستفسار اتصل بالنقابة: <a href="tel:${h(window.NJ_CONFIG.ORG_PHONE)}" dir="ltr">${h(window.NJ_CONFIG.ORG_PHONE)}</a></p>` : ""}</main>`;
    root.onclick = async e => {
      const btn = e.target.closest("[data-a]"), a = btn?.dataset.a; if (!a) return;
      if (a === "start") step(draft.step);
      if (a === "restart" && confirm("سيُحذف ما كتبته في هذه الاستمارة. هل تريد البدء من جديد؟")) { draft = fresh(); S.del(DK); step(0); }
      if (a === "another") { if (draft.editing) draft = fresh(); step(draft.step); }
      if (a === "edit") {
        const one = mines.find(x => x.token === btn.dataset.t);
        if (draft.editing && draft.token === one.token) return step(draft.step);
        if (draft.started && !confirm("لديك استمارة غير مكتملة وستُحذف إذا بدأت التعديل. هل تتابع؟")) return;
        draft = { token: one.token, data: JSON.parse(JSON.stringify(one.row.data)), photos: {}, step: 0, started: true, editing: true }; step(0); }
      if (a === "refresh") sync(true);
      if (a === "forget") { mines = mines.filter(x => x.token !== btn.dataset.t); store(); home(); }
      if (a === "install") { await ask(); home(); }
    };
  }
  const store = () => S.set(MK, JSON.stringify(mines));
  async function sync(loud) {
    if (!mines.length) return;
    let bad = "";
    for (const x of mines) try { x.row = lite(await NJApi.mine(x.token)); delete x.gone; } catch (e) { if (e.code === "NOT_FOUND") x.gone = true; bad = e.code === "NOT_FOUND" ? e.message : "تعذر التحديث. تحقق من اتصالك بالإنترنت."; }
    store(); if (root.querySelector(".hero") && !root.querySelector(".refno")) home();
    if (loud) toast(bad || "تم التحديث");
  }
  const lite = r => ({ ...r, events: undefined });

  /* ---------- الخطوات ---------- */
  const frame = (i, title, inner, next) => `${bar}<header class="top"><div class="top-row"><button data-a="home">حفظ وخروج</button><span>الخطوة ${i + 1} من ${total}</span></div>
    <div class="pieces" role="progressbar" aria-label="تقدم التسجيل" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${i + 1}">${Array.from({ length: total }, (_, n) => `<i class="${n <= i ? "on" : ""}"></i>`).join("")}</div></header>
    <main class="body"><h2 tabindex="-1" style="margin-bottom:20px;outline:0">${h(title)}</h2>${inner}</main>
    <footer class="foot">${i ? `<button class="btn ghost" data-a="back">السابق</button>` : ""}<button class="btn ${i === total - 1 ? "honey" : ""}" data-a="next">${next}</button></footer>`;
  function nav(e) {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "home") home(); if (a === "back") step(draft.step - 1); return a;
  }
  function step(i) {
    wipe(); draft.step = i; if (i >= STEPS.length) return review();
    const s = STEPS[i]; root.innerHTML = frame(i, s.title, `<div id="fields">${s.fields.map(f => NJForm.field(f, draft.data)).join("")}</div>`, "التالي");
    window.scrollTo(0, 0); root.querySelector("h2").focus({ preventScroll: true });
    NJForm.bind(root.querySelector("#fields"), draft.data, keep);
    root.onclick = e => {
      if (nav(e) !== "next") return;
      const er = NJForm.validate(s.fields, draft.data);
      s.fields.forEach(f => { const w = root.querySelector(`[data-field="${f.k}"]`); w.classList.toggle("bad", !!er[f.k]); w.querySelector(".err").textContent = er[f.k] || ""; });
      const first = Object.keys(er)[0];
      if (first) { const w = root.querySelector(`[data-field="${first}"]`); w.scrollIntoView({ block: "center" }); w.querySelector("input,textarea,button")?.focus({ preventScroll: true }); return; }
      draft.step = i + 1; keep(); step(i + 1);
    };
  }
  /* تصغير الصورة قبل الإرسال: نخفض الجودة أولًا، ثم الأبعاد، حتى تنزل عن الحد المحدد في fields.js */
  const shrink = (file, max, kb) => new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image(), limit = kb * 1024 * 4 / 3;
    im.onload = () => {
      URL.revokeObjectURL(u); let best = "";
      const c = document.createElement("canvas"), g = c.getContext("2d"), type = (() => { const t = document.createElement("canvas"); t.width = t.height = 1; return t.toDataURL("image/webp").startsWith("data:image/webp") ? "image/webp" : "image/jpeg"; })();
      for (const side of [max, max * .85, max * .7, max * .55]) {
        const k = Math.min(1, side / Math.max(im.width, im.height)); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height);
        for (const q of [.7, .6, .5, .42]) { best = c.toDataURL(type, q); if (best.length <= limit) return res(best); }
      }
      res(best);
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(); }; im.src = u;
  });
  function review(err) {
    wipe(); const d = draft.data;
    const photos = PHOTOS.map(p => { const img = draft.photos[p.k], had = d[p.k]; return `<div class="photo">${img ? `<img src="${img}" alt="${h(p.label)}">` : ""}<div><b>${h(p.label)}</b><div class="pick"><label class="btn ghost">${img || had ? "إعادة التقاط" : "التقاط صورة"}<input type="file" accept="image/*" capture="environment" data-photo="${p.k}" aria-label="التقاط ${h(p.label)}"></label><label class="btn ghost">من المعرض<input type="file" accept="image/*" data-photo="${p.k}" aria-label="اختيار ${h(p.label)} من المعرض"></label></div>${img || had ? `<button class="del" data-del="${p.k}">حذف</button>` : ""}${had && !img ? `<small>صورة مرفقة سابقًا</small>` : ""}</div></div>`; }).join("");
    const rev = STEPS.map((s, i) => `<section class="rev"><h3>${h(s.title)}<button data-go="${i}" aria-label="تعديل ${h(s.title)}">تعديل</button></h3><dl>${s.fields.map(f => `<dt>${h(f.label)}</dt><dd>${h(U.show(f, d))}</dd>`).join("")}</dl></section>`).join("");
    root.innerHTML = frame(STEPS.length, "الصور والمراجعة", `${err ? `<p class="note bad" role="alert">${h(err)}</p>` : ""}${photos}${rev}
      <label class="agree"><input type="checkbox" id="agree" ${draft.agree ? "checked" : ""}><span>أقر بصحة هذه البيانات، وأوافق على أن تحفظها نقابة النجارين وتستعملها في أعمالها وتقاريرها.</span></label><p class="err" id="ag" role="alert"></p>`, draft.editing ? "إرسال التعديلات" : "إرسال التسجيل");
    window.scrollTo(0, 0);
    root.onchange = async e => {
      if (e.target.id === "agree") { draft.agree = e.target.checked; root.querySelector("#ag").textContent = ""; keep(); }
      const k = e.target.dataset.photo, f = e.target.files && e.target.files[0];
      if (k && f) { try { draft.photos[k] = await shrink(f, ...(({ max, kb }) => [max, kb])(PHOTOS.find(p => p.k === k))); delete d[k]; keep(); const y = scrollY; review(); scrollTo(0, y); } catch { toast("تعذر فتح هذه الصورة. جرّب صورة أخرى بصيغة JPG."); } }
    };
    root.onclick = async e => {
      const g = e.target.closest("[data-go]"), x = e.target.closest("[data-del]");
      if (g) return step(Number(g.dataset.go));
      if (x) { delete draft.photos[x.dataset.del]; delete d[x.dataset.del]; keep(); const y = scrollY; review(); return scrollTo(0, y); }
      if (nav(e) !== "next" || busy) return;
      const bad = STEPS.findIndex(s => Object.keys(NJForm.validate(s.fields, d)).length);
      if (bad >= 0) { step(bad); root.querySelector("[data-a=next]").click(); return; }
      if (!draft.agree) { const ag = root.querySelector("#ag"); ag.textContent = "ضع علامة الموافقة لإرسال البيانات"; ag.scrollIntoView({ block: "center" }); return; }
      busy = true; const b = root.querySelector("[data-a=next]"); b.disabled = true; b.textContent = "جارٍ الإرسال…";
      try {
        const row = draft.editing ? await NJApi.updateMine(draft.token, d, draft.photos) : await NJApi.register(d, draft.token, draft.photos);
        const had = mines.find(x => x.token === draft.token); if (had) had.row = lite(row); else mines.push({ token: draft.token, row: lite(row) }); store(); const ed = draft.editing; draft = fresh(); S.del(DK); done(row, ed);
      } catch (ex) { busy = false; review(ex.message); }
      busy = false;
    };
  }
  function done(row, ed) {
    wipe(); root.innerHTML = `${bar}<header class="hero"><img class="flag" src="../shared/flag-libya.svg" alt="علم ليبيا"><img src="../logo/emblem-light.svg" alt=""><h1>${ed ? "وصلت تعديلاتك" : "تم تسجيل ورشتك"}</h1></header><div class="joint"></div><main class="body"><p style="text-align:center">رقم الطلب</p><div class="refno">${h(row.ref_no)}</div>
      <p class="lead" style="text-align:center">احتفظ بهذا الرقم. ستراجع النقابة البيانات، وتظهر لك النتيجة ورقم العضوية في الشاشة الرئيسية لهذا التطبيق على هذا الهاتف.</p><button class="btn wide" data-a="home">الشاشة الرئيسية</button></main>`;
    window.scrollTo(0, 0); root.onclick = nav;
  }
  /* ---------- شاشة التثبيت: أول ما يراه من يفتح الرابط ---------- */
  const ua = navigator.userAgent, IOS = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1), ANDROID = /android/i.test(ua);
  const INAPP = /FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|musical_ly|Snapchat|Line\/|; wv\)/i.test(ua);
  const installedApp = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  async function ask() { const e = window.NJ_BIP; if (!e) return "none"; window.NJ_BIP = null; e.prompt(); return (await e.userChoice).outcome; }
  const steps = a => `<ol class="how">${a.map(x => `<li>${x}</li>`).join("")}</ol>`;
  const shareIcon = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M7 11H5v10h14V11h-2"/></svg>`;
  function install(state) {
    wipe(); let body, main = "";
    if (state === "done") body = `<h2>تم تثبيت التطبيق</h2><p class="lead">أغلق هذه الصفحة، وافتح «نقابة النجارين» من شاشة هاتفك لتسجيل ورشتك.</p>`;
    else if (INAPP) {
      const link = location.href.split("#")[0];
      body = `<h2>افتح الرابط في ${IOS ? "Safari" : "Chrome"} للتثبيت</h2><p class="lead">هذه النافذة لا تسمح بتثبيت التطبيقات.</p>${IOS ? steps(["اضغط زر القائمة أو المشاركة في هذه النافذة", "اختر «فتح في المتصفح» أو «فتح في Safari»"]) : ""}`;
      main = (ANDROID ? `<a class="btn honey wide" href="intent://${h(link.replace(/^https?:\/\//, ""))}#Intent;scheme=https;package=com.android.chrome;end">فتح في Chrome</a>` : "") + `<button class="btn ghost wide" data-a="copy">نسخ الرابط</button>`;
    } else if (IOS) body = `<h2>ثبّت التطبيق على هاتفك</h2><p class="lead">ثلاث خطوات قبل تسجيل ورشتك:</p>${steps([`اضغط زر المشاركة ${shareIcon} في المتصفح`, "اختر «إضافة إلى الشاشة الرئيسية»", "اضغط «إضافة»، ثم افتح التطبيق من شاشة هاتفك"])}`;
    else {
      body = `<h2>ثبّت التطبيق على هاتفك</h2><p class="lead">يُفتح بعدها من شاشة الهاتف مثل أي تطبيق، ومنه تسجّل ورشتك وتتابع طلبك.</p>${state === "manual" ? `<p class="note"><b>إذا لم تظهر نافذة التثبيت:</b></p>${steps(["اضغط زر القائمة ⋮ أعلى المتصفح", "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»", "اضغط «تثبيت»"])}` : ""}`;
      main = `<button class="btn honey wide big" data-a="go">${state === "manual" && window.NJ_BIP ? "التثبيت جاهز، اضغط هنا" : "تثبيت التطبيق"}</button>`;
    }
    root.innerHTML = `${bar}<header class="hero"><img class="flag" src="../shared/flag-libya.svg" alt="علم ليبيا"><img src="../logo/emblem-light.svg" alt=""><h1>نقابة النجارين</h1><p>طرابلس</p></header><div class="joint"></div>
      <main class="body" id="inst">${body}<div class="stack">${main}<button class="skip" data-a="skip">${state === "done" ? "المتابعة هنا في المتصفح" : "المتابعة دون تثبيت"}</button></div></main>`;
    root.onclick = async e => {
      const a = e.target.closest("[data-a]")?.dataset.a;
      if (a === "skip") { try { sessionStorage.setItem("nj_skip", "1"); } catch {} home(); }
      if (a === "copy") { try { await navigator.clipboard.writeText(location.href); toast("تم نسخ الرابط. الصقه في المتصفح."); } catch { toast("تعذر النسخ. اضغط مطولًا على الرابط في المحادثة لنسخه."); } }
      if (a === "go") { const r = await ask(); if (r === "accepted") toast("جارٍ التثبيت…"); else install("manual"); }
    };
  }
  const onInst = () => !!document.getElementById("inst");
  addEventListener("nj-ready", () => { if (onInst()) { if (root.querySelector(".how")) install("manual"); } else if (root.querySelector(".hero") && !root.querySelector(".refno")) home(); });
  addEventListener("nj-installed", () => { S.set("nj_installed", "1"); if (onInst()) install("done"); });
  const skipped = () => { try { return sessionStorage.getItem("nj_skip") === "1"; } catch { return false; } };
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
  /* من بدأ التسجيل أو يستعمل حاسوبًا أو فتح التطبيق المثبت يدخل مباشرة */
  if ((IOS || ANDROID) && !installedApp() && !skipped() && !mines.length && !draft.started) install(); else home();
  sync();
})();
