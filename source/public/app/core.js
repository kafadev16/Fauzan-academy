/* Fauzan Academy — shared helpers, billing engine (mirrors the database view v_charges)
   and the sample data used in demo mode. Sample names and figures are illustrative. */
const TZ = "Indian/Maldives";
const todayStr = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
const nowTime = () => new Date().toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const addDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dow = d => new Date(d + "T12:00:00Z").getUTCDay();
const fmtD = (d, o = { day: "numeric", month: "short" }) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const fmtM = m => new Date(m + "-15T12:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const monOf = d => d.slice(0, 7);
const prevMonth = (m, n = 1) => { const [y, mo] = m.split("-").map(Number); const d = new Date(Date.UTC(y, mo - 1 - n, 15)); return d.toISOString().slice(0, 7); };
const MVR = n => "MVR " + (+n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ST = { P: "Present", A: "Absent", L: "Late", E: "Excused", C: "Cancelled" };
const uid = p => p + Math.random().toString(36).slice(2, 8).toUpperCase();

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function seed() {
  const r = rng(11), T = todayStr(), M = monOf(T);
  const programs = [
    { id: "P1", name: "Football", icon: "ball", active: true, website_visible: true, website_description: "Technique, tactics and match play in age-group squads.", website_age_range: "6 – 17 yrs", website_features: ["Ball mastery and first touch", "Positional play and small-sided games", "Weekend friendly matches"] },
    { id: "P2", name: "Handball", icon: "hb", active: true, website_visible: true, website_description: "Fast, physical team play — passing, jumping shots and defence.", website_age_range: "9 – 18 yrs", website_features: ["Passing, dribbling and jump shots", "Boys' and girls' squads", "League and tournament matches"] },
    { id: "P3", name: "Swimming", icon: "swim", active: true, website_visible: true, website_description: "Learn-to-swim through to competitive stroke training.", website_age_range: "5 – 16 yrs", website_features: ["Water safety for beginners", "All four competitive strokes", "Gala and time-trial preparation"] },
    { id: "P4", name: "Athletics", icon: "run", active: true, website_visible: true, website_description: "Sprints, distance, jumps and throws with fitness testing.", website_age_range: "8 – 18 yrs", website_features: ["Sprint and running technique", "Jumps and throws", "Termly fitness testing"] },
    { id: "P5", name: "Wellness", icon: "well", active: true, website_visible: true, website_description: "Stretching, mobility, nutrition and healthy habits for every athlete.", website_age_range: "All ages", website_features: ["Yoga-based stretching and mobility", "Injury prevention and recovery", "Nutrition and healthy-living talks"] }];
  const coaches = [
    { id: "C1", name: "Hassan Rasheed", phone: "+960 700 0001", email: "hassan@fauzan.academy", joined: "2019-03-01", status: "Active", quals: ["Licensed football coach", "First aid certified"] },
    { id: "C2", name: "Shifa Ibrahim", phone: "+960 700 0002", email: "shifa@fauzan.academy", joined: "2021-06-10", status: "Active", quals: ["Level 2 handball coach", "Sports science diploma"] },
    { id: "C3", name: "Ahmed Naseer", phone: "+960 700 0003", email: "naseer@fauzan.academy", joined: "2020-01-15", status: "Active", quals: ["Certified swimming instructor", "Lifeguard"] },
    { id: "C4", name: "Mariyam Zahir", phone: "+960 700 0004", email: "mariyam@fauzan.academy", joined: "2022-02-01", status: "Active", quals: ["Athletics coaching certificate"] },
    { id: "C5", name: "Ali Shameem", phone: "+960 700 0005", email: "shameem@fauzan.academy", joined: "2023-09-01", status: "Active", quals: ["Certified yoga instructor", "Sports nutrition"] }];
  const classes = [
    { id: "K1", prog: "P1", name: "Football U10", coach: "C1", days: [0, 2, 4, 6], start: "16:00", end: "17:30", loc: "Football Ground", fee: 200, billing: "monthly" },
    { id: "K2", prog: "P1", name: "Football U12", coach: "C1", days: [0, 2, 4, 6], start: "17:30", end: "19:00", loc: "Football Ground", fee: 200, billing: "monthly" },
    { id: "K3", prog: "P2", name: "Handball U10", coach: "C2", days: [1, 3, 6], start: "16:30", end: "18:00", loc: "Indoor Court", fee: 150, billing: "monthly" },
    { id: "K4", prog: "P3", name: "Swimming Juniors", coach: "C3", days: [5, 6], start: "07:00", end: "08:30", loc: "Island Pool", fee: 120, billing: "monthly" },
    { id: "K5", prog: "P4", name: "Athletics U14", coach: "C4", days: [0, 3], start: "17:00", end: "18:30", loc: "Running Track", fee: 100, billing: "monthly" },
    { id: "K6", prog: "P5", name: "Wellness All Ages", coach: "C5", days: [1, 4], start: "18:30", end: "19:30", loc: "Academy Hall", fee: 30, billing: "session" }];
  const parentNames = ["Ali Hassan", "Fathimath Shareef", "Ibrahim Adam", "Aminath Rasheed", "Mohamed Waheed", "Hawwa Naseem", "Ahmed Faisal", "Mariyam Moosa", "Hussain Saeed", "Zeenath Ali", "Abdulla Zahir", "Shareefa Ibrahim", "Moosa Hameed", "Aishath Hussain", "Yoosuf Latheef", "Rasheeda Mohamed", "Adam Shiyam", "Nasreena Ahmed", "Hamid Yoosuf", "Sajidha Ali"];
  const parents = parentNames.map((n, i) => ({ id: "PR" + (i + 1), name: n, phone: "+960 7" + String(1000001 + i * 731).slice(1, 3) + " " + String(1000 + i * 37).slice(0, 4), email: n.toLowerCase().replace(/[^a-z]+/g, ".") + "@mail.mv", status: "Active" }));
  const S = [
    ["Ahmed Ali", "K2", 1, "M", "2014-05-12"], ["Aisha Ali", "K3", 1, "F", "2016-08-20", 10], ["Mohamed Hassan", "K2", 2, "M", "2014-02-03"], ["Ibrahim Adam", "K2", 3, "M", "2014-11-30"],
    ["Hassan Ahmed", "K2", 4, "M", "2015-01-09"], ["Ali Mohamed", "K2", 5, "M", "2014-07-17"], ["Yoosuf Naseem", "K1", 6, "M", "2016-03-22"], ["Aminath Shifa", "K3", 7, "F", "2016-10-01"],
    ["Fathimath Zeena", "K4", 8, "F", "2013-06-14"], ["Mariyam Rifa", "K4", 8, "F", "2015-09-05", 10], ["Hamdhan Ibrahim", "K1", 9, "M", "2016-12-11"], ["Zayan Moosa", "K1", 10, "M", "2017-02-28"],
    ["Ayaan Shareef", "K5", 11, "M", "2012-04-19"], ["Lamha Ahmed", "K5", 12, "F", "2012-08-08"], ["Eesa Waheed", "K1", 13, "M", "2016-05-25"], ["Nihan Adam", "K3", 14, "M", "2016-01-13"],
    ["Shaza Ali", "K6", 15, "F", "2011-03-03"], ["Raiha Mohamed", "K4", 16, "F", "2014-12-24"], ["Imran Saeed", "K5", 17, "M", "2011-10-10"], ["Azim Hussain", "K3", 18, "M", "2015-07-07"],
    ["Hawwa Liusha", "K6", 19, "F", "2010-09-09"], ["Maisha Ibrahim", "K4", 20, "F", "2015-04-04"], ["Junaid Faisal", "K1", 3, "M", "2017-06-16"], ["Rayan Zahir", "K5", 11, "M", "2013-01-21"]];
  const students = S.map((s, i) => ({ id: "STU-" + String(i + 1).padStart(3, "0"), name: s[0], cls: s[1], parent: "PR" + s[2], gender: s[3], dob: s[4], discount: s[5] || 0, joined: addDays(T, -400 + i * 9), status: "Active" }));
  students[23].status = "Suspended";
  // sessions + attendance
  const sessions = [], att = {}, coachAtt = [];
  let n = 1;
  for (const k of classes) {
    for (let d = addDays(T, -110); d <= addDays(T, 21); d = addDays(d, 1)) {
      if (!k.days.includes(dow(d))) continue;
      const past = d < T;
      const ses = { id: "S" + n++, cls: k.id, date: d, start: k.start, end: k.end, loc: k.loc, rate: k.fee, coach: k.coach, status: past ? "Completed" : "Scheduled", submitted: past };
      if (past && r() < .035) { ses.status = "Cancelled"; ses.submitted = false; ses.note = "Weather"; }
      sessions.push(ses);
      if (ses.status !== "Completed") continue;
      for (const st of students) {
        if (st.cls !== k.id || st.joined > d) continue;
        const x = r(); const s = x < .8 ? "P" : x < .86 ? "L" : x < .96 ? "A" : "E";
        const rec = att[ses.id + "|" + st.id] = { ses: ses.id, stu: st.id, s, by: k.coach, at: d };
        if (s === "A" || s === "E") { rec.r = ABSENCE_REASONS[Math.floor(r() * ABSENCE_REASONS.length)]; if (monOf(d) < monOf(T)) { const y = r(); rec.dec = y < .35 ? "waive" : "charge"; } }
      }
      const y = r();
      coachAtt.push({ id: "CA" + n, ses: ses.id, coach: k.coach, status: y < .93 ? "Present" : "Late", hours: hoursOf(k.start, k.end), approved: true });
    }
  }
  // leave the latest Football U10 session unsubmitted to demo the "attendance not submitted" alert
  const lastK1 = sessions.filter(s => s.cls === "K1" && s.date < T && s.status === "Completed").pop();
  if (lastK1) { lastK1.status = "Scheduled"; lastK1.submitted = false; for (const k in att) if (att[k].ses === lastK1.id) delete att[k]; const ci = coachAtt.findIndex(c => c.ses === lastK1.id); if (ci > -1) coachAtt.splice(ci, 1); }
  // two coach records awaiting admin approval
  coachAtt.filter(c => c.coach === "C2").slice(-2).forEach(c => c.approved = false);
  // guarantee a session today for the demo coach (Football U12)
  if (!sessions.some(s => s.cls === "K2" && s.date === T)) sessions.push({ id: "S" + n++, cls: "K2", date: T, start: "17:30", end: "19:00", loc: "Football Ground", rate: 200, coach: "C1", status: "Scheduled", submitted: false, note: "Extra session" });
  // one future session cancelled to show schedule changes
  const fut = sessions.find(s => s.cls === "K2" && s.date > addDays(T, 3));
  if (fut) { fut.status = "Cancelled"; fut.note = "Ground maintenance"; }
  const DB = { v: 3, notices: {}, programs, coaches, classes, parents, students, sessions, att, coachAtt, payments: [], tx: [], notes: [], regs: [], audit: [], invoicesSent: {}, announcements: [],
    settings: { lateCharge: true, academy: { name: "Fauzan Academy", phone: "+960 991 1142", whatsapp: "9609911142", email: "fauzanacademy2020@gmail.com", address: "Maldives" }, website: { social: { facebook: "https://www.facebook.com/FauzanAcademy" }, slogan: "Let's bring the best in you", mission: "Expert coaching, a safe place to grow and a clear path to competitive success.", enrollment: true }, regFee: 100,
      sms: { enabled: true, events: {}, reminder_start_day: 1, reminder_days_before_end: 3, admin_phones: "+9607000001", quiet_start: "21:00", quiet_end: "08:00", monthly_limit: 1000, footer: "", cost: 0.25 } }, smsLog: [] };
  // payments for previous months
  for (const p of parents) {
    for (let i = 3; i >= 1; i--) {
      const m = prevMonth(M, i); const due = familyCharges(DB, p.id, m);
      if (!due) continue;
      if (i === 1 && p.id === "PR2") { addPay(DB, p.id, Math.round(due / 2), m, "Verified", true); continue; }
      if (i === 1 && p.id === "PR3") { addPay(DB, p.id, due, m, "Pending", true); continue; }
      if (i === 1 && p.id === "PR6") continue;
      addPay(DB, p.id, due, m, "Verified", true);
    }
  }
  // income/expenses for 6 months
  for (let i = 5; i >= 0; i--) {
    const m = prevMonth(M, i), d = m + "-0";
    const ex = [["Coach salaries", 9000], ["Staff salaries", 2500], ["Ground rental", 3000], ["Electricity and water", 600 + Math.round(r() * 300)], ["Sports equipment", Math.round(r() * 2500)], ["Transportation", Math.round(400 + r() * 600)]];
    ex.forEach(([c, a], j) => { if (a > 0 && (i > 0 || j < 4)) DB.tx.push({ id: uid("TX"), type: "Expense", date: d + (j + 1), amount: a, cat: c, desc: c + " — " + fmtM(m), method: "Bank transfer", ref: "EXP-" + m.replace("-", "") + "-" + (j + 1) }); });
    if (i >= 3) DB.tx.push({ id: uid("TX"), type: "Income", date: d + "8", amount: 11000 + Math.round(r() * 3000), cat: "Training fees", desc: "Training fees — " + fmtM(m), method: "Bank transfer", ref: "INC-" + m.replace("-", "") + "-TF" });
    const inc = [["Registration fees", 200 + Math.round(r() * 4) * 100], ["Uniform sales", Math.round(r() * 1500)], ["Sponsorships", i % 2 ? 5000 : 0], ["Donations", Math.round(r() * 1000)]];
    inc.forEach(([c, a], j) => { if (a > 0) DB.tx.push({ id: uid("TX"), type: "Income", date: d + (j + 5), amount: a, cat: c, desc: c + " — " + fmtM(m), method: c === "Sponsorships" ? "Bank transfer" : "Cash", ref: "INC-" + m.replace("-", "") + "-" + (j + 1) }); });
  }
  DB.regs = [
    { id: "R1", student: "Zara Ahmed", dob: "2015-05-02", gender: "F", program: "Handball", parent: "Ahmed Rasheed", phone: "+960 781 2345", email: "ahmed.r@mail.mv", notes: "No medical issues", date: addDays(T, -2), status: "Pending" },
    { id: "R2", student: "Ilham Moosa", dob: "2014-09-18", gender: "M", program: "Football", parent: "Moosa Hameed", phone: "+960 771 0101", email: "", notes: "Sibling of Zayan Moosa", date: addDays(T, -1), status: "Pending" },
    { id: "R3", student: "Sama Ali", dob: "2012-02-11", gender: "F", program: "Athletics", parent: "Zeenath Ali", phone: "+960 792 8888", email: "zeenath@mail.mv", notes: "Asthma — carries inhaler", date: T, status: "Pending" }];
  const todayK2 = sessions.find(x => x.cls === "K2" && x.date === T), nextK2 = sessions.find(x => x.cls === "K2" && x.date > T && x.status !== "Cancelled");
  if (todayK2) DB.notices[todayK2.id + "|STU-003"] = { ses: todayK2.id, stu: "STU-003", r: "Sick", n: "Fever since last night", at: T };
  if (nextK2) DB.notices[nextK2.id + "|STU-001"] = { ses: nextK2.id, stu: "STU-001", r: "Family matter", n: "", at: T };
  const n0 = (to, txt, k, d) => DB.notes.push({ id: uid("N"), to, txt, kind: k || "info", t: d || T, read: false });
  n0("parent:PR1", "Ahmed Ali was marked Present — Football U12", "att", addDays(T, -1));
  n0("parent:PR1", "New invoice for " + fmtM(prevMonth(M)) + " is ready", "bill", monOf(T) + "-01");
  n0("parent:PR1", "Football U12 on " + (fut ? fmtD(fut.date) : "") + " is cancelled — ground maintenance", "cancel", addDays(T, -1));
  n0("student:STU-001", "You were marked Present — Football U12", "att", addDays(T, -1));
  n0("student:STU-001", "Reminder: Football U12 training today at 17:30", "remind", T);
  n0("coach:C1", "Reminder: Football U12 training today at 17:30 — remember to submit attendance", "remind", T);
  n0("coach:C1", "New student assigned to Football U12: Ali Mohamed", "class", addDays(T, -5));
  ["R1", "R2", "R3"].forEach((id, i) => n0("admin", "New registration: " + DB.regs[i].student + " (" + DB.regs[i].program + ")", "reg", DB.regs[i].date));
  n0("admin", "Payment proof uploaded by Ibrahim Adam", "bill", addDays(T, -3));
  DB.audit = [
    { t: addDays(T, -1) + " 19:05", who: "Hassan Rasheed", what: "Submitted attendance — Football U12" },
    { t: addDays(T, -2) + " 10:12", who: "Admin", what: "Verified payment from Fathimath Shareef" },
    { t: addDays(T, -4) + " 09:30", who: "Admin", what: "Changed Swimming Juniors fee to MVR 60 (future sessions only)" },
    { t: addDays(T, -6) + " 14:00", who: "Admin", what: "Suspended Rayan Zahir" }];
  return DB;
}
function hoursOf(a, b) { const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number); return ((h2 * 60 + m2) - (h1 * 60 + m1)) / 60; }
function addPay(DB, pid, amount, month, status, seeding) {
  const T = todayStr(); const d = seeding ? (month < monOf(T) ? addDays(month + "-28", 8 + Math.floor(Math.random() * 4)) : T) : T;
  const p = { id: uid("PAY"), parent: pid, amount, month, date: d > T ? T : d, method: "Bank transfer", ref: "BML" + Math.floor(1e6 + Math.random() * 9e6), proof: "transfer-slip.jpg", status, receipt: status === "Verified" ? uid("RCP-") : null };
  DB.payments.push(p);
  if (status === "Verified") DB.tx.push({ id: uid("TX"), type: "Income", date: p.date, amount, cat: "Training fees", desc: "Training fees — " + (DB.parents.find(x => x.id === pid) || {}).name, method: p.method, ref: p.ref, pay: p.id });
  return p;
}

/* ---------- billing engine (mirrors the database views v_charges and v_monthly_fees) ----------
   'session' classes: the session fee for each session attended (late too, if set).
   'monthly' classes: a fixed monthly fee shared equally over that month's sessions. A child pays the share of each
   session they were on the register for, except sessions the academy cancelled and absences the admin decided not
   to charge. Sessions not marked yet count for children enrolled now, so the full fee shows from the 1st. */
const ABSENCE_REASONS = ["Sick", "Injury", "Family matter", "Travel", "School / exams", "Transport", "Weather", "No reason given", "Other"];
const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
let _sm = null, _sa = null, _sl = -1, _cm = null;
function idxSessions(DB) { if (_sa !== DB.sessions || _sl !== DB.sessions.length) { _sm = new Map(DB.sessions.map(s => [s.id, s])); _cm = new Map(); for (const x of DB.sessions) { const k = x.cls + "|" + monOf(x.date); (_cm.get(k) || _cm.set(k, []).get(k)).push(x); } _sa = DB.sessions; _sl = DB.sessions.length; } }
function getSes(DB, id) { idxSessions(DB); return _sm.get(id); }
function sesInMonth(DB, cid, m) { idxSessions(DB); return _cm.get(cid + "|" + m) || []; }
let _aa = null, _an = -1, _ab = null;
function attKeysOf(DB, sid) { const n = Object.keys(DB.att).length; if (_aa !== DB.att || _an !== n) { _ab = new Map(); for (const k in DB.att) { const st = DB.att[k].stu; (_ab.get(st) || _ab.set(st, []).get(st)).push(k); } _aa = DB.att; _an = n; } return _ab.get(sid) || []; }
const clsOf = (DB, id) => DB.classes.find(k => k.id === id) || {};
const isMonthly = (DB, cid) => clsOf(DB, cid).billing === "monthly";
const chargeable = (DB, s) => s === "P" || (s === "L" && DB.settings.lateCharge);
const isAbs = s => s === "A" || s === "E";
function stuLines(DB, sid, m) {
  const st = DB.students.find(s => s.id === sid); if (!st) return [];
  const d = st.discount || 0, out = [], cur = monOf(todayStr()), monthlyCls = new Set();
  for (const key of attKeysOf(DB, sid)) {
    const a = DB.att[key], ses = a && getSes(DB, a.ses);
    if (!ses) continue;
    if (isMonthly(DB, ses.cls)) { monthlyCls.add(ses.cls); continue; }
    if (m && monOf(ses.date) !== m) continue;
    const gross = chargeable(DB, a.s) && ses.status !== "Cancelled" ? ses.rate : 0, disc = gross * d / 100;
    out.push({ ses, s: a.s, r: a.r, kind: "session", gross, disc, net: gross - disc });
  }
  if (st.cls && isMonthly(DB, st.cls)) monthlyCls.add(st.cls);
  for (const cid of monthlyCls) {
    const months = m ? [m] : [...new Set(DB.sessions.filter(x => x.cls === cid).map(x => monOf(x.date)))];
    for (const mm of months) {
      if (mm > cur) continue;
      const list = sesInMonth(DB, cid, mm), n = list.length;
      for (const ses of list) {
        const rec = DB.att[ses.id + "|" + sid], share = n ? ses.rate / n : 0;
        const enrolled = st.status === "Active" && st.cls === cid && (!st.joined || st.joined <= ses.date);
        let line = null;
        if (ses.status === "Cancelled") { if (rec || enrolled) line = { s: "C", gross: 0 }; }
        else if (rec) { const waived = isAbs(rec.s) && rec.dec === "waive"; line = { s: rec.s, r: rec.r, note: rec.n, dec: rec.dec, waived, gross: waived ? 0 : share }; }
        else if (!ses.submitted && enrolled) line = { s: "-", upcoming: true, gross: share };
        if (line) out.push({ ses, kind: "month", share, ...line, disc: line.gross * d / 100, net: line.gross * (1 - d / 100) });
      }
    }
  }
  return out.sort((a, b) => b.ses.date.localeCompare(a.ses.date));
}
// one entry per monthly class per month: how the fee was worked out
function monthSummary(DB, sid, m) {
  const st = DB.students.find(s => s.id === sid) || {}, d = st.discount || 0, g = {};
  for (const l of stuLines(DB, sid, m)) {
    if (l.kind !== "month") continue;
    const k = l.ses.cls + "|" + monOf(l.ses.date), x = g[k] ||= { cls: l.ses.cls, month: monOf(l.ses.date), fee: 0, sessions: sesInMonth(DB, l.ses.cls, monOf(l.ses.date)).length, charged: 0, cancelled: 0, waived: 0, absentCharged: 0, upcoming: 0, sum: 0 };
    x.fee = Math.max(x.fee, l.ses.rate); x.sum += l.gross;
    if (l.s === "C") x.cancelled++; else if (l.waived) x.waived++; else { x.charged++; if (isAbs(l.s)) x.absentCharged++; if (l.upcoming) x.upcoming++; }
  }
  return Object.values(g).map(x => { const gross = r2(x.sum), disc = r2(gross * d / 100); return { ...x, gross, disc, net: r2(gross - disc) }; });
}
function stuCharges(DB, sid, m) {
  const st = DB.students.find(s => s.id === sid) || {}, d = st.discount || 0; let t = 0;
  for (const l of stuLines(DB, sid, m)) if (l.kind === "session") t += l.gross - r2(l.gross * d / 100);
  for (const x of monthSummary(DB, sid, m)) t += x.net;
  return r2(t);
}
const kidsOf = (DB, pid) => DB.students.filter(s => s.parent === pid);
const familyCharges = (DB, pid, m) => r2(kidsOf(DB, pid).reduce((t, k) => t + stuCharges(DB, k.id, m), 0));
const paidBy = (DB, pid, m) => DB.payments.filter(p => p.parent === pid && p.status === "Verified" && (!m || p.month === m)).reduce((t, p) => t + p.amount, 0);
const outstanding = (DB, pid) => DB.balances && pid in DB.balances ? DB.balances[pid] : Math.max(0, r2(familyCharges(DB, pid) - paidBy(DB, pid)));
// absences in monthly-fee classes that the admin has not reviewed yet
const pendingAbsences = DB => Object.values(DB.att).filter(a => isAbs(a.s) && !a.dec && (() => { const s = getSes(DB, a.ses); return s && s.status !== "Cancelled" && isMonthly(DB, s.cls); })());
function billStatus(DB, pid, m) {
  const due = familyCharges(DB, pid, m), paid = paidBy(DB, pid, m), pend = DB.payments.some(p => p.parent === pid && p.month === m && p.status === "Pending");
  if (!due) return ["No charges", ""]; if (paid >= due - .01) return ["Paid", "c-ok"]; if (pend) return ["Pending", "c-info"]; if (paid > 0) return ["Partial", "c-warn"]; return ["Unpaid", "c-bad"];
}
function attStats(DB, sid, m) {
  const recs = attKeysOf(DB, sid).map(k => DB.att[k]).filter(a => a && (!m || monOf(getSes(DB, a.ses)?.date || "") === m));
  const c = { P: 0, A: 0, L: 0, E: 0 }; recs.forEach(a => c[a.s]++);
  const total = recs.length, present = c.P + c.L;
  return { total, present, absent: c.A, late: c.L, excused: c.E, rate: total ? Math.round(present / (total - c.E || 1) * 1000) / 10 : 0 };
}
const DBKEY = "fauzan-proto-v1";
function loadDB() { try { const s = localStorage.getItem(DBKEY); if (s) { const d = JSON.parse(s); if (d.v === 3 && d.seedDay === todayStr()) return d; } } catch (e) {} const d = seed(); d.seedDay = todayStr(); return d; }
function saveDB(DB) { try { localStorage.setItem(DBKEY, JSON.stringify(DB)); } catch (e) {} }
