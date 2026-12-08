/* Fauzan Academy — public website script (kept in its own file so the site can use a strict Content-Security-Policy) */
(async () => {
/* ===== EDIT YOUR ACADEMY DETAILS HERE (used until your Supabase project is connected; then content comes from the admin portal) ===== */
const LOGIN_URL="app/index.html"; /* address of your app's login page */
const CONTACT={phone:"+960 991 1142",whatsapp:"9609911142",email:"fauzanacademy2020@gmail.com",address:"Maldives"};
const VALUES=[["Discipline","On time, prepared and giving full effort every session."],["Teamwork","We win together and learn together."],["Confidence","Every student learns to believe in their ability."],["Fitness","Strong, healthy bodies built the right way."],["Excellence","Small improvements every day add up to champions."]];
const PROGRAMS=[
 {n:"Football",i:"ball",a:"6 – 17 yrs",d:"Sat – Thu",t:"4:00 – 6:00 pm",x:"Technique, tactics and match play in age-group squads.",f:["Ball mastery and first touch","Positional play and small-sided games","Weekend friendly matches"]},
 {n:"Handball",i:"hb",a:"9 – 18 yrs",d:"Sun, Tue, Thu",t:"4:30 – 6:00 pm",x:"Fast, physical team play — passing, jumping shots and defence.",f:["Passing, dribbling and jump shots","Boys' and girls' squads","League and tournament matches"]},
 {n:"Swimming",i:"swim",a:"5 – 16 yrs",d:"Fri, Sat",t:"7:00 – 8:30 am",x:"Learn-to-swim through to competitive stroke training.",f:["Water safety for beginners","All four competitive strokes","Gala and time-trial preparation"]},
 {n:"Athletics",i:"run",a:"8 – 18 yrs",d:"Sun, Wed",t:"5:00 – 6:30 pm",x:"Sprints, distance, jumps and throws with fitness testing.",f:["Sprint and running technique","Jumps and throws","Termly fitness testing"]},
 {n:"Wellness",i:"well",a:"All ages",d:"Mon, Thu",t:"6:30 – 7:30 pm",x:"Stretching, mobility, nutrition and healthy habits for every athlete.",f:["Yoga-based stretching and mobility","Injury prevention and recovery","Nutrition and healthy-living talks"]}];
const EVENTS=[
 {d:"2026-12-12",n:"Inter-Academy Football Cup",p:"Main ground",k:"Competition"},
 {d:"2026-12-20",n:"Winter Training Camp (5 days)",p:"Academy campus",k:"Camp"},
 {d:"2027-01-09",n:"Open Trials — New Students",p:"Main ground",k:"Special event"},
 {d:"2027-01-24",n:"Junior Swimming Gala",p:"City pool",k:"Competition"},
 {d:"2027-02-14",n:"Annual Sports Day & Prize Giving",p:"Academy campus",k:"Special event"}];
const HISTORY=[["2016","Founded","Started with 20 students and one football field."],["2018","First trophy","U-14 team won the district youth league."],["2020","New programs","Added swimming and athletics."],["2022","Handball & girls' teams","Launched handball and girls' squads."],["2024","300+ students","Opened the second training ground and the wellness program."],["2026","National medals","Students won medals at national youth championships."]];
const MEDALS={trophies:14,gold:18,silver:16,bronze:14};
const HONOURS=[["2026","National Youth Championship — Athletics 100m, Gold","Student athlete, U-16"],["2025","Inter-Academy Football Cup — Winners","U-15 football team"],["2025","Junior Swimming Gala — 3 Silver medals","Swimming squad"],["2024","Regional Handball League — Runners-up","Girls' U-17 team"],["2023","District Handball Cup — Winners","U-15 handball team"]];
const COACHES=[
 {n:"Head Coach",r:"Football & Academy Director",y:15,b:"Leads the football program and the academy's coaching standards.",q:["Licensed football coach","First aid certified","Youth safeguarding trained"]},
 {n:"Swimming Coach",r:"Aquatics",y:10,b:"Takes swimmers from first lessons to gala finals.",q:["Certified swimming instructor","Lifeguard qualified","Former national swimmer"]},
 {n:"Handball Coach",r:"Handball",y:8,b:"Built the academy's boys' and girls' handball squads.",q:["Level 2 handball coach","Sports science diploma","Referee certified"]},
 {n:"Wellness Coach",r:"Wellness & mobility",y:6,b:"Keeps every athlete flexible, healthy and injury-free.",q:["Certified yoga instructor","Sports nutrition course","First aid certified"]},
 {n:"Athletics Coach",r:"Track & field / fitness",y:12,b:"Runs athletics and fitness testing across all programs.",q:["Athletics coaching certificate","Strength & conditioning","Youth safeguarding trained"]}];
const POSTS=[
 {k:"News",t:"U-15 team reaches the cup semi-final",b:"A 3–1 win on Friday sends our boys into the semi-final next weekend. Come and support!",h:"2 hours ago"},
 {k:"Announcement",t:"Winter camp registration now open",b:"Places are limited to 60 students. Register at the office or through the form on this page.",h:"Yesterday"},
 {k:"Training",t:"New handball session",b:"From next week, U-13 handball trains at 4:30 pm on Sundays, Tuesdays and Thursdays.",h:"2 days ago"},
 {k:"Photos",t:"Sports day highlights",b:"Our favourite shots from last weekend's training day.",h:"3 days ago",ph:true},
 {k:"Training",t:"Fitness testing this week",b:"All athletics students: bring running shoes and a water bottle for beep tests on Wednesday.",h:"4 days ago"},
 {k:"Announcement",t:"Kit collection",b:"New season kits are ready. Parents can collect them from the office from 4 pm.",h:"1 week ago"}];
/* Gallery: c = category, r = height/width ratio. Replace with real photos: add src:"photos/match.jpg" */
const GALLERY=[{t:"Fauzan Academy cover",c:"Academy",r:355/960,src:"assets/cover.png"},{t:"Match day",c:"Football",r:1.3},{t:"Swim training",c:"Swimming",r:.75},{t:"Handball final",c:"Handball",r:1.1},{t:"Sprint start",c:"Athletics",r:1.45},{t:"U-13 squad",c:"Football",r:.8},{t:"Gala finals",c:"Swimming",r:1.25},{t:"Morning stretch",c:"Wellness",r:.7},{t:"Jump shot",c:"Handball",r:1},{t:"Penalty practice",c:"Football",r:1.5},{t:"Yoga session",c:"Wellness",r:1.2},{t:"Relay team",c:"Athletics",r:.85},{t:"Butterfly drill",c:"Swimming",r:1.05}];
/* Sponsors: [level, name, logo image (optional, e.g. "assets/sponsors/bml.png")] */
const SPONSORS=[["Main sponsor","Island Sports Co."],["Gold partner","Blue Wave Water"],["Gold partner","City Pharmacy"],["Supporter","Local Council"],["Supporter","Sunrise Bakery"]];
/* ===== END OF EDITABLE DETAILS ===== */

/* ----- live content from the academy database (Supabase), managed in Admin → Website ----- */
const HAS_LIVE_CONFIG = !!(window.FA_CONFIG?.supabaseUrl && window.FA_CONFIG?.supabaseAnonKey);
const LIVE = await (async () => {
  const C = window.FA_CONFIG || {}; if (!C.supabaseUrl || !C.supabaseAnonKey) return null;
  try {
    if (!window.supabase) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = window.FA_LIB.supabase; s.onload = res; s.onerror = rej; document.head.append(s); });
    const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: false } });
    const { data, error } = await sb.rpc("get_public_site");   // the only public read: published content, no personal data
    if (error) throw error;
    return { sb, ...data };
  } catch (e) { console.warn("Live content unavailable", e); return null; }
})();
if (LIVE) {
  const a = LIVE.academy || {}, w = LIVE.website || {}, by = k => (LIVE.items || []).filter(i => i.kind === k);
  const img = p => p ? LIVE.sb.storage.from("site").getPublicUrl(p).data.publicUrl : null, yr = d => d ? String(d).slice(0, 4) : "";
  const rep = (arr, vals) => arr.splice(0, arr.length, ...vals);   // live: only real content, never the built-in samples
  const coachPhotos = by("coach").filter(i => i.photo_path && !i.image_path), coachPhotoUrls = new Map();
  if (coachPhotos.length) {
    const { data, error } = await LIVE.sb.storage.from("photos").createSignedUrls(coachPhotos.map(i => i.photo_path), 3600);
    if (error) console.warn("Coach photos unavailable", error);
    else (data || []).forEach((photo, i) => {
      if (photo.signedUrl) coachPhotoUrls.set(coachPhotos[i].photo_path, photo.signedUrl);
      else console.warn("Coach photo unavailable", photo.error || coachPhotos[i].photo_path);
    });
  }
  Object.keys(CONTACT).forEach(k => CONTACT[k] = "");
  for (const k of ["phone", "whatsapp", "email", "address"]) if (a[k]) CONTACT[k] = a[k];
  rep(VALUES, by("value").map(i => [i.title, i.body || ""]));
  rep(EVENTS, by("event").filter(i => i.date).map(i => ({ d: i.date, n: i.title, p: i.body || "", k: i.category || "Event" })));
  rep(POSTS, by("post").map(i => ({ k: i.category || "News", t: i.title, b: i.body || "", h: i.date ? new Date(i.date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "", ph: !!i.image_path })));
  rep(HONOURS, by("achievement").map(i => [yr(i.date), i.title, i.body || ""]));
  rep(HISTORY, by("history").map(i => [yr(i.date), i.title, i.body || ""]));
  rep(COACHES, by("coach").map(i => { const l = (i.body || "").split("\n").map(x => x.trim()).filter(Boolean); return { n: i.title, r: i.category || "Coach", y: "", b: l[0] || "", q: l.slice(1), img: img(i.image_path) || coachPhotoUrls.get(i.photo_path) || null }; }));
  rep(SPONSORS, by("sponsor").map(i => [i.category || "Partner", i.title, img(i.image_path)]));
  rep(GALLERY, by("gallery").filter(i => i.image_path).map(i => ({ t: i.title, c: i.category || "Academy", r: 1, src: img(i.image_path) })));
  rep(PROGRAMS, (LIVE.programs || []).map(p => {
    const ks = p.schedule || [];
    return { n: p.name, i: p.icon || "ball", a: p.age_range || "", d: [...new Set(ks.flatMap(c => c.days))].sort().map(d => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join(", "), t: [...new Set(ks.map(c => c.start + " – " + c.end))].slice(0, 2).join(" / "), x: p.description || "", f: p.features || [] };
  }));
  const note = document.querySelector(".fbase span:last-child"); if (note) note.textContent = "";
  const st = LIVE.stats || {}, nums = [st.students, st.coaches, st.programs, st.achievements];
  document.querySelectorAll(".stats [data-count]").forEach((el, i) => { el.dataset.count = nums[i] ?? 0; });
  const lbl = document.querySelectorAll(".stats span"); if (lbl[0]) lbl[0].textContent = "Active students"; if (lbl[3]) lbl[3].textContent = "Achievements";
} else if (HAS_LIVE_CONFIG) {
  for (const a of [VALUES, PROGRAMS, EVENTS, HISTORY, HONOURS, COACHES, POSTS, GALLERY, SPONSORS]) a.splice(0);
  Object.keys(CONTACT).forEach(k => CONTACT[k] = "");
  const status = document.querySelector("#site-unavailable"), main = document.querySelector("main");
  if (status) { status.hidden = false; status.style.display = "block"; }
  if (main) main.style.display = "none";
}

/* website settings chosen by the academy in Admin → Website (the sample site reads the sample app's settings) */
const W=(()=>{if(LIVE)return LIVE.website||{};const C=window.FA_CONFIG||{};if(C.supabaseUrl||!C.allowDemo)return {};try{return JSON.parse(localStorage.getItem("fauzan-proto-v1"))?.settings?.website||{}}catch(e){return {}}})();
const COPY = W.copy || {};
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const ICON={
 ball:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/><path d="M12 3v4M21 10h-5M17 20l-2.5-5.5M7 20l2.5-5.5M3 10h5"/></svg>',
 hb:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><circle cx="18" cy="4.5" r="2.5"/><circle cx="10" cy="5" r="2"/><path d="M10 7v6l-4 7M10 13l4 3 1 5M10 9l6-3M10 9L5 11"/></svg>',
 well:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><path d="M12 20c-4-2-7-5-7-9 3 0 5 2 7 5 2-3 4-5 7-5 0 4-3 7-7 9z"/><path d="M12 16c-2-3-2-7 0-11 2 4 2 8 0 11z"/></svg>',
 vb:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 3c0 6 3 9 8 11M12 12c-5 3-6 6-5 8M12 12c5-1 7-4 7-8"/></svg>',
 swim:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><circle cx="17" cy="6" r="2"/><path d="M4 12l5-3 4 3 3-2M2 17c2 0 2-1.5 4-1.5S8 17 10 17s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/></svg>',
 run:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><circle cx="15" cy="4.5" r="2"/><path d="M6 20l4-5 3 2 1 4M9 11l3-3 3 3 3 1M12 8l-1 6"/></svg>',
 fist:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><path d="M7 10V7a2 2 0 014 0v3M11 9V6a2 2 0 014 0v4M15 9a2 2 0 014 0v4a7 7 0 01-7 7H11a6 6 0 01-6-6v-2a2 2 0 014 0"/></svg>'};

$("#yr").textContent=new Date().getFullYear();
$("#loginNav").href=LOGIN_URL;$("#loginHero").href=LOGIN_URL;
$("#values").outerHTML=VALUES.map(([h,p])=>`<div class="card spot"><h3 style="color:var(--red)">${esc(h)}</h3><p class="mute">${esc(p)}</p></div>`).join("");

$("#sports").innerHTML=PROGRAMS.map(p=>`<a href="#programs" data-go="${esc(p.n)}">${ICON[p.i]||ICON.ball}<span>${esc(p.n)}</span></a>`).join("");
/* programs: sticky stage + steps */
$("#psteps").innerHTML=PROGRAMS.map((p,i)=>`<article class="card pstep spot" data-i="${i}"><div class="mini">${ICON[p.i]||ICON.ball}</div><h3>${esc(p.n)}</h3><p style="font-size:17px">${esc(p.x)}</p><dl><div><dt>Ages</dt><dd>${esc(p.a)}</dd></div><div><dt>Days</dt><dd>${esc(p.d)}</dd></div><div><dt>Time</dt><dd>${esc(p.t)}</dd></div></dl><ul>${p.f.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><a class="btn solid" href="#register" data-prog="${esc(p.n)}">Join ${esc(p.n)}</a></article>`).join("") || '<p class="mute">No programs are currently available.</p>';
$("#r-prog").innerHTML+=PROGRAMS.map(p=>`<option>${esc(p.n)}</option>`).join("");
$$("[data-go]").forEach(a=>a.addEventListener("click",e=>{const k=PROGRAMS.findIndex(p=>p.n===a.dataset.go);const el=$$(".pstep")[k];if(el){e.preventDefault();el.scrollIntoView({behavior:RM?"auto":"smooth",block:"center"})}}));
$$("[data-prog]").forEach(a=>a.addEventListener("click",()=>{$("#r-prog").value=a.dataset.prog}));
let cur=-1;const stage=$("#stage");
const showProg=i=>{if(i===cur||!PROGRAMS[i])return;cur=i;const p=PROGRAMS[i];
  stage.innerHTML=`<div class="bgicon">${ICON[p.i]||ICON.ball}</div><div class="big swap">${ICON[p.i]||ICON.ball}</div><div class="swap"><p style="font-weight:600;color:var(--tint)">${esc([p.a,p.d].filter(Boolean).join(" · "))}</p><h3>${esc(p.n)}</h3></div><div class="dots">${PROGRAMS.map((_,k)=>`<i class="${k===i?"on":""}"></i>`).join("")}</div>`;
  $$(".pstep").forEach(s=>s.classList.toggle("on",+s.dataset.i===i));};
if(PROGRAMS.length)showProg(0);else stage.hidden=true;
const pio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)showProg(+e.target.dataset.i)}),{rootMargin:"-45% 0px -45% 0px"});
$$(".pstep").forEach(s=>pio.observe(s));

/* events */
const fmt=(d,o)=>new Date(d+"T00:00:00").toLocaleDateString("en-GB",o);
const up=EVENTS.filter(e=>new Date(e.d+"T23:59:59")>=new Date()).sort((a,b)=>a.d.localeCompare(b.d));
$("#evlist").innerHTML=up.length?up.map(e=>`<div class="ev glass"><div class="d">${fmt(e.d,{day:"2-digit"})}<small>${fmt(e.d,{month:"short",year:"numeric"})}</small></div><div><h3>${esc(e.n)}</h3><p class="mute">${esc(e.p)} · ${fmt(e.d,{weekday:"long"})}</p></div><span class="tag">${esc(e.k)}</span></div>`).join(""):`<p class="mute">No upcoming events right now — check the live feed for news.</p>`;
const nx=up[0],nb=$("#next");
if(nx){
  nb.innerHTML=`<div style="flex:1 1 240px"><p style="font-weight:600;color:var(--gold)">Next up</p><h3 style="font-size:30px">${esc(nx.n)}</h3><p class="mute">${fmt(nx.d,{weekday:"long",day:"numeric",month:"long"})} · ${esc(nx.p)}</p></div><div class="cd" aria-label="Countdown"><div><b id="cdd">0</b><span>days</span></div><div><b id="cdh">0</b><span>hours</span></div><div><b id="cdm">0</b><span>mins</span></div></div>`;
  const tick=()=>{const ms=Math.max(0,new Date(nx.d+"T08:00:00")-new Date());$("#cdd").textContent=Math.floor(ms/864e5);$("#cdh").textContent=Math.floor(ms/36e5)%24;$("#cdm").textContent=Math.floor(ms/6e4)%60};
  tick();setInterval(tick,30000);
}else nb.remove();

/* timeline */
$("#vtl").insertAdjacentHTML("beforeend",HISTORY.map(([y,h,p],i)=>`<div class="ti${i%2?" r":""}"><div class="card"><div class="yr">${esc(y)}</div><h3>${esc(h)}</h3><p class="mute" style="margin-top:6px">${esc(p)}</p></div></div>`).join(""));

/* achievements bento */
const medal=c=>`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 2h6l4 12h-6zM32 2h-6l-4 12h6z" style="fill:var(--red)"/><circle cx="24" cy="30" r="14" fill="${c}"/><circle cx="24" cy="30" r="9" fill="none" stroke="#00000033" stroke-width="2"/></svg>`;
const cup=`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 6h20v10a10 10 0 01-20 0z" fill="#f2b705"/><path d="M14 9H7a6 6 0 006 9M34 9h7a6 6 0 01-6 9" fill="none" stroke="#f2b705" stroke-width="3"/><path d="M21 26h6v8h-6zM15 36h18v6H15z" fill="#f2b705"/></svg>`;
const L=HONOURS[0]||["","",""];
$("#abento").innerHTML=`<div class="glass a-big">${cup}<div><b class="n" data-count="${MEDALS.trophies}">0</b><p style="font-size:18px">Trophies in the cabinet</p></div></div>
<div class="glass medal">${medal("#f2b705")}<div><b class="n" data-count="${MEDALS.gold}">0</b><p class="mute">Gold medals</p></div></div>
<div class="glass medal">${medal("#c7cdd3")}<div><b class="n" data-count="${MEDALS.silver}">0</b><p class="mute">Silver medals</p></div></div>
<div class="glass medal">${medal("#cd7f32")}<div><b class="n" data-count="${MEDALS.bronze}">0</b><p class="mute">Bronze medals</p></div></div>
${HONOURS.length?"":"<!--"}<div class="glass" style="background:color-mix(in srgb,var(--red) 20%,transparent)"><p style="font-weight:600;color:var(--gold)">Latest · ${esc(L[0])}</p><h3>${esc(L[1])}</h3><p class="mute">${esc(L[2])}</p></div>${HONOURS.length?"":"-->"}
<div class="glass a-full"><h3 style="margin-bottom:8px">Honours board</h3><table class="honours"><thead><tr><th>Year</th><th>Achievement</th><th>Student / team</th></tr></thead><tbody>${HONOURS.map(r=>`<tr>${r.map((c,i)=>`<td${i?"":' style="font-weight:700;color:#f2b705"'}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;

/* coaches flip */
$("#coachlist").innerHTML=COACHES.map(c=>`<div class="flip" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(c.n)} — show profile"><div class="flip-in"><div class="face front spot"><div class="pic" aria-hidden="true">${c.img?`<img src="${esc(c.img)}" alt="" loading="lazy">`:esc(c.n.split(" ").map(w=>w[0]).join(""))}</div><h3>${esc(c.n)}</h3><p class="role">${esc(c.r)}</p><p class="hint">Hover or tap to see profile ↻</p></div><div class="face back"><div><h3>${esc(c.n)}</h3><p style="color:#ffb3ad;font-weight:600">${esc(c.r)}</p><p style="margin-top:10px;color:#d6d1ce">${esc(c.b)}</p><ul>${c.q.map(q=>`<li>${esc(q)}</li>`).join("")}</ul></div>${c.y ? `<div><span class="yrs">${esc(c.y)}+</span> <span style="color:#cfcac7">years coaching</span></div>` : ""}</div></div></div>`).join("");
$$(".flip").forEach(f=>{const t=()=>{f.classList.toggle("on");f.setAttribute("aria-pressed",f.classList.contains("on"))};f.addEventListener("click",t);f.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();t()}})});

/* feed */
const KINDS=["All","News","Announcement","Training","Photos"];let kind="All";
const drawPosts=()=>{
  $("#chips").innerHTML=KINDS.map(k=>`<button type="button" class="chip" aria-pressed="${k===kind}" data-k="${k}">${k}</button>`).join("");
  const list=POSTS.filter(p=>kind==="All"||p.k===kind);
  $("#posts").innerHTML=list.map(p=>`<article class="card post"><div class="av"><img src="assets/logo.jpg" alt=""></div><div><p class="kind">${esc(p.k)}</p><h3 style="font-size:20px">${esc(p.t)}</h3><p class="meta">Fauzan Academy · ${esc(p.h)}</p><p style="margin-top:8px">${esc(p.b)}</p>${p.ph?`<div class="ph">Photo album</div>`:""}</div></article>`).join("")||`<p class="mute">No posts in this category yet.</p>`;};
const vt=f=>document.startViewTransition&&!RM?document.startViewTransition(f):f();
$("#chips").addEventListener("click",e=>{const b=e.target.closest(".chip");if(b){kind=b.dataset.k;vt(drawPosts)}});
drawPosts();

/* masonry gallery + lightbox */
const PAL=[["var(--red)","var(--deep)"],["#141414","#3a3533"],["var(--red2)","#f2b705"],["#2a2726","var(--red)"]];
const art=(g,i)=>{const[a,b]=PAL[i%4],h=Math.round(300*g.r);return `<svg viewBox="0 0 300 ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="g${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="${h}" fill="url(#g${i})"/><path d="M-40 ${h} L${h*.6} 0 H${h*.6+70} L30 ${h}Z" fill="#fff" opacity=".1"/><circle cx="${200-(i%3)*40}" cy="${h*.35}" r="${30+(i%4)*8}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="6"/><path d="M0 ${h*.82} Q150 ${h*.7} 300 ${h*.82} V${h} H0Z" fill="#000" opacity=".18"/></svg>`};
const media=(g,i)=>g.src?(g.video?`<video src="${esc(g.src)}" muted playsinline></video>`:`<img src="${esc(g.src)}" alt="${esc(g.t)}" loading="lazy">`):art(g,i);
let gcat="All",shown=[],gi=0,playing=!RM&&W.gallery_autoplay!==false,t0=0;const DUR=Math.min(15,Math.max(3,+W.gallery_speed||5))*1000,cats=()=>["All",...new Set(GALLERY.map(g=>g.c))];
const track=$("#gal"),thumbs=$("#thumbs"),gbar={style:{},dataset:{}};let gp=0;
const slideMedia=(g,i)=>g.src?(g.video?`<video src="${esc(g.src)}" muted playsinline loop></video>`:`<img src="${esc(g.src)}" alt="${esc(g.t)}" class="${g.r<.6?"fit":""}">`):art({...g,r:.5},i);
const drawGal=()=>{
  $("#gchips").innerHTML=cats().map(c=>`<button type="button" class="chip" aria-pressed="${c===gcat}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  shown=GALLERY.map((g,i)=>({g,i})).filter(x=>gcat==="All"||x.g.c===gcat);
  track.innerHTML=shown.map(({g,i},k)=>`<figure class="slide" data-k="${k}" role="group" aria-roledescription="slide" aria-label="${k+1} of ${shown.length}: ${esc(g.t)}">${slideMedia(g,i)}<span class="zoom" aria-hidden="true">⤢</span><figcaption><small>${esc(g.c)}</small><b>${esc(g.t)}</b></figcaption></figure>`).join("");
  $("#segs").innerHTML=shown.map(()=>"<i></i>").join("");
  thumbs.innerHTML=shown.map(({g,i},k)=>`<button type="button" data-k="${k}" aria-label="Show ${esc(g.t)}">${g.src&&!g.video?`<img src="${esc(g.src)}" alt="">`:art({...g,r:.62},i+200)}</button>`).join("");
  gi=0;track.scrollLeft=0;mark(0);flow();};
const flow=()=>{const c=track.scrollLeft+track.clientWidth/2;$$(".slide").forEach(el=>{const d=Math.max(-2,Math.min(2,(el.offsetLeft+el.clientWidth/2-c)/el.clientWidth));const a=Math.min(1,Math.abs(d));el.style.transform=RM?"":`rotateY(${(-d*28).toFixed(2)}deg) scale(${(1-a*.16).toFixed(3)})`;el.style.opacity=(1-a*.3).toFixed(3);el.style.filter=`brightness(${(1-a*.3).toFixed(3)})`;})};
const setSeg=p=>{gp=p;$$("#segs i").forEach((s,n)=>s.style.setProperty("--p",n<gi?1:n===gi?p:0))};
const mark=k=>{gi=k;$$(".slide").forEach((el,n)=>{el.classList.toggle("cur",n===k);const v=el.querySelector("video");if(v){n===k?v.play().catch(()=>{}):v.pause()}});
  $$("#thumbs button").forEach((b,n)=>b.classList.toggle("on",n===k));
  const tb=thumbs.children[k];if(tb)thumbs.scrollTo({left:tb.offsetLeft-thumbs.clientWidth/2+tb.clientWidth/2,behavior:"smooth"});
  $("#gcount").innerHTML=`${k+1}<small> / ${shown.length}</small>`;t0=performance.now();setSeg(0);};
const go=k=>{if(!shown.length)return;k=(k+shown.length)%shown.length;const el=track.children[k];track.scrollTo({left:el.offsetLeft-(track.clientWidth-el.clientWidth)/2,behavior:RM?"auto":"smooth"});mark(k)};
const nearest=()=>{const c=track.scrollLeft+track.clientWidth/2;let b=0,bd=1e9;[...track.children].forEach((el,n)=>{const d=Math.abs(el.offsetLeft+el.clientWidth/2-c);if(d<bd){bd=d;b=n}});return b};
let st,fr=false;track.addEventListener("scroll",()=>{if(!fr){fr=true;requestAnimationFrame(()=>{fr=false;flow()})}clearTimeout(st);st=setTimeout(()=>{const k=nearest();if(k!==gi)mark(k)},90)},{passive:true});
addEventListener("resize",()=>{flow();go(gi)});
track.addEventListener("click",e=>{const f=e.target.closest(".slide");if(f&&+f.dataset.k!==gi){e.stopImmediatePropagation();go(+f.dataset.k)}},true);
$("#gp").addEventListener("click",()=>go(gi-1));$("#gn").addEventListener("click",()=>go(gi+1));
thumbs.addEventListener("click",e=>{const b=e.target.closest("button");if(b)go(+b.dataset.k)});
track.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();go(gi+1)}if(e.key==="ArrowLeft"){e.preventDefault();go(gi-1)}if(e.key==="Enter")openLb(gi)});
$("#gchips").addEventListener("click",e=>{const b=e.target.closest(".chip");if(b){gcat=b.dataset.c;vt(drawGal)}});
const gplay=$("#gplay"),setPlay=v=>{playing=v;gplay.textContent=v?"❚❚ Pause":"▶ Play";gplay.setAttribute("aria-label",v?"Pause slideshow":"Play slideshow");t0=performance.now()};
gplay.addEventListener("click",()=>setPlay(!playing));setPlay(playing);
let hover=false,inView=false;const showEl=$("#show");
showEl.addEventListener("pointerenter",()=>hover=true);showEl.addEventListener("pointerleave",()=>{hover=false;t0=performance.now()-gp*DUR});
showEl.addEventListener("focusin",()=>hover=true);showEl.addEventListener("focusout",()=>hover=false);
new IntersectionObserver(es=>{inView=es[0].isIntersecting}).observe(showEl);
const loop=now=>{const active=playing&&!hover&&inView&&!document.hidden&&!$("#lb").classList.contains("open");
  if(active){const p=Math.min(1,(now-t0)/DUR);setSeg(p);if(p>=1)go(gi+1)}else t0=now-gp*DUR;
  requestAnimationFrame(loop)};
requestAnimationFrame(loop);
drawGal();
const lb=$("#lb"),lbs=$("#lbs");let li=0,lastFocus=null;
const showLb=k=>{li=(k+shown.length)%shown.length;const{g,i}=shown[li];lbs.querySelector(".lb-item")?.remove();
  const box=document.createElement("div");box.innerHTML=g.src?(g.video?`<video src="${esc(g.src)}" controls autoplay playsinline></video>`:`<img src="${esc(g.src)}" alt="${esc(g.t)}">`):art(g,i+100);
  const el=box.firstElementChild;el.classList.add("lb-item");lbs.prepend(el);
  $("#lbc").textContent=`${g.t} · ${g.c}`;$("#lbn").textContent=`${li+1} / ${shown.length}`;};
const openLb=k=>{lastFocus=document.activeElement;lb.classList.add("open");document.body.style.overflow="hidden";showLb(k);$("#lbx").focus()};
const closeLb=()=>{go(li);lb.classList.remove("open");document.body.style.overflow="";lbs.querySelector(".lb-item")?.remove();lastFocus?.focus()};
track.addEventListener("click",e=>{const f=e.target.closest(".slide");if(f)openLb(+f.dataset.k)});
$("#lbx").addEventListener("click",closeLb);$("#lbp").addEventListener("click",()=>showLb(li-1));$("#lbf").addEventListener("click",()=>showLb(li+1));
lb.addEventListener("click",e=>{if(e.target===lb||e.target===lbs)closeLb()});
addEventListener("keydown",e=>{if(!lb.classList.contains("open"))return;if(e.key==="Escape")closeLb();if(e.key==="ArrowRight")showLb(li+1);if(e.key==="ArrowLeft")showLb(li-1)});
let sx=null;lb.addEventListener("touchstart",e=>{sx=e.touches[0].clientX},{passive:true});
lb.addEventListener("touchend",e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)showLb(li+(dx<0?1:-1));sx=null});
$("#gadd").addEventListener("change",e=>{[...e.target.files].reverse().forEach(f=>GALLERY.unshift({t:f.name,c:"Your uploads",r:1,src:URL.createObjectURL(f),video:f.type.startsWith("video")}));gcat="All";drawGal();e.target.value="";go(0)});

/* sponsors */
const spInit=n=>esc(n.replace(/[^A-Za-z0-9 ]/g,"").split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase());
const spHtml=SPONSORS.map(([t,n,logo])=>`<div class="card"><div class="lg">${logo?`<img src="${esc(logo)}" alt="${esc(n)} logo" loading="lazy">`:`<span class="mono" aria-hidden="true">${spInit(n)}</span>`}</div><b class="nm">${esc(n)}</b><p class="tier">${esc(t)}</p></div>`).join("");
$("#sp").innerHTML=spHtml+spHtml.replace(/class="card"/g,'class="card" aria-hidden="true"');

/* contact */
const ic={ph:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M5 3h4l2 5-3 2a11 11 0 006 6l2-3 5 2v4a2 2 0 01-2 2A17 17 0 013 5a2 2 0 012-2"/></svg>',wa:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M3 21l1.6-4.7A9 9 0 1112 21a9 9 0 01-4.4-1.1z"/><path d="M9 8c0 4 3 7 7 7l1-2-2-1-1 1c-1.5-.5-2.5-1.5-3-3l1-1-1-2z"/></svg>',em:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',pin:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M12 21s7-6 7-12a7 7 0 00-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>'};
$("#cl").innerHTML=`<a class="glass" href="tel:${esc(CONTACT.phone.replace(/\s/g,""))}">${ic.ph}<span><small>Phone</small>${esc(CONTACT.phone)}</span></a>
<a class="glass" href="https://wa.me/${esc(CONTACT.whatsapp)}">${ic.wa}<span><small>WhatsApp</small>${esc(CONTACT.phone)}</span></a>
<a class="glass" href="mailto:${esc(CONTACT.email)}">${ic.em}<span><small>Email</small>${esc(CONTACT.email)}</span></a>
<a class="glass" href="https://m.me/FauzanAcademy" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3C6.8 3 3 6.7 3 11.4c0 2.6 1.2 4.8 3.1 6.3V21l3-1.7c.9.3 1.9.4 2.9.4 5.2 0 9-3.7 9-8.3S17.2 3 12 3z"/><path d="M7.5 13.5l3-3.2 2.2 2.2 3.8-3.5-3 3.3-2.2-2.2z"/></svg><span><small>Messenger</small>Message us on Facebook</span></a>
<div class="glass">${ic.pin}<span><small>Location</small>${esc(CONTACT.address)}</span></div>`;
$("#addr").textContent=CONTACT.address;
$("#fcontact").innerHTML=`<li>${esc(CONTACT.phone)}</li><li>${esc(CONTACT.email)}</li><li>${esc(CONTACT.address)}</li>`;
const intro=$("#intro"),hideIntro=()=>{intro.classList.add("gone");setTimeout(()=>intro.remove(),700)};
if(document.readyState==="complete")setTimeout(hideIntro,900);else addEventListener("load",()=>setTimeout(hideIntro,700));
setTimeout(hideIntro,2500);

/* apply the academy's website settings */
{
  const okUrl=(u,h)=>typeof u==="string"&&u.length<=300&&new RegExp("^https://([a-z0-9-]+\\.)*("+h+")(/[^\\s\"<>`]*)?$","i").test(u);
  const txt=(sel,v)=>{const el=$(sel);if(el&&typeof v==="string"&&(LIVE||v.trim()))el.textContent=v.trim()};
  if(W.show_intro===false)hideIntro();
  if(/^#[0-9a-f]{6}$/i.test(W.theme||"")){document.documentElement.style.setProperty("--red",W.theme);$('meta[name="theme-color"]')?.setAttribute("content",W.theme)}
  const h1=$(".hero-text h1");if(h1&&(W.title1||W.title2)){h1.firstChild.textContent=(W.title1||"").trim()+" ";h1.querySelector("span").textContent=(W.title2||"").trim()}
  txt(".motto",W.slogan);txt(".fbrand span",W.slogan);txt(".mission",W.mission);txt(".vrow",W.values);txt("#contact-hours",W.hours);txt("footer .fwrap>div:first-child>p",W.footer);
  if(LIVE?.academy?.name){txt(".brand span",LIVE.academy.name);txt(".fbrand b",LIVE.academy.name);txt("#intro p",LIVE.academy.name);txt("#copyright-name",LIVE.academy.name);document.querySelectorAll('img[alt*="Fauzan Academy"]').forEach(img=>img.alt=LIVE.academy.name+" logo")}
  const copyTargets={sponsors_title:"#sponsors .head h2",sponsors_intro:"#sponsors .head p",about_title:".b-intro h2",about_body:".b-intro>div>p",about_note:".b-intro>p",vision_title:".b-red>p:first-child",vision_body:".b-red>p:nth-child(2)",founded_year:".b-num",programs_title:"#programs .head h2",programs_intro:"#programs .head p",events_title:"#events .head h2",events_intro:"#events .head p",history_title:"#history .head h2",history_intro:"#history .head p",achievements_title:"#achievements .head h2",achievements_intro:"#achievements .head p",coaches_title:"#coaches .head h2",coaches_intro:"#coaches .head p",feed_title:"#feed .head h2",feed_intro:"#feed .head p",gallery_title:"#gallery .head h2",gallery_intro:"#gallery .head p",contact_title:"#contact h2",contact_intro:"#contact .contact-intro",register_title:"#reg-title",register_intro:"#register .reg>div>p",register_step1:"#register .steps li:nth-child(1) span",register_step2:"#register .steps li:nth-child(2) span",register_step3:"#register .steps li:nth-child(3) span"};
  Object.entries(copyTargets).forEach(([key,sel])=>txt(sel,COPY[key]));
  if(LIVE&&typeof COPY.enrollment_notice==="string"){$(".pulse").lastChild.textContent=COPY.enrollment_notice}
  if(LIVE&&W.banner){const today=new Date().toLocaleDateString("en-CA",{timeZone:"Indian/Maldives"});if(!(W.banner_until&&W.banner_until<today))$(".pulse").lastChild.textContent=W.banner}
  const cta=$$(".ctas a");if(cta[0]&&W.cta)cta[0].textContent=W.cta;if(cta[1]&&W.cta2)cta[1].textContent=W.cta2;
  const today=new Date().toLocaleDateString("en-CA",{timeZone:"Indian/Maldives"});
  if(W.enrollment===false){$(".pulse").style.display="none";const rf=$("#regform");if(rf)rf.outerHTML=`<div class="card"><h3>${esc(COPY.registration_closed_title||"Registration is closed right now")}</h3><p class="mute" style="margin-top:8px">${esc(COPY.registration_closed_intro||"Please contact the academy to join the waiting list.")}</p></div>`}
  /* sections: order and visibility */
  const MOV=["about","programs","events","history","achievements","coaches","feed","gallery"],sec={sponsors:$("#sponsors"),stats:$(".stats"),contact:$("#contact")};MOV.forEach(k=>sec[k]=$("#"+k));
  const ord=[...new Set((Array.isArray(W.order)?W.order:[]).filter(k=>MOV.includes(k)))];MOV.forEach(k=>ord.includes(k)||ord.push(k));
  const main=$("main"),nav=$("header nav"),navEnd=nav.querySelector('a[href="#contact"]');
  ord.forEach(k=>{if(sec[k])main.insertBefore(sec[k],sec.contact);const a=nav.querySelector(`a[href="#${k}"]`);if(a)nav.insertBefore(a,navEnd)});
  const vis=W.sections||{};Object.entries(sec).forEach(([k,el])=>{if(el&&vis[k]===false){el.hidden=true;el.style.display="none";$$(`a[href="#${k}"]`).forEach(a=>{(a.closest("li")||a).style.display="none"})}});
  let alt=true;$$("main>section.band").forEach(el=>{if(el.id==="register"||el.classList.contains("cover"))return;if(el.classList.contains("inkband")){alt=false;return}if(el.hidden)return;el.classList.toggle("alt",alt);alt=!alt});
  /* map and social links */
  const MAPS="google\\.(com|com\\.[a-z]{2}|[a-z]{2})/maps|maps\\.google\\.(com|[a-z]{2})|maps\\.app\\.goo\\.gl|goo\\.gl/maps";
  if(okUrl(W.map,MAPS)){$("#cl").insertAdjacentHTML("beforeend",`<a class="glass" href="${esc(W.map)}" target="_blank" rel="noopener">${ic.pin}<span><small>Directions</small>Open in Google Maps ↗</span></a>`);const m=$(".map");if(m){m.classList.add("click");m.addEventListener("click",()=>window.open(W.map,"_blank","noopener"))}}
  const SOC=[["facebook","Facebook","facebook\\.com|fb\\.com",'<path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8z"/>'],["instagram","Instagram","instagram\\.com",'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>'],["tiktok","TikTok","tiktok\\.com",'<path d="M14 3v11a4 4 0 11-4-4M14 3c0 3 2.5 5 5 5"/>'],["youtube","YouTube","youtube\\.com|youtu\\.be",'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>'],["x","X","x\\.com|twitter\\.com",'<path d="M4 4l16 16M20 4L4 20"/>']];
  const so={facebook:"https://www.facebook.com/FauzanAcademy",...(W.social||{})},links=SOC.filter(([k,,h])=>okUrl(so[k],h));
  if(links.length){const html=`<div class="social">${links.map(([k,l,,d])=>`<a href="${esc(so[k])}" target="_blank" rel="noopener" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg></a>`).join("")}</div>`;
    $("#cl").insertAdjacentHTML("afterend",html);$("footer .fwrap>div:first-child").insertAdjacentHTML("beforeend",html)}
}

/* registration */
const form=$("#regform"),done=$("#done");
try{const d=JSON.parse(localStorage.getItem("fa-reg-draft")||"{}");for(const k in d){if(form.elements[k]&&form.elements[k].type!=="checkbox")form.elements[k].value=d[k]}}catch(e){}
form.addEventListener("input",()=>{try{const o={};for(const el of form.elements)if(el.name&&el.type!=="checkbox")o[el.name]=el.value;localStorage.setItem("fa-reg-draft",JSON.stringify(o))}catch(e){}});
const setErr=(el,msg)=>{const f=el.closest(".f");if(!f)return;f.classList.toggle("bad",!!msg);const x=f.querySelector(".err");if(x)x.textContent=msg||""};
form.addEventListener("submit",async e=>{
  e.preventDefault();let ok=true,first=null;
  for(const el of form.elements){if(!el.name)continue;let m="";
    if(el.required&&(el.type==="checkbox"?!el.checked:!el.value.trim()))m=el.type==="checkbox"?"Please confirm to continue.":"This field is required.";
    else if(el.type==="email"&&el.value&&!/^\S+@\S+\.\S+$/.test(el.value))m="Enter a valid email address.";
    else if(el.name==="phone"&&el.value.replace(/\D/g,"").length<7)m="Enter a valid phone number.";
    else if(el.name==="dob"&&el.value){const today=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"Indian/Maldives",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date()).map(p=>[p.type,p.value])),[y,mo,d]=el.value.split("-").map(Number);let a=Number(today.year)-y;if(Number(today.month)<mo||(Number(today.month)===mo&&Number(today.day)<d))a--;if(a<4||a>18)m="Students must be 4 to 18 years old."}
    setErr(el,m);if(m){ok=false;first=first||el}}
  if(!ok){first.focus();return}
  const data=Object.fromEntries(new FormData(form));
  if (LIVE) {
    const btn = form.querySelector('button[type="submit"]'); btn.disabled = true;
    let msg = "";
    try {
      const { error } = await LIVE.sb.rpc("submit_registration", { p: { student_name: data.name, dob: data.dob || null, gender: data.gender === "Male" ? "M" : data.gender === "Female" ? "F" : null, program: data.program, parent_name: data.parent, phone: data.phone, email: data.email || null, notes: data.notes || null, photo_consent: !!data.photo_consent } });
      if (error) msg = error.code === "P0001" ? error.message : "Could not save your application. Please try again later.";
    } catch (e2) { msg = "Please check your connection and try again."; }
    btn.disabled = false;
    if (msg) { done.innerHTML = `<h3>Sorry, we couldn't send your application</h3><p style="margin-top:8px">${esc(msg)}</p>`; done.classList.add("show"); done.focus(); return; }
    done.innerHTML = `<h3>Application received</h3><p style="margin-top:8px">Thank you, ${esc(data.parent)}. ${esc(data.name)}'s application for <b>${esc(data.program)}</b> has been sent to the academy. We'll contact you on ${esc(data.phone)} to book a free trial session.</p>`;
    done.classList.add("show"); done.focus(); form.reset(); try { localStorage.removeItem("fa-reg-draft"); } catch (e) {} return;
  }
  done.innerHTML="<h3>Sorry, we couldn't send your application</h3><p style=\"margin-top:8px\">Online registration is not available right now. Please contact the academy directly to apply.</p>";
  done.classList.add("show");done.focus();
});

/* 3D crest tilt + shine */
const crest=$("#crest");
const tilt=(x,y)=>{crest.style.setProperty("--ry",(x*18).toFixed(2)+"deg");crest.style.setProperty("--rx",(-y*18).toFixed(2)+"deg");crest.style.setProperty("--sx",(50+x*60)+"%");crest.style.setProperty("--sy",(50+y*60)+"%");crest.style.setProperty("--sp",(50+x*70)+"%")};
const reset=()=>{tilt(0,0);crest.style.setProperty("--sx","30%");crest.style.setProperty("--sy","25%");crest.style.setProperty("--sp","140%")};
if(!RM){
  const cov=$(".cover");
  cov.addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;const r=crest.getBoundingClientRect();tilt(Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width))),Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(r.height))))});
  cov.addEventListener("pointerleave",reset);
  addEventListener("deviceorientation",e=>{if(e.gamma==null)return;tilt(Math.max(-1,Math.min(1,e.gamma/30)),Math.max(-1,Math.min(1,(e.beta-45)/30)))});
}

/* spotlight */
document.addEventListener("pointermove",e=>{const s=e.target.closest?.(".spot");if(!s)return;const r=s.getBoundingClientRect();s.style.setProperty("--mx",e.clientX-r.left+"px");s.style.setProperty("--my",e.clientY-r.top+"px")},{passive:true});

/* scroll: progress, parallax, timeline, back to top */
const hdr=$("header"),bar=$("#prog"),toTop=$("#totop"),vtl=$("#vtl"),fill=$("#fill"),items=$$(".ti"),par=$$("[data-speed]");
let ticking=false;
const onScroll=()=>{ticking=false;const h=document.documentElement,y=h.scrollTop;
  bar.style.transform=`scaleX(${y/Math.max(1,h.scrollHeight-h.clientHeight)})`;hdr.classList.toggle("scrolled",y>10);toTop.classList.toggle("show",y>600);
  if(!RM)par.forEach(el=>{const r=el.closest("section").getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;el.style.transform=`translate3d(0,${(-r.top*el.dataset.speed).toFixed(1)}px,0)`});
  const r=vtl.getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight*.65-r.top)/r.height));
  fill.style.transform=`scaleY(${p})`;items.forEach(it=>it.classList.toggle("lit",it.offsetTop+14<=p*r.height));};
addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});
addEventListener("resize",onScroll);onScroll();
toTop.addEventListener("click",()=>scrollTo({top:0,behavior:"smooth"}));

/* active nav */
const links=$$("nav a");
const spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){links.forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+e.target.id));const on=links.find(a=>a.classList.contains("on"));if(on)on.parentElement.scrollTo({left:on.offsetLeft-40,behavior:"smooth"})}}),{rootMargin:"-45% 0px -50% 0px"});
$$("main section[id]").forEach(s=>spy.observe(s));

/* reveal + count-up */
const run=el=>{const t=+el.dataset.count;if(RM){el.textContent=t+(t>99?"+":"");return}let s=null;const f=ts=>{s=s||ts;const p=Math.min(1,(ts-s)/1200);el.textContent=Math.round(t*(1-(1-p)**3))+(p===1&&t>99?"+":"");if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){run(e.target);cio.unobserve(e.target)}}),{threshold:.4});
$$("[data-count]").forEach(c=>cio.observe(c));
const rv=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const t=e.target;t.classList.add("in");setTimeout(()=>t.style.transitionDelay="",1000);rv.unobserve(t)}}),{threshold:.12});
$$(".head,.bento>.card,.abento>div,.ev,.next,.reg>div,.flip,.post,.sp-wrap .psteps").forEach((el,i)=>{el.classList.add("reveal");el.style.transitionDelay=(i%4)*70+"ms";rv.observe(el)});
if (LIVE) {
  [[PROGRAMS, "programs"], [EVENTS, "events"], [HISTORY, "history"], [HONOURS, "achievements"], [COACHES, "coaches"], [POSTS, "feed"], [GALLERY, "gallery"], [SPONSORS, "sponsors"]].forEach(([arr, id]) => {
    if (arr.length) return; const sec = document.getElementById(id); if (sec) sec.hidden = true;
    document.querySelectorAll(`nav a[href="#${id}"]`).forEach(a => a.hidden = true);
  });
  document.querySelectorAll("#abento > :not(.a-full)").forEach(x => x.remove());   // medal tiles are sample figures; the honours board shows your real results
}
/* registration opens as a pop-up from Enroll / Register / Join buttons */
{
  const pop = document.getElementById("register"), closeBtn = document.getElementById("reg-close"); let opener = null;
  const openReg = (prog) => {
    opener = document.activeElement; pop.hidden = false; document.body.classList.add("reg-open");
    if (prog) { const sel = document.getElementById("r-prog"); if (sel) sel.value = prog; }
    setTimeout(() => (document.getElementById("r-name") || closeBtn).focus(), 50);
  };
  const closeReg = () => { pop.hidden = true; document.body.classList.remove("reg-open"); if (location.hash === "#register") history.replaceState(null, "", location.pathname); opener?.focus?.(); };
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href="#register"]'); if (!a) return;
    e.preventDefault(); e.stopPropagation(); openReg(a.dataset.prog);
  }, true);
  closeBtn.addEventListener("click", closeReg);
  pop.addEventListener("click", e => { if (e.target === pop) closeReg(); });
  document.addEventListener("keydown", e => {
    if (pop.hidden) return;
    if (e.key === "Escape") closeReg();
    if (e.key === "Tab") { const f = [...pop.querySelectorAll("button,input,select,textarea,a[href]")].filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return; const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
  });
  if (location.hash === "#register") openReg();
  addEventListener("hashchange", () => { if (location.hash === "#register" && pop.hidden) openReg(); });
}
/* installable app: offline support + "Get the app" button */
{
  const btn = document.getElementById("getApp"); let evt = null;
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if ("serviceWorker" in navigator && (location.protocol === "https:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (btn && !standalone) {
    if (ios) btn.hidden = false;
    addEventListener("beforeinstallprompt", e => { e.preventDefault(); evt = e; btn.hidden = false; });
    addEventListener("appinstalled", () => { btn.hidden = true; });
    btn.addEventListener("click", async () => {
      if (evt) { evt.prompt(); await evt.userChoice.catch(() => {}); evt = null; btn.hidden = true; return; }
      howTo();
    });
  }
  function howTo() {
    const d = document.createElement("div"); d.className = "reg-pop"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Add to home screen");
    d.innerHTML = '<div class="wrap reg-box" style="max-width:460px;margin:12vh auto 0"><button type="button" class="reg-x" aria-label="Close">✕</button><h2 style="padding-right:56px">Add Fauzan Academy to your home screen</h2><ol style="margin:16px 0 0;padding-left:20px;display:grid;gap:10px"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button at the bottom of the screen.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol></div>';
    const close = () => { d.remove(); document.body.classList.remove("reg-open"); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    d.addEventListener("click", e => { if (e.target === d || e.target.closest(".reg-x")) close(); });
    document.addEventListener("keydown", esc);
    document.body.append(d); document.body.classList.add("reg-open"); d.querySelector(".reg-x").focus();
  }
}
})();
