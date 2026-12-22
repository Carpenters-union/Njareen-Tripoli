(function () {
  const { U, STEPS, PHOTOS, STATUS, LICENSE, FIELDS } = NJ, h = U.h, root = document.getElementById("app"), $ = s => root.querySelector(s);
  let me = null, rows = [], page = 0, timer = null, open = null, loadedAt = null;
  const F = { q: "", m: "", s: "", a: "", l: "" }, O = { m: "" }, R = { type: "general", m: "", s: "approved", from: "", to: "" };
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const toast = m => { document.querySelector(".toast")?.remove(); const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 3500); };
  const sum = (a, f) => a.reduce((x, y) => x + (Number(f(y)) || 0), 0), pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const canEdit = () => me && me.role === "admin";

  /* ---------- الدخول ---------- */
  const weak = p => !/^\d{6,12}$/.test(p) ? "الرقم السري من 6 إلى 12 رقمًا" : /^(\d)\1+$/.test(p) || "01234567890123456789".includes(p) || "98765432109876543210".includes(p) ? "هذا الرقم سهل التخمين. اختر رقمًا غير متسلسل ولا مكرر" : "";
  const pinBox = (id, label, ac) => `<div class="field"><label class="l" for="${id}">${label}</label><input class="pin" id="${id}" type="password" ${NJApi.pinOnly || id !== "pw" ? 'inputmode="numeric"' : ""} dir="ltr" autocomplete="${ac}" maxlength="${NJApi.pinOnly || id !== "pw" ? 12 : 72}" required></div>`;
  const val = id => { const v = document.getElementById(id).value; return NJApi.pinOnly || id !== "pw" ? U.digits(v).trim() : v; };
  let misses = 0, idle = null;
  const touch = () => { clearTimeout(idle); if (me) idle = setTimeout(async () => { close(); await NJApi.logout(); me = null; login("أُغلقت المنصة بعد 20 دقيقة دون استعمال. اكتب الرقم السري للعودة."); }, 20 * 60e3); };
  ["pointerdown", "keydown", "scroll"].forEach(e => document.addEventListener(e, touch, { passive: true }));

  function login(msg) {
    clearInterval(timer); window.onhashchange = null;
    const first = !NJApi.hasPin(), email = !NJApi.pinOnly;
    root.innerHTML = `<div class="login"><form><img class="flag" src="../shared/flag-libya.svg" alt="علم ليبيا"><h1>${first ? "اختر رقمًا سريًا للمنصة" : "دخول إدارة النقابة"}</h1>${first ? `<p class="tipx">من 6 إلى 12 رقمًا. ستكتبه في كل مرة تفتح فيها المنصة.</p>` : ""}
      ${email ? `<div class="field"><label class="l" for="em">البريد الإلكتروني</label><input id="em" type="email" dir="ltr" autocomplete="username" required></div>` : ""}
      ${pinBox("pw", "الرقم السري", first ? "new-password" : "current-password")}${first ? pinBox("pw2", "أعد كتابة الرقم السري", "new-password") : ""}
      <p class="err" role="alert">${h(msg || "")}</p><button class="btn go">${first ? "حفظ الرقم والدخول" : "دخول"}</button>
      ${!NJApi.live ? `<p class="tipx" style="margin-top:18px">وضع تجريبي: الورش المعروضة وهمية.${first ? "" : ` <button type="button" class="link" id="fg">نسيت الرقم السري؟</button>`}</p>` : ""}</form><div class="pic"><img src="../logo/logo-horizontal-light.svg" alt="نقابة النجارين طرابلس"></div></div>`;
    $("#pw").focus();
    if ($("#fg")) $("#fg").onclick = () => { if (confirm("سيُحذف الرقم السري والبيانات التجريبية من هذا المتصفح، ثم تختار رقمًا جديدًا. هل تتابع؟")) { NJApi.forget(); login(); } };
    $("form").onsubmit = async e => {
      e.preventDefault(); const b = $(".go"), er = $(".err"), p = val("pw"); er.textContent = "";
      if (first) { const w = weak(p) || (p !== val("pw2") ? "الرقمان غير متطابقين" : ""); if (w) { er.textContent = w; return; } }
      b.disabled = true;
      try { if (first) await NJApi.setPin(p); me = await NJApi.login($("#em")?.value.trim(), p); misses = 0; await start(); touch(); }
      catch (x) { er.textContent = x.message; $("#pw").value = ""; $("#pw").focus(); if (++misses >= 5) { misses = 0; er.textContent = "خمس محاولات خاطئة. انتظر 30 ثانية."; setTimeout(() => { b.disabled = false; er.textContent = ""; }, 30000); } else b.disabled = false; }
    };
  }
  function changePin() {
    close(); open = "pin";
    document.body.insertAdjacentHTML("beforeend", `<div class="veil"></div><form class="drawer" role="dialog" aria-modal="true" aria-label="تغيير الرقم السري"><header><button type="button" class="x" aria-label="إغلاق">×</button><h2>تغيير الرقم السري</h2></header><div class="in">${pinBox("p0", "الرقم السري الحالي", "current-password")}${pinBox("p1", "الرقم السري الجديد", "new-password")}${pinBox("p2", "أعد كتابة الرقم الجديد", "new-password")}<p class="err" role="alert"></p></div><footer><button class="btn">حفظ الرقم الجديد</button></footer></form>`);
    const D = document.querySelector(".drawer"); D.querySelector(".x").onclick = close; document.querySelector(".veil").onclick = close; document.onkeydown = e => { if (e.key === "Escape") close(); }; D.querySelector("#p0").focus();
    D.onsubmit = async e => {
      e.preventDefault(); const er = D.querySelector(".err"), w = weak(val("p1")) || (val("p1") !== val("p2") ? "الرقمان الجديدان غير متطابقين" : ""); er.textContent = w; if (w) return;
      const b = D.querySelector("footer .btn"); b.disabled = true;
      try { await NJApi.changePin(val("p0"), val("p1")); close(); toast("تم تغيير الرقم السري"); } catch (x) { er.textContent = x.message; b.disabled = false; }
    };
  }
  async function start() {
    await refresh(); window.onhashchange = route; clearInterval(timer);
    timer = setInterval(() => { if (!open && !document.hidden) refresh().then(ch => { if (ch && !/INPUT|SELECT/.test(document.activeElement.tagName)) route(); }).catch(() => {}); }, 60000);
    route();
  }
  async function refresh() { const sig = x => x.map(r => r.id + r.updated_at + r.status).join(), old = sig(rows); rows = await NJApi.list(); loadedAt = new Date(); return old !== sig(rows); }

  /* ---------- الهيكل ---------- */
  const NAV = { overview: "التحليلات", workshops: "الورش", reports: "التقارير", archive: "الأرشيف" };
  function route() {
    const v = NAV[location.hash.slice(1)] && (canEdit() || location.hash !== "#archive") ? location.hash.slice(1) : "overview", wait = rows.filter(r => r.status === "pending").length;
    root.innerHTML = `${NJApi.live ? "" : `<div class="demo-bar">وضع تجريبي: الورش والأرقام المعروضة وهمية. <button class="btn sm ghost" id="rs">إعادة البيانات التجريبية</button></div>`}
      <div class="shell"><nav class="side" aria-label="القائمة الرئيسية"><img class="flag" src="../shared/flag-libya.svg" alt="علم ليبيا"><img class="logo" src="../logo/logo-horizontal-light.svg" alt="نقابة النجارين طرابلس">${Object.entries(NAV).filter(x => x[0] !== "archive" || canEdit()).map(([k, t]) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ""}>${t}${k === "workshops" && wait ? `<b title="بانتظار المراجعة">${wait}</b>` : ""}</a>`).join("")}
      <div class="who">${h(me.name)}<br>${me.role === "admin" ? "مدير" : "اطلاع فقط"}<br><button id="cp">تغيير الرقم السري</button><br><button id="out">تسجيل الخروج</button></div></nav><main class="main" id="main"></main></div>`;
    $("#cp").onclick = changePin;
    $("#out").onclick = async () => { await NJApi.logout(); me = null; login(); };
    if ($("#rs")) $("#rs").onclick = async () => { NJApi.reset(); await refresh(); route(); };
    ({ overview, workshops, reports, archive })[v]();
  }
  const muniOpts = v => `<option value="">كل البلديات</option>` + NJ.MUNICIPALITIES.map(m => `<option ${m === v ? "selected" : ""}>${h(m)}</option>`).join("");
  const mapOpts = (all, map, v) => `<option value="">${all}</option>` + Object.entries(map).map(([k, s]) => `<option value="${k}" ${k === v ? "selected" : ""}>${s.t || s}</option>`).join("");

  /* ---------- الرسوم ---------- */
  const count = (rs, get) => { const m = {}; rs.forEach(r => [].concat(get(r) || []).forEach(k => m[k] = (m[k] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const hbar = (items, unit, total) => { const mx = Math.max(1, ...items.map(i => i[1])); return items.length ? `<div class="hb">` + items.map(([n, v]) => `<span class="n">${h(n)}</span><span class="t" data-tip="${h(n)}: ${U.num(v)} ${unit}${total ? ` (${pct(v, total)}%)` : ""}"><span class="bar" style="width:${v / mx * 82}%"></span><b>${U.num(v)}</b></span>`).join("") + `</div>` : `<p>لا توجد بيانات بعد.</p>`; };
  const WK = [["w_libyan", "ليبيون", "var(--c1)"], ["w_foreign", "غير ليبيين", "var(--c2)"], ["w_trainee", "متدربون", "var(--c3)"]];
  const byMuni = rs => NJ.MUNICIPALITIES.map(m => { const g = rs.filter(r => r.data.municipality === m); return { m, g, w: WK.map(k => sum(g, r => r.data[k[0]])) }; }).filter(x => x.g.length);
  function workers(rs) {
    const d = byMuni(rs).map(x => ({ ...x, t: sum(x.w, y => y) })).sort((a, b) => b.t - a.t), mx = Math.max(1, ...d.map(x => x.t));
    return `<div class="legend">${WK.map(k => `<span><i style="background:${k[2]}"></i>${k[1]}</span>`).join("")}</div><div class="hb">` + d.map(x => `<span class="n">${h(x.m)}</span><span class="t"><span class="stk" style="width:${x.t / mx * 82}%">${x.w.map((v, i) => v ? `<i style="flex:${v};background:${WK[i][2]}" data-tip="${h(x.m)}، ${WK[i][1]}: ${v}"></i>` : "").join("")}</span><b>${U.num(x.t)}</b></span>`).join("") + `</div>`;
  }
  function monthly(rs) {
    const now = new Date(), ms = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return { y: d.getFullYear(), m: d.getMonth(), n: 0 }; });
    rs.forEach(r => { const d = new Date(r.created_at), x = ms.find(k => k.y === d.getFullYear() && k.m === d.getMonth()); if (x) x.n++; });
    const mx = Math.max(1, ...ms.map(x => x.n));
    return `<div class="cols">${ms.map(x => `<div data-tip="${MONTHS[x.m]} ${x.y}: ${x.n} ورشة">${x.n || ""}<i style="height:${x.n / mx * 86}%"></i></div>`).join("")}</div><div class="colx">${ms.map(x => `<span>${MONTHS[x.m]}</span>`).join("")}</div>`;
  }
  const machineItems = rs => NJ.MACHINES.map(m => [m, sum(rs, r => (r.data.machines || {})[m])]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const licItems = rs => { const c = Object.fromEntries(count(rs, r => U.license(r.data))); return Object.keys(LICENSE).filter(k => c[k]).map(k => [LICENSE[k].t, c[k]]); };
  function insights(rs) {
    const n = rs.length, out = []; if (!n) return out;
    const mu = count(rs, r => r.data.municipality), nd = count(rs, r => r.data.needs), ac = count(rs, r => r.data.activities), w = sum(rs, r => U.workers(r.data)), fo = sum(rs, r => r.data.w_foreign);
    if (mu.length > 1) out.push(`أكثر البلديات تسجيلًا هي ${mu[0][0]} بعدد ${mu[0][1]} من الورش، أي ${pct(mu[0][1], n)}% من المسجلين.`);
    if (ac[0]) out.push(`النشاط الأكثر انتشارًا هو «${ac[0][0]}»، وتمارسه ${pct(ac[0][1], n)}% من الورش.`);
    if (nd[0]) out.push(`الاحتياج الأول هو «${nd[0][0]}»، وذكرته ${pct(nd[0][1], n)}% من الورش${nd[1] ? `، ثم «${nd[1][0]}» بنسبة ${pct(nd[1][1], n)}%` : ""}.`);
    const ex = rs.filter(r => U.license(r.data) === "expired").length, no = rs.filter(r => U.license(r.data) === "none").length;
    if (ex + no) out.push(`${pct(ex + no, n)}% من الورش تعمل برخصة منتهية أو دون رخصة (${ex} منتهية و${no} دون رخصة).`);
    if (w) out.push(`متوسط العاملين في الورشة ${(w / n).toFixed(1)}، ونسبة العمالة غير الليبية ${pct(fo, w)}%.`);
    const fx = rs.filter(r => !(r.data.safety || []).includes("طفاية حريق")).length; if (fx) out.push(`${pct(fx, n)}% من الورش لم تسجل وجود طفاية حريق.`);
    return out;
  }
  function overview() {
    const rs = rows.filter(r => r.status !== "rejected" && (!O.m || r.data.municipality === O.m)), wait = rs.filter(r => r.status === "pending").length;
    const lic = k => rs.filter(r => U.license(r.data) === k).length, W = window.NJ_CONFIG.LICENSE_WARN_DAYS || 60, ins = insights(rs);
    $("#main").innerHTML = `<div class="head"><h1>التحليلات</h1><select class="inp" id="om" aria-label="البلدية" style="width:auto;min-height:40px;padding:5px 10px">${muniOpts(O.m)}</select><button class="btn ghost" id="rf">تحديث البيانات</button></div>
      <div class="kpis"><button class="kpi" data-go=""><span>الورش المسجلة</span><strong>${U.num(rs.length)}</strong><small>منها ${rs.filter(r => r.status === "approved").length} معتمدة، دون المرفوضة</small></button><button class="kpi" data-go="s:pending"><span>بانتظار المراجعة</span><strong>${wait}</strong><small>${wait ? "اضغط لعرضها" : "لا توجد طلبات معلقة"}</small></button>
      <div class="kpi"><span>العاملون في الورش</span><strong>${U.num(sum(rs, r => U.workers(r.data)))}</strong><small>منهم ${U.num(sum(rs, r => r.data.w_trainee))} متدربون</small></div><button class="kpi" data-go="l:expired"><span>رخص منتهية</span><strong>${lic("expired")}</strong><small>و${lic("soon")} تنتهي خلال ${W} يومًا</small></button></div>
      ${canEdit() && rs.length && backupAge() > 7 ? `<p class="dup">${backupAge() === Infinity ? "لم تُحفظ نسخة احتياطية من هذا الجهاز بعد." : `آخر نسخة احتياطية من هذا الجهاز قبل ${backupAge()} يومًا.`} <a href="#archive">احفظ نسخة الآن</a></p>` : ""}
      ${ins.length ? `<section class="read"><h2>ما تقوله البيانات</h2><ul>${ins.map(x => `<li>${h(x)}</li>`).join("")}</ul></section>` : ""}
      ${rs.length ? `<div class="grid"><section class="panel w8"><h2>التسجيل خلال آخر 12 شهرًا</h2>${monthly(rs)}</section><section class="panel w4"><h2>حالة الرخص</h2>${hbar(licItems(rs), "ورشة", rs.length)}</section>
      <section class="panel"><h2>الورش حسب البلدية</h2>${hbar(count(rs, r => r.data.municipality), "ورشة", rs.length)}</section><section class="panel"><h2>العمالة حسب البلدية</h2>${workers(rs)}</section>
      <section class="panel w4"><h2>احتياجات الورش</h2>${hbar(count(rs, r => r.data.needs), "ورشة", rs.length)}</section><section class="panel w4"><h2>الأنشطة</h2>${hbar(count(rs, r => r.data.activities), "ورشة", rs.length)}</section><section class="panel w4"><h2>الآلات المتوفرة</h2>${hbar(machineItems(rs), "آلة")}</section></div>` : `<div class="empty">لا توجد ورش مسجلة هنا بعد. أرسل رابط التطبيق إلى أصحاب الورش ليبدأ التسجيل.</div>`}`;
    $("#om").onchange = e => { O.m = e.target.value; overview(); }; $("#rf").onclick = reload;
    root.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { Object.assign(F, { q: "", m: O.m, s: "", a: "", l: "" }); const [k, v] = b.dataset.go.split(":"); if (k) F[k] = v; page = 0; location.hash = "workshops"; });
  }
  async function reload() { try { await refresh(); route(); toast("تم تحديث البيانات"); } catch (e) { toast(e.message); } }

  /* ---------- الورش ---------- */
  const match = r => { const d = r.data, q = U.digits(F.q).trim().toLowerCase(); return (!F.m || d.municipality === F.m) && (!F.s || r.status === F.s) && (!F.a || (d.activities || []).includes(F.a)) && (!F.l || U.license(d) === F.l) && (!q || [d.name, d.owner, d.phone, d.national_id, r.ref_no, r.membership_no, d.license_no, d.area].some(x => String(x || "").toLowerCase().includes(q))); };
  const SEL = new Set();
  function workshops() {
    SEL.clear();
    $("#main").innerHTML = `<div class="head"><h1>الورش</h1><button class="btn ghost" id="rf">تحديث البيانات</button><button class="btn" id="xl">تصدير إلى Excel</button></div>
      <div class="filters"><label class="grow">بحث بالاسم أو الهاتف أو الرقم<input class="inp" type="search" id="q" value="${h(F.q)}"></label><label>البلدية<select class="inp" data-f="m">${muniOpts(F.m)}</select></label><label>الحالة<select class="inp" data-f="s">${mapOpts("كل الحالات", STATUS, F.s)}</select></label><label>النشاط<select class="inp" data-f="a"><option value="">كل الأنشطة</option>${NJ.ACTIVITIES.map(a => `<option ${a === F.a ? "selected" : ""}>${h(a)}</option>`).join("")}</select></label><label>الرخصة<select class="inp" data-f="l">${mapOpts("كل الرخص", LICENSE, F.l)}</select></label></div><div id="list"></div>`;
    $("#q").oninput = e => { F.q = e.target.value; page = 0; SEL.clear(); list(); };
    root.querySelectorAll("[data-f]").forEach(s => s.onchange = () => { F[s.dataset.f] = s.value; page = 0; SEL.clear(); list(); });
    $("#rf").onclick = reload; $("#xl").onclick = () => excel(rows.filter(match), "الورش"); list();
  }
  function list() {
    const rs = rows.filter(match), P = 25, pages = Math.max(1, Math.ceil(rs.length / P)); page = Math.min(page, pages - 1);
    const ed = canEdit(), view = rs.slice(page * P, page * P + P);
    $("#list").innerHTML = rs.length ? `${ed ? `<div class="selbar" id="sb" hidden><b id="sn"></b><button class="btn sm danger" id="sd">حذف المحدد</button><button class="btn sm ghost" id="sc">إلغاء التحديد</button></div>` : ""}<div class="tw"><table><thead><tr>${ed ? `<th class="ckc"><input type="checkbox" id="sa" aria-label="تحديد كل ورش هذه الصفحة"></th>` : ""}<th>الورشة</th><th>صاحبها</th><th>البلدية</th><th>الهاتف</th><th>العاملون</th><th>الرخصة</th><th>الحالة</th><th>التسجيل</th></tr></thead><tbody>${view.map(r => { const d = r.data; return `<tr data-id="${h(r.id)}">${ed ? `<td class="ckc"><input type="checkbox" data-sel="${h(r.id)}" aria-label="تحديد ${h(d.name)}" ${SEL.has(r.id) ? "checked" : ""}></td>` : ""}<td><button>${h(d.name)}</button><small>${h(r.membership_no || r.ref_no)}</small></td><td>${h(d.owner)}</td><td>${h(d.municipality)}</td><td><span class="num">${h(d.phone)}</span></td><td>${U.workers(d)}</td><td>${U.badge(LICENSE, U.license(d))}</td><td>${U.badge(STATUS, r.status)}</td><td>${U.date(r.created_at)}</td></tr>`; }).join("")}</tbody></table></div>
      <div class="pager"><span>${U.num(rs.length)} ورشة</span>${pages > 1 ? `<button class="btn sm ghost" id="pp" ${page ? "" : "disabled"}>السابق</button><span>صفحة ${page + 1} من ${pages}</span><button class="btn sm ghost" id="pn" ${page < pages - 1 ? "" : "disabled"}>التالي</button>` : ""}</div>` : `<div class="empty">لا توجد ورش تطابق هذا البحث. غيّر الكلمات أو أزل بعض عوامل التصفية.</div>`;
    root.querySelectorAll("[data-id]").forEach(t => t.onclick = e => { if (!e.target.closest(".ckc")) drawer(t.dataset.id); });
    if (ed && rs.length) {
      const boxes = [...root.querySelectorAll("[data-sel]")], bar = () => { $("#sb").hidden = !SEL.size; $("#sn").textContent = `المحدد: ${SEL.size}`; const n = boxes.filter(b => b.checked).length; $("#sa").checked = n === boxes.length; $("#sa").indeterminate = n > 0 && n < boxes.length; };
      boxes.forEach(b => b.onchange = () => { b.checked ? SEL.add(b.dataset.sel) : SEL.delete(b.dataset.sel); bar(); });
      $("#sa").onchange = e => { boxes.forEach(b => { b.checked = e.target.checked; b.checked ? SEL.add(b.dataset.sel) : SEL.delete(b.dataset.sel); }); bar(); };
      $("#sc").onclick = () => { SEL.clear(); list(); }; $("#sd").onclick = () => askDelete([...SEL]); bar();
    }
    if ($("#pp")) { $("#pp").onclick = () => { page--; list(); }; $("#pn").onclick = () => { page++; list(); }; }
  }

  /* ---------- حذف الطلبات نهائيًا ---------- */
  function askDelete(ids) {
    const rs = ids.map(i => rows.find(r => r.id === i)).filter(Boolean); if (!rs.length) return;
    close(); open = "delete"; const ok = rs.filter(r => r.status === "approved").length, strict = rs.length > 1 || ok > 0;
    document.body.insertAdjacentHTML("beforeend", `<div class="veil"></div><form class="ask" role="alertdialog" aria-modal="true" aria-labelledby="ah"><h2 id="ah">${rs.length === 1 ? `حذف طلب «${h(rs[0].data.name)}»؟` : `حذف ${rs.length} من الطلبات؟`}</h2>
      ${rs.length > 1 ? `<p>${rs.slice(0, 8).map(r => h(r.data.name)).join("، ")}${rs.length > 8 ? ` و${rs.length - 8} غيرها` : ""}</p>` : ""}
      <p>تُحذف البيانات والصور وسجل القرارات نهائيًا، ولا تُسترجع إلا من نسخة احتياطية محفوظة قبل الحذف. <a href="#archive" id="ab">حفظ نسخة احتياطية أولًا</a></p>
      ${ok ? `<p class="dup">${rs.length === 1 ? "هذه ورشة معتمدة لها رقم عضوية." : `بينها ${ok} معتمدة لها أرقام عضوية.`} إذا أردت إيقاف عضويتها فقط، فاستعمل «إلغاء الاعتماد» بدل الحذف.</p>` : ""}
      ${strict ? `<div class="field"><label class="l" for="aw">للتأكيد اكتب كلمة: حذف</label><input id="aw" autocomplete="off"></div>` : ""}<p class="err" role="alert"></p>
      <div class="askb"><button class="btn red" ${strict ? "disabled" : ""}>حذف نهائي</button><button type="button" class="btn ghost" id="ax">إلغاء</button></div></form>`);
    const D = document.querySelector(".ask"), go = D.querySelector(".red"), er = D.querySelector(".err"); let run = false;
    const end = () => { if (!run) close(); };
    D.querySelector("#ax").onclick = end; document.querySelector(".veil").onclick = end; D.querySelector("#ab").onclick = end; document.onkeydown = e => { if (e.key === "Escape") end(); };
    if (strict) { D.querySelector("#aw").oninput = e => { go.disabled = e.target.value.trim() !== "حذف"; }; D.querySelector("#aw").focus(); } else D.querySelector("#ax").focus();
    D.onsubmit = async e => {
      e.preventDefault(); if (run || go.disabled) return; run = true; D.querySelectorAll("button,input").forEach(x => x.disabled = true); er.textContent = ""; let n = 0;
      try { for (const r of rs) { await NJApi.remove(r.id); SEL.delete(r.id); n++; go.textContent = `حُذف ${n} من ${rs.length}`; touch(); } await refresh(); run = false; close(); route(); toast(n === 1 ? "تم حذف الطلب" : `تم حذف ${n} من الطلبات`); }
      catch (x) { run = false; await refresh().catch(() => {}); close(); route(); toast(`${n ? `حُذف ${n} من ${rs.length} ثم توقف الحذف. ` : "لم يُحذف شيء. "}${x.message}`); }
    };
  }

  /* ---------- ملف الورشة ---------- */
  function close() { document.querySelector(".veil")?.remove(); document.querySelector(".drawer")?.remove(); document.querySelector(".cw")?.remove(); document.querySelector(".ask")?.remove(); document.onkeydown = null; open = null; }
  function drawer(id) {
    close(); const r = rows.find(x => x.id === id), d = r.data; open = id;
    document.body.insertAdjacentHTML("beforeend", `<div class="veil"></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="${h(d.name)}"><header><button class="x" aria-label="إغلاق">×</button><h2>${h(d.name)}</h2><div class="meta">${U.badge(STATUS, r.status)}<span>طلب ${h(r.ref_no)}</span>${r.membership_no ? `<span>عضوية ${h(r.membership_no)}</span>` : ""}<span>سُجلت ${U.date(r.created_at)}</span></div></header><div class="in"></div><footer></footer></aside>`);
    const D = document.querySelector(".drawer"), inn = D.querySelector(".in"), ft = D.querySelector("footer");
    D.querySelector(".x").onclick = close; document.querySelector(".veil").onclick = close; document.onkeydown = e => { if (e.key === "Escape") close(); }; D.querySelector(".x").focus();
    const act = async (fn, msg) => { ft.querySelectorAll("button").forEach(b => b.disabled = true); try { await fn(); await refresh(); close(); route(); toast(msg); } catch (e) { ft.querySelectorAll("button").forEach(b => b.disabled = false); toast(e.message); } };
    function view() {
      const g = d.gps && isFinite(d.gps.lat) && isFinite(d.gps.lng) ? `https://www.google.com/maps?q=${Number(d.gps.lat)},${Number(d.gps.lng)}` : "";
      const dup = rows.filter(x => x.id !== id && x.data.national_id === d.national_id);
      inn.innerHTML = `${dup.length ? `<p class="dup"><b>تحقق من التكرار:</b> الرقم الوطني نفسه مسجل أيضًا في ${dup.map(x => `«${h(x.data.name)}» (${h(x.ref_no)})`).join("، ")}.</p>` : ""}${r.admin_note ? `<p style="background:#dfe8f7;padding:10px 14px;border-radius:6px"><b>آخر ملاحظة:</b> ${h(r.admin_note)}</p>` : ""}${STEPS.map(s => `<h3>${h(s.title)}</h3><dl>${s.fields.map(f => `<dt>${h(f.label)}</dt><dd>${f.type === "gps" && g ? `<a href="${g}" target="_blank" rel="noopener">فتح في الخريطة</a>` : h(U.show(f, d))}${f.k === "license_expiry" ? " " + U.badge(LICENSE, U.license(d)) : ""}</dd>`).join("")}</dl>`).join("")}<h3>الصور</h3><div class="pics"></div>${PHOTOS.some(p => !d[p.k]) ? `<p>لم تُرفق: ${PHOTOS.filter(p => !d[p.k]).map(p => h(p.label)).join("، ")}</p>` : ""}<h3>سجل القرارات</h3><ul class="log"><li>جارٍ التحميل…</li></ul>`;
      PHOTOS.forEach(async p => { if (!d[p.k]) return; try { const u = await NJApi.photoUrl(id, p.k, d[p.k]); if (/^(https?:|data:image\/)/.test(u)) inn.querySelector(".pics").insertAdjacentHTML("beforeend", `<figure><a href="${h(u)}" target="_blank" rel="noopener"><img src="${h(u)}" alt="${h(p.label)}"></a><figcaption>${h(p.label)}</figcaption></figure>`); } catch { inn.querySelector(".pics").insertAdjacentHTML("beforeend", `<p>تعذر تحميل ${h(p.label)}</p>`); } });
      NJApi.events(id).then(ev => { inn.querySelector(".log").innerHTML = ev.length ? ev.map(e => `<li>${e.from_status ? U.badge(STATUS, e.from_status) + " ثم " : ""}${U.badge(STATUS, e.to_status)} <small>${h(e.by_name || "")}، ${U.date(e.at)}</small>${e.note ? `<br>${h(e.note)}` : ""}</li>`).join("") : "<li>لم يصدر قرار بعد.</li>"; }).catch(() => { inn.querySelector(".log").innerHTML = "<li>تعذر تحميل السجل.</li>"; });
      ft.innerHTML = canEdit() ? `${r.status !== "approved" ? `<button class="btn" data-x="ok">اعتماد الورشة</button>` : `<button class="btn honey" data-x="cert">إصدار شهادة الاعتماد</button>`}<button class="btn ghost" data-x="info">طلب استكمال</button>${r.status !== "rejected" ? `<button class="btn danger" data-x="no">${r.status === "approved" ? "إلغاء الاعتماد" : "رفض"}</button>` : ""}<button class="btn ghost" data-x="edit">تعديل</button><button class="btn ghost" data-x="print">طباعة</button><button class="btn danger" data-x="del">حذف</button>` : `<button class="btn ghost" data-x="print">طباعة</button>`;
    }
    function note(st) {
      const no = st === "rejected", was = r.status === "approved";
      ft.innerHTML = `<div class="field" style="width:100%;margin:0"><label class="l" for="nt">${no ? (was ? "سبب إلغاء الاعتماد" : "سبب الرفض") : "ما المطلوب استكماله؟"}</label><textarea id="nt" rows="2" maxlength="400"></textarea><p class="err" role="alert"></p><small>تظهر هذه الملاحظة لصاحب الورشة في التطبيق.</small></div><button class="btn ${no ? "danger" : ""}" data-x="send">${no ? (was ? "تأكيد إلغاء الاعتماد" : "تأكيد الرفض") : "إرسال الطلب"}</button><button class="btn ghost" data-x="back">إلغاء</button>`;
      ft.dataset.st = st; ft.querySelector("textarea").focus();
    }
    function edit() {
      const nd = JSON.parse(JSON.stringify(d));
      inn.innerHTML = STEPS.map(s => `<h3>${h(s.title)}</h3>${s.fields.map(f => NJForm.field(f, nd)).join("")}`).join(""); NJForm.bind(inn, nd); D.scrollTo(0, 0);
      ft.innerHTML = `<button class="btn" data-x="save">حفظ التعديلات</button><button class="btn ghost" data-x="back">إلغاء</button>`; ft.nd = nd;
    }
    ft.onclick = e => {
      const x = e.target.closest("[data-x]")?.dataset.x; if (!x) return;
      if (x === "ok") act(() => NJApi.setStatus(id, "approved", ""), "تم اعتماد الورشة");
      if (x === "cert") certificate(r);
      if (x === "info") note("needs_info"); if (x === "no") note("rejected"); if (x === "edit") edit(); if (x === "back") { inn.onclick = inn.oninput = null; view(); }
      if (x === "send") { const v = ft.querySelector("textarea").value.trim(); if (!v) { ft.querySelector(".err").textContent = "اكتب ملاحظة ليعرف صاحب الورشة المطلوب"; return; } act(() => NJApi.setStatus(id, ft.dataset.st, v), ft.dataset.st === "rejected" ? (r.status === "approved" ? "تم إلغاء الاعتماد" : "تم رفض الطلب") : "تم إرسال طلب الاستكمال"); }
      if (x === "save") { const er = NJForm.validate(FIELDS, ft.nd), k = Object.keys(er); FIELDS.forEach(f => { const w = inn.querySelector(`[data-field="${f.k}"]`); w.classList.toggle("bad", !!er[f.k]); w.querySelector(".err").textContent = er[f.k] || ""; }); if (k[0]) return inn.querySelector(`[data-field="${k[0]}"]`).scrollIntoView({ block: "center" }); act(() => NJApi.saveData(id, ft.nd), "تم حفظ التعديلات"); }
      if (x === "del") askDelete([id]);
      if (x === "print") { document.body.classList.add("rec"); window.print(); document.body.classList.remove("rec"); }
    };
    view();
  }

  /* ---------- شهادة الاعتماد ---------- */
  async function certificate(r) {
    const d = r.data, L = NJApi.store, today = U.today();
    let on = r.updated_at; try { const e = (await NJApi.events(r.id)).find(x => x.to_status === "approved"); if (e) on = e.orig_at || e.at; } catch {}
    document.body.insertAdjacentHTML("beforeend", `<div class="cw" role="dialog" aria-modal="true" aria-label="شهادة الاعتماد"><form class="cbar"><h2>شهادة اعتماد</h2>
      <label>اسم رئيس النقابة<input class="inp" id="cp1" maxlength="60" value="${h(L.get("nj_chair") || "")}" placeholder="يُطبع تحت التوقيع"></label>
      <label>صالحة حتى (اختياري)<input class="inp" id="cp2" type="date" min="${today}"></label>
      <label>الختم<select class="inp" id="cp3"><option value="1">ختم النقابة مطبوع</option><option value="">مكان فارغ للختم اليدوي</option></select></label>
      <button class="btn honey">طباعة أو حفظ PDF</button><button type="button" class="btn ghost" id="cx">إغلاق</button></form><div class="cpv"><article class="cert"></article></div></div>`);
    const Wd = document.querySelector(".cw"), v = i => Wd.querySelector(i).value.trim(), art = Wd.querySelector(".cert");
    if (L.get("nj_seal") === "0") Wd.querySelector("#cp3").value = "";
    const draw = () => {
      art.innerHTML = `<div class="cside"></div><div class="cside l"></div><div class="cin"><div class="ctop"><img src="../logo/logo-horizontal.svg" alt="نقابة النجارين طرابلس"><img class="flag" src="../shared/flag-libya.svg" alt="علم ليبيا"></div>
        <h1>شهادة اعتماد ورشة</h1><p>تشهد نقابة النجارين – طرابلس بأن</p><div class="cname ${d.name.length > 32 ? "long" : ""}">${h(d.name)}</div>
        <p>لصاحبها <b>${h(d.owner)}</b>${d.municipality && d.municipality !== "أخرى" ? `، بلدية <b>${h(d.municipality)}</b>` : ""}<br>مسجلة ومعتمدة لدى النقابة، وقد مُنحت هذه الشهادة بناءً على ذلك.</p>
        <dl><div><dt>رقم العضوية</dt><dd>${h(r.membership_no || r.ref_no)}</dd></div><div><dt>النشاط</dt><dd>${h((d.activities || []).slice(0, 2).join("، ") || "النجارة")}</dd></div><div><dt>تاريخ الاعتماد</dt><dd>${U.date(on)}</dd></div>${v("#cp2") ? `<div><dt>صالحة حتى</dt><dd>${U.date(v("#cp2"))}</dd></div>` : ""}</dl>
        <div class="cfoot"><div class="csig"><span>رئيس النقابة</span><b>${h(v("#cp1"))}</b></div><div class="cseal">${v("#cp3") ? `<img src="../logo/seal.svg" alt="ختم النقابة">` : `<span>مكان الختم</span>`}</div><div class="csig"><span>تاريخ الإصدار</span><b>${U.date(today)}</b></div></div>
        ${NJApi.live ? "" : `<div class="cdemo">نموذج تجريبي</div>`}</div>`;
    };
    const fit = () => { art.style.zoom = Math.min(1, (Wd.querySelector(".cpv").clientWidth - 40) / 1123); };
    draw(); fit(); addEventListener("resize", fit); Wd.oninput = draw;
    const end = () => { removeEventListener("resize", fit); Wd.remove(); document.onkeydown = e => { if (e.key === "Escape") close(); }; };
    Wd.querySelector("#cx").onclick = end; document.onkeydown = e => { if (e.key === "Escape") end(); };
    Wd.querySelector("form").onsubmit = async e => {
      e.preventDefault(); L.set("nj_chair", v("#cp1")); L.set("nj_seal", v("#cp3") ? "1" : "0");
      await Promise.all([...art.querySelectorAll("img")].map(i => i.decode().catch(() => {})));
      const t = document.title; document.title = `شهادة اعتماد ${r.membership_no || ""} ${d.name}`; document.body.classList.add("crt"); window.print(); document.body.classList.remove("crt"); document.title = t;
    };
  }

  /* ---------- التقارير ---------- */
  const TYPES = { general: "التقرير العام", register: "كشف الورش", municipal: "تقرير البلديات", workforce: "تقرير العمالة", license: "تقرير التراخيص", needs: "تقرير الاحتياجات والآلات" };
  const tbl = (head, body, foot) => `<table><thead><tr>${head.map(x => `<th>${h(x)}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${h(c)}</td>`).join("")}</tr>`).join("")}</tbody>${foot ? `<tfoot><tr>${foot.map(c => `<td>${h(c)}</td>`).join("")}</tr></tfoot>` : ""}</table>`;
  const repRows = () => rows.filter(r => { const c = r.created_at && new Date(r.created_at), day = c ? `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, "0")}-${String(c.getDate()).padStart(2, "0")}` : ""; return (!R.m || r.data.municipality === R.m) && (!R.s || r.status === R.s) && (!R.from || day >= R.from) && (!R.to || day <= R.to); });
  /* كل تقرير يرجع أقسامًا؛ القسم إما جدول {t,head,body,foot} يُصدَّر إلى Excel أو HTML للعرض فقط */
  function build(rs) {
    const n = rs.length, share = v => pct(v, n) + "%", cnt = (t, name, get) => ({ t, head: [name, "عدد الورش", "النسبة من الورش"], body: count(rs, get).map(([k, v]) => [k, v, share(v)]) });
    const muni = { t: "الورش والعمالة حسب البلدية", head: ["البلدية", "الورش", "ليبيون", "غير ليبيين", "متدربون", "إجمالي العاملين"], body: byMuni(rs).sort((a, b) => b.g.length - a.g.length).map(x => [x.m, x.g.length, ...x.w, sum(x.w, y => y)]), foot: ["الإجمالي", n, ...WK.map(k => sum(rs, r => r.data[k[0]])), sum(rs, r => U.workers(r.data))] };
    const lic = { t: "ملخص حالة الرخص", head: ["حالة الرخصة", "عدد الورش", "النسبة من الورش"], body: licItems(rs).map(([k, v]) => [k, v, share(v)]) };
    const mach = { t: "الآلات المسجلة", head: ["الآلة", "العدد", "ورش تملكها"], body: machineItems(rs).map(([k, v]) => [k, v, rs.filter(r => (r.data.machines || {})[k] > 0).length]) };
    switch (R.type) {
      case "register": return [{ t: "كشف الورش", head: ["م", "رقم العضوية", "الورشة", "صاحبها", "الهاتف", "البلدية", "العاملون", "الرخصة"], body: rs.map((r, i) => [i + 1, r.membership_no || r.ref_no, r.data.name, r.data.owner, r.data.phone, r.data.municipality, U.workers(r.data), LICENSE[U.license(r.data)].t]) }];
      case "municipal": return [muni, { t: "الورش حسب البلدية", html: hbar(count(rs, r => r.data.municipality), "ورشة", n) }, { t: "أنشطة الورش في كل بلدية", head: ["البلدية", "النشاط الأول", "الاحتياج الأول", "رخص منتهية أو دون رخصة"], body: byMuni(rs).map(x => [x.m, (count(x.g, r => r.data.activities)[0] || ["غير مسجل"])[0], (count(x.g, r => r.data.needs)[0] || ["غير مسجل"])[0], x.g.filter(r => ["expired", "none"].includes(U.license(r.data))).length]) }];
      case "workforce": { const b = [["1 إلى 3", 1, 3], ["4 إلى 6", 4, 6], ["7 إلى 10", 7, 10], ["أكثر من 10", 11, 1e9], ["لم يُسجل عاملون", 0, 0]]; return [{ t: "العمالة حسب البلدية", html: workers(rs) }, muni, { t: "حجم الورش", head: ["عدد العاملين", "عدد الورش", "النسبة من الورش"], body: b.map(x => { const v = rs.filter(r => { const w = U.workers(r.data); return w >= x[1] && w <= x[2]; }).length; return [x[0], v, share(v)]; }).filter(x => x[1]) }]; }
      case "license": return [lic, ...[["expired", "ورش رخصها منتهية"], ["soon", "ورش تنتهي رخصها قريبًا"], ["none", "ورش دون رخصة"], ["nodate", "رخص دون تاريخ انتهاء"]].map(([k, t]) => ({ t, head: ["الورشة", "صاحبها", "الهاتف", "البلدية", "رقم الرخصة", "تاريخ الانتهاء"], body: rs.filter(r => U.license(r.data) === k).sort((a, b) => (a.data.license_expiry || "") < (b.data.license_expiry || "") ? -1 : 1).map(r => [r.data.name, r.data.owner, r.data.phone, r.data.municipality, r.data.license_no || "لا توجد", U.date(r.data.license_expiry)]) })).filter(x => x.body.length)];
      case "needs": return [cnt("احتياجات الورش", "الاحتياج", r => r.data.needs), mach, cnt("وسائل السلامة المتوفرة", "الوسيلة", r => r.data.safety)];
      default: return [{ t: "أبرز النتائج", html: `<ul style="margin:0;padding-inline-start:20px">${insights(rs).map(x => `<li>${h(x)}</li>`).join("")}</ul>` }, muni, cnt("الأنشطة", "النشاط", r => r.data.activities), lic, cnt("احتياجات الورش", "الاحتياج", r => r.data.needs), mach];
    }
  }
  function reports() {
    $("#main").innerHTML = `<div class="head"><h1>التقارير</h1></div><div class="rep"><div class="opts"><label>نوع التقرير<select class="inp" data-r="type">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${k === R.type ? "selected" : ""}>${t}</option>`).join("")}</select></label><label>البلدية<select class="inp" data-r="m">${muniOpts(R.m)}</select></label><label>حالة الورش<select class="inp" data-r="s">${mapOpts("كل الحالات", STATUS, R.s)}</select></label><label>سُجلت من<input class="inp" type="date" data-r="from" value="${R.from}"></label><label>إلى<input class="inp" type="date" data-r="to" value="${R.to}"></label><button class="btn" id="pr">طباعة أو حفظ PDF</button><button class="btn ghost" id="xl">تصدير إلى Excel</button></div><article class="sheet" id="sheet"></article></div>`;
    root.querySelectorAll("[data-r]").forEach(e => e.onchange = () => { R[e.dataset.r] = e.value; sheet(); });
    $("#pr").onclick = () => { const t = document.title; document.title = `${TYPES[R.type]} ${U.today()}`; window.print(); document.title = t; };
    $("#xl").onclick = () => { const rs = repRows(); if (R.type === "register") return excel(rs, "كشف الورش"); const parts = build(rs).filter(p => p.head); if (!rs.length) return toast("لا توجد ورش في هذا التقرير"); write(parts.map(p => [p.t, [p.head, ...p.body, ...(p.foot ? [p.foot] : [])]]), TYPES[R.type]); };
    sheet();
  }
  function sheet() {
    const rs = repRows(), scope = [R.m || "كل البلديات", R.s ? "الحالة: " + STATUS[R.s].t : "كل الحالات", R.from || R.to ? `التسجيل ${R.from ? "من " + U.date(R.from) : ""} ${R.to ? "إلى " + U.date(R.to) : ""}` : ""].filter(Boolean).join("، ");
    $("#sheet").innerHTML = `<div class="lh"><img src="../logo/logo-horizontal.svg" alt="نقابة النجارين طرابلس"><img class="flag" src="../shared/flag-libya.svg" alt="علم ليبيا"><div>التاريخ: ${U.date(U.today())}<br>أعده: ${h(me.name)}${NJApi.live ? "" : "<br><b>بيانات تجريبية وهمية</b>"}</div></div><h2>${TYPES[R.type]}</h2><p class="sub">${h(scope)}</p>
      ${rs.length ? `<div class="facts"><div>الورش<b>${U.num(rs.length)}</b></div><div>العاملون<b>${U.num(sum(rs, r => U.workers(r.data)))}</b></div><div>البلديات<b>${byMuni(rs).length}</b></div><div>رخص منتهية<b>${rs.filter(r => U.license(r.data) === "expired").length}</b></div></div>
      ${build(rs).map(p => `<section><h3>${h(p.t)}</h3>${p.html || (p.body.length ? tbl(p.head, p.body, p.foot) : "<p>لا توجد بيانات.</p>")}</section>`).join("")}<div class="sign"><div>معدّ التقرير</div><div>رئيس النقابة</div></div>` : `<p class="sub">لا توجد ورش تطابق هذه الخيارات. غيّر الحالة أو الفترة.</p>`}`;
  }
  function book(sheets) {
    const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
    sheets.forEach(([t, a]) => { const ws = XLSX.utils.aoa_to_sheet(a); ws["!cols"] = a[0].map((_, i) => ({ wch: Math.min(40, Math.max(...a.slice(0, 200).map(r => String(r[i] ?? "").length)) + 3) })); XLSX.utils.book_append_sheet(wb, ws, t.slice(0, 31)); });
    return wb;
  }
  const write = (sheets, name) => XLSX.writeFile(book(sheets), `${name} ${U.today()}.xlsx`);
  function excel(rs, name) { if (!rs.length) return toast("لا توجد ورش لتصديرها"); write([fullSheet(rs, name)], name); }
  function fullSheet(rs, name) {
    const fs = FIELDS.filter(f => f.type !== "counts"), head = ["رقم الطلب", "رقم العضوية", "الحالة", "تاريخ التسجيل", ...fs.map(f => f.label), "حالة الرخصة", ...PHOTOS.map(p => p.label), ...NJ.MACHINES];
    return [name, [head, ...rs.map(r => [r.ref_no, r.membership_no || "", STATUS[r.status].t, U.date(r.created_at), ...fs.map(f => { const v = r.data[f.k]; return f.type === "count" || (["founded", "space"].includes(f.k) && v) ? Number(v) || 0 : v == null || v === "" || (Array.isArray(v) && !v.length) ? "" : U.show(f, r.data); }), LICENSE[U.license(r.data)].t, ...PHOTOS.map(p => r.data[p.k] ? "مرفقة" : "غير مرفقة"), ...NJ.MACHINES.map(m => Number((r.data.machines || {})[m]) || 0)])]];
  }

  /* ---------- الأرشيف: نسخة احتياطية واستعادة ---------- */
  const backupAge = () => { const t = Date.parse(NJApi.store.get("nj_backup") || ""); return isNaN(t) ? Infinity : Math.floor((Date.now() - t) / 864e5); };
  const FORMAT = "njareen-backup", safe = t => String(t).replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").trim().slice(0, 60);
  let busyA = false;
  function archive() {
    const at = NJApi.store.get("nj_backup");
    $("#main").innerHTML = `<div class="head"><h1>الأرشيف</h1></div><div class="arc"><section class="panel"><h2>حفظ نسخة احتياطية</h2><p>ملف واحد فيه كل الورش وصورها وسجل القرارات: جدول Excel للقراءة، ونسخة تستعيد منها المنصة البيانات.</p>
      <p class="when">${at ? `آخر نسخة من هذا الجهاز: <b>${U.date(at)}</b>` : "لم تُحفظ نسخة من هذا الجهاز بعد."}</p><label class="ck"><input type="checkbox" id="ph" checked> تضمين صور الورش والرخص</label>
      <button class="btn" id="bk">تنزيل النسخة الاحتياطية</button><p class="st" id="s1" role="status"></p><p class="tipx">الملف يحتوي على أرقام وطنية. احفظه في قرص خارجي أو مكان خاص بالنقابة، ولا ترسله في مجموعات واتساب ولا ترفعه إلى GitHub.</p></section>
      <section class="panel"><h2>استعادة من نسخة احتياطية</h2><p>تُرجع الورش الناقصة من المنصة فقط. الورش الموجودة تبقى كما هي ولا تُستبدل.</p><label class="btn ghost" style="margin:16px 0 0">اختيار ملف الأرشيف<input type="file" id="rf2" accept=".zip,application/zip" class="hid"></label><div class="st" id="s2" role="status"></div></section></div>`;
    $("#bk").onclick = backup; $("#rf2").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) preview(f); };
  }
  window.addEventListener("beforeunload", e => { if (busyA) e.preventDefault(); });
  async function backup() {
    if (busyA) return; const b = $("#bk"), ph = $("#ph").checked, say = t => { const x = $("#s1"); if (x) x.textContent = t; };
    busyA = true; open = "backup"; b.disabled = true; say("جارٍ جمع البيانات…");
    try {
      const x = await NJApi.exportAll(ph, (n, t) => { say(`جُمعت ${n} من ${t} ورشة`); touch(); }), ws = x.workshops;
      if (!ws.length) { say("لا توجد ورش لحفظها بعد."); return; }
      say("جارٍ إنشاء الملف…"); await new Promise(r => setTimeout(r, 30));
      const enc = new TextEncoder(), files = {}, log = [["رقم الطلب", "الورشة", "التاريخ", "من", "إلى", "بواسطة", "ملاحظة"]]; let pics = 0;
      const st = k => k ? (STATUS[k] || { t: k }).t : "";
      ws.forEach(w => { (w.events || []).forEach(e => log.push([w.ref_no, w.data.name, U.date(e.at), st(e.from_status), st(e.to_status), e.by_name || "", e.note || ""]));
        PHOTOS.forEach(p => { const src = w.photos[p.k]; if (!src) return; const bin = atob(src.split(",")[1]), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); files[`صور/${safe(w.ref_no + " " + w.data.name)} - ${p.label}.${src.startsWith("data:image/webp") ? "webp" : "jpg"}`] = [a, { level: 0 }]; pics++; }); });
      files["الورش.xlsx"] = [new Uint8Array(XLSX.write(book([fullSheet(ws, "الورش"), ["سجل القرارات", log]]), { type: "array", bookType: "xlsx" })), { level: 0 }];
      files["backup.json"] = enc.encode(JSON.stringify({ format: FORMAT, version: 1, project: x.project, created_at: new Date().toISOString(), photos: ph, workshops: ws }));
      files["اقرأني.txt"] = enc.encode(`أرشيف نقابة النجارين – طرابلس\r\nالتاريخ: ${U.date(U.today())}\r\nعدد الورش: ${ws.length}\r\nعدد الصور: ${pics}\r\n\r\nالورش.xlsx: للقراءة في Excel\r\nbackup.json: تستعمله المنصة لاستعادة البيانات، لا تعدّله\r\n\r\nللاستعادة: المنصة، ثم الأرشيف، ثم اختيار ملف الأرشيف (ملف zip كاملًا دون فك الضغط)\r\nالملف يحتوي على بيانات شخصية، فاحفظه في مكان آمن.\r\n`);
      const zip = await new Promise((ok, no) => fflate.zip(files, { level: 6 }, (e, d) => e ? no(e) : ok(d)));
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([zip], { type: "application/zip" })); a.download = `أرشيف نقابة النجارين ${U.today()}.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      NJApi.store.set("nj_backup", new Date().toISOString()); if ($(".when")) $(".when").innerHTML = `آخر نسخة من هذا الجهاز: <b>${U.date(U.today())}</b>`;
      say(`نُزّلت نسخة فيها ${ws.length} ورشة و${pics} صورة. تأكد من وجود الملف في مجلد التنزيلات.`);
    } catch (e) { say("لم تكتمل النسخة ولم يُحفظ ملف. " + e.message); }
    finally { busyA = false; open = null; b.disabled = false; }
  }
  /* فحص الملف قبل أي كتابة */
  function readBackup(u8) {
    let j; try { const z = fflate.unzipSync(u8, { filter: f => f.name === "backup.json" }); j = JSON.parse(new TextDecoder().decode(z["backup.json"])); } catch { throw new Error("هذا الملف ليس أرشيفًا صالحًا من المنصة. اختر ملف zip الأصلي دون تعديل."); }
    if (j.format !== FORMAT || !Array.isArray(j.workshops)) throw new Error("هذا الملف ليس أرشيفًا صالحًا من المنصة.");
    if (j.version !== 1) throw new Error("هذا الأرشيف من إصدار أحدث من المنصة. حدّث المنصة أولًا.");
    if (NJApi.live && j.project === "__demo__") throw new Error("هذا أرشيف من الوضع التجريبي وبياناته وهمية، فلا يُستعاد إلى المنصة الفعلية.");
    const good = [], bad = [];
    j.workshops.forEach(w => { const ok = w && typeof w.id === "string" && /^[\w-]{3,64}$/.test(w.id) && typeof w.owner_uid === "string" && w.data && typeof w.data === "object" && STATUS[w.status] && !isNaN(Date.parse(w.created_at)) && (!w.membership_no || /^NT-\d{4,}$/.test(w.membership_no)) && !["name", "owner", "national_id", "phone", "municipality"].some(k => !w.data[k]);
      if (!ok) return bad.push(w); w.photos = Object.fromEntries(Object.entries(w.photos || {}).filter(([k, v]) => PHOTOS.some(p => p.k === k) && /^data:image\/(jpeg|webp);base64,[\w+/=]+$/.test(v))); w.events = Array.isArray(w.events) ? w.events : []; good.push(w); });
    return { j, good, bad };
  }
  async function preview(file) {
    const out = $("#s2"); out.textContent = "جارٍ فحص الملف…";
    try {
      const { j, good, bad } = readBackup(new Uint8Array(await file.arrayBuffer())); await refresh();
      const ids = new Set(rows.map(r => r.id)), nums = new Set(rows.map(r => r.membership_no).filter(Boolean)), miss = good.filter(w => !ids.has(w.id)), clash = miss.filter(w => w.membership_no && nums.has(w.membership_no)), todo = miss.filter(w => !clash.includes(w));
      out.innerHTML = `<dl><dt>تاريخ النسخة</dt><dd>${U.date(j.created_at)}</dd><dt>الورش فيها</dt><dd>${j.workshops.length}</dd><dt>موجودة في المنصة</dt><dd>${good.length - miss.length}</dd><dt>ناقصة وستُستعاد</dt><dd>${todo.length}</dd></dl>
        ${clash.length ? `<p class="dup">لن تُستعاد ${clash.length} لأن رقم عضويتها مُعطى الآن لورشة أخرى: ${clash.map(w => h(w.data.name + " " + w.membership_no)).join("، ")}</p>` : ""}${bad.length ? `<p class="dup">سجلات غير صالحة وستُتجاوز: ${bad.length}</p>` : ""}
        ${todo.length ? `<p>${todo.slice(0, 8).map(w => h(w.data.name)).join("، ")}${todo.length > 8 ? ` و${todo.length - 8} غيرها` : ""}</p>${j.photos ? "" : `<p class="dup">هذه النسخة حُفظت دون صور.</p>`}<button class="btn" id="go">استعادة ${todo.length} ورشة</button><p id="s3" role="status"></p>` : `<p><b>لا توجد ورش ناقصة. كل ما في النسخة موجود في المنصة.</b></p>`}`;
      if ($("#go")) $("#go").onclick = () => restore(todo);
    } catch (e) { out.textContent = e.message; }
  }
  async function restore(todo) {
    if (busyA) return; busyA = true; open = "restore"; $("#go").disabled = true; let n = 0;
    const say = t => { const x = $("#s3"); if (x) x.textContent = t; };
    try {
      const max = Math.max(0, ...todo.map(w => Number((w.membership_no || "").slice(3)) || 0)); if (max) await NJApi.fixCounter(max);
      for (const w of todo) { if (await NJApi.restoreOne(w) === "restored") n++; say(`استُعيدت ${n} من ${todo.length}`); touch(); }
      await refresh(); busyA = false; open = null; route(); $("#s2").innerHTML = `<p><b>تمت استعادة ${n} ورشة.</b></p>`;
    } catch (e) { say(`استُعيدت ${n} من ${todo.length} ثم توقفت العملية. ${e.code === "DENIED" ? "انشر قواعد الحماية الجديدة (firestore.rules) في Firebase ثم أعد المحاولة." : e.message + " يمكنك إعادة المحاولة، ولن تتكرر الورش."}`); await refresh().catch(() => {}); if ($("#go")) $("#go").disabled = false; }
    finally { busyA = false; open = null; }
  }

  const tip = document.getElementById("tip");
  document.addEventListener("pointermove", e => { const t = e.target.closest?.("[data-tip]"); if (!t) { tip.hidden = true; return; } tip.textContent = t.dataset.tip; tip.hidden = false; tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, e.clientX - tip.offsetWidth / 2)) + "px"; tip.style.top = e.clientY - tip.offsetHeight - 12 + "px"; });
  (async () => { try { me = await NJApi.session(); if (me) { await start(); touch(); } else login(); } catch (e) { login(e.message); } })();
})();
