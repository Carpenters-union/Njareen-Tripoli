/* طبقة البيانات: Firebase عند ضبط config.js، وإلا وضع تجريبي داخل المتصفح */
(function () {
  const C = window.NJ_CONFIG || {}, live = !!(C.FIREBASE && C.FIREBASE.apiKey && C.FIREBASE.projectId);
  const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const s = [...b].map(x => x.toString(16).padStart(2, "0")).join(""); return [s.slice(0, 8), s.slice(8, 12), s.slice(12, 16), s.slice(16, 20), s.slice(20)].join("-"); };
  const MSG = {
    INVALID: "بعض البيانات المطلوبة ناقصة أو غير صحيحة. راجع الخطوات ثم أعد الإرسال.",
    NOT_FOUND: "لم نجد هذا الطلب. ربما حذفته إدارة النقابة.",
    LOGIN: C.ADMIN_EMAIL || !live ? "الرقم السري غير صحيح." : "البريد أو الرقم السري غير صحيح.",
    LOCKED: "محاولات كثيرة. انتظر دقائق ثم حاول من جديد.",
    SETUP: "إعداد Firebase غير مكتمل. راجع خطوتي تفعيل الدخول ونشر قواعد الحماية في ملف README.",
    NOT_STAFF: "هذا الحساب غير مضاف إلى موظفي النقابة. اطلب من المسؤول إضافته.",
    DENIED: "حسابك للاطلاع فقط ولا يملك صلاحية التعديل."
  };
  const isAdminPage = /\/admin(\/|$)/.test(location.pathname);
  const fail = e => {
    const c = String(e && e.code || ""), m = String(e && e.message || e);
    let k = Object.keys(MSG).find(x => m === x);
    if (!k) k = /invalid-credential|wrong-password|user-not-found|invalid-email|missing-password/.test(c) ? "LOGIN" : /too-many-requests|resource-exhausted/.test(c) ? "LOCKED" : /operation-not-allowed|admin-restricted|configuration-not-found|api-key/.test(c) ? "SETUP" : /permission-denied/.test(c) ? (isAdminPage ? "DENIED" : "INVALID") : "";
    const net = /unavailable|network|timeout|deadline/i.test(c) || /failed to fetch|network|load failed/i.test(m);
    const err = new Error(k ? MSG[k] : net ? "تعذر الاتصال بالإنترنت. بياناتك محفوظة، أعد المحاولة عند توفر الشبكة." : "حدث خطأ في الخادم: " + (c || m));
    err.code = k || "OTHER"; return err;
  };
  const ls = (() => { const mem = {}; return {
    get(k) { try { const v = localStorage.getItem(k); return v == null ? (mem[k] ?? null) : v; } catch { return mem[k] ?? null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch { try { localStorage.removeItem(k); } catch {} return false; } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch {} }
  }; })();

  /* جلسة الإدارة تنتهي بإغلاق المتصفح */
  const ss = (() => { let m = false; return { get() { try { return sessionStorage.getItem("nj_in") === "1"; } catch { return m; } }, set(v) { m = v; try { v ? sessionStorage.setItem("nj_in", "1") : sessionStorage.removeItem("nj_in"); } catch {} } }; })();
  const hash = async p => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nj:" + p)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); };

  /* ---------- الوضع التجريبي ---------- */
  function seed() {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const pick = a => a[Math.floor(r() * a.length)], some = (a, p) => a.filter(() => r() < p), n = (a, b) => a + Math.floor(r() * (b - a + 1));
    const W = [18, 14, 13, 15, 12, 11, 10, 5, 4, 2], muni = () => { let t = r() * W.reduce((a, b) => a + b), i = 0; while ((t -= W[i]) > 0) i++; return NJ.MUNICIPALITIES[i]; };
    const first = ["محمد", "علي", "خالد", "عبدالسلام", "مصطفى", "طارق", "سالم", "نوري", "حسين", "يوسف", "فتحي", "عمر"], last = ["التجريبي", "المثال", "النموذجي", "الافتراضي"];
    const names = ["الإتقان", "الزان", "الأصالة", "المدينة", "النخبة", "البلوط", "الأرز", "الواحة", "الساحل", "الأمانة", "السنديان", "الحرفي", "التعشيق", "المتوسط", "الريان", "الميزان"];
    const now = Date.now(), iso = d => new Date(d).toISOString(); let mem = 0; const rows = [];
    for (let i = 0; i < 64; i++) {
      const at = now - Math.pow(r(), 1.25) * 300 * 864e5 - 36e5, q = r(), old = now - at > 21 * 864e5;
      const st = old ? (q < .84 ? "approved" : q < .92 ? "needs_info" : q < .97 ? "rejected" : "pending") : (q < .35 ? "approved" : q < .92 ? "pending" : "needs_info");
      const lic = r() < .82, m = {}; NJ.MACHINES.forEach((x, j) => { if (r() < [.9, .6, .7, .6, .75, .45, .22, .25, .7, .65][j]) m[x] = n(1, j === 6 ? 1 : 3); });
      const needs = NJ.NEEDS.filter((_, j) => r() < [.7, .45, .62, .4, .35, .28, .2, .25, .22, .12][j]);
      let acts = NJ.ACTIVITIES.slice(0, 8).filter((_, j) => r() < [.5, .48, .44, .25, .16, .14, .2, .1][j]); if (!acts.length) acts = [pick(NJ.ACTIVITIES.slice(0, 3))];
      rows.push({ id: "demo-" + i, edit_token: uuid(), ref_no: "", status: st, admin_note: st === "needs_info" ? "نرجو إرفاق صورة الرخصة" : "", membership_no: null, created_at: iso(at), updated_at: iso(at), events: [],
        data: { name: `ورشة ${names[i % 16]}${i > 15 ? " " + (Math.floor(i / 16) + 1) : ""}`, owner: `${pick(first)} ${pick(first)} ${pick(last)}`, national_id: "0000000" + String(10000 + i), phone: "09100" + String(10000 + i), whatsapp: "", municipality: muni(), area: "منطقة تجريبية", address: "", activities: acts, founded: String(n(1985, 2025)), space: String(n(6, 60) * 10), tenure: r() < .38 ? "ملك" : "إيجار", power: r() < .6 ? "ثلاثي الأطوار" : "أحادي الطور", generator: r() < .55 ? "نعم" : "لا",
          w_libyan: n(1, 5), w_foreign: n(0, 6), w_trainee: r() < .3 ? n(1, 3) : 0, machines: m, license_no: lic ? "تجريبي-" + (1000 + i) : "", license_expiry: lic ? iso(now + (r() * 700 - 190) * 864e5).slice(0, 10) : "", commercial_reg: "", safety: some(NJ.SAFETY, .5), needs, notes: "" } });
    }
    rows.sort((a, b) => a.created_at < b.created_at ? -1 : 1).forEach((x, i) => { x.ref_no = "T-" + String(i + 1).padStart(5, "0"); if (x.status === "approved") x.membership_no = "NT-" + String(++mem).padStart(4, "0"); });
    return rows;
  }
  const KEY = "nj_demo_v1", clone = o => JSON.parse(JSON.stringify(o));
  const load = () => { let v; try { v = JSON.parse(ls.get(KEY)); } catch {} if (!v) { v = seed(); ls.set(KEY, JSON.stringify(v)); } return v; };
  const save = v => ls.set(KEY, JSON.stringify(v));
  const setSt = (v, x, st, note, by) => {
    x.events = x.events || []; x.events.unshift({ at: new Date().toISOString(), from_status: x.status, to_status: st, note, by_name: by }); x.status = st; x.admin_note = note || ""; x.updated_at = new Date().toISOString();
    if (st === "approved" && !x.membership_no) x.membership_no = "NT-" + String(Math.max(0, ...v.map(y => Number((y.membership_no || "").slice(3)) || 0)) + 1).padStart(4, "0");
  };
  const demo = {
    async register(data, token, photos) {
      data = { ...data, ...photos }; const v = load(); let x = v.find(y => y.edit_token === token);
      if (!x) {
        const t = new Date().toISOString(); x = { id: uuid(), edit_token: token, ref_no: "T-" + String(v.length + 1).padStart(5, "0"), status: "pending", admin_note: "", membership_no: null, created_at: t, updated_at: t, events: [], data: clone(data) }; v.push(x); save(v);
      } return clone(x);
    },
    async mine(token) { const x = load().find(y => y.edit_token === token); if (!x) throw fail("NOT_FOUND"); return clone(x); },
    async updateMine(token, data, photos) { data = { ...data, ...photos }; const v = load(), x = v.find(y => y.edit_token === token); if (!x) throw fail("NOT_FOUND"); x.data = clone(data); setSt(v, x, "pending", "", "صاحب الورشة"); save(v); return clone(x); },
    async photoUrl(_id, _kind, v) { return v; },
    async session() { return ss.get() ? { name: "مستخدم تجريبي", role: "admin" } : null; },
    hasPin: () => !!ls.get("nj_demo_pin"),
    async setPin(pin) { ls.set("nj_demo_pin", await hash(pin)); },
    async login(_e, pin) { if (await hash(pin) !== ls.get("nj_demo_pin")) throw fail("LOGIN"); ss.set(true); return this.session(); },
    async changePin(old, pin) { if (await hash(old) !== ls.get("nj_demo_pin")) throw fail("LOGIN"); await this.setPin(pin); },
    async logout() { ss.set(false); },
    async exportAll(photos, tick) {
      const v = load(); tick(v.length, v.length);
      return { project: "__demo__", workshops: v.map(x => { const w = clone(x), ph = {}; NJ.PHOTOS.forEach(p => { if (w.data[p.k]) { if (photos) ph[p.k] = w.data[p.k]; w.data[p.k] = true; } }); return { ...w, owner_uid: x.edit_token, photos: ph }; }) };
    },
    async restoreOne(w) {
      const v = load(); if (v.some(x => x.id === w.id)) return "exists";
      const d = clone(w.data); NJ.PHOTOS.forEach(p => { if (w.photos[p.k]) d[p.k] = w.photos[p.k]; else delete d[p.k]; });
      v.push({ id: w.id, edit_token: w.owner_uid, ref_no: w.ref_no, status: w.status, admin_note: w.admin_note, membership_no: w.membership_no, created_at: w.created_at, updated_at: new Date().toISOString(), events: w.events || [], data: d }); save(v); return "restored";
    },
    async fixCounter() {},
    forget() { ls.del("nj_demo_pin"); ls.del(KEY); ss.set(false); },
    async list() { return clone(load()).sort((a, b) => a.created_at < b.created_at ? 1 : -1); },
    async setStatus(i, st, note) { const v = load(); setSt(v, v.find(x => x.id === i), st, note, "مستخدم تجريبي"); save(v); },
    async saveData(i, data) { const v = load(), x = v.find(y => y.id === i); x.data = clone(data); x.updated_at = new Date().toISOString(); save(v); },
    async remove(i) { save(load().filter(x => x.id !== i)); },
    async events(i) { return (load().find(x => x.id === i) || {}).events || []; },
    reset() { ls.del(KEY); }
  };

  /* ---------- الوضع الفعلي (Firebase) ----------
     workshops/{id}               بيانات الورشة وحالتها، والمعرّف رقم عشوائي يحفظه هاتف صاحبها
     workshops/{id}/photos/{نوع}  صورة مصغّرة
     workshops/{id}/events/{..}   سجل القرارات
     staff/{uid}                  موظفو النقابة
     counters/membership          آخر رقم عضوية
     الصلاحيات كلها في firebase/firestore.rules */
  let fb = null; const F = window.NJFire, KINDS = NJ.PHOTOS.map(p => p.k);
  const init = () => {
    if (fb) return fb;
    const app = F.initializeApp(C.FIREBASE, isAdminPage ? "admin" : "app");
    /* جلسة الإدارة تنتهي بإغلاق المتصفح، وهوية هاتف الورشة تبقى محفوظة */
    const auth = F.initializeAuth(app, { persistence: isAdminPage ? F.browserSessionPersistence : [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
    return fb = { auth, db: F.getFirestore(app) };
  };
  const tryIt = async f => { try { return await f(init()); } catch (e) { throw e.code && MSG[e.code] ? e : fail(e); } };
  const W = (db, id) => F.doc(db, "workshops", id), now = () => F.serverTimestamp(), plain = o => JSON.parse(JSON.stringify(o));
  const iso = t => t && t.toDate ? t.toDate().toISOString() : null;
  const shape = s => { const d = s.data(); return { id: s.id, ref_no: "T-" + s.id.slice(0, 6).toUpperCase(), status: d.status, admin_note: d.admin_note, membership_no: d.membership_no, data: d.data, created_at: iso(d.created_at), updated_at: iso(d.updated_at) }; };
  const phoneUser = async auth => { await auth.authStateReady(); return auth.currentUser || (await F.signInAnonymously(auth)).user; };
  const withPhotos = (data, photos) => { const d = plain(data); KINDS.forEach(k => { if (photos && photos[k]) d[k] = true; }); return d; };
  const putPhotos = (b, db, id, photos) => KINDS.forEach(k => { if (photos && photos[k]) b.set(F.doc(db, "workshops", id, "photos", k), { src: photos[k] }); });
  let cache = new Map(), last = null, who = null;
  const real = {
    register: (data, token, photos) => tryIt(async ({ auth, db }) => {
      const u = await phoneUser(auth), ref = W(db, token), old = await F.getDoc(ref);
      if (old.exists()) return shape(old);   /* إعادة إرسال بعد انقطاع الشبكة لا تكرر التسجيل */
      const b = F.writeBatch(db);
      b.set(ref, { owner_uid: u.uid, status: "pending", admin_note: "", membership_no: null, created_at: now(), updated_at: now(), data: withPhotos(data, photos) });
      putPhotos(b, db, token, photos); await b.commit(); return shape(await F.getDoc(ref));
    }),
    mine: token => tryIt(async ({ auth, db }) => { await phoneUser(auth); const s = await F.getDoc(W(db, token)); if (!s.exists()) throw fail("NOT_FOUND"); return shape(s); }),
    updateMine: (token, data, photos) => tryIt(async ({ auth, db }) => {
      await phoneUser(auth); const ref = W(db, token), s = await F.getDoc(ref); if (!s.exists()) throw fail("NOT_FOUND");
      const d = withPhotos(data, photos), b = F.writeBatch(db);
      b.update(ref, { data: d, status: "pending", admin_note: "", updated_at: now() }); putPhotos(b, db, token, photos);
      KINDS.forEach(k => { if (s.data().data[k] && !d[k]) b.delete(F.doc(db, "workshops", token, "photos", k)); });
      b.set(F.doc(F.collection(db, "workshops", token, "events")), { at: now(), from_status: s.data().status, to_status: "pending", note: "", by_name: "صاحب الورشة" });
      await b.commit(); return shape(await F.getDoc(ref));
    }),
    photoUrl: (id, kind) => tryIt(async ({ db }) => { const s = await F.getDoc(F.doc(db, "workshops", id, "photos", kind)); if (!s.exists()) throw fail("NOT_FOUND"); return s.data().src; }),
    hasPin: () => true,
    session: () => tryIt(async ({ auth, db }) => {
      await auth.authStateReady(); const u = auth.currentUser; if (!u) return null;
      const s = await F.getDoc(F.doc(db, "staff", u.uid)); if (!s.exists()) { await F.signOut(auth); throw fail("NOT_STAFF"); }
      return who = { name: s.data().name, role: s.data().role };
    }),
    async login(email, pin) { cache = new Map(); last = null; await tryIt(({ auth }) => F.signInWithEmailAndPassword(auth, email || C.ADMIN_EMAIL, pin)); return this.session(); },
    changePin: (old, pin) => tryIt(async ({ auth }) => { const u = auth.currentUser; if (!u) throw fail("LOGIN"); await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, old)); await F.updatePassword(u, pin); }),
    logout: () => tryIt(({ auth }) => { cache = new Map(); last = null; return F.signOut(auth); }),
    /* القراءة الأولى تجلب كل الورش، وما بعدها يجلب ما تغيّر فقط حفاظًا على الحصة المجانية */
    list: () => tryIt(async ({ db }) => {
      const c = F.collection(db, "workshops"), r = await F.getDocs(last ? F.query(c, F.where("updated_at", ">=", last)) : c);
      r.forEach(s => { cache.set(s.id, shape(s)); const t = s.data().updated_at; if (!last || t.toMillis() > last.toMillis()) last = t; });
      return plain([...cache.values()]).sort((a, b) => a.created_at < b.created_at ? 1 : -1);
    }),
    setStatus: (id, status, note) => tryIt(({ auth, db }) => F.runTransaction(db, async t => {
      const ref = W(db, id), cr = F.doc(db, "counters", "membership"), s = await t.get(ref); if (!s.exists()) throw fail("NOT_FOUND");
      const up = { status, admin_note: note || "", updated_at: now() };
      if (status === "approved" && !s.data().membership_no) { const c = await t.get(cr), n = (c.exists() ? c.data().n : 0) + 1; up.membership_no = "NT-" + String(n).padStart(4, "0"); t.set(cr, { n }); }
      t.update(ref, up);
      t.set(F.doc(F.collection(db, "workshops", id, "events")), { at: now(), from_status: s.data().status, to_status: status, note: note || "", by_name: who.name, by_uid: auth.currentUser.uid });
    })),
    saveData: (id, data) => tryIt(({ db }) => F.updateDoc(W(db, id), { data: plain(data), updated_at: now() })),
    remove: id => tryIt(async ({ db }) => {
      const ev = await F.getDocs(F.collection(db, "workshops", id, "events")), b = F.writeBatch(db);
      ev.forEach(s => b.delete(s.ref)); KINDS.forEach(k => b.delete(F.doc(db, "workshops", id, "photos", k))); b.delete(W(db, id)); await b.commit(); cache.delete(id);
    }),
    /* نسخة كاملة: أي خطأ يوقف العملية حتى لا تُحفظ نسخة ناقصة دون علم المستخدم */
    exportAll: (photos, tick) => tryIt(async ({ db }) => {
      const docs = []; (await F.getDocs(F.collection(db, "workshops"))).forEach(s => docs.push(s));
      const out = new Array(docs.length); let next = 0, done = 0;
      const work = async () => {
        while (next < docs.length) {
          const i = next++, s = docs[i], w = { ...shape(s), owner_uid: s.data().owner_uid, photos: {}, events: [] };
          (await F.getDocs(F.collection(db, "workshops", s.id, "events"))).forEach(e => w.events.push({ ...e.data(), at: iso(e.data().at) }));
          if (photos) for (const k of KINDS) if (w.data[k]) { const p = await F.getDoc(F.doc(db, "workshops", s.id, "photos", k)); if (p.exists()) w.photos[k] = p.data().src; }
          out[i] = w; tick(++done, docs.length);
        }
      };
      await Promise.all(Array.from({ length: 6 }, work)); return { project: C.FIREBASE.projectId, workshops: out };
    }),
    restoreOne: w => tryIt(async ({ auth, db }) => {
      const ref = W(db, w.id); if ((await F.getDoc(ref)).exists()) return "exists";
      const d = plain(w.data), ap = (w.events || []).filter(e => e.to_status === "approved").map(e => e.orig_at || e.at).sort().pop(); KINDS.forEach(k => { if (w.photos[k]) d[k] = true; else delete d[k]; });
      const b = F.writeBatch(db);
      b.set(ref, { owner_uid: w.owner_uid, status: w.status, admin_note: w.admin_note || "", membership_no: w.membership_no || null, created_at: F.Timestamp.fromDate(new Date(w.created_at)), updated_at: now(), data: d });
      putPhotos(b, db, w.id, w.photos);
      b.set(F.doc(F.collection(db, "workshops", w.id, "events")), { at: now(), from_status: null, to_status: w.status, note: "استعادة من الأرشيف", by_name: who.name, by_uid: auth.currentUser.uid, orig_at: ap || null });
      await b.commit(); return "restored";
    }),
    /* حتى لا يُعطى رقم عضوية مستعاد لورشة أخرى */
    fixCounter: max => tryIt(({ db }) => F.runTransaction(db, async t => { const r = F.doc(db, "counters", "membership"), c = await t.get(r); if (!c.exists() || c.data().n < max) t.set(r, { n: max }); })),
    events: id => tryIt(async ({ db }) => { const r = []; (await F.getDocs(F.collection(db, "workshops", id, "events"))).forEach(s => r.push({ ...s.data(), at: iso(s.data().at) })); return r.sort((a, b) => a.at < b.at ? 1 : -1); })
  };
  window.NJApi = Object.assign(live ? real : demo, { live, uuid, pinOnly: !live || !!C.ADMIN_EMAIL, store: ls });
})();
