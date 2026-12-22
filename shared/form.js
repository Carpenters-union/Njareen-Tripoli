/* رسم حقول الاستمارة والتحقق منها: يستعمله تطبيق الهاتف ومنصة الإدارة */
(function () {
  const { U } = NJ, h = U.h;
  const id = f => "f_" + f.k;
  function control(f, d) {
    const v = d[f.k], a = `id="${id(f)}" data-k="${f.k}" aria-describedby="${id(f)}_m"`;
    const stepper = (key, sub, val, lab) => `<div class="stepper"><button type="button" data-step="-1" data-k="${key}" ${sub ? `data-sub="${h(sub)}"` : ""} aria-label="إنقاص ${h(lab)}">−</button><input inputmode="numeric" maxlength="4" value="${Number(val) || 0}" data-num data-k="${key}" ${sub ? `data-sub="${h(sub)}"` : ""} aria-label="${h(lab)}"><button type="button" data-step="1" data-k="${key}" ${sub ? `data-sub="${h(sub)}"` : ""} aria-label="زيادة ${h(lab)}">+</button></div>`;
    switch (f.type) {
      case "area": return `<textarea ${a} rows="3" maxlength="${f.max}">${h(v)}</textarea>`;
      case "date": return `<input ${a} type="date" value="${h(v)}">`;
      case "phone": return `<input ${a} type="tel" dir="ltr" autocomplete="tel" maxlength="${f.max}" value="${h(v)}">`;
      case "digits": return `<input ${a} inputmode="numeric" dir="ltr" maxlength="${f.max}" value="${h(v)}">`;
      case "one": case "many":
        return `<div class="chips" role="group" aria-labelledby="${id(f)}_l">` + f.opts.map(o => {
          const on = f.type === "many" ? (v || []).includes(o) : v === o;
          return `<button type="button" class="chip" aria-pressed="${on}" data-${f.type}="${h(o)}" data-k="${f.k}">${h(o)}</button>`;
        }).join("") + `</div>`;
      case "count": return stepper(f.k, "", v, f.label);
      case "counts": return `<div class="counts">` + f.opts.map(o => `<div class="count-row"><span>${h(o)}</span>${stepper(f.k, o, (v || {})[o], o)}</div>`).join("") + `</div>`;
      case "gps": return `<button type="button" class="btn ghost" data-gps="${f.k}">${v ? "تحديث الموقع" : "تحديد موقعي الآن"}</button> <span class="gps-out">${v ? "تم تحديد الموقع ✓" : ""}</span>`;
      default: return `<input ${a} type="text" maxlength="${f.max || 100}" value="${h(v)}">`;
    }
  }
  function field(f, d, err) {
    const plain = ["one", "many", "count", "counts", "gps"].includes(f.type);
    const lab = `${h(f.label)}${f.req ? ' <b class="req">مطلوب</b>' : ""}`;
    return `<div class="field ${f.type === "count" ? "inline" : ""} ${err ? "bad" : ""}" data-field="${f.k}">
      <div class="lab">${plain ? `<span id="${id(f)}_l" class="l">${lab}</span>` : `<label class="l" for="${id(f)}">${lab}</label>`}${f.hint ? `<small>${h(f.hint)}</small>` : ""}</div>
      ${control(f, d)}<p class="err" id="${id(f)}_m" role="alert">${h(err || "")}</p></div>`;
  }
  function validate(fields, d) {
    const e = {};
    for (const f of fields) {
      const v = d[f.k], empty = v == null || v === "" || (Array.isArray(v) && !v.length);
      if (f.req && empty) { e[f.k] = f.type === "one" || f.type === "many" ? "اختر من القائمة للمتابعة" : "هذا الحقل مطلوب"; continue; }
      if (!empty && f.re && !f.re.test(v)) e[f.k] = f.err;
      else if (!empty && f.maxYear && Number(v) > new Date().getFullYear()) e[f.k] = "السنة لا يمكن أن تكون في المستقبل";
    }
    if (fields.some(f => f.k === "license_expiry") && d.license_expiry && !d.license_no) e.license_no = "اكتب رقم الرخصة أو احذف تاريخ الانتهاء";
    return e;
  }
  function bind(root, d, changed) {
    const setCount = (el, n) => {
      n = Math.max(0, Math.min(9999, n || 0));
      const { k, sub } = el.dataset;
      if (sub) { d[k] = { ...(d[k] || {}) }; if (n) d[k][sub] = n; else delete d[k][sub]; } else d[k] = n;
      el.closest(".stepper").querySelector("input").value = n;
    };
    const clearErr = el => { const w = el.closest(".field"); if (w) { w.classList.remove("bad"); w.querySelector(".err").textContent = ""; } };
    root.oninput = ev => {
      const el = ev.target, k = el.dataset.k; if (!k) return;
      if ("num" in el.dataset) { const c = U.digits(el.value).replace(/\D/g, ""); setCount(el, Number(c)); }
      else {
        const f = NJ.FIELDS.find(x => x.k === k);
        if (f.type === "digits") { el.value = U.digits(el.value).replace(/\D/g, ""); d[k] = el.value; }
        else if (f.type === "phone") d[k] = U.phone(el.value);
        else d[k] = el.value.trimStart();
      }
      clearErr(el); changed && changed();
    };
    root.addEventListener("focusin", ev => { if (ev.target.dataset && "num" in ev.target.dataset) ev.target.select(); });
    root.onclick = ev => {
      const b = ev.target.closest("button"); if (!b) return;
      const k = b.dataset.k || b.dataset.gps;
      if (b.dataset.step) { const i = b.closest(".stepper").querySelector("input"); setCount(b, Number(i.value) + Number(b.dataset.step)); }
      else if (b.dataset.one != null) {
        d[k] = d[k] === b.dataset.one ? "" : b.dataset.one;
        b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.one === d[k]));
      } else if (b.dataset.many != null) {
        const s = new Set(d[k] || []); s.has(b.dataset.many) ? s.delete(b.dataset.many) : s.add(b.dataset.many);
        d[k] = [...s]; b.setAttribute("aria-pressed", s.has(b.dataset.many));
      } else if (b.dataset.gps) {
        const out = b.parentNode.querySelector(".gps-out");
        if (!navigator.geolocation) { out.textContent = "هاتفك لا يدعم تحديد الموقع. اكتب العنوان بدلًا منه."; return; }
        out.textContent = "جارٍ تحديد الموقع…"; b.disabled = true;
        navigator.geolocation.getCurrentPosition(p => {
          d[k] = { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) };
          out.textContent = "تم تحديد الموقع ✓"; b.textContent = "تحديث الموقع"; b.disabled = false; changed && changed();
        }, () => { out.textContent = "تعذر تحديد الموقع. فعّل خدمة الموقع واسمح للمتصفح باستعمالها، أو اكتفِ بالعنوان."; b.disabled = false; }, { enableHighAccuracy: true, timeout: 15000 });
        return;
      } else return;
      clearErr(b); changed && changed();
    };
  }
  window.NJForm = { field, validate, bind };
})();
