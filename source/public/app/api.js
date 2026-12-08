/* Fauzan Academy — data access. Two interchangeable backends with the same methods:
   SupaAPI (real: Supabase database, logins, storage) and DemoAPI (sample data in this browser). */
const CFG = window.FA_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
const hhmm = t => (t || "").slice(0, 5);
const localDate = ts => new Date(ts).toLocaleDateString("en-CA", { timeZone: "Indian/Maldives" });
const localDT = ts => localDate(ts) + " " + new Date(ts).toLocaleTimeString("en-GB", { timeZone: "Indian/Maldives", hour: "2-digit", minute: "2-digit" });
function loginEmail(id) {
  id = String(id || "").trim();
  if (id.includes("@")) return id.toLowerCase();
  if (/^stu-?\d+$/i.test(id)) return id.toLowerCase().replace(/^stu-?/, "stu-") + "@students." + (CFG.loginDomain || "fauzan-academy.app");
  const digits = id.replace(/\D/g, "");
  return "p" + digits + "@parents." + (CFG.loginDomain || "fauzan-academy.app");
}

/* =================== Supabase backend =================== */
function makeSupaAPI() {
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  let me = null; // { profile, role, entityId }
  // never show raw database errors (they can reveal internal names); our own checks give friendly messages
  const friendly = m => /violates|permission denied|row-level security|syntax|relation|column|function .* does not exist|JWT/i.test(m || "") ? "That action isn't allowed or the details are invalid." : m;
  const ok = ({ data, error }) => { if (error) throw new Error(friendly(error.message || String(error))); return data; };
  async function all(build) { const out = []; for (let from = 0; ; from += 1000) { const d = ok(await build().range(from, from + 999)); out.push(...d); if (d.length < 1000) return out; } }
  async function upload(bucket, path, file) { ok(await sb.storage.from(bucket).upload(path, file, { upsert: true, contentType: file.type || undefined })); return path; }
  const safe = n => String(n || "file").replace(/[^\w.\-]+/g, "_").slice(-80);

  const api = {
    live: true, sb,
    async session() {
      const { data } = await sb.auth.getSession(); if (!data.session) return null;
      return api.whoami();
    },
    async whoami() {
      const { data: { user } } = await sb.auth.getUser(); if (!user) return null;
      const profile = ok(await sb.from("profiles").select("*").eq("id", user.id).maybeSingle());
      if (!profile) throw new Error("Your login is not linked to the academy yet. Please contact the office.");
      let entityId = "admin";
      if (profile.role !== "admin") {
        const table = { coach: "coaches", parent: "parents", student: "students" }[profile.role];
        const row = ok(await sb.from(table).select("id").eq("profile_id", user.id).maybeSingle());
        if (!row) throw new Error("Your account is not linked to a " + profile.role + " record. Please contact the office.");
        entityId = row.id;
      }
      me = { profile, role: profile.role, entityId };
      return { role: profile.role, id: entityId, name: profile.full_name, lang: profile.lang };
    },
    async signIn(identifier, password, role, captchaToken) { ok(await sb.auth.signInWithPassword({ email: loginEmail(identifier), password, options: captchaToken ? { captchaToken } : undefined })); return api.whoami(); },
    async signOut() { await sb.auth.signOut(); me = null; },
    async resetPassword(identifier, captchaToken) { const { error } = await sb.auth.resetPasswordForEmail(loginEmail(identifier), { redirectTo: location.origin + (CFG.appPath || "/app/"), captchaToken }); if (error && /captcha/i.test(error.message)) throw new Error("Please complete the security check"); /* other errors are hidden so nobody can test which emails exist */ },
    async updatePassword(pw) { ok(await sb.auth.updateUser({ password: pw })); },
    onAuth(cb) { sb.auth.onAuthStateChange((ev) => cb(ev)); },
    async setLang(lang) { if (me) await sb.from("profiles").update({ lang }).eq("id", me.profile.id); },

    async load() {
      const role = me.role, T = todayStr(), to = addDays(T, 70);
      // admins see every family, so their app keeps the current month + 4 before it (what the screens show); 12-month report totals come pre-added from the database
      const from = role === "admin" ? prevMonth(T.slice(0, 7), 4) + "-01" : addDays(T, -400);
      const q = (t, cols = "*") => sb.from(t).select(cols);
      const [programs, classes, coaches, settingsRow, students, parents] = await Promise.all([
        all(() => q("programs").order("name")), all(() => q("classes").order("name")), all(() => q("coaches").order("name")),
        sb.from("settings").select("id,late_charge,reg_fee,academy,website").eq("id", 1).maybeSingle().then(ok), all(() => q("students").order("name")), all(() => q("parents").order("name"))]);
      const classIds = role === "admin" ? null : role === "coach" ? classes.filter(c => c.coach_id === me.entityId).map(c => c.id) : [...new Set(students.map(s => s.class_id).filter(Boolean))];
      const sesQ = () => { let b = q("sessions").gte("date", from).lte("date", to).order("date").order("id"); if (classIds) b = b.in("class_id", classIds.length ? classIds : ["00000000-0000-0000-0000-000000000000"]); return b; };
      const adminOnly = (fn, empty = []) => role === "admin" ? fn() : Promise.resolve(empty);
      const [sessions, attRows, coachAtt, payments, tx, regs, notes, audit, inv, ann, prefs, site, bal, billedRows, noticeRows, publicSite] = await Promise.all([
        all(sesQ),
        all(() => q("attendance", "session_id,student_id,status,marked_by,reason,note,decision,sessions!inner(date)").gte("sessions.date", from).order("session_id").order("student_id")),
        role === "admin" || role === "coach" ? all(() => q("coach_attendance", "*, sessions!inner(date)").gte("sessions.date", from).order("id")) : [],
        role === "admin" || role === "parent" ? all(() => { let b = q("payments").order("created_at", { ascending: false }).order("id"); return role === "admin" ? b.gte("created_at", addDays(T, -400)) : b; }) : [],
        adminOnly(() => all(() => q("transactions").gte("date", addDays(T, -400)).order("date", { ascending: false }))),
        adminOnly(() => all(() => q("registrations").or(`status.eq.Pending,created_at.gte.${addDays(T, -180)}`).order("created_at", { ascending: false }))),
        sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(150).then(ok),
        adminOnly(() => sb.from("audit_log").select("*").order("at", { ascending: false }).limit(400).then(ok)),
        adminOnly(() => all(() => q("invoices_sent").order("month"))),
        adminOnly(() => sb.from("announcements").select("*").order("created_at", { ascending: false }).limit(100).then(ok)),
        sb.from("notification_prefs").select("*").maybeSingle().then(ok),
        adminOnly(() => all(() => q("site_items").order("kind").order("sort"))),
        role === "admin" || role === "parent" ? all(() => q("v_family_balance").order("parent_id")) : [],
        adminOnly(() => sb.from("v_month_billed").select("month,billed").gte("month", prevMonth(T.slice(0, 7), 12)).then(ok)),
        all(() => q("absence_notices", "session_id,student_id,reason,note,created_at,sessions!inner(date)").gte("sessions.date", addDays(T, -7)).order("session_id").order("student_id")),
        adminOnly(() => sb.rpc("get_public_site").then(ok), null)]);
      const [sms, smsLog, fb] = role === "admin" ? await Promise.all([api.rpc("get_sms_settings", {}), sb.from("sms_queue").select("id,phone,event,body,status,attempts,error,created_at,sent_at,parent_id").order("created_at", { ascending: false }).limit(500).then(ok), api.rpc("get_fb_settings", {})]) : [{}, [], {}];
      const key = role === "admin" ? "admin" : role + ":" + me.entityId;
      const DB = {
        live: true,
        programs: programs.map(p => ({ id: p.id, name: p.name, icon: p.icon, active: p.active, website_visible: p.website_visible, website_description: p.website_description || "", website_age_range: p.website_age_range || "", website_features: p.website_features || [] })),
        coaches: coaches.map(c => ({ id: c.id, name: c.name, phone: c.phone || "", email: c.email || "", joined: c.joined, status: c.status, quals: c.quals || [], profile: c.profile_id, photoPath: c.photo_path })),
        classes: classes.map(c => ({ id: c.id, prog: c.program_id, name: c.name, coach: c.coach_id, days: c.days || [], start: hhmm(c.start_time), end: hhmm(c.end_time), loc: c.location, fee: +c.fee, billing: c.billing || "session", active: c.active })),
        parents: parents.map(p => ({ id: p.id, name: p.name, phone: p.phone || "", email: p.email || "", status: p.status, profile: p.profile_id })),
        students: students.map(s => ({ id: s.id, code: s.code, name: s.name, cls: s.class_id, parent: s.parent_id, gender: s.gender, dob: s.dob, discount: +s.discount, joined: s.joined, status: s.status, profile: s.profile_id, photoPath: s.photo_path, consent: s.photo_consent })),
        sessions: sessions.map(s => ({ id: s.id, cls: s.class_id, date: s.date, start: hhmm(s.start_time), end: hhmm(s.end_time), loc: s.location, rate: +s.rate, coach: s.coach_id, status: s.status, submitted: s.submitted, note: s.note })),
        att: Object.fromEntries(attRows.map(a => [a.session_id + "|" + a.student_id, { ses: a.session_id, stu: a.student_id, s: a.status, r: a.reason || undefined, n: a.note || undefined, dec: a.decision || undefined }])),
        notices: Object.fromEntries((noticeRows || []).map(n => [n.session_id + "|" + n.student_id, { ses: n.session_id, stu: n.student_id, r: n.reason, n: n.note || "", at: localDate(n.created_at) }])),
        coachAtt: coachAtt.map(c => ({ id: c.id, ses: c.session_id, coach: c.coach_id, status: c.status, hours: +c.hours, approved: c.approved })),
        payments: payments.map(p => ({ id: p.id, parent: p.parent_id, amount: +p.amount, month: p.month, date: localDate(p.created_at), method: p.method, ref: p.reference || "", proof: p.proof_path || "", proofPath: p.proof_path, status: p.status, receipt: p.receipt_no })),
        tx: tx.map(t => ({ id: t.id, type: t.type, date: t.date, amount: +t.amount, cat: t.category, desc: t.description || "", method: t.method || "", ref: t.reference || "", file: t.receipt_path || "" })),
        regs: regs.map(r => ({ id: r.id, student: r.student_name, dob: r.dob, gender: r.gender, program: r.program, parent: r.parent_name, phone: r.phone, email: r.email, notes: r.notes, consent: r.photo_consent, date: localDate(r.created_at), status: r.status })),
        notes: notes.map(n => ({ id: n.id, to: key, txt: n.text, kind: n.kind, t: localDate(n.created_at), read: n.read })),
        audit: audit.map(a => ({ t: localDT(a.at), who: a.actor_name || "System", what: a.action })),
        invoicesSent: Object.fromEntries(inv.map(i => [i.month, true])),
        announcements: ann.map(a => ({ t: localDate(a.created_at), aud: a.audience, audl: a.audience_label, msg: a.message, n: a.recipients })),
        settings: { lateCharge: settingsRow?.late_charge ?? true, regFee: +(settingsRow?.reg_fee || 0), academy: settingsRow?.academy || {}, website: publicSite?.website || settingsRow?.website || {}, sms: sms || {}, fb: fb || {} },
        prefs: { [key]: { push: prefs?.push ?? true, email: prefs?.email ?? false, sms: prefs?.sms ?? true } },
        billed: Object.fromEntries((billedRows || []).map(r => [r.month, +r.billed])),
        smsLog: (smsLog || []).map(m => ({ id: m.id, t: localDT(m.created_at), phone: m.phone, event: m.event, body: m.body, status: m.status, tries: m.attempts, error: m.error || "", parent: m.parent_id })),
        site: site.map(i => ({ id: i.id, kind: i.kind, title: i.title, body: i.body || "", date: i.date, category: i.category || "", image: i.image_path, sort: i.sort, published: i.published, fb: !!i.fb_id, coach_id: i.coach_id })),
        balances: Object.fromEntries(bal.map(b => [b.parent_id, +b.outstanding])),
        photos: {}
      };
      const withPhoto = [...DB.students, ...DB.coaches].filter(s => s.photoPath);
      if (withPhoto.length) { const { data } = await sb.storage.from("photos").createSignedUrls(withPhoto.map(s => s.photoPath), 3600); (data || []).forEach((d, i) => { if (d.signedUrl) DB.photos[withPhoto[i].id] = d.signedUrl; }); }
      return DB;
    },
    rpc: async (fn, args) => ok(await sb.rpc(fn, args)),
    async readNotes(id) { await api.rpc("mark_notifications_read", { p_id: id || null }); },
    async setPref(k, v) { ok(await sb.from("notification_prefs").upsert({ profile_id: me.profile.id, [k]: v })); },
    async submitAttendance(ses, marks) { await api.rpc("submit_attendance", { p_session: ses, p_marks: marks }); },
    async importPeople(rows, preview) { return api.rpc("import_people", { p_rows: rows, p_preview: !!preview }); },
    async removePreview(kind, id) { return api.rpc("remove_person", { p_kind: kind, p_id: id, p_preview: true }); },
    async removePerson(kind, id) { return api.rpc("remove_person", { p_kind: kind, p_id: id, p_preview: false }); },
    async restorePerson(kind, id) { await api.rpc("restore_person", { p_kind: kind, p_id: id }); },
    async reportAbsence(ses, stu, reason, note) { await api.rpc("report_absence", { p_session: ses, p_student: stu, p_reason: reason, p_note: note || null }); },
    async cancelAbsence(ses, stu) { await api.rpc("cancel_absence_notice", { p_session: ses, p_student: stu }); },
    async reviewAbsence(ses, stu, charge) { await api.rpc("review_absence", { p_session: ses, p_student: stu, p_charge: !!charge }); },
    async requestCorrection(ses) { await api.rpc("request_correction", { p_session: ses }); },
    async uploadPayment(v) { const path = `${me.entityId}/${Date.now()}-${safe(v.file?.name)}`; if (v.file) await upload("slips", path, v.file); ok(await sb.from("payments").insert({ parent_id: me.entityId, month: v.month, amount: v.amount, method: v.method, reference: v.ref, proof_path: v.file ? path : null })); },
    async approveReg(id, cls) { return api.rpc("approve_registration", { p_reg: id, p_class: cls }); },
    async rejectReg(id) { await api.rpc("reject_registration", { p_reg: id }); },
    async saveStudent(s, photo) {
      const row = { name: s.name, dob: s.dob || null, gender: s.gender, class_id: s.cls, parent_id: s.parent || null, status: s.status, discount: +s.discount || 0, photo_consent: !!s.consent };
      const id = s.id ? (ok(await sb.from("students").update(row).eq("id", s.id).select("id").single())).id : (ok(await sb.from("students").insert(row).select("id").single())).id;
      if (photo) { const path = `${id}/photo-${Date.now()}.jpg`; await upload("photos", path, photo); ok(await sb.from("students").update({ photo_path: path }).eq("id", id)); }
      return id;
    },
    async saveParent(p, kids) {
      const row = { name: p.name, phone: p.phone, email: p.email || null, status: p.status };
      const id = p.id ? (ok(await sb.from("parents").update(row).eq("id", p.id).select("id").single())).id : (ok(await sb.from("parents").insert(row).select("id").single())).id;
      if (p.id && kids) { if (kids.length) ok(await sb.from("students").update({ parent_id: id }).in("id", kids)); }
      return id;
    },
    async saveCoach(c, photo) {
      const row = { name: c.name, phone: c.phone, email: c.email || null, status: c.status, quals: c.quals };
      const id = c.id ? ok(await sb.from("coaches").update(row).eq("id", c.id).select("id").single()).id : ok(await sb.from("coaches").insert(row).select("id").single()).id;
      if (photo) { const path = `coaches/${id}/photo-${Date.now()}.jpg`; await upload("photos", path, photo); ok(await sb.from("coaches").update({ photo_path: path }).eq("id", id)); }
      return id;
    },
    async setMyPhoto(photo) { const path = `coaches/${me.entityId}/photo-${Date.now()}.jpg`; await upload("photos", path, photo); await api.rpc("set_my_photo", { p_path: path }); },
    async addProgram(name) { ok(await sb.from("programs").insert({ name })); },
    async saveWebsiteProgram(p) {
      const row = { name: p.name, icon: p.icon, website_description: p.website_description, website_age_range: p.website_age_range, website_features: p.website_features, website_visible: !!p.website_visible };
      if (p.id) ok(await sb.from("programs").update(row).eq("id", p.id));
      else ok(await sb.from("programs").insert({ ...row, active: true }));
    },
    async showWebsiteProgram(id, on) { ok(await sb.from("programs").update({ website_visible: !!on }).eq("id", id)); },
    async setProgramActive(id, active) { const row = ok(await sb.from("programs").update({ active: !!active }).eq("id", id).select("name").single()); return { name: row.name, active: !!active }; },
    async setClassActive(id, active) { const row = ok(await sb.from("classes").update({ active: !!active }).eq("id", id).select("name").single()); return { name: row.name, active: !!active }; },
    async saveClass(k) { const row = { name: k.name, program_id: k.prog, coach_id: k.coach || null, location: k.loc, start_time: k.start, end_time: k.end, fee: +k.fee, days: k.days, billing: k.billing === "session" ? "session" : "monthly" }; if (k.id) ok(await sb.from("classes").update(row).eq("id", k.id)); else ok(await sb.from("classes").insert(row)); },
    async createSessions(v) { return api.rpc("create_sessions", { p_class: v.cls, p_date: v.date, p_start: v.start, p_end: v.end, p_location: v.loc || null, p_repeat: +v.rep || 0 }); },
    async cancelSession(id, reason) { await api.rpc("cancel_session", { p_session: id, p_reason: reason }); },
    async setCoachAtt(ses, status) { await api.rpc("set_coach_attendance", { p_session: ses, p_status: status }); },
    async sendInvoices(m) { return api.rpc("send_invoices", { p_month: m }); },
    async verifyPayment(id, okay) { return api.rpc("verify_payment", { p_payment: id, p_ok: okay }); },
    async recordPayment(v) { return api.rpc("record_payment", { p_parent: v.parent, p_month: v.month, p_amount: +v.amount, p_method: v.method, p_ref: v.ref || "" }); },
    async addTx(v) { let path = null; if (v.file && v.file.size) { path = `${new Date().getFullYear()}/${Date.now()}-${safe(v.file.name)}`; await upload("receipts", path, v.file); } ok(await sb.from("transactions").insert({ type: v.type, date: v.date, amount: +v.amount, category: v.cat, description: v.desc, method: v.method, reference: v.ref, receipt_path: path })); },
    async saveWebsite(w) { return api.rpc("save_website", { p: w }); },
    async slipUrl(p) { if (!p.proofPath) throw new Error("No slip was uploaded with this payment"); return { url: await this.fileUrl("slips", p.proofPath), pdf: /\.pdf$/i.test(p.proofPath) }; },
    async setPhoto(kind, id, photo) {
      if (kind === "student") { const path = `${id}/photo-${Date.now()}.jpg`; await upload("photos", path, photo); await api.rpc("set_student_photo", { p_student: id, p_path: path }); return; }
      if (me.role !== "admin") return this.setMyPhoto(photo);
      const path = `coaches/${id}/photo-${Date.now()}.jpg`; await upload("photos", path, photo); ok(await sb.from("coaches").update({ photo_path: path }).eq("id", id));
    },
    async saveSettings(s) { ok(await sb.from("settings").update({ academy: s.academy, late_charge: s.lateCharge, reg_fee: s.regFee }).eq("id", 1)); },
    async announce(aud, label, msg, sms) { return api.rpc("send_announcement", { p_audience: aud, p_label: label, p_message: msg, p_sms: !!sms }); },
    async saveSmsSettings(v) { return api.rpc("save_sms_settings", { p: v }); },
    async testSms(phone) { return api.rpc("test_sms", { p_phone: phone }); },
    async retrySms(id) { await api.rpc("retry_sms", { p_id: id }); },
    async sendFeeReminders() { return api.rpc("send_fee_reminders", { p_kind: "manual" }); },
    async extendSchedules(w) { return api.rpc("extend_schedules", { p_weeks: w || 8 }); },
    async saveSiteItem(it, file) { let image_path = it.image || null; if (file && file.size) { image_path = `${it.kind}/${Date.now()}-${safe(file.name)}`; await upload("site", image_path, file); } const row = { kind: it.kind, title: it.title, body: it.body, date: it.date || null, category: it.category, sort: +it.sort || 0, published: !!it.published, image_path, coach_id: it.kind === "coach" ? it.coach_id || null : null }; if (it.id) ok(await sb.from("site_items").update(row).eq("id", it.id)); else ok(await sb.from("site_items").insert(row)); },
    async deleteSiteItem(id) { ok(await sb.from("site_items").delete().eq("id", id)); },
    async showSiteItem(id, on) { ok(await sb.from("site_items").update({ published: !!on }).eq("id", id)); },
    async saveFb(v) { return api.rpc("save_fb_settings", { p: v }); },
    async fbCall(action) { const { data, error } = await sb.functions.invoke("fb-sync", { body: { action } }); if (error || data?.error) throw new Error(data?.error || (await error?.context?.json?.().catch(() => null))?.error || error.message); return data; },
    async fbAlbums() { return this.fbCall("albums"); },
    async fbSync() { return this.fbCall("sync"); },
    siteImage(path) { return path ? sb.storage.from("site").getPublicUrl(path).data.publicUrl : ""; },
    async fileUrl(bucket, path) { const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 300); if (error) throw error; return data.signedUrl; },
    async createLogin(v) { const { data, error } = await sb.functions.invoke("admin-users", { body: { action: "create_login", ...v, redirectTo: location.origin + (CFG.appPath || "/app/") } }); if (error) throw new Error((await error.context?.json?.().catch(() => null))?.error || error.message); if (data?.error) throw new Error(data.error); return data; },
    async setUserPassword(profileId, password) { const { data, error } = await sb.functions.invoke("admin-users", { body: { action: "set_password", profile_id: profileId, password } }); if (error || data?.error) throw new Error(data?.error || error.message); },
    listen(cb) { if (!me) return; sb.channel("notes-" + me.profile.id).on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: "recipient=eq." + me.profile.id }, p => cb(p.new)).subscribe(); },
    async savePushSubscription(sub) { const j = sub.toJSON(); ok(await sb.from("push_subscriptions").upsert({ profile_id: me.profile.id, endpoint: j.endpoint, keys: j.keys }, { onConflict: "endpoint" })); }
  };
  return api;
}

/* =================== Demo backend (sample data in this browser) =================== */
function makeDemoAPI() {
  let DB = loadDB(); let user = null;
  const DEMO_USERS = { student: "STU-001", parent: "PR1", coach: "C1", admin: "admin" };
  const save = () => saveDB(DB);
  const name = () => !user ? "System" : user.role === "admin" ? "Academy Admin" : (DB[{ student: "students", parent: "parents", coach: "coaches" }[user.role]].find(x => x.id === user.id) || {}).name;
  const audit = what => DB.audit.unshift({ t: todayStr() + " " + nowTime(), who: name(), what });
  const notify = (to, txt, kind) => DB.notes.unshift({ id: uid("N"), to, txt, kind: kind || "info", t: todayStr(), read: false });
  const cls = id => DB.classes.find(k => k.id === id) || {};
  const par = id => DB.parents.find(p => p.id === id) || {};
  const T = todayStr();
  const fail = m => { throw new Error(m); };
  const slips = {};   // slips uploaded in this browser tab (sample app only; nothing is stored)
  // placeholder picture for the sample app's seeded payments, clearly marked as a sample
  const sampleSlip = p => { const e = x => String(x).replace(/[&<>"']/g, ""), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="820" viewBox="0 0 600 820"><rect width="600" height="820" fill="#fff"/><rect width="600" height="110" fill="#e9e6e4"/><text x="40" y="66" font-family="Arial" font-size="28" font-weight="700" fill="#333">TRANSFER CONFIRMATION</text><g font-family="Arial" font-size="20" fill="#555"><text x="40" y="190">Reference</text><text x="40" y="270">Amount</text><text x="40" y="350">Date</text><text x="40" y="430">Remarks</text></g><g font-family="Arial" font-size="24" font-weight="700" fill="#111"><text x="40" y="222">${e(p.ref || "-")}</text><text x="40" y="302">MVR ${(+p.amount).toFixed(2)}</text><text x="40" y="382">${e(p.date)}</text><text x="40" y="462">Training fees ${e(p.month)}</text></g><text x="300" y="640" font-family="Arial" font-size="64" font-weight="700" fill="#a10c2f" fill-opacity=".14" text-anchor="middle" transform="rotate(-24 300 640)">SAMPLE ONLY</text></svg>`; return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); };
  // SMS in the sample app: follows the same rules as the live app, but nothing leaves the browser
  const smsCfg = () => DB.settings.sms || {};
  function sms(phone, event, body, parentId) {
    const c = smsCfg(), d = String(phone || "").replace(/\D/g, "").replace(/^00/, "");
    if (!c.enabled || (event !== "test" && c.events?.[event] === false) || d.length < 7) return;
    if (parentId && DB.prefs?.["parent:" + parentId]?.sms === false) return;
    const month = T.slice(0, 7), used = (DB.smsLog ||= []).filter(m => m.t.startsWith(month) && m.status !== "skipped").length;
    const text = (body + (c.footer ? " " + c.footer : "")).slice(0, 306), over = used >= (c.monthly_limit ?? 1000);
    DB.smsLog.unshift({ id: uid("SMS"), t: T + " " + nowTime(), phone: d.length === 7 ? "+960" + d : "+" + d, event, body: text, status: over ? "skipped" : "sent", tries: over ? 0 : 1, error: over ? "Monthly SMS limit reached" : "", parent: parentId || null });
  }
  const smsParent = (pid, event, body) => { const p = par(pid); if (p.status !== "Archived") sms(p.phone, event, body, pid); };
  const smsClass = (clsId, event, body) => [...new Set(DB.students.filter(s => s.cls === clsId && s.status === "Active").map(s => s.parent))].forEach(pid => smsParent(pid, event, body));
  function applyMarks(s, d, admin) {
    const k = cls(s.cls);
    for (const [sid, st] of Object.entries(d)) {
      const mk = typeof st === "object" ? st : { s: st }; if (!mk.s) continue;
      const key = s.id + "|" + sid, old = DB.att[key], prev = old?.s, nt = DB.notices?.[key];
      const r = mk.s === "A" || mk.s === "E" ? (ABSENCE_REASONS.includes(mk.r) ? mk.r : nt?.r || "No reason given") : undefined;
      DB.att[key] = { ses: s.id, stu: sid, s: mk.s, r, n: r ? (mk.n || nt?.n || "").slice(0, 200) || undefined : undefined, dec: r && old && isAbs(old.s) ? old.dec : undefined };
      if (prev === mk.s) continue; const x = DB.students.find(y => y.id === sid), v = mk.s;
      if (v === "A") smsParent(x.parent, "absent", `Fauzan Academy: ${x.name} was absent from ${k.name} on ${fmtD(s.date)}.`);
      notify("parent:" + x.parent, v === "A" ? `${x.name} was absent from ${k.name} on ${fmtD(s.date)} (${r})` : `${x.name} was marked ${ST[v]} — ${k.name}, ${fmtD(s.date)}`, v === "A" ? "absent" : "att");
      notify("student:" + sid, `You were marked ${ST[v]} — ${k.name}, ${fmtD(s.date)}`, "att");
    }
    s.submitted = true; s.status = "Completed";
  }
  const api = {
    live: false, demoUsers: DEMO_USERS,
    async session() { try { const u = JSON.parse(sessionStorage.getItem("fa-demo-user") || "null"); if (u) user = u; } catch (e) {} return user; },
    async signIn(identifier, pw, role) { user = { role, id: DEMO_USERS[role] }; try { sessionStorage.setItem("fa-demo-user", JSON.stringify(user)); } catch (e) {} return user; },
    async signOut() { user = null; try { sessionStorage.removeItem("fa-demo-user"); } catch (e) {} },
    async resetPassword() {}, async updatePassword() {}, onAuth() {}, async setLang() {},
    async load() { return DB; },
    reset() { try { localStorage.removeItem(DBKEY); } catch (e) {} DB = loadDB(); },
    async readNotes(id) { const k = user.role === "admin" ? "admin" : user.role + ":" + user.id; DB.notes.forEach(n => { if (n.to === k && (!id || n.id === id)) n.read = true; }); save(); },
    async setPref(k, v) { const key = user.role === "admin" ? "admin" : user.role + ":" + user.id; ((DB.prefs ||= {})[key] ||= {})[k] = v; save(); },
    async submitAttendance(ses, marks) {
      const s = DB.sessions.find(x => x.id === ses), admin = user.role === "admin", was = s.submitted;
      if (!admin && s.submitted) fail("Attendance is already submitted. Ask the administrator for a correction.");
      if (!admin && s.date > T) fail("You can only mark attendance on or after the session date");
      applyMarks(s, marks, admin);
      if (!admin && !DB.coachAtt.some(c => c.ses === s.id)) DB.coachAtt.push({ id: uid("CA"), ses: s.id, coach: s.coach, status: "Present", hours: hoursOf(s.start, s.end), approved: false });
      audit((admin && was ? "Corrected attendance — " : "Submitted attendance — ") + cls(s.cls).name + " " + fmtD(s.date)); save();
    },
    async importPeople(rows, preview) {
      if (user.role !== "admin") fail("Not allowed"); if (!Array.isArray(rows) || !rows.length || rows.length > 3000) fail("Send between 1 and 3000 rows");
      const phone = v => { const d = String(v || "").replace(/\D/g, "").replace(/^00/, ""); return d.length < 7 ? null : d.length === 7 ? "+960" + d : "+" + d; };
      const errs = [], skipped = [], fam = {}; let newPar = 0, oldPar = 0, newStu = 0, i = 0;
      for (const r of rows) {
        i = r.row || i + 1; const nm = String(r.student || "").replace(/\s+/g, " ").trim().slice(0, 100), pn = String(r.parent || "").replace(/\s+/g, " ").trim().slice(0, 100), ph = phone(r.phone);
        if (!nm) { errs.push({ row: i, error: "Student name is missing" }); continue; }
        if (!pn && !ph) { errs.push({ row: i, error: "Parent name or phone is missing" }); continue; }
        if (String(r.phone || "").trim() && !ph) { errs.push({ row: i, error: "Parent phone is not a valid number" }); continue; }
        if (r.dob && (!/^\d{4}-\d{2}-\d{2}$/.test(r.dob) || isNaN(new Date(r.dob)))) { errs.push({ row: i, error: "Date of birth is not a date" }); continue; }
        if (r.dob && (r.dob > T || r.dob < "1950-01-01")) { errs.push({ row: i, error: "Date of birth looks wrong" }); continue; }
        const key = ph || "name:" + pn.toLowerCase(); let pid = fam[key];
        if (!pid) { const ex = ph && DB.parents.find(p => p.status !== "Archived" && phone(p.phone) === ph);
          if (ex) { pid = ex.id; oldPar++; } else { newPar++; pid = "PR" + (DB.parents.length + 1 + newPar) + "-" + Math.random().toString(36).slice(2, 6); if (!preview) DB.parents.push({ id: pid, name: pn || "Parent of " + nm, phone: ph || "", email: String(r.email || "").toLowerCase(), status: "Active" }); }
          fam[key] = pid; }
        if (DB.students.some(s => s.parent === pid && s.status !== "Archived" && s.name.toLowerCase() === nm.toLowerCase())) { skipped.push({ row: i, reason: nm + " is already in the app" }); continue; }
        newStu++;
        if (!preview) { const g = ({ M: "M", F: "F", B: "M", G: "F" })[String(r.gender || "").trim().charAt(0).toUpperCase()] || "";
          DB.students.push({ id: "STU-" + String(DB.students.length + 1).padStart(3, "0"), name: nm, dob: r.dob || "", gender: g, cls: DB.classes.some(k => k.id === r.class) ? r.class : "", parent: pid, discount: Math.min(100, Math.max(0, parseFloat(String(r.discount || 0).replace(/[^0-9.]/g, "")) || 0)), joined: /^\d{4}-\d{2}-\d{2}$/.test(r.joined || "") ? r.joined : T, status: "Active" }); }
      }
      if (!preview) { audit(`Imported ${newStu} students and ${newPar} new parents from a spreadsheet`); save(); }
      return { students: newStu, new_parents: newPar, existing_parents: oldPar, skipped, errors: errs };
    },
    async removePreview(kind, id) {
      if (user.role !== "admin") fail("Not allowed");
      const x = kind === "student" ? DB.students.find(s => s.id === id) : kind === "parent" ? DB.parents.find(p => p.id === id) : DB.coaches.find(c => c.id === id); if (!x) fail("Not found");
      const kids = kind === "parent" ? DB.students.filter(s => s.parent === id && s.status !== "Archived") : [];
      const hist = kind === "student" ? attKeysOf(DB, id).length > 0 : kind === "parent" ? DB.payments.some(p => p.parent === id) || DB.students.some(s => s.parent === id && attKeysOf(DB, s.id).length) : DB.coachAtt.some(r => r.coach === id) || DB.sessions.some(z => z.coach === id && (z.submitted || z.date < T));
      return { name: x.name, action: hist ? "archive" : "delete", children: kids.map(k => k.name), classes: kind === "coach" ? DB.classes.filter(k => k.coach === id).map(k => k.name) : [], outstanding: kind === "parent" ? outstanding(DB, id) : 0, has_login: true };
    },
    async removePerson(kind, id) {
      const pv = await this.removePreview(kind, id), arch = pv.action === "archive";
      if (kind === "student") { if (arch) DB.students.find(s => s.id === id).status = "Archived"; else DB.students = DB.students.filter(s => s.id !== id); }
      else if (kind === "parent") { if (arch) { DB.students.filter(s => s.parent === id).forEach(s => s.status = "Archived"); DB.parents.find(p => p.id === id).status = "Archived"; } else { DB.students = DB.students.filter(s => s.parent !== id); DB.parents = DB.parents.filter(p => p.id !== id); } }
      else { DB.classes.filter(k => k.coach === id).forEach(k => k.coach = ""); DB.sessions.filter(z => z.coach === id && !z.submitted && z.date >= T).forEach(z => z.coach = ""); if (arch) DB.coaches.find(c => c.id === id).status = "Archived"; else DB.coaches = DB.coaches.filter(c => c.id !== id); }
      audit(`${arch ? "Archived" : "Deleted"} ${kind} ${pv.name}`); save(); return { name: pv.name, action: arch ? "archived" : "deleted" };
    },
    async restorePerson(kind, id) { const x = (kind === "student" ? DB.students : kind === "parent" ? DB.parents : DB.coaches).find(y => y.id === id); if (!x || x.status !== "Archived") fail("Nothing to restore"); x.status = "Active"; audit(`Restored ${kind} ${x.name}`); save(); },
    async reportAbsence(ses, stu, reason, note) {
      const st = DB.students.find(x => x.id === stu), s = DB.sessions.find(x => x.id === ses);
      if (!st || !(st.parent === user.id || st.id === user.id)) fail("You can only report absences for your own children");
      if (!s || s.cls !== st.cls) fail("This session is not in your child's class"); if (s.status === "Cancelled") fail("This session is already cancelled");
      if (s.submitted || s.date < T) fail("This session has already taken place"); if (!ABSENCE_REASONS.includes(reason)) fail("Please choose a reason from the list");
      (DB.notices ||= {})[ses + "|" + stu] = { ses, stu, r: reason, n: (note || "").slice(0, 200), at: T };
      const k = cls(s.cls); notify("coach:" + (s.coach || k.coach), `${st.name} will miss ${k.name} on ${fmtD(s.date)} — ${reason}`, "absent"); notify("admin", `Absence reported: ${st.name}, ${k.name} on ${fmtD(s.date)} — ${reason}`, "absent"); save(); },
    async cancelAbsence(ses, stu) { const s = DB.sessions.find(x => x.id === ses); if (s && !s.submitted) delete DB.notices?.[ses + "|" + stu]; save(); },
    async reviewAbsence(ses, stu, charge) {
      if (user.role !== "admin") fail("Not allowed"); const a = DB.att[ses + "|" + stu]; if (!a || !isAbs(a.s)) fail("This is not an absence");
      const was = a.dec; a.dec = charge ? "charge" : "waive"; const st = DB.students.find(x => x.id === stu), s = DB.sessions.find(x => x.id === ses), k = cls(s.cls);
      audit(`${charge ? "Charged" : "Did not charge"} absence: ${st.name}, ${k.name} ${fmtD(s.date)} (${a.r || "no reason"})`);
      if (!charge && was !== "waive") notify("parent:" + st.parent, `The absence of ${st.name} from ${k.name} on ${fmtD(s.date)} will not be charged.`, "bill"); save(); },
    async requestCorrection(ses) { const s = DB.sessions.find(x => x.id === ses); notify("admin", `${name()} requested a correction for ${cls(s.cls).name} on ${fmtD(s.date)}`, "att"); save(); },
    async uploadPayment(v) { const p = addPay(DB, user.id, +v.amount, v.month, "Pending"); p.method = v.method; p.ref = v.ref; p.proof = v.file?.name || "slip"; if (v.file) slips[p.id] = { url: URL.createObjectURL(v.file), pdf: v.file.type === "application/pdf" }; notify("admin", `Payment proof uploaded by ${name()} (${MVR(p.amount)})`, "bill"); save(); },
    async approveReg(id, clsId) {
      const r = DB.regs.find(x => x.id === id); let p = DB.parents.find(x => x.phone.replace(/\D/g, "") === r.phone.replace(/\D/g, "") || x.name === r.parent);
      if (!p) { p = { id: "PR" + (DB.parents.length + 1), name: r.parent, phone: r.phone, email: r.email, status: "Active" }; DB.parents.push(p); }
      const sid = "STU-" + String(DB.students.length + 1).padStart(3, "0");
      DB.students.push({ id: sid, name: r.student, cls: clsId, parent: p.id, gender: r.gender, dob: r.dob, discount: 0, joined: T, status: "Active" });
      r.status = "Approved"; smsParent(p.id, "approved", `Fauzan Academy: ${r.student} is accepted into ${cls(clsId).name}. Welcome!`); notify("parent:" + p.id, `${r.student} has been accepted into ${cls(clsId).name}. Welcome to Fauzan Academy!`, "class");
      notify("coach:" + cls(clsId).coach, `New student assigned to ${cls(clsId).name}: ${r.student}`, "class"); audit(`Approved registration — ${r.student} → ${cls(clsId).name}`); save();
      return { student_id: sid, parent_id: p.id, parent_has_account: p.id === "PR1" };
    },
    async rejectReg(id) { const r = DB.regs.find(x => x.id === id); r.status = "Rejected"; audit("Rejected registration — " + r.student); save(); },
    async saveStudent(v, photo) {
      let s = DB.students.find(x => x.id === v.id);
      if (s) { const old = s.cls; Object.assign(s, { name: v.name, dob: v.dob, gender: v.gender, cls: v.cls, parent: v.parent, status: v.status, discount: +v.discount || 0, consent: !!v.consent }); audit(`Updated student ${s.name}${old !== v.cls ? ` (transferred to ${cls(v.cls).name})` : ""}`); if (old !== v.cls) notify("parent:" + s.parent, `${s.name} moved to ${cls(v.cls).name}`, "class"); }
      else { s = { id: "STU-" + String(DB.students.length + 1).padStart(3, "0"), name: v.name, dob: v.dob, gender: v.gender, cls: v.cls, parent: v.parent, status: v.status, discount: +v.discount || 0, consent: !!v.consent, joined: T }; DB.students.push(s); audit("Added student " + v.name); }
      if (photo) { (DB.photos ||= {})[s.id] = URL.createObjectURL(photo); }
      save(); return s.id;
    },
    async saveParent(v, kids) {
      let p = DB.parents.find(x => x.id === v.id);
      if (p) { Object.assign(p, { name: v.name, phone: v.phone, email: v.email, status: v.status }); DB.students.forEach(s => { if (kids?.includes(s.id)) s.parent = p.id; }); audit("Updated parent " + p.name); }
      else { p = { id: "PR" + (DB.parents.length + 1), name: v.name, phone: v.phone, email: v.email, status: v.status }; DB.parents.push(p); audit("Created parent " + v.name); }
      save(); return p.id;
    },
    async saveCoach(v, photo) { let c = DB.coaches.find(x => x.id === v.id); if (c) Object.assign(c, v); else { c = { id: "C" + (DB.coaches.length + 1), joined: T, ...v }; DB.coaches.push(c); } if (photo) (DB.photos ||= {})[c.id] = URL.createObjectURL(photo); audit((v.id ? "Updated" : "Added") + " coach " + v.name); save(); return c.id; },
    async setMyPhoto(photo) { (DB.photos ||= {})[user.id] = URL.createObjectURL(photo); },
    async addProgram(n) { DB.programs.push({ id: "P" + (DB.programs.length + 1), name: n }); audit("Added program " + n); save(); },
    async saveClass(v) {
      if (v.id) { const k = cls(v.id), oldFee = k.fee, moved = k.start !== v.start || k.loc !== v.loc; Object.assign(k, { name: v.name, prog: v.prog, coach: v.coach, loc: v.loc, start: v.start, end: v.end, fee: +v.fee, days: v.days, billing: v.billing === "session" ? "session" : "monthly" });
        DB.sessions.filter(s => s.cls === k.id && s.date >= T && !s.submitted && s.status !== "Cancelled").forEach(s => Object.assign(s, { rate: k.fee, start: k.start, end: k.end, loc: k.loc, coach: k.coach }));
        audit(oldFee !== k.fee ? `Changed ${k.name} fee ${MVR(oldFee)} → ${MVR(k.fee)} (future sessions only)` : "Updated class " + k.name);
        if (moved) { DB.students.filter(s => s.cls === k.id).forEach(s => notify("parent:" + s.parent, `Schedule change for ${k.name}: ${k.start}–${k.end} at ${k.loc}`, "class")); smsClass(k.id, "schedule", `Fauzan Academy: New schedule for ${k.name}: ${k.start}-${k.end} at ${k.loc}.`); }
      } else { const k = { id: "K" + (DB.classes.length + 1), name: v.name, prog: v.prog, coach: v.coach, loc: v.loc, start: v.start, end: v.end, fee: +v.fee, days: v.days, billing: v.billing === "session" ? "session" : "monthly" }; DB.classes.push(k);
        for (let d = T; d <= addDays(T, 56); d = addDays(d, 1)) if (v.days.includes(dow(d))) DB.sessions.push({ id: uid("S"), cls: k.id, date: d, start: k.start, end: k.end, loc: k.loc, rate: k.fee, coach: k.coach, status: "Scheduled", submitted: false });
        audit("Created class " + k.name); }
      save();
    },
    async createSessions(v) { const k = cls(v.cls); if (!k.id || k.active === false) throw new Error("Choose an active class"); let n = 0; for (let i = 0; i <= (+v.rep || 0); i++) { DB.sessions.push({ id: uid("S"), cls: k.id, date: addDays(v.date, i * 7), start: v.start, end: v.end, loc: v.loc || k.loc, rate: k.fee, coach: k.coach, status: "Scheduled", submitted: false, note: "Extra session" }); n++; } audit(`Created ${n} session(s) for ${k.name}`); notify("coach:" + k.coach, `New session for ${k.name} on ${fmtD(v.date)} at ${v.start}`, "class"); save(); return n; },
    async cancelSession(id, reason) { const s = DB.sessions.find(x => x.id === id), k = cls(s.cls); s.status = "Cancelled"; s.note = reason; smsClass(s.cls, "cancel", `Fauzan Academy: ${k.name} on ${fmtD(s.date)} at ${s.start} is cancelled (${reason}).`); DB.students.filter(x => x.cls === s.cls).forEach(x => { notify("parent:" + x.parent, `${k.name} on ${fmtD(s.date)} is cancelled — ${reason}`, "cancel"); notify("student:" + x.id, `${k.name} on ${fmtD(s.date)} is cancelled`, "cancel"); }); notify("coach:" + s.coach, `${k.name} on ${fmtD(s.date)} is cancelled — ${reason}`, "cancel"); audit(`Cancelled ${k.name} ${fmtD(s.date)} (${reason})`); save(); },
    async setCoachAtt(ses, status) { const s = DB.sessions.find(x => x.id === ses); let c = DB.coachAtt.find(x => x.ses === ses); if (!c) { c = { id: uid("CA"), ses, coach: s.coach }; DB.coachAtt.push(c); } Object.assign(c, { status, approved: true, hours: status === "Absent" ? 0 : hoursOf(s.start, s.end) }); notify("coach:" + s.coach, `Your attendance for ${cls(s.cls).name} on ${fmtD(s.date)} was recorded as ${status}`, "att"); audit(`Coach attendance — ${cls(s.cls).name} ${fmtD(s.date)}: ${status}`); save(); },
    async sendInvoices(m) { DB.invoicesSent[m] = true; let n = 0; DB.parents.forEach(p => { const v = familyCharges(DB, p.id, m); if (v) { n++; notify("parent:" + p.id, `New invoice for ${fmtM(m)}: ${MVR(v)}`, "bill"); } }); audit(`Generated ${n} invoices for ${fmtM(m)}`); save(); return n; },
    async verifyPayment(id, okay) { const p = DB.payments.find(x => x.id === id);
      if (okay) { p.status = "Verified"; p.receipt = uid("RCP-"); DB.tx.push({ id: uid("TX"), type: "Income", date: T, amount: p.amount, cat: "Training fees", desc: "Training fees — " + par(p.parent).name, method: p.method, ref: p.ref }); notify("parent:" + p.parent, `Payment of ${MVR(p.amount)} approved — receipt ${p.receipt}`, "bill"); audit(`Verified payment ${MVR(p.amount)} from ${par(p.parent).name}`); }
      else { p.status = "Rejected"; smsParent(p.parent, "slip_rejected", `Fauzan Academy: Your payment slip ${p.ref} (${MVR(p.amount)}) could not be verified. Please contact the office.`); notify("parent:" + p.parent, `Payment slip ${p.ref} could not be verified — please contact the office`, "bill"); audit(`Rejected payment slip ${p.ref}`); }
      save(); return p.receipt; },
    async recordPayment(v) { const p = addPay(DB, v.parent, +v.amount, v.month, "Verified"); p.method = v.method; p.ref = v.ref || "CASH-" + Date.now().toString().slice(-6); p.proof = ""; notify("parent:" + v.parent, `Payment of ${MVR(p.amount)} received — receipt ${p.receipt}`, "bill"); audit(`Recorded ${v.method} payment ${MVR(p.amount)} from ${par(v.parent).name}`); save(); return p.receipt; },
    async addTx(v) { DB.tx.push({ id: uid("TX"), type: v.type, date: v.date, amount: +v.amount, cat: v.cat, desc: v.desc, method: v.method, ref: v.ref, file: v.file?.name || "" }); audit(`Recorded ${v.type.toLowerCase()} ${MVR(+v.amount)} — ${v.cat}`); save(); },
    async saveWebsite(w) { DB.settings.website = w; audit("Updated public website settings"); save(); return w; },
    async saveWebsiteProgram(p) { let row = DB.programs.find(x => x.id === p.id); if (p.id && !row) throw new Error("Program not found"); if (!row) { row = { id: uid("P"), active: true }; DB.programs.push(row); } Object.assign(row, p); audit("Updated website program " + p.name); save(); },
    async showWebsiteProgram(id, on) { const row = DB.programs.find(x => x.id === id); if (!row) throw new Error("Program not found"); row.website_visible = !!on; audit((on ? "Showed " : "Hid ") + row.name + " on the website"); save(); },
    async setProgramActive(id, active) { const row = DB.programs.find(x => x.id === id); if (!row) throw new Error("Program not found"); row.active = !!active; audit(`${active ? "Restored" : "Removed"} program ${row.name}`); save(); return { name: row.name, active: row.active }; },
    async setClassActive(id, active) { const row = DB.classes.find(x => x.id === id); if (!row) throw new Error("Class not found"); row.active = !!active; audit(`${active ? "Restored" : "Removed"} class ${row.name}`); save(); return { name: row.name, active: row.active }; },
    async slipUrl(p) { if (slips[p.id]) return slips[p.id]; if (!p.proof) throw new Error("No slip was uploaded with this payment"); return { url: sampleSlip(p), pdf: false, sample: true }; },
    async setPhoto(kind, id, photo) { (DB.photos ||= {})[id] = URL.createObjectURL(photo); const who = kind === "student" ? DB.students.find(x => x.id === id) : DB.coaches.find(x => x.id === id);
      if (kind === "student" && user.role === "coach" && who) notify("parent:" + who.parent, `A coach added a new profile photo for ${who.name}. It is visible only to the academy and your family.`, "info");
      audit("Changed profile photo of " + (who?.name || "")); save(); },
    async saveSettings(s) { Object.assign(DB.settings, s); audit("Updated academy settings"); save(); },
    async announce(aud, label, msg, withSms) { let to = []; if (aud === "all" || aud === "parents") to.push(...DB.parents.map(p => "parent:" + p.id)); if (aud === "all" || aud === "students") to.push(...DB.students.map(s => "student:" + s.id)); if (aud === "all" || aud === "coaches") to.push(...DB.coaches.map(c => "coach:" + c.id)); if (aud.startsWith("class:")) DB.students.filter(s => s.cls === aud.slice(6)).forEach(s => to.push("parent:" + s.parent, "student:" + s.id)); to = [...new Set(to)]; to.forEach(t => notify(t, "📣 " + msg, "info"));
      if (withSms) { to.filter(t => t.startsWith("parent:")).forEach(t => smsParent(t.slice(7), "announcement", "Fauzan Academy: " + msg)); if (aud === "all" || aud === "coaches") DB.coaches.filter(c => c.status === "Active").forEach(c => sms(c.phone, "announcement", "Fauzan Academy: " + msg)); }
      DB.announcements.unshift({ t: T, aud, audl: label, msg, n: to.length }); audit("Sent announcement to " + to.length + " users" + (withSms ? " (with SMS)" : "")); save(); return to.length; },
    async saveSmsSettings(v) { DB.settings.sms = { ...v }; audit("Updated SMS settings" + (v.enabled ? " (SMS on)" : " (SMS off)")); save(); return DB.settings.sms; },
    async testSms(phone) { if (!smsCfg().enabled) fail("Switch SMS on and save first"); const d = String(phone).replace(/\D/g, ""); if (d.length < 7) fail("Enter a valid phone number"); sms(phone, "test", "Fauzan Academy: this is a test message. SMS is working."); save(); return d.length === 7 ? "+960" + d : "+" + d; },
    async retrySms(id) { const m = (DB.smsLog || []).find(x => x.id === id); if (m) { m.status = "sent"; m.error = ""; m.tries++; } save(); },
    async sendFeeReminders() { let n = 0; DB.parents.filter(p => p.status === "Active").forEach(p => { const due = outstanding(DB, p.id); if (due > 0) { n++; notify("parent:" + p.id, `Fee reminder: your balance is ${MVR(due)}. Please pay by bank transfer and upload the slip.`, "bill"); smsParent(p.id, "fee_reminder", `Fauzan Academy: Your training fee balance is ${MVR(due)}. Please pay by bank transfer and upload the slip in the app.`); } }); audit(`Sent fee reminders (manual) to ${n} families`); save(); return n; },
    async extendSchedules(w) { let n = 0; DB.classes.filter(k => k.active !== false).forEach(k => { for (let d = T; d <= addDays(T, (w || 8) * 7); d = addDays(d, 1)) if (k.days.includes(dow(d)) && !DB.sessions.some(s => s.cls === k.id && s.date === d)) { DB.sessions.push({ id: uid("S"), cls: k.id, date: d, start: k.start, end: k.end, loc: k.loc, rate: k.fee, coach: k.coach, status: "Scheduled", submitted: false }); n++; } }); audit(`Generated ${n} sessions`); save(); return n; },
    async saveSiteItem(it, file) { DB.site ||= []; const row = { ...it, sort: +it.sort || 0, published: !!it.published }; if (file && file.size) row.image = URL.createObjectURL(file); if (it.id) Object.assign(DB.site.find(x => x.id === it.id), row); else DB.site.push({ ...row, id: uid("W") }); audit(`Saved website ${it.kind}: ${it.title}`); save(); },
    async deleteSiteItem(id) { DB.site = DB.site.filter(x => x.id !== id); audit("Deleted website item"); save(); },
    async showSiteItem(id, on) { const it = (DB.site || []).find(x => x.id === id); if (!it) throw new Error("Website item not found"); it.published = !!on; audit((on ? "Showed " : "Hid ") + it.kind + " content on the website"); save(); },
    async saveFb(v) { DB.settings.fb = { ...(DB.settings.fb || {}), ...v }; audit("Updated Facebook photo sync" + (v.enabled ? " (on)" : " (off)")); save(); return DB.settings.fb; },
    async fbAlbums() { return { page: "Fauzan Academy", albums: [{ id: "1001", name: "Training sessions", count: 48 }, { id: "1002", name: "Tournaments", count: 31 }, { id: "1003", name: "Timeline photos", count: 210 }] }; },
    async fbSync() { const c = DB.settings.fb || {}; if (!c.enabled) fail("Switch Facebook sync on and save first"); DB.site ||= []; const n = DB.site.filter(x => x.fb).length, added = n ? 0 : 3;
      for (let i = 0; i < added; i++) DB.site.unshift({ id: uid("WEB"), kind: "gallery", fb: true, title: ["Morning training at the ground", "U12 match day", "Swimming squad practice"][i], body: "", date: T, category: c.album_name || "Facebook", image: "../assets/cover.png", sort: 0, published: c.approve === false });
      DB.settings.fb = { ...c, page_name: "Fauzan Academy", last_sync: new Date().toISOString(), last_error: "", last_added: added }; audit(`Synced Facebook photos (${added} new)`); save(); return { added }; },
    siteImage(p) { return p || ""; },
    async fileUrl() { throw new Error("Files are only stored in the live app"); },
    async createLogin(v) { const p = v.kind === "student" ? DB.students.find(x => x.id === v.entity_id) : v.kind === "parent" ? DB.parents.find(x => x.id === v.entity_id) : DB.coaches.find(x => x.id === v.entity_id); if (p) p.profile = "demo-" + uid(""); save(); return { login: v.email || loginEmail(v.kind === "student" ? p.id : v.phone), invited: !!(v.email && !v.password) }; },
    async setUserPassword() {},
    listen() {}, async savePushSubscription() {}
  };
  return api;
}
// Demo mode (sample data) only runs when allowed; in production set allowDemo: false in config.js
const API = LIVE ? makeSupaAPI() : (CFG.allowDemo === false ? null : makeDemoAPI());
