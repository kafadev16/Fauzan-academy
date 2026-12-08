/* Fauzan Academy — portal UI (login, student, parent, coach, admin) */
{
let DB = null;
const T = todayStr(), CUR = monOf(T);
const LANDING = "../index.html";
const S = { user: null, view: "home", child: "all", month: CUR, f: {}, lang: "en", ses: null, drafts: {}, auth: "login", role: "parent", week: 0, menu: false, rtab: "att" };
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sc = s => esc(s.code || s.id);
const canPhoto = (kind, x) => S.user?.role === "admin" || (S.user?.role === "coach" && (kind === "coach" ? x.id === S.user.id : myClasses().includes(x.cls)));
const avEdit = (x, kind, size = "") => canPhoto(kind, x) ? `<span class="avwrap">${avS(x, size)}<button type="button" class="avcam" data-a="photo" data-k="${kind}" data-id="${esc(x.id)}" aria-label="Change photo of ${esc(x.name)}" title="Change photo">${I("camera")}</button></span>` : avS(x, size);
const avS = (s, size = "") => `<div class="av ${size}">${DB?.photos?.[s.id] ? `<img src="${esc(DB.photos[s.id])}" alt="">` : ini(s.name || "?")}</div>`;
const ini = n => esc(n.split(" ").map(w => w[0]).slice(0, 2).join(""));
const cls = id => DB.classes.find(k => k.id === id) || {};
const prog = id => DB.programs.find(p => p.id === id) || {};
const activeClasses = () => DB.classes.filter(k => k.active !== false);
const classChoices = selected => {
  const rows = activeClasses(), current = DB.classes.find(k => k.id === selected);
  if (current && !rows.some(k => k.id === current.id)) rows.push(current);
  return rows.map(k => [k.id, `${k.name} · ${MVR(k.fee)}${k.active === false ? " (removed)" : ""}`]);
};
const programChoices = selected => {
  const rows = DB.programs.filter(p => p.active !== false), current = DB.programs.find(p => p.id === selected);
  if (current && !rows.some(p => p.id === current.id)) rows.push(current);
  return rows.map(p => [p.id, p.name + (p.active === false ? " (removed)" : "")]);
};
const coach = id => DB.coaches.find(c => c.id === id) || {};
const par = id => DB.parents.find(p => p.id === id) || {};
const stu = id => DB.students.find(s => s.id === id) || {};
const me = () => { const u = S.user; return u.role === "student" ? stu(u.id) : u.role === "parent" ? par(u.id) : u.role === "coach" ? coach(u.id) : { name: S.user.name || "Academy Admin", id: "admin" }; };
const meKey = () => S.user.role === "admin" ? "admin" : S.user.role + ":" + S.user.id;
const audit = what => DB.audit.unshift({ t: T + " " + nowTime(), who: me().name, what });
const notify = (to, txt, kind) => DB.notes.unshift({ id: uid("N"), to, txt, kind: kind || "info", t: T, read: false });
const toast = msg => { document.querySelector(".toast")?.remove(); const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 3200); };
const chipCls = { Present: "c-ok", P: "c-ok", Late: "c-warn", L: "c-warn", Absent: "c-bad", A: "c-bad", Excused: "c-info", E: "c-info", Cancelled: "", Scheduled: "c-info", Completed: "c-ok", Verified: "c-ok", Paid: "c-ok", Pending: "c-info", Rejected: "c-bad", Unpaid: "c-bad", Partial: "c-warn", Active: "c-ok", Suspended: "c-warn", Archived: "", Approved: "c-ok", "Awaiting approval": "c-info", "Not submitted": "c-bad", Submitted: "c-ok" };
const chip = t => `<span class="chip ${chipCls[t] ?? ""}">${esc(ST[t] || t)}</span>`;
const DV = { "SMS text messages to my phone": "ފޯނަށް އެސްއެމްއެސް މެސެޖު", "Fee reminders, cancelled sessions, schedule changes, absences and academy news.": "ފީ ހަނދާންކޮށްދިނުން، ކެންސަލްވާ ސެޝަންތައް، ވަގުތު ބަދަލުވުން، ހާޒިރުނުވުން އަދި އެކެޑަމީގެ ޚަބަރު", Home: "ފުރަތަމަ", Attendance: "ހާޒިރީ", Profile: "ޕްރޮފައިލް", Alerts: "ނޮޓިފިކޭޝަން", Family: "އާއިލާ", Classes: "ކްލާސްތައް", Payments: "ފައިސާ", Today: "މިއަދު", Sessions: "ސެޝަންތައް", "My attendance": "އަހަރެންގެ ހާޒިރީ", "Student Portal": "ދަރިވަރުންގެ ޕޯޓަލް", "Parent Portal": "ބެލެނިވެރިންގެ ޕޯޓަލް", "Coach Portal": "ކޯޗުންގެ ޕޯޓަލް" };
const tr = k => S.lang === "dv" && DV[k] ? `<span class="dv">${DV[k]}</span>` : esc(k);
const I = (n, sz) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${sz ? ` style="width:${sz}px;height:${sz}px"` : ""}>${ICONS[n] || ""}</svg>`;
const ICONS = {
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  rotate: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>', zoom: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M11 8v6M8 11h6"/>', ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
  sms: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4M9 7h6M9 11h4"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>', check: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.5-5.5 7-5.5s6.2 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.5c2 .7 3.4 2.6 4 5.5"/>',
  bell: '<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21a2 2 0 004 0"/>', cal: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M16 13h2M2 10h20M6 6V4h12v2"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v7a2 2 0 01-2 2H4a2 2 0 01-2-2v-7z"/>', coach: '<circle cx="12" cy="6" r="3"/><path d="M5 21v-5a7 7 0 0114 0v5M9 14l3 3 3-3"/>',
  layers: '<path d="M12 2l10 6-10 6L2 8z"/><path d="M2 14l10 6 10-6"/>', clip: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3h6v3H9zM9 12l2 2 4-4"/>',
  bill: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>', card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', chart: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>', send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  shield: '<path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z"/>', plus: '<path d="M12 5v14M5 12h14"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', x: '<path d="M18 6L6 18M6 6l12 12"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', doc: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>', money: '<circle cx="12" cy="12" r="9"/><path d="M15 9a3 3 0 00-3-1.5c-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2A3.2 3.2 0 019 15M12 6v1.5M12 16.5V18"/>',
  logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>', megaphone: '<path d="M3 11v2a1 1 0 001 1h3l6 4V6L7 10H4a1 1 0 00-1 1zM17 8a5 5 0 010 8"/>'};

/* ---------- generic pieces ---------- */
const tbl = (heads, rows, rowAttr) => rows.length ? `<div class="scroll"><table class="rt"><thead><tr>${heads.map(h => `<th${/^(MVR|Amount|Total|Net|Gross|Discount|Paid|Balance|Income|Expenses|Outstanding|Charges|Fee)/.test(h) ? ' class="right"' : ""}>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr ${rowAttr ? rowAttr(i) : ""}>${r.map((c, j) => `<td data-l="${esc(heads[j])}"${/^(MVR|Amount|Total|Net|Gross|Discount|Paid|Balance|Income|Expenses|Outstanding|Charges|Fee)/.test(heads[j]) ? ' class="right num"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<div class="empty">Nothing to show yet.</div>`;
// charges billed in a month: from the database totals in the live app, worked out locally in the sample app
const billedIn = m => DB.billed && m in DB.billed ? DB.billed[m] : DB.billed ? 0 : DB.parents.reduce((t, p) => t + familyCharges(DB, p.id, m), 0);
// fees: "MVR 200 a month" or "MVR 50 per attended session"
const feeText = c => c.billing === "monthly" ? `${MVR(c.fee)} a month` : `${MVR(c.fee)} per attended session`;
const monthDesc = x => [`${x.charged} of ${x.sessions} sessions`, x.cancelled && `${x.cancelled} cancelled by the academy`, x.waived && `${x.waived} absence${x.waived > 1 ? "s" : ""} not charged`].filter(Boolean).join(" · ");
// one bill row per child per class: monthly fee rows and per-session rows
function billRows(k, m) {
  const d = k.discount || 0, rows = monthSummary(DB, k.id, m).map(x => ({ cls: x.cls, desc: monthDesc(x), n: x.charged, rate: `${MVR(x.fee)} / month`, disc: x.disc, net: x.net }));
  const g = {}; stuLines(DB, k.id, m).filter(l => l.kind === "session" && l.gross).forEach(l => { const x = g[l.ses.cls] ||= { cls: l.ses.cls, n: 0, rate: l.ses.rate, gross: 0, disc: 0 }; x.n++; x.gross += l.gross; x.disc += r2(l.gross * d / 100); });
  Object.values(g).forEach(x => rows.push({ cls: x.cls, desc: `${x.n} session${x.n === 1 ? "" : "s"} attended`, n: x.n, rate: MVR(x.rate), disc: r2(x.disc), net: r2(x.gross - x.disc) }));
  return rows;
}
// Remove / Restore buttons for students, parents and coaches
const rmBtn = (kind, x, big) => x.status === "Archived" ? `<button type="button" class="btn sm" data-a="restore" data-k="${kind}" data-id="${esc(x.id)}">Restore</button>` : `<button type="button" class="btn sm ${big ? "" : "icon-only "}danger-ghost" data-a="remove" data-k="${kind}" data-id="${esc(x.id)}" aria-label="Remove ${esc(x.name)}" title="Remove">${I("trash")}${big ? " Remove" : ""}</button>`;
const live = arr => arr.filter(x => x.status !== "Archived");
/* ---------- import students and parents from a spreadsheet ---------- */
const IMP_FIELDS = [["student", "Student name", true, /student|child|kid|player|athlete|name of (the )?(child|student)|^name$|^full ?name$/i], ["dob", "Date of birth", false, /birth|dob|d\.o\.b/i], ["gender", "Gender", false, /gender|sex/i], ["class", "Class / group", false, /class|group|team|program|sport|batch/i],
  ["parent", "Parent name", true, /parent|guardian|father|mother/i], ["phone", "Parent phone", true, /phone|mobile|contact|tel|number|whatsapp|viber/i], ["email", "Parent email", false, /mail/i], ["discount", "Discount %", false, /discount/i], ["joined", "Joined date", false, /join|start|admission|registered|enrol/i]];
const xlDate = v => { if (v == null || v === "") return ""; if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, "0")}-${String(v.getDate()).padStart(2, "0")}`;
  const t = String(v).trim(); let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/); if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/); if (m) { const y = m[3].length === 2 ? (+m[3] > 50 ? "19" : "20") + m[3] : m[3]; return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; } return t; };
function impGuess(headers) { const used = new Set(), map = {};
  for (const [k, , , re] of IMP_FIELDS) { const i = headers.findIndex((h, j) => !used.has(j) && re.test(h) && !(k === "student" && /parent|guardian|father|mother/i.test(h)) && !(k === "parent" && /phone|mobile|mail|contact|number/i.test(h))); if (i >= 0) { map[k] = i; used.add(i); } }
  return map; }
const impClassGuess = v => { const t = String(v || "").trim().toLowerCase(); if (!t) return ""; const ks = DB.classes.filter(k => k.active !== false);
  const exact = ks.find(k => k.name.toLowerCase() === t); if (exact) return exact.id;
  const near = ks.filter(k => k.name.toLowerCase().includes(t) || t.includes(k.name.toLowerCase())); return near.length === 1 ? near[0].id : ""; };  // several possible classes: let the admin choose
function impRows() { const I2 = S.imp, m = I2.map, val = (r, k) => m[k] == null ? "" : r[m[k]];
  return I2.rows.map((r, i) => ({ row: I2.first + i + 1, student: String(val(r, "student") ?? "").trim(), dob: xlDate(val(r, "dob")), gender: String(val(r, "gender") ?? "").trim(), class: I2.cls[String(val(r, "class") ?? "").trim().toLowerCase()] || "",
    parent: String(val(r, "parent") ?? "").trim(), phone: String(val(r, "phone") ?? "").trim(), email: String(val(r, "email") ?? "").trim(), discount: String(val(r, "discount") ?? "").trim(), joined: xlDate(val(r, "joined")) })).filter(r => r.student || r.parent || r.phone); }
function impMapView() { const I2 = S.imp, seen = new Map(); if (I2.map.class != null) I2.rows.forEach(r => { const v = String(r[I2.map.class] ?? "").trim(); if (v && !seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v); }); const cv = [...seen.keys()];
  cv.forEach(v => { if (!(v in I2.cls)) I2.cls[v] = impClassGuess(v); });  // keys are lower-case, so "Football" and "football" are one
  const colSel = k => `<select data-impcol="${k}"><option value="">— not in my sheet —</option>${I2.headers.map((h, i) => `<option value="${i}" ${I2.map[k] === i ? "selected" : ""}>${esc(h || "Column " + (i + 1))}</option>`).join("")}</select>`;
  return `<p class="sm mute">${esc(I2.file)} · ${I2.rows.length} rows. Match each item to a column of your sheet. Items marked * are needed.</p>
  <div class="g2">${IMP_FIELDS.map(([k, l, req]) => field(l + (req ? " *" : ""), colSel(k))).join("")}</div>
  ${cv.length ? `<h3>Classes</h3><p class="sm mute">Pick the class in the app for each value in your sheet. Where a value could mean more than one class (e.g. “Football” for U10 and U12), choose here, or leave “No class” and assign later.</p><div class="list">${cv.map(v => `<div class="li imp-cls"><span><b>${esc(seen.get(v))}</b> <span class="mute">→</span></span><select data-impcls="${esc(v)}" aria-label="Class for ${esc(v)}"><option value="">No class (assign later)</option>${DB.classes.filter(k => k.active !== false).map(k => `<option value="${k.id}" ${I2.cls[v] === k.id ? "selected" : ""}>${esc(k.name)}</option>`).join("")}</select></div>`).join("")}</div>` : ""}
  <p class="sm mute">Dates can be written like 12/05/2015 (day/month/year) or 2015-05-12. Gender: M/F, Male/Female or Boy/Girl. Children with the same parent phone number become one family.</p>`; }
function impPreviewView(r, rows) {
  const bad = new Set(r.errors.map(e => e.row)), skip = new Set(r.skipped.map(e => e.row)), ok = rows.filter(x => !bad.has(x.row) && !skip.has(x.row));
  return `<div class="kpi"><div class="card"><span class="mute">Students to add</span><b>${r.students}</b></div><div class="card"><span class="mute">New families</span><b>${r.new_parents}</b></div><div class="card"><span class="mute">Already in the app</span><b>${r.existing_parents}</b><span class="sm mute">families</span></div><div class="card"><span class="mute">Problems</span><b style="color:${r.errors.length ? "var(--bad)" : "inherit"}">${r.errors.length}</b></div></div>
  ${r.errors.length ? `<div class="card" style="border-color:var(--bad)"><h3>Rows that will not be imported</h3><p class="sm mute">Fix these in your sheet and import again; the rest can be imported now. Importing twice is safe.</p><div class="list">${r.errors.map(e => `<div class="li"><span class="chip c-bad">Row ${e.row}</span><span class="grow">${esc(e.error)}</span></div>`).join("")}</div></div>` : ""}
  ${r.skipped.length ? `<details><summary>${r.skipped.length} already in the app (skipped)</summary><div class="list">${r.skipped.map(e => `<div class="li"><span class="chip">Row ${e.row}</span><span class="grow">${esc(e.reason)}</span></div>`).join("")}</div></details>` : ""}
  <h3>First rows</h3>${tbl(["Row", "Student", "Born", "Class", "Parent", "Phone"], ok.slice(0, 8).map(x => [x.row, esc(x.student), x.dob ? fmtD(x.dob, { day: "numeric", month: "short", year: "numeric" }) : "—", esc(cls(x.class).name || "No class"), esc(x.parent), esc(x.phone)]))}${ok.length > 8 ? `<p class="sm mute">…and ${ok.length - 8} more</p>` : ""}
  <p class="sm mute">After importing, create app logins for parents from App logins.</p>`; }
const reasonSel = (name, val, attrs = "") => `<select ${attrs} name="${name}"><option value="">Choose a reason…</option>${ABSENCE_REASONS.map(r => `<option ${val === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select>`;
const noticeOf = (sesId, stuId) => DB.notices?.[sesId + "|" + stuId];
const months = n => Array.from({ length: n }, (_, i) => prevMonth(CUR, i));
const monthTabs = (n = 4) => `<div class="tabs" role="group" aria-label="Month">${months(n).map(m => `<button class="tab" data-a="month" data-m="${m}" aria-pressed="${m === S.month}">${esc(fmtM(m).replace(/ \d{4}$/, ""))}${m === CUR ? " (now)" : ""}</button>`).join("")}</div>`;
const sel = (name, opts, val, attrs = "") => `<select name="${name}" ${attrs}>${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(val ?? "") ? " selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
const field = (label, inner) => `<label class="f">${esc(label)}${inner}</label>`;
const inp = (label, name, val = "", type = "text", extra = "") => field(label, `<input name="${name}" type="${type}" value="${esc(val)}" ${extra}>`);
function modal(title, body, opts = {}) {
  const m = $("#modal"); m.hidden = false;
  m.innerHTML = `<div class="dialog ${opts.wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}">${opts.form ? `<form data-f="${opts.form}" class="stack" novalidate>` : ""}<div class="row sp"><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-a="close" aria-label="Close">${I("x")}</button></div>${body}${opts.form ? `<div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-a="close">Cancel</button><button class="btn pri${opts.danger ? " danger" : ""}" type="submit">${esc(opts.submit || "Save")}</button></div></form>` : ""}</div>`;
  (opts.danger ? [...m.querySelectorAll('form button[data-a="close"]')].pop() : m.querySelector("input:not([type=hidden]),select,textarea,button.pri") || m.querySelector("button"))?.focus();
}
const closeModal = () => { const m = $("#modal"); m.hidden = true; m.innerHTML = ""; };
const sessLabel = s => `${esc(cls(s.cls).name)} · ${fmtD(s.date, { weekday: "short", day: "numeric", month: "short" })} · ${s.start}–${s.end}`;
const statusOf = s => s.status === "Cancelled" ? "Cancelled" : s.submitted ? "Completed" : s.date < T ? "Not submitted" : "Scheduled";
const unread = () => DB.notes.filter(n => n.to === meKey() && !n.read).length;
const outstandingAll = () => DB.parents.reduce((t, p) => t + outstanding(DB, p.id), 0);
const monthTx = (m, type) => DB.tx.filter(t => t.type === type && monOf(t.date) === m).reduce((a, t) => a + t.amount, 0);

/* ---------- login & account ---------- */
const DEMO = { student: ["STU-001", "Ahmed Ali · Football U12"], parent: ["PR1", "Ali Hassan · 2 children"], coach: ["C1", "Hassan Rasheed · Football"], admin: ["admin", "Academy administrator"] };
function loginView() {
  if (!API) return `<div class="login"><div class="brand"><img src="../assets/mark.png" alt="Fauzan Academy logo"><div><h1>Fauzan <span>Academy</span></h1></div></div><div class="formside"><h1>Not set up yet</h1><p class="mute">The app isn't connected to its database yet. Please contact the academy office.</p></div></div>`;
  const auth = S.auth, live = API.live, ts = CFG.turnstileSiteKey ? '<div id="ts" style="min-height:65px"></div>' : "";
  const roleCards = live ? "" : `<div class="roles" role="group" aria-label="Sign in as">${Object.entries({ student: "Student", parent: "Parent", coach: "Coach", admin: "Super Admin" }).map(([k, l]) => `<button type="button" class="role" data-a="pickrole" data-r="${k}" aria-pressed="${S.role === k}"><b>${l}</b><span>${esc(DEMO[k][1])}</span></button>`).join("")}</div>`;
  const forms = {
    login: `<div><h1>Sign in</h1><p class="mute">${live ? "Use the email, phone number or student ID the academy gave you." : "Demo mode: choose who you are, then sign in."}</p></div>${roleCards}
      <form data-f="login" class="stack">${inp(live ? "Email, phone or student ID" : "Email or ID", "id", live ? "" : (S.role === "student" ? "STU-001" : S.role === "parent" ? "ali.hassan@mail.mv" : S.role === "coach" ? "hassan@fauzan.academy" : "admin@fauzan.academy"), "text", 'autocomplete="username" required')}
      ${inp("Password", "pw", live ? "" : "demo1234", "password", 'autocomplete="current-password" required')}
      ${ts}<button class="btn pri" type="submit">Sign in</button></form>
      <div class="row sp sm"><button class="btn ghost sm" data-a="auth" data-v="forgot">Forgot password?</button></div>`,
    forgot: `<div><h1>Reset your password</h1><p class="mute">Enter the email on your account and we'll email you a reset link. Students and phone-only accounts: ask the academy office to reset your password.</p></div><form data-f="forgot" class="stack">${inp("Email", "id", "", "email", "required")}${ts}<button class="btn pri" type="submit">Send reset link</button></form><button class="btn ghost" data-a="auth" data-v="login">← Back to sign in</button>`,
    sent: `<div><h1>Check your email</h1><p class="mute">If an account exists for that email, a reset link is on its way. Open it on this device.</p></div><button class="btn ghost" data-a="auth" data-v="login">← Back to sign in</button>`,
    newpw: `<div><h1>${S.invite ? "Welcome! Choose your password" : "Choose a new password"}</h1><p class="mute">At least 10 characters, with letters and numbers.</p></div><form data-f="newpw" class="stack">${inp("New password", "a", "", "password", 'minlength="10" pattern="(?=.*[A-Za-z])(?=.*\\d).{10,}" title="At least 10 characters with letters and numbers" required autocomplete="new-password"')}${inp("Repeat password", "b", "", "password", 'minlength="10" pattern="(?=.*[A-Za-z])(?=.*\\d).{10,}" title="At least 10 characters with letters and numbers" required autocomplete="new-password"')}<button class="btn pri" type="submit">Save password</button></form>`};
  return `${S.notice ? `<div class="banner c-info" style="border-radius:0;text-align:center" role="status">${esc(S.notice)}</div>` : ""}${live ? "" : '<div class="banner c-warn" style="border-radius:0;text-align:center">Demo mode — sample data in this browser. Add your Supabase details to config.js to go live.</div>'}<div class="login"><div class="brand"><img src="../assets/mark.png" alt="Fauzan Academy logo"><div><h1>Fauzan <span>Academy</span></h1><p class="hide-m" style="font:italic 800 20px 'Barlow Condensed';text-transform:uppercase;letter-spacing:.05em;margin-top:10px">${esc(DB?.settings?.website?.slogan || "Let's bring the best in you")}</p></div><p class="hide-m" style="color:#ffd0d9">Students · Parents · Coaches · Administration — one connected academy.<br><a href="${LANDING}" style="color:#fff;font-weight:600">← Back to the website</a></p></div>
  <div class="formside">${forms[auth] || forms.login}${installButton()}${S.err ? `<div class="banner c-bad" role="alert">${esc(S.err)}</div>` : ""}</div></div>`;
}
function accountModal() {
  const u = me(), code = u.code || (S.user.role === "student" ? u.id : "");
  modal("Account", `<div class="row">${avS(u, "lg")}<div><h3>${esc(u.name)}</h3><p class="mute">${esc({ student: "Student", parent: "Parent", coach: "Coach", admin: "Super Admin" }[S.user.role])}${code ? " · " + esc(code) : ""}</p></div></div>
  ${S.user.role === "coach" ? `<form data-f="myphoto" class="row"><input type="file" name="photo" accept="image/*" aria-label="New profile photo" style="flex:1"><button class="btn" type="submit">Update my photo</button></form>` : ""}<div class="stack"><button class="btn" data-a="lang">${S.lang === "en" ? "Switch to ދިވެހި (Dhivehi)" : "Switch to English"}</button>${API.live ? `<button class="btn" data-a="changepw">Change password</button>` : `<button class="btn" data-a="logout">${I("users")} Switch demo role</button><button class="btn" data-a="reset">Reset demo data</button>`}${installButton()}<button class="btn pri" data-a="logout">${I("logout")} Sign out</button></div><p class="sm mute">Dhivehi labels cover navigation only for now — please check the wording.</p>`);
}

/* ---------- notifications (all roles) ---------- */
function notesView() {
  const list = DB.notes.filter(n => n.to === meKey());
  const prefs = (DB.prefs ||= {})[meKey()] ||= { push: true, email: false, sms: true };
  return `<div class="row sp"><h2>Notifications</h2>${list.some(n => !n.read) ? `<button class="btn sm" data-a="readall">Mark all as read</button>` : ""}</div>
  <div class="card"><div class="list">${list.length ? list.slice(0, 60).map(n => `<div class="li" data-a="readone" data-id="${n.id}" style="cursor:pointer"><div class="av" style="width:36px;height:36px;background:${n.read ? "var(--line)" : ""}">${I({ att: "check", absent: "x", bill: "bill", cancel: "cal", remind: "clock", reg: "user", class: "users" }[n.kind] || "bell", 18)}</div><div class="grow"><p style="font-weight:${n.read ? 400 : 700}">${esc(n.txt)}</p><p class="sm mute">${fmtD(n.t, { weekday: "short", day: "numeric", month: "short" })}</p></div>${n.read ? "" : '<span class="chip c-red">New</span>'}</div>`).join("") : '<div class="empty">No notifications yet.</div>'}</div></div>
  <div class="card stack"><h3>Notification preferences</h3><label class="row"><input type="checkbox" checked disabled> In-app notifications (always on)</label><label class="row"><input type="checkbox" data-pref="push" ${prefs.push ? "checked" : ""}> Push notifications on this device</label><label class="row"><input type="checkbox" data-pref="email" ${prefs.email ? "checked" : ""}> Email copies</label>${S.user.role === "parent" ? `<label class="row"><input type="checkbox" data-pref="sms" ${prefs.sms !== false ? "checked" : ""}> ${tr("SMS text messages to my phone")}</label><p class="sm mute">${tr("Fee reminders, cancelled sessions, schedule changes, absences and academy news.")}</p>` : ""}</div>`;
}

/* ---------- STUDENT ---------- */
function stuRecords(st, m) {
  const rec = stuLines(DB, st.id, m).map(l => ({ date: l.ses.date, ses: l.ses, s: l.s }));
  DB.sessions.filter(s => s.cls === st.cls && s.status === "Cancelled" && s.date < T && (!m || monOf(s.date) === m)).forEach(s => rec.push({ date: s.date, ses: s, s: "C" }));
  return rec.sort((a, b) => b.date.localeCompare(a.date));
}
const recRow = r => `<div class="li"><div class="grow"><p style="font-weight:600">${esc(cls(r.ses.cls).name)}</p><p class="sm mute">${fmtD(r.date, { weekday: "short", day: "numeric", month: "short" })} · ${r.ses.start}–${r.ses.end} · ${esc(coach(r.ses.coach).name)}</p></div>${chip(r.s === "C" ? "Cancelled" : r.s)}</div>`;
function nextSession(classIds) { return DB.sessions.filter(s => classIds.includes(s.cls) && s.date >= T && s.status !== "Cancelled" && !s.submitted).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]; }
const V = {};
V.student_home = () => {
  const st = me(), k = cls(st.cls), a = attStats(DB, st.id, CUR), nx = nextSession([st.cls]);
  return `<div class="card hero row">${avS(st, "lg")}<div class="grow"><h2>${esc(st.name)}</h2><p class="mute">${sc(st)} · ${esc(k.name)}</p></div>${chip(st.status)}</div>
  <p class="sm mute">${fmtM(CUR)}</p>
  <div class="g3"><div class="card stat"><b>${a.total}</b><span>Sessions</span></div><div class="card stat"><b style="color:var(--ok)">${a.present}</b><span>Present</span></div><div class="card stat"><b style="color:var(--bad)">${a.absent}</b><span>Absent</span></div></div>
  <div class="card row"><div class="ring" style="--p:${a.rate}"><b>${a.rate}%</b></div><div class="grow"><h3>Attendance rate</h3><p class="mute">${a.present} of ${a.total - a.excused} sessions attended this month${a.late ? ` (${a.late} late)` : ""}.</p></div></div>
  ${nx ? `<div class="card row"><div class="av" style="border-radius:12px">${I("cal", 20)}</div><div class="grow"><p class="sm mute">Next training</p><h3>${fmtD(nx.date, { weekday: "long", day: "numeric", month: "short" })} · ${nx.start}</h3><p class="sm mute">${esc(nx.loc)} · Coach ${esc(coach(nx.coach).name)}</p></div></div>` : ""}
  <div class="card"><div class="row sp"><h3>Recent attendance</h3><button class="btn sm ghost" data-a="nav" data-v="att">See all</button></div><div class="list">${stuRecords(st).slice(0, 5).map(recRow).join("") || '<div class="empty">No sessions yet.</div>'}</div></div>`;
};
V.student_att = () => {
  const st = me(), f = S.f.stat || "all", recs = stuRecords(st, S.month).filter(r => f === "all" || r.s === f), a = attStats(DB, st.id, S.month);
  return `<h2>${tr("Attendance")}</h2>${monthTabs()}
  <div class="tabs">${[["all", "All"], ["P", "Present"], ["A", "Absent"], ["L", "Late"], ["E", "Excused"], ["C", "Cancelled"]].map(([v, l]) => `<button class="tab" data-a="filt" data-k="stat" data-v="${v}" aria-pressed="${f === v}">${l}</button>`).join("")}</div>
  <div class="card row sp"><span><b>${a.present}</b> present · <b>${a.absent}</b> absent · <b>${a.excused}</b> excused</span><span class="chip c-red">${a.rate}%</span></div>
  <div class="card"><div class="list">${recs.map(recRow).join("") || '<div class="empty">No records for this filter.</div>'}</div></div><p class="sm mute">Attendance is recorded by your coach. Speak to the academy if something looks wrong.</p>`;
};
V.student_profile = () => {
  const st = me(), k = cls(st.cls);
  const rows = [["Student ID", st.code || st.id], ["Date of birth", fmtD(st.dob, { day: "numeric", month: "long", year: "numeric" })], ["Joined", fmtD(st.joined, { day: "numeric", month: "long", year: "numeric" })], ["Sports program", prog(k.prog).name], ["Class", k.name], ["Coach", coach(k.coach).name], ["Schedule", k.days.map(d => DAYS[d]).join(", ") + " · " + k.start + "–" + k.end], ["Location", k.loc], ["Membership", st.status]];
  return `<div class="card" style="text-align:center"><div style="display:grid;place-items:center;margin-bottom:10px">${avS(st, "xl")}</div><h2>${esc(st.name)}</h2><p class="mute">${esc(k.name)}</p></div>
  <div class="card"><div class="list">${rows.map(([a, b]) => `<div class="li"><span class="grow mute">${a}</span><b>${esc(b)}</b></div>`).join("")}</div></div><p class="sm mute">Profile photos are private to the academy. Ask your parent or the office to update your details.</p>`;
};

/* ---------- PARENT ---------- */
const kids = () => kidsOf(DB, S.user.id);
V.parent_home = () => {
  const p = me(), ks = kids(), out = outstanding(DB, p.id), nx = ks.map(k => nextSession([k.cls]) && { k, s: nextSession([k.cls]) }).filter(Boolean);
  return `<div><p class="mute">Hello ${esc(p.name.split(" ")[0])}</p><h1>${tr("My Family")}</h1></div>
  ${ks.map(k => { const a = attStats(DB, k.id, CUR); return `<button class="card" data-a="child" data-id="${k.id}" style="text-align:start;cursor:pointer;display:grid;gap:12px"><div class="row">${avS(k)}<div class="grow"><h3>${esc(k.name)}</h3><p class="sm mute">${esc(cls(k.cls).name)}</p></div>${chip(k.status)}</div><div class="g2"><div><p class="sm mute">Attendance</p><b>${a.present} / ${a.total} sessions</b><div class="bar" style="margin-top:6px"><i style="width:${a.rate}%"></i></div></div><div class="right"><p class="sm mute">This month's charges</p><b class="num">${MVR(stuCharges(DB, k.id, CUR))}</b></div></div></button>`; }).join("")}
  <div class="card hero stack"><p class="mute">Total family outstanding</p><span class="big num">${MVR(out)}</span><p class="mute">${fmtM(CUR)} · monthly class fees and attended sessions</p><div class="row"><button class="btn" style="color:var(--red)" data-a="nav" data-v="pay">View bills & pay</button><button class="btn" style="background:transparent;color:#fff;border-color:#ffffff66" data-a="upload">${I("upload")} Upload slip</button></div></div>
  <div class="card"><h3>Upcoming training</h3><div class="list">${nx.map(({ k, s }) => `<div class="li"><div class="grow"><b>${esc(k.name.split(" ")[0])} · ${esc(cls(s.cls).name)}</b><p class="sm mute">${fmtD(s.date, { weekday: "short", day: "numeric", month: "short" })} · ${s.start}–${s.end} · ${esc(s.loc)}</p></div>${chip("Scheduled")}</div>`).join("") || '<div class="empty">No upcoming sessions.</div>'}</div></div>`;
};
V.parent_family = () => {
  const ks = kids(), c = S.child;
  const tabs = `<div class="tabs">${[["all", "Whole family"], ...ks.map(k => [k.id, k.name.split(" ")[0]])].map(([v, l]) => `<button class="tab" data-a="child" data-id="${v}" aria-pressed="${c === v}">${esc(l)}</button>`).join("")}</div>`;
  if (c === "all") return `<h2>${tr("Family")}</h2>${tabs}${monthTabs()}<div class="card">${tbl(["Child", "Class", "Present", "Absent", "Rate", "Charges"], ks.map(k => { const a = attStats(DB, k.id, S.month); return [`<b>${esc(k.name)}</b>`, esc(cls(k.cls).name), a.present, a.absent, a.rate + "%", MVR(stuCharges(DB, k.id, S.month))]; }))}<div class="row sp" style="padding-top:12px"><b>Family total</b><b class="num">${MVR(familyCharges(DB, S.user.id, S.month))}</b></div></div>`;
  const k = stu(c), a = attStats(DB, k.id, S.month), lines = stuLines(DB, k.id, S.month);
  return `<h2>${tr("Family")}</h2>${tabs}<div class="card row">${avS(k, "lg")}<div class="grow"><h3>${esc(k.name)}</h3><p class="sm mute">${sc(k)} · ${esc(cls(k.cls).name)} · born ${fmtD(k.dob, { day: "numeric", month: "short", year: "numeric" })}</p></div>${chip(k.status)}</div>${monthTabs()}
  <div class="g3"><div class="card stat"><b>${a.present}</b><span>Present</span></div><div class="card stat"><b>${a.absent}</b><span>Absent</span></div><div class="card stat"><b>${a.rate}%</b><span>Rate</span></div></div>
  <div class="card"><h3>Daily attendance</h3>${tbl(["Date", "Time", "Status", "Reason", "Fee"], lines.map(l => [fmtD(l.ses.date, { weekday: "short", day: "numeric", month: "short" }), l.ses.start + "–" + l.ses.end, l.s === "-" ? chip("Scheduled") : l.s === "C" ? chip("Cancelled") : chip(l.s), l.r ? esc(l.r) + (l.note ? `<br><span class="sm mute">${esc(l.note)}</span>` : "") : "—",
    l.kind === "session" ? (l.net ? MVR(l.net) : '<span class="mute">No charge</span>') : l.s === "C" ? '<span class="mute">Not charged (cancelled)</span>' : l.waived ? '<span style="color:var(--ok)">Not charged</span>' : l.upcoming ? '<span class="mute">Upcoming</span>' : isAbs(l.s) ? (l.dec === "charge" ? "Charged" : '<span class="mute">Charged · under review</span>') : "Included"]))}
  ${billRows(k, S.month).map(r => `<div class="row sp" style="padding-top:10px"><span class="mute">${esc(cls(r.cls).name)} · ${r.rate} · ${esc(r.desc)}${r.disc ? ` · ${k.discount}% discount` : ""}</span><b class="num">${MVR(r.net)}</b></div>`).join("")}
  <div class="row sp" style="padding-top:8px;border-top:1px solid var(--line);margin-top:8px"><b>Total for ${fmtM(S.month)}</b><b class="num">${MVR(stuCharges(DB, k.id, S.month))}</b></div></div>`;
};
V.parent_classes = () => kids().map(k => {
  const c = cls(k.cls), up = DB.sessions.filter(s => s.cls === k.cls && s.date >= T && s.date <= addDays(T, 14) && !s.submitted).sort((a, b) => a.date.localeCompare(b.date));
  return `<div class="card stack"><div class="row">${avS(k)}<div class="grow"><h3>${esc(k.name)} · ${esc(c.name)}</h3><p class="sm mute">${esc(prog(c.prog).name)} program</p></div></div>
  <div class="g2 sm"><div class="row" style="align-items:flex-start">${avS(coach(c.coach))}<div><span class="mute">Coach</span><br><b>${esc(coach(c.coach).name)}</b><br>${esc(coach(c.coach).phone)}</div></div><div><span class="mute">Schedule</span><br><b>${c.days.map(d => DAYS[d]).join(", ")}</b><br>${c.start}–${c.end} · ${esc(c.loc)}</div><div><span class="mute">Fee</span><br><b>${feeText(c)}</b>${c.billing === "monthly" ? '<br><span class="sm mute">Sessions the academy cancels come off the fee</span>' : ""}</div></div>
  <h3 style="margin-top:6px">Next two weeks</h3><div class="list">${up.map(s => { const nt = noticeOf(s.id, k.id); return `<div class="li"><div class="grow"><b>${fmtD(s.date, { weekday: "short", day: "numeric", month: "short" })}</b> <span class="mute">${s.start}–${s.end} · ${esc(s.loc)}</span>${s.note ? `<p class="sm" style="color:var(--bad)">${esc(s.note)}</p>` : ""}${nt ? `<p class="sm" style="color:var(--warn)">Absence reported: <b>${esc(nt.r)}</b>${nt.n ? " — " + esc(nt.n) : ""}</p>` : ""}</div>${s.status === "Cancelled" ? chip("Cancelled") : nt ? `<button class="btn sm" data-a="unreport" data-ses="${s.id}" data-stu="${k.id}">Undo</button>` : S.user.role === "parent" || S.user.role === "student" ? `<button class="btn sm" data-a="report" data-ses="${s.id}" data-stu="${k.id}">Can't attend</button>` : chip(s.status)}</div>`; }).join("") || '<div class="empty">Nothing scheduled.</div>'}</div></div>`;
}).join("") || '<div class="empty">No classes.</div>';
V.parent_pay = () => {
  const pid = S.user.id, out = outstanding(DB, pid), ks = kids(), ms = months(4).filter(m => familyCharges(DB, pid, m) > 0), hist = DB.payments.filter(p => p.parent === pid).sort((a, b) => b.date.localeCompare(a.date));
  return `<h2>${tr("Payments")}</h2><div class="card hero stack"><p class="mute">Outstanding balance</p><span class="big num">${MVR(out)}</span><div class="row"><button class="btn" style="color:var(--red)" data-a="upload">${I("upload")} Upload payment proof</button></div><p class="sm mute">Pay by bank transfer, then upload the slip. The academy verifies it and sends a receipt.</p></div>
  <div class="card"><h3>Current charges · ${fmtM(CUR)}</h3><div class="list">${ks.map(k => billRows(k, CUR).map(r => `<div class="li"><div class="grow"><b>${esc(k.name)} · ${esc(cls(r.cls).name)}</b><p class="sm mute">${r.rate} · ${esc(r.desc)}${r.disc ? ` − ${k.discount}% discount (${MVR(r.disc)})` : ""}</p></div><b class="num">${MVR(r.net)}</b></div>`).join("") || `<div class="li"><div class="grow"><b>${esc(k.name)}</b><p class="sm mute">No charges yet</p></div><b class="num">${MVR(0)}</b></div>`).join("")}</div></div>
  <div class="card"><h3>Invoices</h3><div class="list">${ms.map(m => { const [st] = billStatus(DB, pid, m); return `<div class="li"><div class="grow"><b>${fmtM(m)}</b><p class="sm mute">INV-${m.replace("-", "")}-${String(pid).slice(0, 8).toUpperCase()} · ${MVR(familyCharges(DB, pid, m))}${m === CUR ? " · in progress" : ""}</p></div>${chip(m === CUR ? "Pending" : st)}<button class="btn sm" data-a="invoice" data-m="${m}" data-p="${pid}">View</button></div>`; }).join("") || '<div class="empty">No invoices yet.</div>'}</div></div>
  <div class="card"><h3>Payment history</h3>${tbl(["Date", "For", "Reference", "Status", "Amount", ""], hist.map(p => [fmtD(p.date), fmtM(p.month), esc(p.ref), chip(p.status), MVR(p.amount), p.status === "Verified" ? `<button class="btn sm" data-a="receipt" data-id="${p.id}">Receipt</button>` : ""]))}</div>`;
};
function invoiceHTML(pid, m) {
  const p = par(pid), ks = kidsOf(DB, pid), due = familyCharges(DB, pid, m), paid = paidBy(DB, pid, m);
  return `<div class="invoice"><div class="hd"><div class="row"><img src="../assets/logo.jpg" alt=""><div><b>Fauzan Academy</b><p class="sm mute">${esc(DB.settings.academy.address)}</p></div></div><div class="right"><b>INVOICE</b><p class="sm mute">INV-${m.replace("-", "")}-${String(pid).slice(0, 8).toUpperCase()}</p></div></div>
  <div class="row sp sm" style="margin-bottom:10px"><span>Billed to <b>${esc(p.name)}</b><br>${esc(p.phone)}</span><span class="right">Period <b>${fmtM(m)}</b><br>Issued ${fmtD(m === CUR ? T : addDays(m + "-28", 3), { day: "numeric", month: "short", year: "numeric" })}</span></div>
  ${tbl(["Student", "Class", "Details", "Fee", "Discount", "Amount"], ks.flatMap(k => billRows(k, m).map(r => [esc(k.name), esc(cls(r.cls).name), esc(r.desc), r.rate, r.disc ? "−" + MVR(r.disc) : "—", MVR(r.net)])))}
  <div style="display:grid;gap:4px;justify-content:end;margin-top:10px;text-align:right"><span>Total <b class="num">${MVR(due)}</b></span><span>Paid <b class="num">${MVR(paid)}</b></span><span style="font-size:18px">Balance <b class="num" style="color:var(--red)">${MVR(Math.max(0, due - paid))}</b></span></div>
  <p class="sm mute" style="margin-top:10px">Monthly classes: a fixed monthly fee; sessions cancelled by the academy, and absences the academy agrees not to charge, come off by their share. Per-session classes: charged for sessions attended (Present${DB.settings.lateCharge ? " or Late" : ""}).</p></div>`;
}

/* ---------- COACH ---------- */
const myClasses = () => DB.classes.filter(k => k.coach === S.user.id).map(k => k.id);
V.coach_home = () => {
  const today = DB.sessions.filter(s => myClasses().includes(s.cls) && s.date === T).sort((a, b) => a.start.localeCompare(b.start));
  const late = DB.sessions.filter(s => myClasses().includes(s.cls) && s.date < T && s.status !== "Cancelled" && !s.submitted);
  return `<div><p class="mute">${fmtD(T, { weekday: "long", day: "numeric", month: "long" })}</p><h1>${tr("Today")}'s Training</h1></div>
  ${late.map(s => `<div class="banner c-bad row sp"><span>Attendance not submitted: ${sessLabel(s)}</span><button class="btn sm" data-a="register" data-id="${s.id}">Mark now</button></div>`).join("")}
  ${today.map(s => { const n = DB.students.filter(x => x.cls === s.cls && x.status === "Active").length; const rep = DB.students.filter(x => x.cls === s.cls && noticeOf(s.id, x.id)); return `<div class="card stack"><div class="row sp"><h2>${esc(cls(s.cls).name)}</h2>${chip(statusOf(s))}</div><p class="mute">${s.start} – ${s.end} · ${esc(s.loc)}${s.note ? " · " + esc(s.note) : ""}</p><p><b>${n}</b> registered students${rep.length ? ` · <span style="color:var(--warn)">${rep.length} reported absent by parents (${rep.map(x => esc(x.name.split(" ")[0]) + ": " + esc(noticeOf(s.id, x.id).r)).join(", ")})</span>` : ""}</p>${s.status === "Cancelled" ? "" : `<button class="btn pri" data-a="register" data-id="${s.id}">${s.submitted ? "View register" : "Open attendance register"}</button>`}</div>`; }).join("") || '<div class="card empty">No training assigned today.</div>'}
  <div class="card"><h3>Coming up</h3><div class="list">${DB.sessions.filter(s => myClasses().includes(s.cls) && s.date > T && s.date <= addDays(T, 4)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).map(s => { const r = DB.students.filter(x => x.cls === s.cls && noticeOf(s.id, x.id)); return `<div class="li"><div class="grow">${sessLabel(s)}${r.length ? `<p class="sm" style="color:var(--warn)">Reported absent: ${r.map(x => esc(x.name) + " (" + esc(noticeOf(s.id, x.id).r) + ")").join(", ")}</p>` : ""}</div>${chip(s.status)}</div>`; }).join("") || '<div class="empty">Nothing in the next few days.</div>'}</div></div>`;
};
function registerView(asAdmin) {
  const s = DB.sessions.find(x => x.id === S.ses); if (!s) return '<div class="empty">Session not found.</div>';
  const list = DB.students.filter(x => x.cls === s.cls && (x.status === "Active" || DB.att[s.id + "|" + x.id]));
  const d = S.drafts[s.id] ||= Object.fromEntries(list.map(x => [x.id, DB.att[s.id + "|" + x.id]?.s || ""]));
  const rs = (S.reasons ||= {})[s.id] ||= Object.fromEntries(list.map(x => { const a = DB.att[s.id + "|" + x.id], nt = noticeOf(s.id, x.id); return [x.id, { r: a?.r || nt?.r || "", n: a?.n || nt?.n || "" }]; }));
  const noReason = list.filter(x => isAbs(d[x.id]) && !rs[x.id]?.r).length;
  const locked = s.submitted && !asAdmin && !S.edit;
  const c = { P: 0, A: 0, L: 0, E: 0, "": 0 }; list.forEach(x => c[d[x.id] || ""]++);
  return `<button class="btn ghost sm" data-a="nav" data-v="${asAdmin ? "attendance" : "home"}" style="justify-self:start">← Back</button>
  <div class="card stack"><div class="row sp"><h2>${esc(cls(s.cls).name)}</h2>${chip(statusOf(s))}</div><p class="mute">${fmtD(s.date, { weekday: "long", day: "numeric", month: "long" })} · ${s.start} – ${s.end} · ${esc(s.loc)}</p>${navigator.onLine ? "" : '<div class="banner c-warn">You are offline. Attendance will be saved on this device and sent when you reconnect.</div>'}${s.pendingSync ? '<div class="banner c-warn">Saved offline — waiting to sync.</div>' : ""}</div>
  <div class="card"><div class="row sp" style="margin-bottom:6px"><h3>Attendance register</h3>${locked ? "" : `<button class="btn sm" data-a="allp">${I("check")} Mark all present</button>`}</div>
  ${list.map(x => { const nt = noticeOf(s.id, x.id), abs = isAbs(d[x.id]); return `<div class="reg-row">${avEdit(x, "student")}<div class="grow"><b>${esc(x.name)}</b><p class="sm mute">${sc(x)}</p>${nt ? `<p class="sm" style="color:var(--warn)">${I("bell")} Parent reported: <b>${esc(nt.r)}</b>${nt.n ? " — " + esc(nt.n) : ""}</p>` : ""}</div><div class="seg" role="group" aria-label="${esc(x.name)}">${["P", "A", "L", "E"].map(k => `<button type="button" data-a="mark" data-st="${x.id}" data-s="${k}" aria-pressed="${d[x.id] === k}" aria-label="${ST[k]}" ${locked ? "disabled" : ""}>${k}</button>`).join("")}</div></div>
  ${abs ? `<div class="reason-row"><label class="sm">Why absent?</label>${reasonSel("r", rs[x.id].r, `data-reason="${x.id}" aria-label="Reason ${esc(x.name)} was absent" ${locked ? "disabled" : ""} ${rs[x.id].r ? "" : 'class="need"'}`)}<input type="text" data-rnote="${x.id}" value="${esc(rs[x.id].n)}" maxlength="200" placeholder="Note (optional)" aria-label="Note" ${locked ? "disabled" : ""}></div>` : ""}`; }).join("")}
  <p class="sm mute" style="margin-top:8px">P = Present · A = Absent · L = Late · E = Excused</p></div>
  <div class="sticky-foot stack"><div class="row sp"><span><b style="color:var(--ok)">${c.P + c.L}</b> present · <b style="color:var(--bad)">${c.A}</b> absent · <b>${c.E}</b> excused · <b>${c[""]}</b> unmarked</span></div>
  ${locked ? `<div class="row"><span class="chip c-ok">Submitted</span><button class="btn sm" data-a="correction">Request correction</button></div>` : `<button class="btn pri" data-a="submitatt" ${c[""] || noReason ? "disabled" : ""}>${asAdmin && s.submitted ? "Save corrections" : "Submit attendance"}</button>${c[""] ? '<p class="sm mute">Mark every student to submit.</p>' : noReason ? `<p class="sm" style="color:var(--bad)">Choose a reason for ${noReason} absent student${noReason > 1 ? "s" : ""}.</p>` : ""}`}</div>`;
}
V.coach_register = () => registerView(false);
V.coach_sessions = () => {
  const mine = DB.sessions.filter(s => myClasses().includes(s.cls) && s.date >= addDays(T, -14) && s.date <= addDays(T, 7)).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  return `<h2>${tr("Sessions")}</h2><div class="card">${tbl(["Session", "Location", "Status", ""], mine.map(s => [sessLabel(s), esc(s.loc), chip(statusOf(s)), s.date <= T && s.status !== "Cancelled" ? `<button class="btn sm" data-a="register" data-id="${s.id}">${s.submitted ? "View" : "Mark"}</button>` : ""]))}</div>`;
};
V.coach_kids = () => {
  const ks = DB.classes.filter(k => myClasses().includes(k.id));
  return `<h2>${tr("My students")}</h2><p class="sm mute">Tap the camera on a picture to add or change a child's profile photo. Parents are told when a new photo is added. Photos are visible only to the academy and the child's family.</p>
  ${ks.map(k => { const kids = DB.students.filter(x => x.cls === k.id && x.status === "Active").sort((a, b) => a.name.localeCompare(b.name)); return `<div class="card stack"><div class="row sp"><h3>${esc(k.name)}</h3><span class="sm mute">${kids.length} students</span></div><div class="kids">${kids.map(x => `<div class="kid">${avEdit(x, "student", "lg")}<b>${esc(x.name)}</b><span class="sm mute">${sc(x)}${DB.photos?.[x.id] ? "" : " · no photo"}</span></div>`).join("") || '<div class="empty">No students yet.</div>'}</div></div>`; }).join("") || '<div class="card empty">You have no classes yet.</div>'}
  <div class="card row">${avEdit({ ...coach(S.user.id), id: S.user.id }, "coach", "lg")}<div class="grow"><b>Your own photo</b><p class="sm mute">Shown to families and on your coach profile in the app.</p></div></div>`;
};
V.coach_mine = () => {
  const cid = S.user.id, ses = DB.sessions.filter(s => s.coach === cid && monOf(s.date) === S.month && s.status !== "Cancelled"), recs = DB.coachAtt.filter(c => c.coach === cid && monOf(getSes(DB, c.ses).date) === S.month);
  const done = recs.filter(r => r.status !== "Absent"), hrs = done.reduce((t, r) => t + r.hours, 0);
  return `<h2>${tr("My attendance")}</h2>${monthTabs()}
  <div class="g3"><div class="card stat"><b>${ses.length}</b><span>Sessions assigned</span></div><div class="card stat"><b>${done.length}</b><span>Conducted</span></div><div class="card stat"><b>${hrs.toFixed(1)}</b><span>Hours worked</span></div><div class="card stat"><b>${recs.filter(r => r.status === "Absent").length}</b><span>Absences</span></div><div class="card stat"><b>${recs.filter(r => r.status === "Late").length}</b><span>Late arrivals</span></div><div class="card stat"><b>${recs.filter(r => !r.approved).length}</b><span>Awaiting approval</span></div></div>
  <div class="card">${tbl(["Session", "Status", "Hours", "Approval"], recs.sort((a, b) => getSes(DB, b.ses).date.localeCompare(getSes(DB, a.ses).date)).map(r => [sessLabel(getSes(DB, r.ses)), chip(r.status), r.hours.toFixed(1), chip(r.approved ? "Approved" : "Awaiting approval")]))}</div><p class="sm mute">Your attendance is confirmed by the academy administrator.</p>`;
};

/* ---------- ADMIN ---------- */
const ANAV = [["", [["overview", "Overview", "grid"], ["inbox", "Inbox", "inbox"]]], ["People", [["regs", "Registrations", "user"], ["students", "Students", "users"], ["parents", "Parents", "users"], ["coaches", "Coaches", "coach"], ["logins", "App logins", "shield"]]],
  ["Training", [["programs", "Programs & classes", "layers"], ["sessions", "Sessions", "cal"], ["attendance", "Student attendance", "clip"], ["absences", "Absences", "user"], ["coachatt", "Coach attendance", "clock"]]],
  ["Money", [["billing", "Billing & invoices", "bill"], ["payments", "Payments", "card"], ["finance", "Income & expenses", "money"], ["reports", "Reports", "chart"]]],
  ["Academy", [["website", "Website", "globe"], ["announce", "Notifications", "megaphone"], ["sms", "SMS messages", "sms"], ["settings", "Settings", "cog"], ["audit", "Audit history", "shield"]]]];
const badge = v => ({ regs: DB.regs.filter(r => r.status === "Pending").length, payments: DB.payments.filter(p => p.status === "Pending").length, coachatt: DB.coachAtt.filter(c => !c.approved).length, absences: pendingAbsences(DB).length, inbox: unread() })[v] || 0;
function adminShell() {
  const title = ANAV.flatMap(g => g[1]).find(x => x[0] === S.view)?.[1] || "Attendance register";
  return `<div class="a-app"><aside class="side ${S.menu ? "open" : ""}" aria-label="Admin menu"><div class="logo"><img src="../assets/logo.jpg" alt=""><b>Fauzan Academy</b></div>
  ${ANAV.map(([g, items]) => `${g ? `<small>${g}</small>` : ""}${items.map(([v, l, ic]) => `<button data-a="nav" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ""}>${I(ic)}<span>${l}</span>${badge(v) ? `<span class="cnt">${badge(v)}</span>` : ""}</button>`).join("")}`).join("")}
  <a href="${LANDING}" style="margin-top:auto;padding:10px;color:#bbb;font-size:13px">View public website ↗</a></aside>
  <div><header class="a-top"><button class="icon-btn menu-btn" data-a="menu" aria-label="Open menu">${I("menu")}</button><div class="t"><h2>${esc(title)}</h2></div><button class="icon-btn" data-a="nav" data-v="inbox" aria-label="Notifications">${I("bell")}${unread() ? `<span class="dot">${unread()}</span>` : ""}</button><button class="av" data-a="account" aria-label="Account" style="border:0;cursor:pointer">AD</button></header>
  <main class="a-main" id="main">${(A[S.view] || A.overview)()}</main></div></div>`;
}
const A = {};
A.inbox = notesView;
A.overview = () => {
  const act = DB.students.filter(s => s.status === "Active").length, todayS = DB.sessions.filter(s => s.date === T && s.status !== "Cancelled");
  const inc = monthTx(CUR, "Income"), exp = monthTx(CUR, "Expense"), ms = months(6).reverse(), mx = Math.max(...ms.flatMap(m => [monthTx(m, "Income"), monthTx(m, "Expense")]), 1);
  return `<div class="kpi"><div class="card"><span class="mute">Active students</span><b>${act}</b></div><div class="card"><span class="mute">Active coaches</span><b>${DB.coaches.filter(c => c.status === "Active").length}</b></div><div class="card"><span class="mute">Today's sessions</span><b>${todayS.length}</b></div><div class="card" data-a="nav" data-v="regs" style="cursor:pointer"><span class="mute">Pending registrations</span><b style="color:var(--red)">${badge("regs")}</b></div></div>
  <div class="card"><h3 style="margin-bottom:10px">Financial overview · ${fmtM(CUR)}</h3><div class="kpi"><div><span class="mute">Income</span><b class="fig num" style="color:var(--ok)">${MVR(inc)}</b></div><div><span class="mute">Expenses</span><b class="fig num">${MVR(exp)}</b></div><div><span class="mute">Net cash ${inc - exp >= 0 ? "surplus" : "deficit"}</span><b class="fig num" style="color:${inc - exp >= 0 ? "var(--ok)" : "var(--bad)"}">${MVR(inc - exp)}</b></div><div><span class="mute">Outstanding fees</span><b class="fig num" style="color:var(--red)">${MVR(outstandingAll())}</b></div></div></div>
  <div class="card"><h3 style="margin-bottom:10px">Quick actions</h3><div class="qa">${[["addstudent", "Add student", "user"], ["addsession", "Create session", "cal"], ["navatt", "Attendance", "clip"], ["navbill", "Create invoice", "bill"], ["addexpense", "Record expense", "money"], ["navann", "Announcement", "megaphone"]].map(([a, l, ic]) => `<button data-a="${a}">${I(ic)}${l}</button>`).join("")}</div></div>
  <div class="g2"><div class="card"><div class="row sp"><h3>Income vs expenses</h3><div class="legend"><span><i style="background:var(--red)"></i>Income</span><span><i style="background:#9b9391"></i>Expenses</span></div></div>
  <div class="chart" role="img" aria-label="Income and expenses for the last six months">${ms.map(m => `<div class="m"><div class="bars"><i style="height:${monthTx(m, "Income") / mx * 100}%;background:var(--red)" title="Income ${MVR(monthTx(m, "Income"))}"></i><i style="height:${monthTx(m, "Expense") / mx * 100}%;background:#9b9391" title="Expenses ${MVR(monthTx(m, "Expense"))}"></i></div><span>${fmtM(m).slice(0, 3)}</span></div>`).join("")}</div></div>
  <div class="card"><h3>Today's sessions</h3>${tbl(["Class", "Time", "Coach", "Status"], DB.sessions.filter(s => s.date === T).map(s => [esc(cls(s.cls).name), s.start + "–" + s.end, esc(coach(s.coach).name), chip(statusOf(s))]))}</div></div>
  <div class="g2"><div class="card"><h3>Needs attention</h3><div class="list">${[["regs", badge("regs") + " registrations to review"], ["payments", badge("payments") + " payment slips to verify"], ["coachatt", badge("coachatt") + " coach attendance records to approve"], ["absences", badge("absences") + " absences to review (charge or not)"], ["sessions", DB.sessions.filter(s => s.date < T && s.status !== "Cancelled" && !s.submitted).length + " sessions without submitted attendance"]].map(([v, t]) => `<div class="li"><span class="grow">${t}</span><button class="btn sm" data-a="nav" data-v="${v}">Open</button></div>`).join("")}</div></div>
  <div class="card"><h3>Recent activity</h3><div class="list">${DB.audit.slice(0, 6).map(a => `<div class="li"><div class="grow"><p>${esc(a.what)}</p><p class="sm mute">${esc(a.who)} · ${esc(a.t)}</p></div></div>`).join("")}</div></div></div>`;
};
A.regs = () => {
  const pend = DB.regs.filter(r => r.status === "Pending"), done = DB.regs.filter(r => r.status !== "Pending");
  return `<p class="mute">Applications from the public website. Approving creates the student, links or creates the parent account and sends an invitation.</p>
  ${pend.map(r => `<div class="card stack"><div class="row sp"><div><h3>${esc(r.student)}</h3><p class="sm mute">${esc(r.program)} · born ${fmtD(r.dob, { day: "numeric", month: "short", year: "numeric" })} · applied ${fmtD(r.date)}</p></div>${chip("Pending")}</div><p class="sm">Parent <b>${esc(r.parent)}</b> · ${esc(r.phone)}${r.email ? " · " + esc(r.email) : ""}</p>${r.notes ? `<p class="sm mute">Notes: ${esc(r.notes)}</p>` : ""}<div class="row"><button class="btn pri sm" data-a="approve" data-id="${r.id}">Approve & assign class</button><button class="btn sm" data-a="reject" data-id="${r.id}">Reject</button></div></div>`).join("") || '<div class="card empty">No pending applications.</div>'}
  ${done.length ? `<div class="card"><h3>Processed</h3>${tbl(["Student", "Program", "Parent", "Status"], done.map(r => [esc(r.student), esc(r.program), esc(r.parent), chip(r.status)]))}</div>` : ""}`;
};
A.students = () => {
  const q = (S.f.q || "").toLowerCase(), fc = S.f.cls || "", fs = S.f.st || "";
  const list = DB.students.filter(s => (!q || (s.name + (s.code || s.id) + par(s.parent).name).toLowerCase().includes(q)) && (!fc || s.cls === fc) && (fs ? s.status === fs : s.status !== "Archived"));
  return `<div class="filters"><input id="fq" data-k="q" placeholder="Search name, ID or parent" value="${esc(S.f.q || "")}" aria-label="Search students">${sel("cls", [["", "All classes"], ...DB.classes.map(k => [k.id, k.name])], fc, 'data-k="cls" aria-label="Class"')}${sel("st", [["", "Active & suspended"], "Active", "Suspended", ["Archived", "Archived (removed)"]], fs, 'data-k="st" aria-label="Status"')}<button class="btn pri" data-a="importxl">${I("upload")} Import from Excel</button><button class="btn pri" data-a="addstudent">${I("plus")} Add student</button></div>
  <div class="card">${tbl(["ID", "Student", "Class", "Parent", "Attendance", "This month", "Status", ""], list.map(s => [sc(s), `<div class="row" style="flex-wrap:nowrap">${avEdit(s, "student")}<b>${esc(s.name)}</b></div>`, esc(cls(s.cls).name), esc(par(s.parent).name), attStats(DB, s.id, CUR).rate + "%", MVR(stuCharges(DB, s.id, CUR)), chip(s.status), rmBtn("student", s)]), i => `class="click" data-a="editstudent" data-id="${list[i].id}"`)}<p class="sm mute" style="padding-top:8px">${list.length} students · click a row to edit, transfer or suspend · the red bin button removes a student${fs === "Archived" ? "" : ' · removed students: choose “Archived” above'}</p></div>`;
};
A.parents = () => {
  const q = (S.f.pq || "").toLowerCase(), arch = S.f.parch === "1", list = DB.parents.filter(p => (arch ? p.status === "Archived" : p.status !== "Archived") && (!q || (p.name + p.phone).toLowerCase().includes(q)));
  return `<div class="filters"><input id="fpq" data-k="pq" placeholder="Search parents" value="${esc(S.f.pq || "")}" aria-label="Search parents"><button class="tab" data-a="filt" data-k="parch" data-v="${arch ? "" : "1"}" aria-pressed="${arch}">${arch ? "Showing removed" : "Show removed"}</button><button class="btn pri" data-a="editparent">${I("plus")} Add parent</button></div>
  <div class="card">${tbl(["Parent", "Phone", "Children", "Outstanding", "Status", ""], list.map(p => [`<b>${esc(p.name)}</b>`, esc(p.phone), esc(kidsOf(DB, p.id).map(k => k.name.split(" ")[0]).join(", ") || "—"), MVR(outstanding(DB, p.id)), chip(p.status), rmBtn("parent", p)]), i => `class="click" data-a="editparent" data-id="${list[i].id}"`)}${list.length ? "" : `<div class="empty">${arch ? "No removed parents." : "No parents yet."}</div>`}</div>`;
};
A.coaches = () => { const arch = S.f.carch === "1"; return `<div class="filters"><button class="tab" data-a="filt" data-k="carch" data-v="${arch ? "" : "1"}" aria-pressed="${arch}">${arch ? "Showing removed" : "Show removed"}</button><button class="btn pri" data-a="editcoach">${I("plus")} Add coach</button></div><div class="grid">${DB.coaches.filter(c => arch ? c.status === "Archived" : c.status !== "Archived").map(c => { const ks = DB.classes.filter(k => k.coach === c.id), h = DB.coachAtt.filter(r => r.coach === c.id && r.status !== "Absent" && monOf(getSes(DB, r.ses).date) === CUR).reduce((t, r) => t + r.hours, 0); return `<div class="card stack click" role="button" tabindex="0" data-a="editcoach" data-id="${c.id}" style="text-align:start;cursor:pointer"><div class="row" style="flex-wrap:nowrap">${avEdit(c, "coach", "lg")}<div class="grow"><h3>${esc(c.name)}</h3><p class="sm mute">${esc(c.phone)}</p><div style="margin-top:4px">${chip(c.status)}</div></div></div><p class="sm">${ks.map(k => esc(k.name)).join(" · ") || "No classes"}</p><p class="sm mute">${h.toFixed(1)} hours this month · ${esc(c.quals.join(", "))}</p><div class="row" style="justify-content:flex-end">${rmBtn("coach", c, true)}</div></div>`; }).join("") || `<div class="card empty">${arch ? "No removed coaches." : "No coaches yet."}</div>`}</div>`; };
A.programs = () => `<div class="filters"><button class="btn pri" data-a="editclass" ${DB.programs.some(p => p.active !== false) ? "" : "disabled"}>${I("plus")} Add class</button><button class="btn" data-a="extend">${I("cal")} Generate sessions (8 weeks)</button><button class="btn" data-a="addprogram">${I("plus")} Add program</button></div>
  <p class="sm mute">Program → classes → training sessions. Each class has its own fee per attended session. Changing a fee applies to future sessions only; past charges keep their original rate.</p>
  ${DB.programs.map(p => { const active = p.active !== false, classes = DB.classes.filter(k => k.prog === p.id); return `<div class="card"><div class="row sp" style="margin-bottom:6px"><div><h3>${esc(p.name)}</h3>${active ? "" : '<span class="chip">Removed</span>'}</div><div class="row"><button class="btn sm" data-a="programedit" data-id="${esc(p.id)}">Edit</button><button class="btn sm ${active ? "danger-ghost" : ""}" data-a="programstatus" data-id="${esc(p.id)}" data-on="${active ? "" : "1"}">${active ? "Remove" : "Restore"}</button></div></div>${tbl(["Class", "Coach", "Schedule", "Location", "Students", "Fee", ""], classes.map(k => [`<b>${esc(k.name)}</b>${k.active === false ? ' <span class="chip">Removed</span>' : ""}`, esc(coach(k.coach).name), k.days.map(d => DAYS[d]).join(", ") + " · " + k.start + "–" + k.end, esc(k.loc), DB.students.filter(s => s.cls === k.id && s.status === "Active").length, feeText(k), `<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm" data-a="editclass" data-id="${esc(k.id)}">Edit</button><button class="btn sm ${k.active === false ? "" : "danger-ghost"}" data-a="classstatus" data-id="${esc(k.id)}" data-on="${k.active === false ? "1" : ""}">${k.active === false ? "Restore" : "Remove"}</button></div>`]), i => `class="click" data-a="editclass" data-id="${esc(classes[i].id)}"`)}</div>`; }).join("")}`;
A.sessions = () => {
  const start = addDays(T, S.week * 7 - dow(T)), end = addDays(start, 6), fc = S.f.scls || "";
  const list = DB.sessions.filter(s => s.date >= start && s.date <= end && (!fc || s.cls === fc)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  return `<div class="filters"><button class="btn" data-a="week" data-d="-1">‹</button><b>${fmtD(start)} – ${fmtD(end, { day: "numeric", month: "short", year: "numeric" })}</b><button class="btn" data-a="week" data-d="1">›</button>${sel("scls", [["", "All classes"], ...DB.classes.map(k => [k.id, k.name])], fc, 'data-k="scls" aria-label="Class"')}<button class="btn pri" data-a="addsession" ${activeClasses().length ? "" : "disabled"}>${I("plus")} Create session</button></div>
  <div class="card">${tbl(["Date", "Class", "Time", "Coach", "Location", "Marked", "Status", ""], list.map(s => { const n = DB.students.filter(x => x.cls === s.cls && x.status === "Active").length, mk = Object.values(DB.att).filter(a => a.ses === s.id).length; return [fmtD(s.date, { weekday: "short", day: "numeric", month: "short" }), esc(cls(s.cls).name), s.start + "–" + s.end, esc(coach(s.coach).name), esc(s.loc) + (s.note ? `<br><span class="sm mute">${esc(s.note)}</span>` : ""), s.status === "Cancelled" ? "—" : mk + "/" + n, chip(statusOf(s)), s.status === "Cancelled" ? "" : `<div class="row" style="gap:6px;flex-wrap:nowrap">${s.date <= T ? `<button class="btn sm" data-a="aregister" data-id="${s.id}">Register</button>` : ""}${!s.submitted ? `<button class="btn sm" data-a="cancelses" data-id="${s.id}">Cancel</button>` : ""}</div>`]; }))}</div>`;
};
A.attendance = () => {
  const d = S.f.adate || T, list = DB.sessions.filter(s => s.date === d);
  return `<div class="filters"><label class="row">Date <input type="date" data-k="adate" id="fadate" value="${d}" max="${T}" style="max-width:200px"></label></div><p class="sm mute">Pick a session to review or correct its register. Corrections update the parent and student portals and billing automatically and are recorded in the audit history.</p>
  <div class="grid">${list.map(s => `<button class="card stack" style="text-align:start;cursor:pointer" data-a="aregister" data-id="${s.id}" ${s.status === "Cancelled" ? "disabled" : ""}><div class="row sp"><h3>${esc(cls(s.cls).name)}</h3>${chip(statusOf(s))}</div><p class="sm mute">${s.start}–${s.end} · ${esc(coach(s.coach).name)}</p></button>`).join("") || '<div class="card empty">No sessions on this date.</div>'}</div>`;
};
A.register = () => registerView(true);
A.absences = () => {
  const f = S.f.absf || "pending", M = S.month;
  const all = Object.values(DB.att).filter(a => isAbs(a.s)).map(a => ({ a, s: getSes(DB, a.ses), k: DB.students.find(x => x.id === a.stu) })).filter(x => x.s && x.k && x.s.status !== "Cancelled" && isMonthly(DB, x.s.cls));
  const list = all.filter(x => f === "pending" ? !x.a.dec : monOf(x.s.date) === M).sort((a, b) => b.s.date.localeCompare(a.s.date));
  const share = x => { const n = sesInMonth(DB, x.s.cls, monOf(x.s.date)).length; return n ? x.s.rate / n : 0; };
  const upcoming = Object.values(DB.notices || {}).map(n => ({ n, s: getSes(DB, n.ses), k: DB.students.find(x => x.id === n.stu) })).filter(x => x.s && x.k && !x.s.submitted && x.s.date >= T).sort((a, b) => a.s.date.localeCompare(b.s.date));
  return `<div class="tabs"><button class="tab" data-a="filt" data-k="absf" data-v="pending" aria-pressed="${f === "pending"}">Needs review (${all.filter(x => !x.a.dec).length})</button><button class="tab" data-a="filt" data-k="absf" data-v="month" aria-pressed="${f === "month"}">By month</button></div>${f === "month" ? monthTabs() : ""}
  <p class="sm mute">For classes with a monthly fee, absences are charged unless you choose <b>Don't charge</b>. Each absence is worth its share of the month's fee; sessions the academy cancels are never charged. Parents are told when an absence is not charged.</p>
  <div class="card">${tbl(["Date", "Student", "Class", "Reason", "Share of fee", "Decision"], list.map(x => [fmtD(x.s.date, { weekday: "short", day: "numeric", month: "short" }), `<b>${esc(x.k.name)}</b><br><span class="sm mute">${esc(par(x.k.parent).name || "")}</span>`, esc(cls(x.s.cls).name), `<b>${esc(x.a.r || "No reason given")}</b>${x.a.n ? `<br><span class="sm mute">${esc(x.a.n)}</span>` : ""}`, MVR(share(x)),
    `<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm${x.a.dec === "charge" ? " pri" : ""}" data-a="absdec" data-ses="${x.s.id}" data-stu="${x.k.id}" data-c="1" aria-pressed="${x.a.dec === "charge"}">Charge</button><button class="btn sm${x.a.dec === "waive" ? " pri" : ""}" data-a="absdec" data-ses="${x.s.id}" data-stu="${x.k.id}" data-c="" aria-pressed="${x.a.dec === "waive"}">Don't charge</button></div>`]))}
  ${list.length ? "" : `<div class="empty">${f === "pending" ? "All absences are reviewed. 🎉" : "No absences this month."}</div>`}</div>
  <div class="card"><h3>Absences reported by parents (upcoming)</h3><div class="list">${upcoming.map(x => `<div class="li"><div class="grow"><b>${esc(x.k.name)}</b> · ${esc(cls(x.s.cls).name)} · ${fmtD(x.s.date, { weekday: "short", day: "numeric", month: "short" })}<p class="sm mute">${esc(x.n.r)}${x.n.n ? " — " + esc(x.n.n) : ""}</p></div></div>`).join("") || '<div class="empty">None reported.</div>'}</div></div>`;
};
A.coachatt = () => {
  const pend = DB.coachAtt.filter(c => !c.approved), M = S.month;
  return `<div class="card"><h3>Awaiting approval</h3>${tbl(["Coach", "Session", "Hours", "Status", ""], pend.map(c => [esc(coach(c.coach).name), sessLabel(getSes(DB, c.ses)), c.hours.toFixed(1), sel("st", ["Present", "Late", "Absent"], c.status, `data-ca="${c.id}" aria-label="Status"`), `<button class="btn pri sm" data-a="approveca" data-id="${c.id}">Approve</button>`]))}</div>
  ${monthTabs()}<div class="card"><h3>Monthly summary</h3>${tbl(["Coach", "Assigned", "Conducted", "Late", "Absent", "Hours"], DB.coaches.map(co => { const ses = DB.sessions.filter(s => s.coach === co.id && monOf(s.date) === M && s.status !== "Cancelled" && s.date <= T), r = DB.coachAtt.filter(c => c.coach === co.id && monOf(getSes(DB, c.ses).date) === M); return [`<b>${esc(co.name)}</b>`, ses.length, r.filter(x => x.status !== "Absent").length, r.filter(x => x.status === "Late").length, r.filter(x => x.status === "Absent").length, r.filter(x => x.status !== "Absent").reduce((t, x) => t + x.hours, 0).toFixed(1)]; }))}</div>`;
};
A.billing = () => {
  const m = S.month, rows = DB.students.flatMap(s => billRows(s, m).map(r => ({ s, r })));
  const tot = r2(rows.reduce((t, x) => t + x.r.net, 0)), fam = DB.parents.filter(p => familyCharges(DB, p.id, m) > 0);
  return `${monthTabs()}<div class="card row sp"><div><span class="mute">Charges for ${fmtM(m)}</span><br><b class="big num">${MVR(tot)}</b></div><button class="btn pri" data-a="sendinv" ${DB.invoicesSent[m] ? "disabled" : ""}>${DB.invoicesSent[m] ? "Invoices sent ✓" : `${I("send")} Generate & send ${fam.length} invoices`}</button></div>
  <div class="card row sp"><div><b>Fee reminders</b><p class="sm mute">${(() => { const n = DB.parents.filter(p => p.status === "Active" && outstanding(DB, p.id) > 0).length, c = DB.settings.sms || {}; return `${n} ${n === 1 ? "family has" : "families have"} a balance due. ${c.enabled ? `Automatic reminders go out on day ${c.reminder_start_day || 1} and ${c.reminder_days_before_end ?? 3} days before month end.` : "SMS is off — reminders go in the app only."}`; })()}</p></div><button class="btn" data-a="feeremind">${I("bell")} Send reminders now</button></div>
  <div class="card"><h3>Family bills</h3>${tbl(["Parent", "Children", "Charges", "Paid", "Status", ""], fam.map(p => { const [st] = billStatus(DB, p.id, m); return [`<b>${esc(p.name)}</b>`, esc(kidsOf(DB, p.id).map(k => k.name.split(" ")[0]).join(", ")), MVR(familyCharges(DB, p.id, m)), MVR(paidBy(DB, p.id, m)), chip(st), `<button class="btn sm" data-a="invoice" data-m="${m}" data-p="${p.id}">Invoice</button>`]; }))}</div>
  <div class="card"><h3>Per-student charges</h3>${tbl(["Student", "Class", "Details", "Fee", "Discount", "Net"], rows.map(({ s, r }) => [esc(s.name), esc(cls(r.cls).name), esc(r.desc), r.rate, r.disc ? `${s.discount}%` : "—", MVR(r.net)]))}</div>
  <div class="card"><h3>Billing rules</h3>${tbl(["", "Monthly-fee classes", "Per-session classes"], [["Present / Late", "Included in the monthly fee", "Session fee" + (DB.settings.lateCharge ? "" : " (Late: no charge)")], ["Absent / Excused", "Charged, unless you choose “Don't charge” in Absences", "No charge"], ["Session cancelled by the academy", "Comes off the fee (its share of the month)", "No charge"], ["Joined or left mid-month", "Only sessions while enrolled", "Sessions attended"]])}<p class="sm mute" style="padding-top:8px">The monthly fee is shared equally over that month's sessions. Each attendance record is stored once per student per session, so a register can be corrected without duplicate charges. Fees are saved on each session when it is created, so a fee change applies to future sessions only.</p></div>`;
};
A.payments = () => {
  const pend = DB.payments.filter(p => p.status === "Pending"), fs = S.f.ps || "", hist = DB.payments.filter(p => p.status !== "Pending" && (!fs || p.status === fs)).sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="filters"><button class="btn pri" data-a="recordpay">${I("plus")} Record cash payment</button></div>
  <div class="card"><h3>Slips to verify</h3>${pend.map(p => `<div class="li"><div class="av">${ini(par(p.parent).name)}</div><div class="grow"><b>${esc(par(p.parent).name)}</b> · <span class="num">${MVR(p.amount)}</span><p class="sm mute">For ${fmtM(p.month)} · ref ${esc(p.ref)} · ${esc(p.proof)} · uploaded ${fmtD(p.date)}</p></div>${p.proofPath || p.proof ? `<button class="btn sm" data-a="viewslip" data-id="${p.id}">${I("doc")} View slip</button>` : ""}<button class="btn pri sm" data-a="verify" data-id="${p.id}">Verify</button><button class="btn sm" data-a="rejectpay" data-id="${p.id}">Reject</button></div>`).join("") || '<div class="empty">No slips waiting.</div>'}</div>
  <div class="card"><div class="row sp"><h3>History</h3>${sel("ps", [["", "All"], "Verified", "Rejected"], fs, 'data-k="ps" aria-label="Status" style="width:auto"')}</div>${tbl(["Date", "Parent", "For", "Method", "Reference", "Status", "Amount", ""], hist.slice(0, 80).map(p => [fmtD(p.date), esc(par(p.parent).name), fmtM(p.month), esc(p.method), esc(p.ref), chip(p.status), MVR(p.amount), `<div class="row" style="gap:6px;flex-wrap:nowrap">${p.proofPath || p.proof ? `<button class="btn sm" data-a="viewslip" data-id="${p.id}">Slip</button>` : ""}${p.receipt ? `<button class="btn sm" data-a="receipt" data-id="${p.id}">Receipt</button>` : ""}</div>`]))}</div>`;
};
const INC = ["Training fees", "Registration fees", "Sponsorships", "Donations", "Uniform sales", "Training camps", "Event income", "Other income"];
const EXP = ["Coach salaries", "Staff salaries", "Sports equipment", "Ground rental", "Electricity and water", "Transportation", "Competition expenses", "Maintenance and other expenses"];
A.finance = () => {
  const m = S.month, ft = S.f.tt || "", list = DB.tx.filter(t => monOf(t.date) === m && (!ft || t.type === ft)).sort((a, b) => b.date.localeCompare(a.date));
  const inc = monthTx(m, "Income"), exp = monthTx(m, "Expense");
  const cats = (type, names) => { const tot = names.map(n => [n, DB.tx.filter(t => t.type === type && t.cat === n && monOf(t.date) === m).reduce((a, t) => a + t.amount, 0)]).filter(x => x[1]); const mx = Math.max(...tot.map(x => x[1]), 1); return tot.map(([n, v]) => `<div><div class="row sp sm"><span>${n}</span><b class="num">${MVR(v)}</b></div><div class="bar"><i style="width:${v / mx * 100}%;background:${type === "Income" ? "var(--red)" : "#9b9391"}"></i></div></div>`).join("") || '<p class="mute">None</p>'; };
  return `<div class="filters">${monthTabs(6)}</div><div class="kpi" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="card"><span class="mute">Income</span><b class="num" style="color:var(--ok)">${MVR(inc)}</b></div><div class="card"><span class="mute">Expenses</span><b class="num">${MVR(exp)}</b></div><div class="card"><span class="mute">Net</span><b class="num" style="color:${inc - exp >= 0 ? "var(--ok)" : "var(--bad)"}">${MVR(inc - exp)}</b></div></div>
  <div class="g2"><div class="card stack"><h3>Income by category</h3>${cats("Income", INC)}</div><div class="card stack"><h3>Expenses by category</h3>${cats("Expense", EXP)}</div></div>
  <div class="card"><div class="row sp"><h3>Transactions</h3><div class="row">${sel("tt", [["", "All"], "Income", "Expense"], ft, 'data-k="tt" aria-label="Type" style="width:auto"')}<button class="btn sm" data-a="csv">Download Excel</button><button class="btn pri sm" data-a="addexpense">${I("plus")} Add transaction</button></div></div>${tbl(["Date", "Type", "Category", "Description", "Method", "Reference", "Amount"], list.map(t => [fmtD(t.date), `<span class="chip ${t.type === "Income" ? "c-ok" : ""}">${t.type}</span>`, esc(t.cat), esc(t.desc) + (t.file ? (API.live ? ` <button class="btn sm" data-a="viewslip" data-b="receipts" data-path="${esc(t.file)}">📎 Receipt</button>` : ` <span class="sm mute">📎</span>`) : ""), esc(t.method), esc(t.ref), MVR(t.amount)]))}</div>`;
};
A.reports = () => {
  const tab = S.rtab, tabs = `<div class="tabs">${[["att", "Attendance"], ["fin", "Financial"], ["enr", "Enrollment"]].map(([v, l]) => `<button class="tab" data-a="rtab" data-v="${v}" aria-pressed="${tab === v}">${l}</button>`).join("")}</div>`;
  let body = "";
  if (tab === "att") body = `${monthTabs()}<div class="card"><h3>Attendance by class · ${fmtM(S.month)}</h3>${tbl(["Class", "Sessions held", "Records", "Present", "Absent", "Rate"], DB.classes.map(k => { const ss = DB.sessions.filter(s => s.cls === k.id && monOf(s.date) === S.month && s.submitted), r = Object.values(DB.att).filter(a => ss.some(s => s.id === a.ses)), p = r.filter(a => a.s === "P" || a.s === "L").length; return [esc(k.name), ss.length, r.length, p, r.filter(a => a.s === "A").length, r.length ? Math.round(p / r.length * 100) + "%" : "—"]; }))}</div>
   <div class="card"><h3>Lowest attendance this month</h3>${tbl(["Student", "Class", "Rate", "Absent"], DB.students.filter(s => s.status === "Active").map(s => ({ s, a: attStats(DB, s.id, S.month) })).filter(x => x.a.total).sort((a, b) => a.a.rate - b.a.rate).slice(0, 6).map(({ s, a }) => [esc(s.name), esc(cls(s.cls).name), a.rate + "%", a.absent]))}</div>`;
  if (tab === "fin") body = `<div class="card">${tbl(["Month", "Income", "Expenses", "Net", "Charges billed"], months(6).map(m => [fmtM(m), MVR(monthTx(m, "Income")), MVR(monthTx(m, "Expense")), MVR(monthTx(m, "Income") - monthTx(m, "Expense")), MVR(billedIn(m))]))}</div>`;
  if (tab === "enr") body = `<div class="card">${tbl(["Program", "Classes", "Active", "Suspended", "Joined this month"], DB.programs.map(p => { const ks = DB.classes.filter(k => k.prog === p.id).map(k => k.id), ss = DB.students.filter(s => ks.includes(s.cls)); return [esc(p.name), ks.length, ss.filter(s => s.status === "Active").length, ss.filter(s => s.status === "Suspended").length, ss.filter(s => monOf(s.joined) === CUR).length]; }))}</div>`;
  return `<div class="row sp">${tabs}<div class="row"><button class="btn sm" data-a="csv">Download Excel</button><button class="btn sm" data-a="pdf">Download PDF</button></div></div>${body}`;
};
const fbCard = () => { const c = DB.settings.fb || {}, albums = S.fbAlbums, wait = (DB.site || []).filter(i => i.fb && !i.published).length;
  const opts = [["", "All photos the page posts"], ...(albums || []).map(a => [a.id, `${a.name} (${a.count})`])];
  if (c.album && !opts.some(o => o[0] === c.album)) opts.push([c.album, c.album_name || "Chosen album"]);
  const when = c.last_sync ? new Date(c.last_sync).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  return `<form class="card stack" data-f="fb"><div class="row sp"><h3>Facebook photo sync</h3><label class="row"><input type="checkbox" name="enabled" ${c.enabled ? "checked" : ""}> <b>Sync on</b></label></div>
  <p class="sm mute">New photos from ${c.page_name ? `<b>${esc(c.page_name)}</b>` : "the academy's Facebook page"} are copied into this gallery every hour. Photos you delete here are never copied again.</p>
  ${c.last_error ? `<p class="sm" style="color:var(--bad)">Last sync failed: ${esc(c.last_error)}</p>` : when ? `<p class="sm mute">Last sync ${esc(when)} · ${c.last_added || 0} new${wait ? ` · <b>${wait} waiting for approval</b>` : ""}</p>` : ""}
  <div class="g2">${field("Photos from", `<div class="row" style="gap:6px">${sel("album", opts, c.album || "", 'class="grow"')}<button class="btn sm" type="button" data-a="fbalbums">Load albums</button></div>`)}<label class="row" style="align-self:end"><input type="checkbox" name="approve" ${c.approve !== false ? "checked" : ""}> New photos wait for my approval before showing</label></div>
  <p class="sm mute">Tip: create a “Website” album on Facebook and choose it here, so flyers and notices stay off the website. Keep approval on if photos show children.</p>
  <div class="row" style="gap:8px"><button class="btn pri" type="submit">Save</button><button class="btn" type="button" data-a="fbsync" ${c.enabled ? "" : "disabled"}>Sync now</button></div></form>`; };
const KINDS = [["event", "Events"], ["post", "Live feed"], ["achievement", "Achievements"], ["history", "History"], ["coach", "Coach profiles"], ["sponsor", "Sponsors"], ["gallery", "Gallery"], ["value", "Values"], ["program", "Programs"]];
const COPY_FIELDS = [["sponsors_title","Sponsors heading",80],["sponsors_intro","Sponsors introduction",300,true],["about_title","About heading",80],["about_body","About text",700,true],["about_note","About note",400,true],["vision_title","Vision heading",80],["vision_body","Vision text",400,true],["founded_year","Founded year",4],["programs_title","Programs heading",80],["programs_intro","Programs introduction",300,true],["events_title","Events heading",80],["events_intro","Events introduction",300,true],["history_title","History heading",80],["history_intro","History introduction",300,true],["achievements_title","Achievements heading",80],["achievements_intro","Achievements introduction",300,true],["coaches_title","Coaches heading",80],["coaches_intro","Coaches introduction",300,true],["feed_title","Live feed heading",80],["feed_intro","Live feed introduction",300,true],["gallery_title","Gallery heading",80],["gallery_intro","Gallery introduction",300,true],["contact_title","Contact heading",80],["contact_intro","Contact introduction",300,true],["register_title","Registration heading",80],["register_intro","Registration introduction",400,true],["register_step1","Registration step 1",200,true],["register_step2","Registration step 2",200,true],["register_step3","Registration step 3",200,true],["registration_closed_title","Closed registration heading",80],["registration_closed_intro","Closed registration text",300,true],["enrollment_notice","Enrollment notice",100]];
const THEMES = [["#a10c2f", "Crimson (logo)"], ["#c8102e", "Bright red"], ["#7a0a2a", "Maroon"], ["#0b4f8a", "Ocean blue"], ["#1d3a8a", "Royal blue"], ["#0d6b4f", "Emerald"], ["#5b2a86", "Purple"], ["#1f1f1f", "Black"]];
const SECTIONS = { sponsors: "Sponsors banner", stats: "Numbers strip", about: "About us", programs: "Programs", events: "Upcoming events", history: "Our history", achievements: "Achievements", coaches: "Coaches", feed: "Live feed", gallery: "Gallery slideshow", contact: "Contact us" };
const MOVABLE = ["about", "programs", "events", "history", "achievements", "coaches", "feed", "gallery"];
const wset = () => { const w = DB.settings.website || {}; const ord = (w.order || []).filter(x => MOVABLE.includes(x)); MOVABLE.forEach(x => ord.includes(x) || ord.push(x)); return { ...w, order: ord, sections: w.sections || {}, social: w.social || {}, copy: w.copy || {} }; };
A.website = () => {
  const w = wset(), t = S.f.wt || "home", k = S.f.wk || "event", items = (DB.site || []).filter(i => i.kind === k).sort((a, b) => a.sort - b.sort || String(b.date).localeCompare(String(a.date)));
  const tabs = `<div class="tabs">${[["home", "Home page"], ["look", "Look & layout"], ["contact", "Contact & social"], ["content", "Content"]].map(([v, l]) => `<button class="tab" data-a="filt" data-k="wt" data-v="${v}" aria-pressed="${t === v}">${l}</button>`).join("")}<a class="btn sm" href="${LANDING}" target="_blank" rel="noopener" style="margin-inline-start:auto">${I("ext")} View website</a></div>`;
  const save = '<button class="btn pri" type="submit" style="justify-self:start">Save</button>';
  const coachContent = k === "coach" ? `<p class="sm mute">All academy coaches are listed here. Choose <b>Show</b> to publish a coach profile, or <b>Hide</b> to remove it from the website.</p>${tbl(["Academy coach", "Qualifications", "Website", ""], [...DB.coaches].sort((a, b) => a.name.localeCompare(b.name)).map(c => {
    const profile = (DB.site || []).find(i => i.kind === "coach" && i.coach_id === c.id);
    const visibility = chip(profile?.published ? "Shown" : "Hidden");
    const toggle = profile ? `<button class="btn sm${profile.published ? "" : " pri"}" data-a="siteshow" data-id="${profile.id}" data-on="${profile.published ? "" : "1"}">${profile.published ? "Hide" : "Show"}</button>` : `<button class="btn pri sm" data-a="publishcoach" data-id="${c.id}">Show</button>`;
    return [`<b>${esc(c.name)}</b><br><span class="sm mute">${esc(c.status)}</span>`, esc((c.quals || []).join(" · ") || "—"), visibility, `<div class="row" style="gap:6px;flex-wrap:nowrap">${toggle}<button class="btn sm" data-a="siteitem" ${profile ? `data-id="${profile.id}"` : `data-coach-id="${c.id}"`}>${profile ? "Edit profile" : "Set up profile"}</button>${profile ? `<button class="btn sm" data-a="sitedel" data-id="${profile.id}">Delete</button>` : ""}</div>`];
  }))}${items.filter(i => !i.coach_id).length ? `<h3>Other coach profiles</h3>${tbl(["Title", "Category", "Shown", ""], items.filter(i => !i.coach_id).map(i => [`<b>${esc(i.title)}</b>`, esc(i.category || "—"), chip(i.published ? "Shown" : "Hidden"), `<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm${i.published ? "" : " pri"}" data-a="siteshow" data-id="${i.id}" data-on="${i.published ? "" : "1"}">${i.published ? "Hide" : "Show"}</button><button class="btn sm" data-a="siteitem" data-id="${i.id}">Edit</button><button class="btn sm" data-a="sitedel" data-id="${i.id}">Delete</button></div>`]))}` : ""}` : null;
  const copyFields = COPY_FIELDS.map(([key, label, max, area]) => area ? field(label, `<textarea name="copy_${key}" maxlength="${max}">${esc(w.copy[key] || "")}</textarea>`) : inp(label, `copy_${key}`, w.copy[key] || "", "text", `maxlength="${max}"`)).join("");
  const home = `<form class="card stack" data-f="website" data-part="home"><h3>Cover</h3>
    <div class="g2">${inp("Name, first line", "title1", w.title1 || "", "text", 'maxlength="24" placeholder="Fauzan"')}${inp("Name, second line (in colour)", "title2", w.title2 || "", "text", 'maxlength="24" placeholder="Academy"')}</div>
    ${inp("Slogan", "slogan", w.slogan || "", "text", 'maxlength="80" placeholder="Let’s bring the best in you"')}${field("Mission", `<textarea name="mission" maxlength="400" placeholder="Our mission is…">${esc(w.mission || "")}</textarea>`)}
    <div class="g2">${inp("Main button", "cta", w.cta || "", "text", 'maxlength="24" placeholder="Enroll now"')}${inp("Second button", "cta2", w.cta2 || "", "text", 'maxlength="24" placeholder="View programs"')}</div>
    ${inp("Values line", "values", w.values || "", "text", 'maxlength="120" placeholder="Discipline · Teamwork · Confidence · Fitness · Excellence"')}
    <h3>Announcement banner</h3><div class="g2">${inp("Text (optional)", "banner", w.banner || "", "text", 'maxlength="90" placeholder="e.g. Winter camp registration now open"')}${inp("Hide automatically after", "banner_until", w.banner_until || "", "date")}</div>
    <label class="row"><input type="checkbox" name="enrollment" ${w.enrollment !== false ? "checked" : ""}> Show “Enrollment open” and accept online registrations</label>
    <label class="row"><input type="checkbox" name="show_intro" ${w.show_intro !== false ? "checked" : ""}> Play the logo intro when the website opens</label>
    <h3>Homepage section text</h3><p class="sm mute">Edit headings and introductory text. Each section can be hidden under Look &amp; layout.</p><div class="g2">${copyFields}</div>
    <p class="sm mute">Text fields are saved to the website settings. A blank heading or description is omitted from the public page.</p>${save}</form>`;
  const look = `<form class="card stack" data-f="website" data-part="look"><h3>Colour theme</h3><p class="sm mute">Changes the main colour of the website: buttons, cover, highlights.</p>
    <div class="swatches">${THEMES.map(([c, l]) => `<label class="sw" title="${l}"><input type="radio" name="theme" value="${c}" ${w.theme === c || (!w.theme && c === "#a10c2f") ? "checked" : ""}><i style="background:${c}"></i><span>${l}</span></label>`).join("")}<label class="sw" title="Custom"><input type="radio" name="theme" value="custom" ${w.theme && !THEMES.some(x => x[0] === w.theme) ? "checked" : ""}><input type="color" name="custom" value="${esc(w.theme && !THEMES.some(x => x[0] === w.theme) ? w.theme : "#a10c2f")}" aria-label="Custom colour"><span>Custom</span></label></div>
    <p class="sm mute">Pick a dark, strong colour so white text on it stays easy to read.</p>
    <h3>Sections</h3><p class="sm mute">Switch sections on or off, and use the arrows to change their order on the page.</p>
    <div class="list">${["sponsors", "stats"].map(x => secRow(w, x)).join("")}${w.order.map((x, i) => secRow(w, x, i)).join("")}${secRow(w, "contact")}</div>
    <h3>Gallery slideshow</h3><div class="g2">${inp("Seconds per photo", "gallery_speed", w.gallery_speed || 6, "number", 'min="3" max="15"')}<label class="row" style="align-self:end"><input type="checkbox" name="gallery_autoplay" ${w.gallery_autoplay !== false ? "checked" : ""}> Play automatically</label></div>
    ${save}</form>`;
  const sw = w.social;
  const contact = `<form class="card stack" data-f="website" data-part="contact"><h3>Contact</h3><p class="sm mute">Phone, WhatsApp, email and address are set in <button class="linkbtn" type="button" data-a="nav" data-v="settings">Settings</button>.</p>
    ${inp("Opening hours", "hours", w.hours || "", "text", 'maxlength="120" placeholder="Reach us any day from 8am to 8pm"')}${inp("Google Maps link", "map", w.map || "", "url", 'placeholder="https://maps.app.goo.gl/…"')}
    <h3>Social media</h3><p class="sm mute">Shown as buttons in the contact section and footer. Only links to these services are accepted.</p>
    <div class="g2">${inp("Facebook page", "facebook", sw.facebook || "", "url", 'placeholder="https://www.facebook.com/…"')}${inp("Instagram", "instagram", sw.instagram || "", "url", 'placeholder="https://www.instagram.com/…"')}${inp("TikTok", "tiktok", sw.tiktok || "", "url", 'placeholder="https://www.tiktok.com/@…"')}${inp("YouTube", "youtube", sw.youtube || "", "url", 'placeholder="https://www.youtube.com/@…"')}${inp("X (Twitter)", "x", sw.x || "", "url", 'placeholder="https://x.com/…"')}</div>
    <h3>Footer</h3>${field("Short description", `<textarea name="footer" maxlength="200" placeholder="Football, handball, swimming, athletics and wellness training for young athletes.">${esc(w.footer || "")}</textarea>`)}${save}</form>`;
  const programContent = k === "program" ? `<p class="sm mute">Programs shown here come from the Programs table. Website details and visibility are saved with each program.</p>${tbl(["Program", "Ages", "Description", "Website", ""], [...DB.programs].sort((a,b) => a.name.localeCompare(b.name)).map(p => {
    const active = p.active !== false, shown = active && p.website_visible !== false;
    return [`<b>${esc(p.name)}</b>`, esc(p.website_age_range || "—"), esc(p.website_description || "—"), chip(shown ? "Shown" : active ? "Hidden" : "Inactive"), `<div class="row" style="gap:6px;flex-wrap:nowrap">${active ? `<button class="btn sm${shown ? "" : " pri"}" data-a="programshow" data-id="${p.id}" data-on="${shown ? "" : "1"}">${shown ? "Hide" : "Show"}</button>` : ""}<button class="btn sm" data-a="programedit" data-id="${p.id}">Edit</button></div>`];
  }))}` : null;
  const contentCard = `  ${k === "gallery" ? fbCard() : ""}<div class="card stack"><div class="row sp"><h3>Website content</h3>${k === "program" ? `<button class="btn pri sm" data-a="programedit">${I("plus")} Add program</button>` : `<button class="btn pri sm" data-a="siteitem" data-kind="${k}">${I("plus")} Add ${esc(KINDS.find(x => x[0] === k)[1].replace(/s$/, "").toLowerCase())}</button>`}</div>
  <div class="tabs">${KINDS.map(([v, l]) => `<button class="tab" data-a="filt" data-k="wk" data-v="${v}" aria-pressed="${k === v}">${l} (${v === "coach" ? DB.coaches.length : v === "program" ? DB.programs.length : (DB.site || []).filter(i => i.kind === v).length})</button>`).join("")}</div>
  ${k === "program" ? programContent : coachContent ?? tbl(["Title", "Date", "Category", "Image", "Shown", ""], items.map(i => [`<b>${esc(i.title)}</b>${i.fb ? ' <span class="chip c-info">Facebook</span>' : ""}<br><span class="sm mute">${esc((i.body || "").slice(0, 90))}</span>`, i.date ? fmtD(i.date, { day: "numeric", month: "short", year: "numeric" }) : "—", esc(i.category || "—"), i.image ? "✓" : "—", i.published ? chip("Shown") : i.fb ? '<span class="chip c-warn pulse">Waiting for approval</span>' : chip("Hidden"), `<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm${i.published ? "" : " pri"}" data-a="siteshow" data-id="${i.id}" data-on="${i.published ? "" : "1"}">${i.published ? "Hide" : "Show"}</button><button class="btn sm" data-a="siteitem" data-id="${i.id}">Edit</button><button class="btn sm" data-a="sitedel" data-id="${i.id}">Delete</button></div>`]))}
  <p class="sm mute">Programs and class schedules come from Programs & classes. Only photos of children whose parents gave publishing consent should be added to the gallery.</p></div>`;
  return tabs + ({ home, look, contact, content: contentCard })[t];
};
const secRow = (w, x, i) => `<div class="li"><label class="row grow"><input type="checkbox" name="sec_${x}" ${w.sections[x] !== false ? "checked" : ""}> ${SECTIONS[x]}</label>${i == null ? '<span class="sm mute">fixed place</span>' : `<button class="icon-btn sm" type="button" data-a="secmove" data-v="${x}" data-d="-1" aria-label="Move ${SECTIONS[x]} up" ${i === 0 ? "disabled" : ""}>↑</button><button class="icon-btn sm" type="button" data-a="secmove" data-v="${x}" data-d="1" aria-label="Move ${SECTIONS[x]} down" ${i === MOVABLE.length - 1 ? "disabled" : ""}>↓</button>`}</div>`;
A.logins = () => {
  const rows = [...live(DB.parents).map(p => ["parent", p, p.phone]), ...live(DB.coaches).map(c => ["coach", c, c.phone]), ...DB.students.filter(s => s.status !== "Archived").map(s => ["student", s, s.code || s.id])];
  const f = S.f.lk || "", q = (S.f.lq || "").toLowerCase(), list = rows.filter(([k, x]) => (!f || k === f) && (!q || x.name.toLowerCase().includes(q)));
  return `<p class="mute">Create an app login for a parent, coach or student. With an email, the person gets an invitation to choose their own password. Without email, you set a starting password and give it to them: parents sign in with their phone number, students with their student ID.</p>
  <div class="filters"><input id="flq" data-k="lq" placeholder="Search name" value="${esc(S.f.lq || "")}" aria-label="Search">${sel("lk", [["", "Everyone"], ["parent", "Parents"], ["coach", "Coaches"], ["student", "Students"]], f, 'data-k="lk" aria-label="Type"')}<button class="btn" data-a="login" data-kind="admin">${I("plus")} Add administrator</button></div>
  <div class="card">${tbl(["Name", "Type", "Sign-in", "Status", ""], list.map(([k, x, idv]) => [`<b>${esc(x.name)}</b>`, esc(k[0].toUpperCase() + k.slice(1)), esc(x.email || idv || "—"), x.profile ? chip("Active") : '<span class="chip">No login</span>', x.profile ? (API.live ? `<button class="btn sm" data-a="setpw" data-p="${x.profile}" data-n="${esc(x.name)}">Set password</button>` : "") : `<button class="btn pri sm" data-a="login" data-kind="${k}" data-id="${x.id}">Create login</button>`]))}</div>`;
};

A.announce = () => `<form class="card stack" data-f="announce"><h3>Send an announcement</h3>${field("Send to", sel("aud", [["all", "Everyone"], ["parents", "All parents"], ["students", "All students"], ["coaches", "All coaches"], ...DB.classes.map(k => ["cls:" + k.id, "Families in " + k.name])], "parents"))}${inp("Message", "msg", "", "text", 'required placeholder="e.g. No training on Friday due to the public holiday"')}<label class="row"><input type="checkbox" name="sms" ${(DB.settings.sms || {}).enabled ? "" : "disabled"}> Also send as SMS to families${(DB.settings.sms || {}).enabled ? "" : ' <span class="sm mute">(switch SMS on in Settings)</span>'}</label><p class="sm mute">Delivered in the app and by push notification to users who allow it. SMS goes once to each family's phone, and to coaches when they are included.</p><button class="btn pri" type="submit" style="justify-self:start">${I("send")} Send</button></form>
  <div class="card"><h3>Sent</h3>${tbl(["Date", "Audience", "Message", "Recipients"], DB.announcements.map(a => [fmtD(a.t), esc(a.audl), esc(a.msg), a.n]))}</div>
  <div class="card"><h3>Automatic notifications</h3>${tbl(["Event", "Recipients"], [["Student attendance marked", "Parent and student"], ["Student absent", "Parent"], ["Training cancelled", "Parent, student and coach"], ["Class schedule changed", "Parent, student and coach"], ["New invoice generated", "Parent"], ["Payment approved", "Parent"], ["New registration", "Administrator"], ["Attendance not submitted", "Coach and administrator"]])}</div>`;
const SMS_EVENTS = [["fee_reminder", "Fee reminders", "Start of month and before month end"], ["cancel", "Session cancelled", "To every family in the class"], ["schedule", "Class time, place or day changed", "To every family in the class"], ["absent", "Child absent", "When the coach marks a child absent"], ["approved", "Registration approved", "Welcome message with class details"], ["slip_rejected", "Payment slip rejected", "Asks the parent to contact the office"], ["announcement", "Announcements", "Only when you tick “Also send as SMS”"], ["new_registration", "New registration (to the office)", "Sent to the office phones below"]];
const smsSettings = () => { const c = DB.settings.sms || {}, ev = c.events || {};
  return `<form class="card stack" data-f="sms"><div class="row sp"><h3>SMS text messages</h3><label class="row"><input type="checkbox" name="enabled" ${c.enabled ? "checked" : ""}> <b>SMS on</b></label></div>
  <p class="sm mute">Messages are sent through your SMS provider (Ooredoo bulk SMS). Each family gets one message even with several children in a class. Parents can switch SMS off in their alerts.</p>
  <div class="g2">${SMS_EVENTS.map(([k, l, h]) => `<label class="row" style="align-items:flex-start"><input type="checkbox" name="ev_${k}" ${ev[k] !== false ? "checked" : ""} style="margin-top:3px"><span>${esc(l)}<br><span class="sm mute">${esc(h)}</span></span></label>`).join("")}</div>
  <h3>Fee reminders</h3><div class="g2">${inp("Send on day of the month", "startDay", c.reminder_start_day ?? 1, "number", 'min="1" max="28"')}${inp("And again, days before month end", "beforeEnd", c.reminder_days_before_end ?? 3, "number", 'min="0" max="20"')}</div>
  <h3>Rules</h3><div class="g2">${inp("Office phones for new registrations (comma separated)", "adminPhones", c.admin_phones || "", "text", 'placeholder="7XXXXXX, 9XXXXXX"')}${inp("Text added to every message (optional)", "footer", c.footer || "", "text", 'maxlength="40" placeholder="e.g. Call 7XXXXXX"')}${inp("Quiet hours start", "qs", c.quiet_start || "21:00", "time")}${inp("Quiet hours end", "qe", c.quiet_end || "08:00", "time")}${inp("Monthly limit (messages)", "limit", c.monthly_limit ?? 1000, "number", 'min="0"')}${inp("Cost per SMS (MVR, for reports)", "cost", c.cost ?? 0, "number", 'min="0" step="0.01"')}</div>
  <p class="sm mute">Messages created during quiet hours wait until the morning. When the monthly limit is reached, further messages are not sent and are listed as skipped.</p>
  <button class="btn pri" type="submit" style="justify-self:start">Save SMS settings</button></form>
  <form class="card row" data-f="testsms" style="align-items:flex-end;flex-wrap:wrap"><div class="grow">${inp("Send a test SMS to", "phone", "", "tel", 'required placeholder="7XXXXXX"')}</div><button class="btn" type="submit">${I("send")} Send test</button></form>`; };
A.settings = () => { const a = DB.settings.academy; return `<form class="card stack" data-f="settings"><h3>Academy details</h3><div class="g2">${inp("Academy name", "name", a.name)}${inp("Phone", "phone", a.phone)}${inp("WhatsApp", "whatsapp", a.whatsapp || "")}${inp("Email", "email", a.email)}${inp("Address", "address", a.address)}</div><h3>Billing</h3><label class="row"><input type="checkbox" name="late" ${DB.settings.lateCharge ? "checked" : ""}> Charge the full fee when a student is late</label>${inp("Registration fee (MVR)", "regFee", DB.settings.regFee, "number", 'min="0"')}<p class="sm mute">Currency MVR · Time zone Maldives (UTC+5) · Languages English and Dhivehi</p><button class="btn pri" type="submit" style="justify-self:start">Save settings</button></form>${smsSettings()}
  <div class="card"><h3>Permissions</h3>${tbl(["Permission", "Student", "Parent", "Coach", "Admin"], [["View student attendance", "Own", "Children", "Assigned", "All"], ["Mark student attendance", "—", "—", "✓", "✓"], ["Mark coach attendance", "—", "—", "—", "✓"], ["View coach attendance", "—", "—", "Own", "All"], ["View student payments", "—", "Children", "—", "All"], ["Upload payment proof", "—", "✓", "—", "✓"], ["Verify payments", "—", "—", "—", "✓"], ["Manage students, classes, finances", "—", "—", "—", "✓"], ["Edit public website", "—", "—", "—", "✓"]])}</div>`; };
const SMS_LABEL = { fee_reminder: "Fee reminder", cancel: "Cancelled", schedule: "Schedule", absent: "Absent", approved: "Approved", slip_rejected: "Slip rejected", announcement: "Announcement", new_registration: "New registration", test: "Test" };
A.sms = () => {
  const log = DB.smsLog || [], c = DB.settings.sms || {}, month = CUR, mine = log.filter(m => m.t.startsWith(month)), sent = mine.filter(m => m.status === "sent").length;
  const fs = S.f.smsst || "", fe = S.f.smsev || "", rows = log.filter(m => (!fs || m.status === fs) && (!fe || m.event === fe));
  const st = { sent: "c-ok", queued: "c-info", sending: "c-info", failed: "c-bad", skipped: "c-warn" };
  return `${c.enabled ? "" : `<div class="card row sp"><span><b>SMS is off.</b> <span class="mute">Nothing is sent until you switch it on in Settings.</span></span><button class="btn sm" data-a="nav" data-v="settings">Open settings</button></div>`}
  <div class="kpi"><div class="card"><span class="mute">Sent in ${fmtM(month)}</span><b>${sent}</b></div><div class="card"><span class="mute">Waiting</span><b>${mine.filter(m => m.status === "queued" || m.status === "sending").length}</b></div><div class="card"><span class="mute">Failed / skipped</span><b style="color:var(--red)">${mine.filter(m => m.status === "failed" || m.status === "skipped").length}</b></div><div class="card"><span class="mute">Estimated cost</span><b class="num">${MVR(sent * (+c.cost || 0))}</b><span class="sm mute">${c.monthly_limit ?? 1000} a month limit</span></div></div>
  <div class="card"><div class="row sp" style="flex-wrap:wrap;gap:8px"><h3>Messages</h3><div class="row" style="gap:8px">${sel("smsev", [["", "All types"], ...Object.entries(SMS_LABEL)], fe, 'data-k="smsev" aria-label="Type" style="width:auto"')}${sel("smsst", [["", "Any status"], ["sent", "Sent"], ["queued", "Waiting"], ["failed", "Failed"], ["skipped", "Skipped"]], fs, 'data-k="smsst" aria-label="Status" style="width:auto"')}</div></div>
  ${tbl(["Time", "To", "Type", "Message", "Status", ""], rows.slice(0, 300).map(m => [esc(m.t), `<span class="num">${esc(m.phone)}</span>${m.parent ? `<br><span class="sm mute">${esc(par(m.parent).name || "")}</span>` : ""}`, esc(SMS_LABEL[m.event] || m.event), `<span class="sm">${esc(m.body)}</span>${m.error ? `<br><span class="sm" style="color:var(--bad)">${esc(m.error)}</span>` : ""}`, `<span class="chip ${st[m.status] || ""}">${esc(m.status === "queued" ? "waiting" : m.status)}</span>`, m.status === "failed" || m.status === "skipped" ? `<button class="btn sm" data-a="smsretry" data-id="${m.id}">Retry</button>` : ""]))}</div>`;
};
A.audit = () => { const q = (S.f.aq || "").toLowerCase(), l = DB.audit.filter(a => !q || (a.who + a.what).toLowerCase().includes(q)); return `<div class="filters"><input id="faq" data-k="aq" placeholder="Search history" value="${esc(S.f.aq || "")}" aria-label="Search audit history"></div><div class="card">${tbl(["When", "User", "Action"], l.slice(0, 150).map(a => [esc(a.t), esc(a.who), esc(a.what)]))}</div>`; };

/* ---------- mobile shell ---------- */
const NAV = { student: [["home", "Home", "home"], ["att", "Attendance", "check"], ["profile", "Profile", "user"], ["notes", "Alerts", "bell"]], parent: [["home", "Home", "home"], ["family", "Family", "users"], ["classes", "Classes", "cal"], ["pay", "Payments", "wallet"], ["notes", "Alerts", "bell"]], coach: [["home", "Today", "cal"], ["kids", "Students", "users"], ["sessions", "Sessions", "list"], ["mine", "My attendance", "clock"], ["notes", "Alerts", "bell"]] };
function mobileShell() {
  const r = S.user.role, t = { student: "Student Portal", parent: "Parent Portal", coach: "Coach Portal" }[r], v = S.view === "notes" ? notesView : V[r + "_" + S.view] || V[r + "_home"];
  return `<div class="m-app"><header class="m-top"><img src="../assets/logo.jpg" alt=""><div class="t">${tr(t)}</div><button class="icon-btn" data-a="lang" aria-label="Language" style="width:auto;padding:0 10px;font-weight:700">${S.lang === "en" ? '<span class="dv">ދިވެހި</span>' : "EN"}</button><button class="icon-btn" data-a="nav" data-v="notes" aria-label="Notifications">${I("bell")}${unread() ? `<span class="dot">${unread()}</span>` : ""}</button><button class="av" data-a="account" aria-label="Account" style="border:0;cursor:pointer;width:40px;height:40px">${ini(me().name)}</button></header>
  <main class="m-main" id="main">${v()}</main><nav class="bnav" aria-label="Main"><div>${NAV[r].map(([k, l, ic]) => `<button data-a="nav" data-v="${k}" ${S.view === k || (S.view === "register" && k === "home") ? 'aria-current="page"' : ""}>${I(ic)}<span>${tr(l)}</span></button>`).join("")}</div></nav></div>`;
}

/* ---------- render ---------- */
function render() {
  const a = document.activeElement, id = a?.id, pos = a?.selectionStart;
  document.documentElement.dir = S.lang === "dv" ? "rtl" : "ltr";
  const bars = (S.swUpdate ? `<div class="appbar c-info" role="status">A new version of the app is ready. <button class="btn sm pri" data-a="swupdate">Update now</button></div>` : "")
    + (S.offline ? `<div class="appbar c-warn" role="status">You're offline — showing your last saved information. Attendance you mark will sync later.</div>` : "");
  $("#app").innerHTML = bars + ((!S.user || !DB) ? loginView() : (API.live ? "" : '<div class="banner c-warn" style="border-radius:0;text-align:center;padding:6px">Demo mode — sample data</div>') + (S.user.role === "admin" ? adminShell() : mobileShell()));
  const scene = !S.user || !DB ? "login:" + (S.auth || "") : S.user.id + ":" + S.view, fresh = scene !== S.scene; S.scene = scene;
  $("#app").classList.toggle("enter", fresh); if (fresh && !matchMedia("(prefers-reduced-motion: reduce)").matches) countUp();
  if (id) { const n = document.getElementById(id); if (n) { n.focus(); try { if (pos != null) n.setSelectionRange(pos, pos); } catch (e) {} } }
  if (!S.user || !DB) mountCaptcha();
}
const go = v => { S.view = v; S.menu = false; window.scrollTo(0, 0); render(); };
const busy = on => { document.body.style.cursor = on ? "progress" : ""; document.body.classList.toggle("busy", on); };
// numbers on a freshly opened page count up to their value
function countUp() {
  document.querySelectorAll("#main .kpi .card b, #main .fig, #main .big, #main .ring b").forEach(el => {
    const t = el.textContent.trim(), m = t.match(/^(MVR\s)?(-?[\d,]+)(\.\d+)?(%?)$/); if (!m || el.children.length) return;
    const end = parseFloat((m[2] + (m[3] || "")).replace(/,/g, "")); if (!isFinite(end) || !end) return;
    const dec = m[3] ? m[3].length - 1 : 0, t0 = performance.now(), dur = 900;
    const fmt = v => (m[1] || "") + v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[4];
    const step = now => { if (!el.isConnected) return; const p = Math.min(1, (now - t0) / dur); el.textContent = p < 1 ? fmt(end * (1 - Math.pow(1 - p, 3))) : t; if (p < 1) requestAnimationFrame(step); };
    el.textContent = fmt(0); requestAnimationFrame(step);
  });
}
// a dropped connection or a busy moment on the server is retried a few times before the person sees an error
const transient = e => !navigator.onLine || /failed to fetch|network|timeout|load failed|503|502|504|429|fetch/i.test(String(e?.message || e));
async function retrying(fn, tries = 3) {
  for (let i = 1; ; i++) { try { return await fn(); } catch (e) { if (i >= tries || !transient(e)) throw e; await new Promise(r => setTimeout(r, 800 * i * i)); } }
}
async function reload() {
  DB = await retrying(() => API.load());
  if (API.live && S.user && S.user.role !== "admin") { try { localStorage.setItem("fa-cache-" + S.user.id, JSON.stringify(DB)); } catch (e) {} }
}
// run an API call, then refresh data and screen; errors are shown, never swallowed
async function run(fn, okMsg, after) {
  busy(true);
  try { const r = await fn(); await reload(); closeModal(); if (after) after(r); render(); if (okMsg) toast(typeof okMsg === "function" ? okMsg(r) : okMsg); return r; }
  catch (e) { console.error(e); toast("⚠ " + (e.message || "Something went wrong")); }
  finally { busy(false); }
}

/* ---------- offline attendance ---------- */
const OUTBOX = "fa-outbox";
const outbox = () => { try { return JSON.parse(localStorage.getItem(OUTBOX) || "[]"); } catch (e) { return []; } };
const setOutbox = v => { try { localStorage.setItem(OUTBOX, JSON.stringify(v)); } catch (e) {} };
async function flushOutbox() {
  const q = outbox(); if (!q.length || !navigator.onLine || !S.user) return;
  const left = [];
  for (const o of q) { try { await API.submitAttendance(o.ses, o.marks); } catch (e) { if (!navigator.onLine) left.push(o); else toast("⚠ Could not sync a register: " + e.message); } }
  setOutbox(left); if (left.length < q.length) { await reload(); render(); toast("Back online — attendance synced"); }
}
addEventListener("online", flushOutbox);
async function submitAttendance() {
  const s = DB.sessions.find(x => x.id === S.ses), rs = S.reasons?.[s.id] || {};
  const marks = Object.fromEntries(Object.entries(S.drafts[s.id]).filter(([, v]) => v).map(([k, v]) => [k, isAbs(v) ? { s: v, r: rs[k]?.r || "No reason given", n: rs[k]?.n || "" } : v]));
  const admin = S.user.role === "admin", was = s.submitted;
  if (!admin && !navigator.onLine) { setOutbox([...outbox().filter(o => o.ses !== s.id), { ses: s.id, marks }]); s.pendingSync = true; toast("Saved offline — will sync when you're back online"); render(); return; }
  await run(() => API.submitAttendance(s.id, marks), admin && was ? "Corrections saved · billing updated" : "Attendance submitted · families notified · charges updated", () => { delete S.drafts[s.id]; if (S.reasons) delete S.reasons[s.id]; });
}

/* ---------- PDF & Excel ---------- */
const loadScript = src => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Could not load " + src)); document.head.append(s); });
async function pdfDoc() { await loadScript(FA_LIB.jspdf); return new window.jspdf.jsPDF({ unit: "mm", format: "a4" }); }
const pdfMoney = n => "MVR " + (+n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
async function logoData() { try { const b = await (await fetch("../assets/logo.jpg")).blob(); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); } catch (e) { return null; } }
function pdfHeader(doc, logo, title, no) {
  doc.setFillColor(135, 4, 35); doc.rect(0, 0, 210, 6, "F");
  if (logo) doc.addImage(logo, "JPEG", 15, 12, 18, 18);
  const a = DB.settings.academy || {};
  doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text(a.name || "Fauzan Academy", 37, 20);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text([a.address, a.phone, a.email].filter(Boolean).join("  ·  ") || " ", 37, 26);
  doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.text(title, 195, 20, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(no, 195, 26, { align: "right" });
  doc.setDrawColor(161, 12, 47); doc.setLineWidth(.6); doc.line(15, 34, 195, 34);
}
async function downloadInvoice(pid, m) {
  try {
    const doc = await pdfDoc(), logo = await logoData(), p = par(pid), ks = kidsOf(DB, pid), due = familyCharges(DB, pid, m), paid = paidBy(DB, pid, m);
    pdfHeader(doc, logo, "INVOICE", `INV-${m.replace("-", "")}-${String(pid).slice(0, 8).toUpperCase()}`);
    doc.setFontSize(10); doc.text(["Billed to", p.name, p.phone || ""], 15, 44); doc.text(["Period", fmtM(m), "Issued " + fmtD(T, { day: "numeric", month: "short", year: "numeric" })], 195, 44, { align: "right" });
    let y = 66; doc.setFont("helvetica", "bold"); ["Student", "Class", "Details", "Discount", "Amount"].forEach((h, i) => doc.text(h, [15, 55, 95, 168, 195][i], y, i > 2 ? { align: "right" } : {})); doc.setFont("helvetica", "normal");
    doc.line(15, y + 2, 195, y + 2); y += 9;
    ks.forEach(k => billRows(k, m).forEach(r => { const det = doc.splitTextToSize(`${r.rate.replace("MVR", "MVR")} · ${r.desc}`, 52); doc.text(k.name, 15, y); doc.text(cls(r.cls).name || "", 55, y); doc.setFontSize(8.5); doc.text(det, 95, y); doc.setFontSize(10); doc.text(r.disc ? "-" + pdfMoney(r.disc) : "-", 168, y, { align: "right" }); doc.text(pdfMoney(r.net), 195, y, { align: "right" }); y += Math.max(8, det.length * 4 + 4); }));
    doc.line(120, y, 195, y); y += 7; doc.text("Total", 150, y); doc.text(pdfMoney(due), 195, y, { align: "right" }); y += 6; doc.text("Paid", 150, y); doc.text(pdfMoney(paid), 195, y, { align: "right" }); y += 7;
    doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text("Balance", 150, y); doc.text(pdfMoney(Math.max(0, due - paid)), 195, y, { align: "right" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text(doc.splitTextToSize("Monthly classes: fixed monthly fee; sessions cancelled by the academy and absences it agrees not to charge come off by their share. Per-session classes: charged for sessions attended.", 180), 15, y + 16);
    doc.save(`invoice-${m}-${(p.name || "family").replace(/\s+/g, "-")}.pdf`);
  } catch (e) { toast("⚠ " + e.message); }
}
async function downloadReceipt(id) {
  try {
    const p = DB.payments.find(x => x.id === id), pa = par(p.parent), doc = await pdfDoc(), logo = await logoData();
    pdfHeader(doc, logo, "RECEIPT", p.receipt || "");
    doc.setFontSize(11); doc.text("Received from", 15, 48); doc.setFont("helvetica", "bold"); doc.text(pa.name || "", 15, 55);
    doc.setFontSize(26); doc.setTextColor(18, 122, 67); doc.text(pdfMoney(p.amount), 15, 72); doc.setTextColor(0);
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.text([`For training fees · ${fmtM(p.month)}`, `${p.method} · reference ${p.ref || "-"}`, `Date ${fmtD(p.date, { day: "numeric", month: "long", year: "numeric" })}`], 15, 84);
    doc.save(`receipt-${p.receipt || p.id}.pdf`);
  } catch (e) { toast("⚠ " + e.message); }
}
async function exportExcel(name, rows) {
  try { await loadScript(FA_LIB.xlsx); const ws = XLSX.utils.aoa_to_sheet(rows), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Report"); XLSX.writeFile(wb, name + ".xlsx"); }
  catch (e) { const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n"); navigator.clipboard?.writeText(csv).then(() => toast("Copied as CSV — paste into Excel"), () => toast("⚠ " + e.message)); }
}
function reportRows() {
  if (S.view === "finance") return ["transactions-" + S.month, [["Date", "Type", "Category", "Description", "Method", "Reference", "Amount (MVR)"], ...DB.tx.filter(t => monOf(t.date) === S.month).map(t => [t.date, t.type, t.cat, t.desc, t.method, t.ref, t.amount])]];
  if (S.rtab === "att") return ["attendance-" + S.month, [["Class", "Student", "Present", "Absent", "Late", "Excused", "Rate %"], ...DB.students.map(s => { const a = attStats(DB, s.id, S.month); return [cls(s.cls).name, s.name, a.present - a.late, a.absent, a.late, a.excused, a.rate]; })]];
  if (S.rtab === "enr") return ["enrollment", [["Student", "ID", "Program", "Class", "Parent", "Joined", "Status"], ...DB.students.map(s => [s.name, s.code || s.id, prog(cls(s.cls).prog).name, cls(s.cls).name, par(s.parent).name, s.joined, s.status])]];
  return ["financial-summary", [["Month", "Income", "Expenses", "Net", "Charges billed"], ...months(12).map(m => [m, monthTx(m, "Income"), monthTx(m, "Expense"), monthTx(m, "Income") - monthTx(m, "Expense"), billedIn(m)])]];
}

/* ---------- photos: resize to 512px JPEG before upload (smaller, and strips hidden data such as GPS location) ---------- */
async function shrinkPhoto(f, max = 512) {
  if (!f) return null;
  if (!/^image\//.test(f.type)) { toast("Please choose an image file"); throw new Error("Not an image"); }
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Could not read that image")); i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(res => c.toBlob(res, "image/jpeg", .85));
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- push notifications ---------- */
async function enablePush() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("This browser does not support push notifications");
  if (!CFG.vapidPublicKey) throw new Error("Push is not set up for this academy yet");
  const perm = await Notification.requestPermission(); if (perm !== "granted") throw new Error("Notifications were not allowed");
  const reg = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(CFG.vapidPublicKey.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((CFG.vapidPublicKey.length + 3) % 4)), c => c.charCodeAt(0));
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await API.savePushSubscription(sub);
}

/* ---------- actions ---------- */
function studentForm(s = {}) {
  return `<div class="g2">${inp("Full name", "name", s.name, "text", "required")}${inp("Date of birth", "dob", s.dob, "date")}${field("Gender", sel("gender", [["M", "Male"], ["F", "Female"]], s.gender))}${field("Class", sel("cls", classChoices(s.cls), s.cls))}${field("Parent", sel("parent", [["", "— none —"], ...live(DB.parents).map(p => [p.id, p.name])], s.parent))}${field("Status", sel("status", ["Active", "Suspended", "Archived"], s.status || "Active"))}${inp("Discount %", "discount", s.discount || 0, "number", 'min="0" max="100"')}${field("Profile photo", '<input type="file" name="photo" accept="image/*">')}</div><label class="row"><input type="checkbox" name="consent" ${s.consent ? "checked" : ""}> Parent consents to publishing this child's photos on the website</label>${s.id ? `<input type="hidden" name="id" value="${s.id}"><p class="sm mute">Changing the class transfers the student from the next session. Past attendance and charges stay as recorded.</p>` : ""}`;
}
const ACT = {
  pickrole: el => { S.role = el.dataset.r; render(); },
  auth: el => { S.auth = el.dataset.v; S.err = ""; render(); },
  nav: el => { S.ses = null; if (el.dataset.v === "notes" && S.user.role === "admin") return go("inbox"); go(el.dataset.v); },
  menu: () => { S.menu = !S.menu; render(); },
  month: el => { S.month = el.dataset.m; render(); },
  filt: el => { S.f[el.dataset.k] = el.dataset.v; render(); },
  rtab: el => { S.rtab = el.dataset.v; render(); },
  week: el => { S.week += +el.dataset.d; render(); },
  child: el => { S.child = el.dataset.id; go("family"); },
  lang: () => { S.lang = S.lang === "en" ? "dv" : "en"; try { localStorage.setItem("fa-lang", S.lang); } catch (e) {} API.setLang(S.lang).catch(() => {}); closeModal(); render(); },
  account: accountModal,
  close: closeModal,
  logout: () => signOutClean(),
  reset: async () => { API.reset(); await reload(); S.drafts = {}; closeModal(); toast("Demo data reset"); render(); },
  changepw: () => modal("Change password", `${inp("New password", "a", "", "password", 'minlength="10" pattern="(?=.*[A-Za-z])(?=.*\\d).{10,}" title="At least 10 characters with letters and numbers" required autocomplete="new-password"')}${inp("Repeat password", "b", "", "password", 'minlength="10" pattern="(?=.*[A-Za-z])(?=.*\\d).{10,}" title="At least 10 characters with letters and numbers" required autocomplete="new-password"')}`, { form: "changepw", submit: "Save password" }),
  readall: () => run(() => API.readNotes()),
  readone: el => { const n = DB.notes.find(x => x.id === el.dataset.id); if (n && !n.read) run(() => API.readNotes(n.id)); },
  register: el => { S.ses = el.dataset.id; go("register"); },
  aregister: el => { S.ses = el.dataset.id; go("register"); },
  mark: el => { S.drafts[S.ses][el.dataset.st] = el.dataset.s; render(); },
  allp: () => { const d = S.drafts[S.ses]; Object.keys(d).forEach(k => { if (!d[k]) d[k] = noticeOf(S.ses, k) ? "A" : "P"; }); render(); },
  submitatt: () => submitAttendance(),
  correction: () => run(() => API.requestCorrection(S.ses), "Correction request sent to the administrator"),
  upload: () => { const pid = S.user.id, ms = months(4).filter(m => familyCharges(DB, pid, m) > paidBy(DB, pid, m)); modal("Upload payment proof", `${field("Payment for", sel("month", (ms.length ? ms : [CUR]).map(m => [m, fmtM(m) + " · " + MVR(Math.max(0, familyCharges(DB, pid, m) - paidBy(DB, pid, m))) + " due"]), ms[ms.length - 1]))}${inp("Amount paid (MVR)", "amount", outstanding(DB, pid).toFixed(2), "number", 'min="1" step="0.01" required')}${field("Method", sel("method", ["Bank transfer", "Cash deposit", "Card"], "Bank transfer"))}${inp("Transfer reference", "ref", "", "text", 'required placeholder="e.g. BML1234567"')}${field("Transfer slip (photo or PDF)", '<input type="file" name="slip" accept="image/*,application/pdf" required>')}`, { form: "upload", submit: "Upload" }); },
  invoice: el => modal("Invoice", invoiceHTML(el.dataset.p, el.dataset.m) + `<div class="row" style="justify-content:flex-end"><button class="btn" data-a="pdfinv" data-p="${el.dataset.p}" data-m="${el.dataset.m}">${I("doc")} Download PDF</button><button class="btn pri" data-a="close">Done</button></div>`, { wide: true }),
  pdfinv: el => downloadInvoice(el.dataset.p, el.dataset.m),
  receipt: el => { const p = DB.payments.find(x => x.id === el.dataset.id), pa = par(p.parent); modal("Payment receipt", `<div class="invoice"><div class="hd"><div class="row"><img src="../assets/logo.jpg" alt=""><b>${esc(DB.settings.academy?.name || "Fauzan Academy")}</b></div><div class="right"><b>RECEIPT</b><p class="sm mute">${esc(p.receipt)}</p></div></div><p>Received from <b>${esc(pa.name)}</b> the sum of</p><p class="big num" style="margin:8px 0;color:var(--ok)">${MVR(p.amount)}</p><p class="sm">For training fees · ${fmtM(p.month)}<br>${esc(p.method)} · ref ${esc(p.ref)} · ${fmtD(p.date, { day: "numeric", month: "long", year: "numeric" })}</p><p class="sm mute" style="margin-top:10px">Current balance: ${MVR(outstanding(DB, p.parent))}</p></div><div class="row" style="justify-content:flex-end"><button class="btn" data-a="pdfrcp" data-id="${p.id}">${I("doc")} Download PDF</button><button class="btn pri" data-a="close">Done</button></div>`); },
  pdfrcp: el => downloadReceipt(el.dataset.id),
  pdf: () => { const [n, rows] = reportRows(); loadScript(FA_LIB.jspdf).then(async () => { const doc = await pdfDoc(), logo = await logoData(); pdfHeader(doc, logo, "REPORT", n); doc.setFontSize(8); let y = 44; rows.forEach((r, i) => { if (y > 285) { doc.addPage(); y = 15; } doc.setFont("helvetica", i ? "normal" : "bold"); r.forEach((c, j) => doc.text(String(c ?? "").slice(0, 28), 15 + j * (180 / r.length), y)); y += 6; }); doc.save(n + ".pdf"); }).catch(e => toast("⚠ " + e.message)); },
  csv: () => { const [n, rows] = reportRows(); exportExcel(n, rows); },
  viewslip: async el => {
    const p = DB.payments.find(x => x.id === el.dataset.id); if (!p) return; busy(true);
    try {
      const f = await API.slipUrl(p), pa = par(p.parent), pend = p.status === "Pending"; S.slipRot = 0;
      const rows = [["Parent", esc(pa.name || "—")], ["Phone", esc(pa.phone || "—")], ["Amount", `<b class="num">${MVR(p.amount)}</b>`], ["For", fmtM(p.month)], ["Due that month", MVR(Math.max(0, familyCharges(DB, p.parent, p.month)))], ["Method", esc(p.method || "—")], ["Reference", `<b>${esc(p.ref || "—")}</b>`], ["Uploaded", fmtD(p.date)], ["Status", chip(p.status)]];
      modal("Payment slip", `<div class="slipv"><div class="slipimg" id="slipbox">${f.pdf ? `<div class="empty" style="color:#ddd">${I("doc")}<p>This slip is a PDF.</p><a class="btn" href="${esc(f.url)}" target="_blank" rel="noopener">Open PDF ↗</a></div>` : `<img src="${esc(f.url)}" alt="Payment slip from ${esc(pa.name || "")}" id="slipimg" data-a="slipzoom">`}</div>
        <div class="stack">${f.sample ? '<p class="banner c-info sm">Sample app: this is a placeholder picture. Real uploaded slips appear here.</p>' : ""}<div class="list">${rows.map(([a, b]) => `<div class="li"><span class="grow mute">${a}</span><span>${b}</span></div>`).join("")}</div>
        ${f.pdf ? "" : `<div class="row" style="gap:6px"><button class="btn sm" type="button" data-a="sliprot">${I("rotate")} Rotate</button><button class="btn sm" type="button" data-a="slipzoom">${I("zoom")} Zoom</button><a class="btn sm" href="${esc(f.url)}" target="_blank" rel="noopener">${I("ext")} Full size</a></div>`}
        <p class="sm mute">Check that the amount, reference and date match your bank statement before verifying.</p>
        ${pend ? `<div class="row"><button class="btn pri grow" type="button" data-a="verify" data-id="${p.id}">${I("check")} Verify payment</button><button class="btn grow" type="button" data-a="rejectpay" data-id="${p.id}">Reject slip</button></div>` : ""}</div></div>`, { wide: true });
    } catch (e) { toast("⚠ " + e.message); } finally { busy(false); }
  },
  sliprot: () => { const i = $("#slipimg"); if (i) { S.slipRot = ((S.slipRot || 0) + 90) % 360; i.style.transform = `rotate(${S.slipRot}deg)`; } },
  slipzoom: () => $("#slipbox")?.classList.toggle("zoom"),
  photo: el => { const kind = el.dataset.k, x = kind === "student" ? DB.students.find(s => s.id === el.dataset.id) : { ...coach(el.dataset.id), id: el.dataset.id }; if (!x) return;
    modal("Profile photo", `<div style="display:grid;place-items:center;gap:8px" id="phbox">${avS(x, "xl")}<b>${esc(x.name)}</b></div><input type="hidden" name="k" value="${kind}"><input type="hidden" name="id" value="${esc(x.id)}">
    ${field("Take or choose a photo", '<input type="file" name="photo" accept="image/*" required data-preview="phbox">')}<p class="sm mute">Use a clear, front-facing photo. It is resized and cleaned of hidden location data before upload, and is visible only to the academy${kind === "student" ? " and the child's family" : ""}.${kind === "student" && S.user.role === "coach" ? " The parent is told that a new photo was added." : ""}</p>`, { form: "photo", submit: "Save photo" }); },
  approve: el => { const r = DB.regs.find(x => x.id === el.dataset.id), p = DB.programs.find(p => p.name === r.program); const opts = activeClasses().filter(k => !p || k.prog === p.id); modal("Approve " + r.student, `<p class="mute">Assign a class. The student and parent records are created, and you can then send the parent a login invitation.</p>${field("Class", sel("cls", (opts.length ? opts : activeClasses()).map(k => [k.id, `${k.name} · ${k.days.map(d => DAYS[d]).join("/")} ${k.start} · ${MVR(k.fee)}`])))}<input type="hidden" name="id" value="${r.id}">`, { form: "approve", submit: "Approve" }); },
  reject: el => run(() => API.rejectReg(el.dataset.id), "Application rejected"),
  addstudent: () => modal("Add student", studentForm(), { form: "student", submit: "Add student", wide: true }),
  editstudent: el => { const x = stu(el.dataset.id); modal("Edit student", studentForm(x) + `<div class="row" style="justify-content:flex-end">${rmBtn("student", x, true)}</div>`, { form: "student", wide: true }); },
  editparent: el => { const p = el.dataset.id ? par(el.dataset.id) : {}; modal(p.id ? "Edit parent" : "Add parent", `<div class="g2">${inp("Full name", "name", p.name, "text", "required")}${inp("Phone", "phone", p.phone, "tel", "required")}${inp("Email", "email", p.email, "email")}${field("Status", sel("status", ["Active", "Suspended"], p.status || "Active"))}</div>${p.id ? `<input type="hidden" name="id" value="${p.id}"><h3>Linked children</h3><input type="search" data-kid-search placeholder="Search student name..." aria-label="Search linked children" style="width:100%;margin-bottom:8px"><p class="sm mute" data-kid-count>${DB.students.filter(s => s.parent === p.id).length} linked · Search to add students</p><p class="sm mute" data-kid-empty hidden>No students match that search.</p><div class="grid" data-kid-list style="max-height:260px;overflow-y:auto;padding-right:4px">${[...DB.students].sort((a, b) => a.name.localeCompare(b.name)).map(s => `<label class="row sm" data-kid-name="${esc((s.name + " " + (s.code || "")).toLowerCase())}"${s.parent === p.id ? "" : " hidden"}><input type="checkbox" name="kid" value="${s.id}" ${s.parent === p.id ? "checked" : ""}>${esc(s.name)}</label>`).join("")}</div>` : ""}<p class="sm mute">${p.profile ? "This parent has an app login." : "After saving, create their app login from App logins."}</p>${p.id ? `<div class="row" style="justify-content:flex-end">${rmBtn("parent", p, true)}</div>` : ""}`, { form: "parent", wide: !!p.id }); },
  editcoach: el => { const c = el.dataset.id ? coach(el.dataset.id) : {}; modal(c.id ? "Edit coach" : "Add coach", `<div class="g2">${inp("Full name", "name", c.name, "text", "required")}${inp("Phone", "phone", c.phone, "tel")}${inp("Email", "email", c.email, "email")}${field("Status", sel("status", ["Active", "Inactive"], c.status || "Active"))}</div>${inp("Qualifications (comma separated)", "quals", (c.quals || []).join(", "))}${field("Profile photo", '<input type="file" name="photo" accept="image/*">')}${c.id ? `<input type="hidden" name="id" value="${c.id}">` : ""}<p class="sm mute">Assign classes from Programs & classes. Create the coach's app login from App logins.</p>${c.id ? `<div class="row" style="justify-content:flex-end">${rmBtn("coach", c, true)}</div>` : ""}`, { form: "coach" }); },
  addprogram: () => modal("Add program", inp("Program name", "name", "", "text", "required"), { form: "program", submit: "Add" }),
  editclass: el => { const k = el.dataset.id ? cls(el.dataset.id) : { days: [], fee: 200, billing: "monthly" }; modal(k.id ? "Edit class" : "Add class", `<div class="g2">${inp("Class name", "name", k.name, "text", 'required placeholder="e.g. Football U14"')}${field("Program", sel("prog", programChoices(k.prog), k.prog))}${field("Coach", sel("coach", [["", "— no coach yet —"], ...live(DB.coaches).map(c => [c.id, c.name])], k.id ? k.coach || "" : k.coach || live(DB.coaches)[0]?.id || ""))}${inp("Location", "loc", k.loc)}${inp("Start", "start", k.start || "16:00", "time")}${inp("End", "end", k.end || "17:30", "time")}${field("How the fee is charged", sel("billing", [["monthly", "Fixed monthly fee"], ["session", "Per attended session"]], k.billing || "monthly"))}${inp(k.billing === "session" ? "Fee per attended session (MVR)" : "Monthly fee (MVR)", "fee", k.fee, "number", 'min="0" step="1" required')}</div><p class="sm mute">Fixed monthly fee: families pay this every month; sessions the academy cancels, and absences you choose not to charge, come off by their share.</p><fieldset style="border:0;padding:0"><legend style="font-weight:600;margin-bottom:6px">Training days</legend><div class="row">${DAYS.map((d, i) => `<label class="row sm"><input type="checkbox" name="days" value="${i}" ${k.days.includes(i) ? "checked" : ""}>${d}</label>`).join("")}</div></fieldset>${k.id ? `<input type="hidden" name="id" value="${k.id}"><p class="sm mute">Fee, time and day changes apply to future sessions only. Families are notified of schedule changes.</p>` : '<p class="sm mute">Sessions are created for the next eight weeks.</p>'}`, { form: "class", wide: true }); },
  extend: () => run(() => API.extendSchedules(8), n => `${n} sessions added for the next 8 weeks`),
  addsession: () => modal("Create session", `<div class="g2">${field("Class", sel("cls", activeClasses().map(k => [k.id, k.name])))}${inp("Date", "date", T, "date", "required")}${inp("Start", "start", "16:00", "time")}${inp("End", "end", "17:30", "time")}${inp("Location (blank = class default)", "loc", "")}${inp("Repeat weekly for (weeks)", "rep", 0, "number", 'min="0" max="52"')}</div>`, { form: "session", submit: "Create" }),
  cancelses: el => { const s = DB.sessions.find(x => x.id === el.dataset.id); modal("Cancel session", `<p>${sessLabel(s)}</p>${inp("Reason (shown to families)", "reason", "", "text", 'required placeholder="e.g. Heavy rain"')}<input type="hidden" name="id" value="${s.id}">`, { form: "cancel", submit: "Cancel session & notify" }); },
  approveca: el => { const c = DB.coachAtt.find(x => x.id === el.dataset.id), v = document.querySelector(`[data-ca="${c.id}"]`)?.value || c.status; run(() => API.setCoachAtt(c.ses, v), "Coach attendance approved"); },
  sendinv: () => run(() => API.sendInvoices(S.month), n => `${n} invoices sent to parents`),
  verify: el => run(() => API.verifyPayment(el.dataset.id, true), "Payment verified · receipt sent"),
  rejectpay: el => run(() => API.verifyPayment(el.dataset.id, false), "Slip rejected · parent notified"),
  recordpay: () => modal("Record payment", `${field("Parent", sel("parent", DB.parents.map(p => [p.id, p.name + (p.status === "Archived" ? " (removed)" : "") + " · " + MVR(outstanding(DB, p.id)) + " due"])))}${field("For month", sel("month", months(4).map(m => [m, fmtM(m)]), prevMonth(CUR)))}${inp("Amount (MVR)", "amount", "", "number", 'min="1" step="0.01" required')}${field("Method", sel("method", ["Cash", "Bank transfer", "Card"]))}${inp("Reference", "ref", "", "text")}`, { form: "recordpay", submit: "Record & issue receipt" }),
  addexpense: () => modal("Add transaction", `<div class="g2">${field("Type", sel("type", ["Expense", "Income"], "Expense"))}${inp("Date", "date", T, "date", "required")}${inp("Amount (MVR)", "amount", "", "number", 'min="0.01" step="0.01" required')}${field("Category", sel("cat", [...EXP.map(c => [c, "Expense · " + c]), ...INC.map(c => [c, "Income · " + c])]))}${field("Payment method", sel("method", ["Bank transfer", "Cash", "Card", "Cheque"]))}${inp("Reference number", "ref")}</div>${inp("Description", "desc", "", "text", "required")}${field("Receipt attachment", '<input type="file" name="file" accept="image/*,application/pdf">')}`, { form: "tx", submit: "Save transaction" }),
  siteitem: el => {
    const it = el.dataset.id ? DB.site.find(x => x.id === el.dataset.id) : { kind: el.dataset.kind || (el.dataset.coachId ? "coach" : "event"), coach_id: el.dataset.coachId || "", published: true, sort: 0 };
    const lbl = KINDS.find(x => x[0] === it.kind)[1], linked = DB.coaches.find(c => c.id === it.coach_id);
    const coachPicker = it.kind === "coach" ? field("Link to academy coach", `<select name="coach_id" data-coach-select><option value="">— Select a coach —</option>${[...DB.coaches].sort((a, b) => a.name.localeCompare(b.name)).map(c => {
      const existing = (DB.site || []).find(i => i.kind === "coach" && i.coach_id === c.id && i.id !== it.id);
      return `<option value="${esc(c.id)}" ${c.id === it.coach_id ? "selected" : ""} ${existing ? "disabled" : ""}>${esc(c.name)} · ${esc(c.status)}${existing ? " — already linked" : ""}</option>`;
    }).join("")}</select>`) : "";
    modal((it.id ? "Edit " : "Add to ") + lbl, `${coachPicker}${inp(it.kind === "sponsor" ? "Sponsor name" : it.kind === "coach" ? "Coach name" : "Title", "title", linked?.name || it.title, "text", "required")}${field(it.kind === "coach" ? "Role and qualifications" : it.kind === "sponsor" ? "Sponsor level / description" : "Text", `<textarea name="body">${esc(linked ? (linked.quals || []).join("\n") : it.body || "")}</textarea>`)}<div class="g2">${inp(it.kind === "history" ? "Year (pick any date in it)" : "Date", "date", it.date || "", "date")}${inp(it.kind === "event" ? "Type (Competition, Camp…)" : it.kind === "post" ? "Type (News, Announcement, Training, Photos)" : it.kind === "gallery" ? "Category (Football, Swimming…)" : "Category", "category", it.category || (it.kind === "coach" ? "Coach" : ""), "text", it.kind === "coach" ? 'data-coach-category' : "")}${inp("Order (lower shows first)", "sort", it.sort || 0, "number")}${field("Image", '<input type="file" name="img" accept="image/*">')}</div><label class="row"><input type="checkbox" name="published" ${it.published ? "checked" : ""}> Show on the website</label><input type="hidden" name="kind" value="${it.kind}">${it.id ? `<input type="hidden" name="id" value="${it.id}">` : ""}`, { form: "siteitem", wide: true });
  },
  programedit: el => {
    const p = DB.programs.find(x => x.id === el.dataset.id), icons = [["ball", "Football"], ["hb", "Handball"], ["swim", "Swimming"], ["run", "Athletics"], ["well", "Wellness"], ["vb", "Volleyball"], ["fist", "Martial arts"]];
    modal(p ? "Edit website program" : "Add website program", `${inp("Program name", "name", p?.name || "", "text", "required")}${field("Icon", sel("icon", icons, p?.icon || "ball"))}${field("Description", `<textarea name="website_description" maxlength="400">${esc(p?.website_description || "")}</textarea>`)}<div class="g2">${inp("Age range", "website_age_range", p?.website_age_range || "", "text", 'maxlength="40" placeholder="e.g. 6–17 years"')}${field("Key features (one per line)", `<textarea name="website_features" maxlength="600">${esc((p?.website_features || []).join("\n"))}</textarea>`)}</div>${p ? `<input type="hidden" name="id" value="${p.id}">` : ""}`, { form: "websiteprogram", wide: true });
  },
  publishcoach: el => { const c = DB.coaches.find(x => x.id === el.dataset.id); if (!c) return; return run(() => API.saveSiteItem({ kind: "coach", coach_id: c.id, title: c.name, body: (c.quals || []).join("\n"), category: "Coach", sort: 0, published: true }), "Coach is now shown on the website"); },
  sitedel: el => run(() => API.deleteSiteItem(el.dataset.id), "Removed from the website"),
  login: el => { const k = el.dataset.kind, x = k === "admin" ? {} : k === "parent" ? par(el.dataset.id) : k === "coach" ? coach(el.dataset.id) : stu(el.dataset.id);
    const hint = k === "student" ? `Signs in with student ID <b>${esc(x.code || x.id)}</b>` : k === "parent" && x.phone ? `Without email, signs in with phone <b>${esc(x.phone)}</b>` : "";
    modal(k === "admin" ? "Add administrator" : "Create login — " + x.name, `${k === "admin" ? inp("Full name", "name", "", "text", "required") : ""}${k === "student" ? "" : inp("Email" + (k === "admin" ? "" : " (recommended)"), "email", x.email || "", "email", k === "admin" ? "required" : "")}${inp(k === "student" ? "Starting password" : "Starting password (leave blank to email an invitation)", "password", "", "text", `minlength="10" pattern="(?=.*[A-Za-z])(?=.*\\d).{10,}" title="At least 10 characters with letters and numbers" autocomplete="off" ${k === "student" ? "required" : ""}`)}<p class="sm mute">${hint}</p><input type="hidden" name="kind" value="${k}"><input type="hidden" name="entity_id" value="${x.id || ""}"><input type="hidden" name="phone" value="${esc(x.phone || "")}">${k !== "admin" ? `<input type="hidden" name="name" value="${esc(x.name)}">` : ""}`, { form: "mklogin", submit: "Create login" }); },
  setpw: el => modal("Set password — " + el.dataset.n, `${inp("New password", "password", "", "text", 'minlength="10" pattern="(?=.*[A-Za-z])(?=.*\\d).{10,}" title="At least 10 characters with letters and numbers" required autocomplete="off"')}<input type="hidden" name="profile" value="${el.dataset.p}"><p class="sm mute">Give this password to the person. They can change it from their account menu.</p>`, { form: "setpw", submit: "Set password" }),
  enablepush: () => enablePush().then(() => toast("Push notifications are on for this device"), e => toast("⚠ " + e.message)),
  install: () => installApp(),
  swupdate: () => { if (swWaiting) swWaiting.postMessage({ type: "SKIP_WAITING" }); else location.reload(); },
  feeremind: () => modal("Send fee reminders", `<p>Every family with a balance due gets a reminder in the app${(DB.settings.sms || {}).enabled && (DB.settings.sms.events || {}).fee_reminder !== false ? " and by SMS" : ""}. Families who are fully paid get nothing.</p>`, { form: "feeremind", submit: "Send reminders" }),
  secmove: el => { const w = wset(), o = w.order, i = o.indexOf(el.dataset.v), j = i + +el.dataset.d; if (i < 0 || j < 0 || j >= o.length) return;
    const f = el.closest("form"), keep = f ? Object.fromEntries(new FormData(f)) : {}; [o[i], o[j]] = [o[j], o[i]];
    run(() => API.saveWebsite({ ...w, order: o, sections: f ? Object.fromEntries(Object.keys(SECTIONS).map(x => [x, !!keep["sec_" + x]])) : w.sections }), "Order saved"); },
  siteshow: el => { const kind = DB.site.find(i => i.id === el.dataset.id)?.kind || "content"; return run(() => API.showSiteItem(el.dataset.id, !!el.dataset.on), el.dataset.on ? `${kind} is now shown on the website` : `${kind} hidden from the website`); },
  programshow: el => run(() => API.showWebsiteProgram(el.dataset.id, !!el.dataset.on), el.dataset.on ? "Program is now shown on the website" : "Program hidden from the website"),
  programstatus: el => { const p = prog(el.dataset.id), restore = el.dataset.on === "1"; modal(`${restore ? "Restore" : "Remove"} program`, `<p>${restore ? "This program can appear on the website again if website visibility is enabled." : "This hides the program from the public website. Classes, students and their history are kept."}</p><input type="hidden" name="id" value="${esc(p.id)}"><input type="hidden" name="on" value="${restore ? "1" : "0"}">`, { form: "programstatus", submit: restore ? "Restore" : "Remove", danger: !restore }); },
  classstatus: el => { const k = cls(el.dataset.id), restore = el.dataset.on === "1"; modal(`${restore ? "Restore" : "Remove"} class`, `<p>${restore ? "New sessions can be generated for this class again." : "This stops new sessions from being generated for this class. Existing sessions, students and history are kept."}</p><input type="hidden" name="id" value="${esc(k.id)}"><input type="hidden" name="on" value="${restore ? "1" : "0"}">`, { form: "classstatus", submit: restore ? "Restore" : "Remove", danger: !restore }); },
  fbalbums: async () => { try { const r = await API.fbAlbums(); S.fbAlbums = r.albums || []; render(); toast(`${S.fbAlbums.length} albums found${r.page ? " on " + r.page : ""}`); } catch (e) { toast("⚠ " + e.message); } },
  fbsync: () => run(() => API.fbSync(), r => r.added ? `${r.added} new ${r.added === 1 ? "photo" : "photos"} added` : "No new photos"),
  importxl: () => { S.imp = null; modal("Import students and parents", `<p>Upload your Excel or CSV sheet with one row per student and the parent's details on the same row.</p>${field("Spreadsheet (.xlsx, .xls or .csv)", '<input type="file" name="sheet" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" required>')}
    <p class="sm mute">Nothing is saved until you check the preview and press Import. Need a starting point? <button type="button" class="linkbtn" data-a="imptemplate">Download a template</button>.</p>`, { form: "impfile", submit: "Read sheet" }); },
  imptemplate: async () => { try { await loadScript(FA_LIB.xlsx); const ws = XLSX.utils.aoa_to_sheet([["Student name", "Date of birth", "Gender", "Class", "Parent name", "Parent phone", "Parent email", "Discount %", "Joined date"], ["Ahmed Ali", "12/05/2015", "M", DB.classes[0]?.name || "Football U12", "Ali Hassan", "7771234", "ali@example.com", "", "01/12/2026"], ["Aisha Ali", "03/09/2017", "F", DB.classes[0]?.name || "Football U12", "Ali Hassan", "7771234", "", "10", "01/12/2026"]]); ws["!cols"] = [22, 14, 8, 18, 20, 14, 22, 11, 12].map(w => ({ wch: w })); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Students"); XLSX.writeFile(wb, "fauzan-import-template.xlsx"); } catch (e) { toast("⚠ Could not create the template"); } },
  impback: () => modal("Import students and parents", impMapView(), { form: "impmap", submit: "Check", wide: true }),
  remove: async el => { const kind = el.dataset.k, id = el.dataset.id; busy(true);
    try {
      const pv = await API.removePreview(kind, id), del = pv.action === "delete", who = { student: "student", parent: "parent", coach: "coach" }[kind];
      const pts = [
        del ? `<b>${esc(pv.name)}</b> has no attendance, payments or sessions on record, so they will be <b>deleted permanently</b>.` : `<b>${esc(pv.name)}</b> has history (attendance, payments or sessions), so they will be <b>archived</b>: hidden from lists, registers and new bills, while past records, receipts and reports stay correct. You can restore them later.`,
        pv.children?.length ? `Their ${pv.children.length === 1 ? "child" : "children"} <b>${pv.children.map(esc).join(", ")}</b> will be ${del ? "deleted" : "archived"} too.` : "",
        pv.classes?.length ? `They coach <b>${pv.classes.map(esc).join(", ")}</b>. These classes will have no coach until you assign a new one.` : "",
        +pv.outstanding > 0 ? `⚠ This family still owes <b>${MVR(+pv.outstanding)}</b>. The amount stays on record.` : "",
        `Their app login${kind === "parent" ? "s (and their children's)" : ""} will stop working immediately.`];
      modal(`Remove ${who}`, `<input type="hidden" name="k" value="${kind}"><input type="hidden" name="id" value="${esc(id)}"><div class="stack">${pts.filter(Boolean).map(x => `<p>${x}</p>`).join("")}</div>`, { form: "remove", submit: del ? "Delete permanently" : "Archive", danger: true });
    } catch (e) { toast("⚠ " + e.message); } finally { busy(false); } },
  restore: el => run(() => API.restorePerson(el.dataset.k, el.dataset.id), "Restored · create a new app login under App logins if needed"),
  report: el => { const s = getSes(DB, el.dataset.ses), k = stu(el.dataset.stu); modal("Report an absence", `<p><b>${esc(k.name)}</b> will miss <b>${esc(cls(s.cls).name)}</b> on <b>${fmtD(s.date, { weekday: "long", day: "numeric", month: "long" })}</b> (${s.start}–${s.end}).</p><input type="hidden" name="ses" value="${s.id}"><input type="hidden" name="stu" value="${k.id}">${field("Reason", reasonSel("reason", "", "required"))}${inp("Note for the coach (optional)", "note", "", "text", 'maxlength="200" placeholder="e.g. fever since last night"')}<p class="sm mute">The coach and the academy are told. ${cls(s.cls).billing === "monthly" ? "The monthly fee still applies; the academy reviews each absence and may decide not to charge it." : "Absent sessions are not charged."}</p>`, { form: "report", submit: "Report absence" }); },
  unreport: el => run(() => API.cancelAbsence(el.dataset.ses, el.dataset.stu), "Absence report removed"),
  absdec: el => run(() => API.reviewAbsence(el.dataset.ses, el.dataset.stu, !!el.dataset.c), el.dataset.c ? "Absence will be charged" : "Absence won't be charged · family notified"),
  smsretry: el => run(() => API.retrySms(el.dataset.id), "Message will be sent again"),
  navatt: () => go("attendance"), navbill: () => go("billing"), navann: () => go("announce")
};
document.addEventListener("click", e => {
  if (S.menu && !e.target.closest(".side") && !e.target.closest('[data-a="menu"]')) { S.menu = false; render(); return; }
  const el = e.target.closest("[data-a]"); if (!el || el.disabled) return;
  if (el.closest("form") && el.type === "submit") return;
  const f = ACT[el.dataset.a]; if (f) { e.preventDefault(); f(el, e); }
});
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("input", e => { const t = e.target; if (t.dataset?.rnote && S.reasons?.[S.ses]) ((S.reasons[S.ses])[t.dataset.rnote] ||= {}).n = t.value.slice(0, 200); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) closeModal();
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.('[role="button"][data-a]')) { e.preventDefault(); e.target.click(); } });
function updateKidSearch() {
  const search = document.querySelector("[data-kid-search]");
  if (!search) return;
  const q = search.value.trim().toLowerCase();
  const labels = [...document.querySelectorAll("[data-kid-list] [data-kid-name]")];
  let shown = 0, linked = 0;
  labels.forEach(label => {
    const checked = label.querySelector('input[name="kid"]').checked;
    const visible = q ? label.dataset.kidName.includes(q) : checked;
    label.hidden = !visible;
    if (visible) shown++;
    if (checked) linked++;
  });
  const count = document.querySelector("[data-kid-count]");
  if (count) count.textContent = q ? `${shown} matching student${shown === 1 ? "" : "s"}` : `${linked} linked · Search to add students`;
  const empty = document.querySelector("[data-kid-empty]");
  if (empty) empty.hidden = !q || shown > 0;
}
document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset?.kidSearch) updateKidSearch();
  const k = t.dataset?.k;
  if (k && t.tagName === "INPUT" && t.type !== "date") { S.f[k] = t.value; render(); }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.name === "kid") updateKidSearch();
  if (t.matches?.("[data-coach-select]")) {
    const coach = DB.coaches.find(c => c.id === t.value), form = t.closest("form");
    if (coach && form) {
      form.elements.title.value = coach.name;
      form.elements.body.value = (coach.quals || []).join("\n");
      const category = form.querySelector("[data-coach-category]");
      if (category && !category.value) category.value = "Coach";
    }
  }
  if (t.dataset?.k && (t.tagName === "SELECT" || t.type === "date")) { S.f[t.dataset.k] = t.value; render(); }
  if (t.dataset?.preview && t.files?.[0] && /^image\//.test(t.files[0].type)) { const box = document.getElementById(t.dataset.preview)?.querySelector(".av"); if (box) box.innerHTML = `<img src="${URL.createObjectURL(t.files[0])}" alt="New photo preview">`; }
  if (t.dataset?.impcol && S.imp) { S.imp.map[t.dataset.impcol] = t.value === "" ? null : +t.value; if (t.dataset.impcol === "class") modal("Import students and parents", impMapView(), { form: "impmap", submit: "Check", wide: true }); return; }
  if (t.dataset?.impcls != null && S.imp) { S.imp.cls[t.dataset.impcls] = t.value; return; }
  if (t.dataset?.reason) { ((S.reasons[S.ses] ||= {})[t.dataset.reason] ||= {}).r = t.value; render(); return; }
  if (t.dataset?.pref) { if (t.dataset.pref === "push" && t.checked && API.live) enablePush().catch(err => toast("⚠ " + err.message)); API.setPref(t.dataset.pref, t.checked).then(() => toast("Preference saved"), err => toast("⚠ " + err.message)); }
});
document.addEventListener("submit", async e => {
  const f = e.target.closest("form[data-f]"); if (!f) return; e.preventDefault();
  if (!f.checkValidity()) { f.reportValidity(); return; }
  const fd = new FormData(f), v = Object.fromEntries(fd), type = f.dataset.f, file = n => { const x = fd.get(n); return x && x.size ? x : null; };
  const btn = f.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
  try {
    switch (type) {
      case "login": { S.err = ""; S.notice = ""; if (CFG.turnstileSiteKey && !S.captcha) { S.err = "Please complete the security check."; render(); break; } busy(true);
        try { S.user = await API.signIn(v.id, v.pw, S.role, S.captcha); await afterSignIn(); } catch (err) { S.user = null; S.err = /invalid|credentials|not found/i.test(err.message) ? "Wrong login or password." : /captcha/i.test(err.message) ? "Please complete the security check." : /rate|too many/i.test(err.message) ? "Too many attempts. Please wait a few minutes." : err.message; S.captcha = ""; render(); } finally { busy(false); } break; }
      case "forgot": try { await API.resetPassword(v.id, S.captcha); S.auth = "sent"; } catch (err) { S.err = err.message; } render(); break;
      case "newpw": if (v.a !== v.b) { toast("Passwords don't match"); break; } try { await API.updatePassword(v.a); S.auth = "login"; S.invite = false; history.replaceState(null, "", location.pathname); toast("Password saved"); const u = await API.session(); if (u) { S.user = u; await afterSignIn(); } else render(); } catch (err) { S.err = err.message; render(); } break;
      case "changepw": if (v.a !== v.b) { toast("Passwords don't match"); break; } await run(() => API.updatePassword(v.a), "Password changed"); break;
      case "upload": await run(() => API.uploadPayment({ month: v.month, amount: +v.amount, method: v.method, ref: v.ref, file: file("slip") }), "Slip uploaded — the academy will verify it"); break;
      case "approve": await run(() => API.approveReg(v.id, v.cls), r => r?.parent_has_account ? "Approved · parent notified in the app" : "Approved · now create the parent's login under App logins"); break;
      case "student": { const ph = await shrinkPhoto(file("photo")); await run(() => API.saveStudent({ ...v, consent: !!v.consent }, ph), "Student saved"); break; }
      case "photo": { const ph = await shrinkPhoto(file("photo")); if (!ph) { toast("Choose a photo first"); break; } await run(() => API.setPhoto(v.k, v.id, ph), "Photo saved"); break; }
      case "myphoto": { const ph = await shrinkPhoto(file("photo")); if (!ph) { toast("Choose a photo first"); break; } await run(() => API.setMyPhoto(ph), "Photo updated"); break; }
      case "parent": await run(() => API.saveParent(v, fd.getAll("kid")), "Parent saved"); break;
      case "coach": { const ph = await shrinkPhoto(file("photo")); await run(() => API.saveCoach({ id: v.id, name: v.name, phone: v.phone, email: v.email, status: v.status, quals: v.quals.split(",").map(x => x.trim()).filter(Boolean) }, ph), "Coach saved"); break; }
      case "program": await run(() => API.addProgram(v.name), "Program added"); break;
      case "programstatus": await run(() => API.setProgramActive(v.id, v.on === "1"), v.on === "1" ? "Program restored" : "Program removed from the website"); break;
      case "classstatus": await run(() => API.setClassActive(v.id, v.on === "1"), v.on === "1" ? "Class restored" : "Class removed · existing records kept"); break;
      case "class": { const days = fd.getAll("days").map(Number); if (!days.length) { toast("Pick at least one training day"); break; } await run(() => API.saveClass({ ...v, days }), "Class saved"); break; }
      case "session": await run(() => API.createSessions(v), n => `${n} session(s) created`); break;
      case "cancel": await run(() => API.cancelSession(v.id, v.reason), "Session cancelled · families notified"); break;
      case "recordpay": await run(() => API.recordPayment(v), "Payment recorded · receipt issued"); break;
      case "tx": await run(() => API.addTx({ type: v.type, date: v.date, amount: +v.amount, cat: v.cat, desc: v.desc, method: v.method, ref: v.ref, file: file("file") }), "Transaction saved"); break;
      case "website": { const w = wset(), part = f.dataset.part, n = { ...w };
        if (part === "home") Object.assign(n, { title1: v.title1, title2: v.title2, slogan: v.slogan, mission: v.mission, cta: v.cta, cta2: v.cta2, values: v.values, banner: v.banner, banner_until: v.banner_until || null, enrollment: !!v.enrollment, show_intro: !!v.show_intro, copy: Object.fromEntries(COPY_FIELDS.map(([key]) => [key, v["copy_" + key] || ""])) });
        if (part === "look") Object.assign(n, { theme: v.theme === "custom" ? v.custom : v.theme, sections: Object.fromEntries(Object.keys(SECTIONS).map(x => [x, !!v["sec_" + x]])), order: w.order, gallery_speed: +v.gallery_speed || 6, gallery_autoplay: !!v.gallery_autoplay });
        if (part === "contact") { const bad = ["map", "facebook", "instagram", "tiktok", "youtube", "x"].filter(x => v[x] && !/^https:\/\//i.test(v[x])); if (bad.length) { toast("⚠ Links must start with https://"); break; }
          Object.assign(n, { hours: v.hours, map: v.map, footer: v.footer, social: { facebook: v.facebook, instagram: v.instagram, tiktok: v.tiktok, youtube: v.youtube, x: v.x } }); }
        const saved = await run(() => API.saveWebsite(n), r => { const lost = part === "contact" ? ["map", ...Object.keys(n.social)].filter(x => (x === "map" ? n.map : n.social[x]) && !(x === "map" ? r?.map : r?.social?.[x])) : []; return lost.length ? `Saved · ${lost.join(", ")} link not accepted (wrong website)` : "Website updated"; }); break; }
      case "siteitem": await run(() => API.saveSiteItem({ ...v, published: !!v.published }, file("img")), "Saved to the website"); break;
      case "websiteprogram": await run(() => API.saveWebsiteProgram({ ...v, website_features: v.website_features.split("\n").map(x => x.trim()).filter(Boolean), website_visible: v.id ? DB.programs.find(p => p.id === v.id)?.website_visible !== false : true }), "Program website content saved"); break;
      case "announce": await run(() => API.announce(v.aud, f.querySelector("select").selectedOptions[0].textContent, v.msg, !!v.sms), n => `Sent to ${n} people` + (v.sms ? " · SMS queued" : "")); break;
      case "sms": { const events = Object.fromEntries(SMS_EVENTS.map(([k]) => [k, !!v["ev_" + k]]));
        await run(() => API.saveSmsSettings({ enabled: !!v.enabled, events, reminder_start_day: +v.startDay || 1, reminder_days_before_end: +v.beforeEnd || 0, admin_phones: v.adminPhones, quiet_start: v.qs, quiet_end: v.qe, monthly_limit: +v.limit || 0, footer: v.footer, cost: +v.cost || 0 }), "SMS settings saved"); break; }
      case "feeremind": await run(() => API.sendFeeReminders(), n => `Reminders sent to ${n} ${n === 1 ? "family" : "families"}`); break;
      case "fb": { const a = f.querySelector("select[name=album]"); await run(() => API.saveFb({ enabled: !!v.enabled, album: v.album || "", album_name: v.album ? a.selectedOptions[0].textContent.replace(/ \(\d+\)$/, "") : "", approve: !!v.approve }), "Facebook sync saved"); break; }
      case "impfile": { const f0 = file("sheet"); if (!f0) { toast("Choose a file first"); break; } if (f0.size > 10 * 1024 * 1024) { toast("⚠ File is larger than 10 MB"); break; } busy(true);
        try { await loadScript(FA_LIB.xlsx); const wb = XLSX.read(new Uint8Array(await f0.arrayBuffer()), { type: "array", cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]];
          const all = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: "" }).filter(r => r.some(c => String(c).trim()));
          if (all.length < 2) throw new Error("The first sheet has no rows under the header row");
          const first = XLSX.utils.decode_range(ws["!ref"] || "A1").s.r + 1, headers = all[0].map(h => String(h).trim());
          S.imp = { file: f0.name, headers, rows: all.slice(1).slice(0, 3000), first, map: impGuess(headers), cls: {} };
          if (all.length - 1 > 3000) toast("Only the first 3000 rows will be imported");
          modal("Import students and parents", impMapView(), { form: "impmap", submit: "Check", wide: true });
        } catch (e) { toast("⚠ Could not read the sheet: " + e.message); } finally { busy(false); } break; }
      case "impmap": { const I2 = S.imp; if (I2.map.student == null || (I2.map.parent == null && I2.map.phone == null)) { toast("⚠ Choose the columns for student name and parent name or phone"); break; }
        const rows = impRows(); busy(true);
        try { const r = await API.importPeople(rows, true); I2.ready = rows; modal("Check before importing", impPreviewView(r, rows) + '<div class="row"><button type="button" class="btn" data-a="impback">← Back</button></div>', { form: "impgo", submit: r.students ? `Import ${r.students} student${r.students === 1 ? "" : "s"}` : "Nothing to import", wide: true }); }
        catch (e) { toast("⚠ " + e.message); } finally { busy(false); } break; }
      case "impgo": { const rows = S.imp?.ready; if (!rows) break; await run(() => API.importPeople(rows, false), r => `Imported ${r.students} students · ${r.new_parents} new families`); S.imp = null; break; }
      case "remove": await run(() => API.removePerson(v.k, v.id), r => `${r.name} ${r.action === "deleted" ? "deleted" : "archived"}`); break;
      case "report": await run(() => API.reportAbsence(v.ses, v.stu, v.reason, v.note), "Absence reported · the coach has been told"); break;
      case "testsms": await run(() => API.testSms(v.phone), ph => `Test SMS queued to ${ph}`); break;
      case "settings": await run(() => API.saveSettings({ academy: { ...DB.settings.academy, name: v.name, phone: v.phone, whatsapp: v.whatsapp, email: v.email, address: v.address }, lateCharge: !!v.late, regFee: +v.regFee || 0 }), "Settings saved"); break;
      case "mklogin": await run(() => API.createLogin({ kind: v.kind, entity_id: v.entity_id || null, name: v.name, email: v.email || null, phone: v.phone || null, password: v.password || null }), r => r?.invited ? `Invitation emailed to ${v.email}` : `Login created: ${r?.login || ""} — share the password with them`); break;
      case "setpw": await run(() => API.setUserPassword(v.profile, v.password), "Password updated"); break;
    }
  } finally { if (btn && document.body.contains(btn)) btn.disabled = false; }
});
/* ---------- safety net: an unexpected error never leaves a blank or frozen screen ---------- */
let lastCrash = 0;
const crashed = e => { console.error(e); busy(false); if (Date.now() - lastCrash < 4000) return; lastCrash = Date.now();
  toast(transient(e) ? "⚠ Connection problem — check your internet and try again." : "⚠ Something went wrong. Please try again; if it keeps happening, reload the page."); };
addEventListener("error", e => { if (e.error) crashed(e.error); });
addEventListener("unhandledrejection", e => crashed(e.reason));
addEventListener("online", () => { if (S.user && DB && API.live) reload().then(render).catch(() => {}); });
/* ---------- security: sign-out, idle timeout, bot check ---------- */
async function signOutClean(notice) {
  try { await API.signOut(); } catch (e) {}
  try { Object.keys(localStorage).filter(k => k.startsWith("fa-cache-")).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) {}
  S.user = null; DB = null; S.auth = "login"; S.drafts = {}; S.f = {}; S.notice = notice || ""; closeModal(); render();
}
let lastActive = Date.now();
["pointerdown", "keydown", "scroll", "touchstart"].forEach(ev => addEventListener(ev, () => { lastActive = Date.now(); }, { passive: true }));
setInterval(() => { if (!S.user || !DB) return; const limit = (S.user.role === "admin" ? 15 : 60) * 60000; if (Date.now() - lastActive > limit) signOutClean("You were signed out after a period of inactivity."); }, 30000);
let tsReady = null;
function mountCaptcha() {
  const el = document.getElementById("ts"); if (!el || el.childElementCount || !CFG.turnstileSiteKey) return;
  tsReady ||= loadScript("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
  tsReady.then(() => { S.captcha = ""; window.turnstile.render(el, { sitekey: CFG.turnstileSiteKey, callback: t => { S.captcha = t; }, "expired-callback": () => { S.captcha = ""; } }); }).catch(() => {});
}
async function afterSignIn() {
  await enter();
}

/* ---------- installable app: service worker, updates, install button, offline ---------- */
let swWaiting = null, installEvt = null;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function registerSW() {
  if (!("serviceWorker" in navigator) || !(location.protocol === "https:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) return;
  navigator.serviceWorker.register("../sw.js", { scope: "../" }).then(reg => {
    const waiting = w => { if (w && navigator.serviceWorker.controller) { swWaiting = w; S.swUpdate = true; render(); } };
    waiting(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; w && w.addEventListener("statechange", () => { if (w.state === "installed") waiting(w); }); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (S.swUpdate && !reloaded) { reloaded = true; location.reload(); } });
}
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; render(); });
addEventListener("appinstalled", () => { installEvt = null; toast("Fauzan Academy is installed on this device"); render(); });
function installButton() {
  if (standalone()) return "";
  if (installEvt) return `<button class="btn" data-a="install" type="button">${I("upload")} Install the app on this device</button>`;
  if (isIOS()) return `<button class="btn" data-a="install" type="button">${I("upload")} Add to iPhone home screen</button>`;
  return "";
}
async function installApp() {
  if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => null); if (r?.outcome === "accepted") installEvt = null; closeModal(); render(); return; }
  modal("Add to your home screen", `<ol style="list-style:none;padding:0;display:grid;gap:14px;margin:0">
    <li class="row"><span class="chip c-red">1</span> Open this page in <b>Safari</b>.</li>
    <li class="row"><span class="chip c-red">2</span> Tap the <b>Share</b> button <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-label="share icon"><path d="M12 15V3M8 7l4-4 4 4M5 11v9h14v-9"/></svg> at the bottom of the screen.</li>
    <li class="row"><span class="chip c-red">3</span> Choose <b>Add to Home Screen</b>, then tap <b>Add</b>.</li></ol>
    <p class="mute sm">The Fauzan Academy icon appears on your home screen and opens like a normal app. Turn on notifications under Alerts after installing.</p>`);
}
S.offline = !navigator.onLine;
addEventListener("online", () => { S.offline = false; render(); });
addEventListener("offline", () => { S.offline = true; render(); });

/* ---------- boot ---------- */
async function enter() {
  S.view = S.user.role === "admin" ? "overview" : "home"; S.month = CUR; S.child = "all"; S.auth = "login";
  try { await reload(); }
  catch (e) {
    let cached = null; try { cached = JSON.parse(localStorage.getItem("fa-cache-" + S.user.id) || "null"); } catch (x) {}
    if (cached && !navigator.onLine) { DB = cached; toast("Offline — showing your last saved data"); } else { S.err = e.message; S.user = null; DB = null; render(); return; }
  }
  if (S.user.lang) S.lang = S.user.lang;
  const want = new URLSearchParams(location.search).get("go");          // home-screen shortcuts: ?go=pay etc.
  if (want && (S.user.role === "admin" ? A[want] : (NAV[S.user.role] || []).some(n => n[0] === want))) S.view = want;
  render(); flushOutbox();
  API.listen(n => { DB.notes.unshift({ id: n.id, to: meKey(), txt: n.text, kind: n.kind, t: todayStr(), read: false }); render(); toast("🔔 " + n.text); });
}
(async function boot() {
  try { S.lang = localStorage.getItem("fa-lang") || "en"; } catch (e) {}
  registerSW();
  const h = location.hash;
  if (/type=(invite|recovery)/.test(h)) { S.invite = /type=invite/.test(h); S.auth = "newpw"; }
  if (API) API.onAuth(ev => { if (ev === "PASSWORD_RECOVERY") { S.auth = "newpw"; S.user = null; render(); } if (ev === "SIGNED_OUT" && S.user) { S.user = null; DB = null; render(); } });
  try {
    if (!API) { render(); return; }
    if (S.auth !== "newpw") { const u = await API.session(); if (u) { S.user = u; await afterSignIn(); return; } }
  } catch (e) { S.err = e.message; }
  render();
})();
}
