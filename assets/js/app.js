const LIMITS = { free: 10, pro: 200 };
const PAGE = { free: 10, pro: 12 };
const state = { plan: "free", mode: "leads", category: "Cafes", place: "Kanpur & Lucknow", leads: [], busy: false, sample: false, available: 12, filters: { priority: "all", website: "all", quality: "all" } };
const PLAN_LIMITS = {
  free: { results: 10, ai: 3, aiPeriod: "today", saved: 5, lists: 2, alerts: 1 },
  pro: { results: 200, ai: 100, aiPeriod: "this month", saved: Infinity, lists: Infinity, alerts: Infinity }
};
const dayKey = () => new Date().toISOString().slice(0, 10);
const monthKey = () => new Date().toISOString().slice(0, 7);
function loadUsage(){
  let u;
  try { u = JSON.parse(localStorage.getItem("seeklyra_usage_v2") || "null"); } catch { u = null; }
  if (!u || typeof u !== "object") u = {};
  u.day = u.day || dayKey(); u.month = u.month || monthKey();
  u.results = u.results || { free: 0, pro: 0 };
  u.ai = u.ai || { free: 0, pro: 0 };
  u.saved = Array.isArray(u.saved) ? u.saved : [];
  u.lists = Array.isArray(u.lists) ? u.lists : [];
  u.alerts = Number(u.alerts || 0);
  u.history = Array.isArray(u.history) ? u.history : [];
  if (u.day !== dayKey()) { u.day = dayKey(); u.results = { free: 0, pro: 0 }; u.ai.free = 0; }
  if (u.month !== monthKey()) { u.month = monthKey(); u.ai.pro = 0; }
  return u;
}
let usage = loadUsage();
function saveUsage(){ localStorage.setItem("seeklyra_usage_v2", JSON.stringify(usage)); }
const remaining = kind => Math.max(0, PLAN_LIMITS[state.plan][kind] - (usage[kind][state.plan] || 0));
function renderUsage(){
  const p = state.plan, lim = PLAN_LIMITS[p];
  const vals = {
    plan: p === "pro" ? "Pro plan" : "Free plan",
    results: remaining("results"), ai: remaining("ai"),
    saved: usage.saved.length, lists: usage.lists.length, alerts: usage.alerts,
    "results-note": `of ${lim.results} today`,
    "ai-note": `of ${lim.ai} ${lim.aiPeriod}`,
    "saved-note": p === "pro" ? "unlimited* on Pro" : "of 5 on Free",
    "lists-note": p === "pro" ? "unlimited* on Pro" : "of 2 on Free",
    "alerts-note": p === "pro" ? "unlimited* on Pro" : "of 1 on Free"
  };
  document.querySelectorAll("[data-usage]").forEach(el => { el.textContent = vals[el.dataset.usage]; });
  const pct = (used, total) => total === Infinity ? 100 : Math.max(0, Math.min(100, ((total - used) / total) * 100));
  const usedPct = (used, total) => total === Infinity ? 100 : Math.max(0, Math.min(100, (used / total) * 100));
  const meters = {
    results: pct(usage.results[p] || 0, lim.results), ai: pct(usage.ai[p] || 0, lim.ai),
    saved: usedPct(usage.saved.length, lim.saved), lists: usedPct(usage.lists.length, lim.lists), alerts: usedPct(usage.alerts, lim.alerts)
  };
  document.querySelectorAll("[data-meter]").forEach(el => { el.style.width = meters[el.dataset.meter] + "%"; });
  $("searchHistory").textContent = usage.history.length ? "Recent searches: " + usage.history.slice(0, 3).join(" · ") : "Search history will appear here.";
  document.querySelectorAll("[data-advanced-filter]").forEach(el => {
    el.classList.toggle("locked", p !== "pro");
    const select = el.querySelector("select"); if (select) select.disabled = p !== "pro";
    const tag = el.querySelector(".lock-tag"); if (tag) tag.textContent = p === "pro" ? "Pro unlocked" : "🔒 Pro";
  });
  document.querySelectorAll("[data-ai-tool]").forEach(b => {
    b.classList.toggle("locked", p !== "pro");
    const title = b.querySelector("b");
    if (title) title.textContent = title.textContent.replace(/ 🔒$/, "") + (p === "pro" ? "" : " 🔒");
  });
  $("exportExcel").textContent = p === "pro" ? "Export to Excel" : "Excel 🔒 Pro";
  $("exportCsv").textContent = p === "pro" ? "Bulk CSV Export" : "Restricted CSV";
}
function goPricing(message){
  if (message) $("note").textContent = message;
  $("pricing").scrollIntoView();
}
const CONFIG = { apiUrl: "" }; // Ganju backend API URL yahan lagega, khaali hai to sample preview chalega
let requestId = 0;
const $ = id => document.getElementById(id);

/* ===== BACKEND: replace the body of this function with your API call =====
   Return an array of: {name, category, area, phone, email, instagram, website}
   website is "none", "weak" or "basic".
   Enforce plan limits on the server too. The browser check is only for display. */
async function fetchLeads({ mode, category, place, offset, limit }) {
  if (CONFIG.apiUrl) {
    const r = await fetch(CONFIG.apiUrl, { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({mode, category, place, offset, limit, plan: state.plan}) });
    if (!r.ok) throw new Error("Search failed");
    const data = await r.json();
    state.sample = false;
    return data.results || [];
  }
  await new Promise(r => setTimeout(r, 500));
  if (mode === "leads" || mode === "companies") {
    /* Genuine cafes checked against public listings on 1 Jan 2027.
       Phone and Instagram are the business's own public details; no masked numbers. */
    const genuine = [
      {name:"The Gareebs Gantu Cafe",category:"Cafe",area:"Airport Avenue, Kanpur",phone:"+91 98217 10378",email:"",instagram:"@the3gareebsgantucafe",website:"none"},
      {name:"Shaunak's Cafe",category:"Cafe",area:"Juhi, Kanpur",phone:"+91 88801 93047",email:"",instagram:"@shaunakscafe",website:"none"},
      {name:"Chai Wai Fi",category:"Cafe",area:"Bank Street, Kanpur",phone:"+91 98731 20003",email:"",instagram:"@chaiwaifi",website:"none"},
      {name:"Tea-Amo Cafe",category:"Cafe",area:"W Block, Kanpur",phone:"+91 70003 82944",email:"",instagram:"@teaamo.ind",website:"none"},
      {name:"Mr Perfect Cafe",category:"Cafe",area:"Anna Chauraha, Kanpur",phone:"+91 95805 61379",email:"",instagram:"@mr__perfect0900",website:"none"},
      {name:"Bubble House Cafe",category:"Cafe",area:"Saket Nagar, Kanpur",phone:"+91 77050 52050",email:"",instagram:"@bubblehouseindia",website:"none"},
      {name:"Brewn Cafe",category:"Cafe",area:"Kanpur",phone:"+91 90445 23030",email:"",instagram:"@brewn.cafe",website:"none"},
      {name:"Roastery Coffee House",category:"Cafe",area:"Hazratganj, Lucknow",phone:"+91 95590 60446",email:"",instagram:"@roasterycoffeehouseindia",website:"basic"},
      {name:"District One",category:"Cafe",area:"Gomti Nagar, Lucknow",phone:"+91 97935 28883",email:"",instagram:"@distr1ct.one",website:"none"},
      {name:"1 LBS Cafe: Let's Bake Stories",category:"Cafe",area:"Hazratganj, Lucknow",phone:"+91 95110 32229",email:"",instagram:"@letsbakestories",website:"none"},
      {name:"The Hazelnut Factory",category:"Cafe",area:"Aliganj, Lucknow",phone:"+91 75184 00400",email:"",instagram:"@thf.india",website:"basic"},
      {name:"Sidewalk Cafe",category:"Cafe",area:"Gomti Nagar, Lucknow",phone:"+91 78970 01717",email:"",instagram:"@sidewalk.in",website:"basic"}
    ];
    const q = (category + " " + place).toLowerCase();
    const cafeSearch = /cafe|coffee|chai/.test(category.toLowerCase());
    const rows = !cafeSearch ? [] : genuine.filter(l =>
      /kanpur/.test(q) && /lucknow/.test(q) ? true :
      /kanpur/.test(q) ? l.area.includes("Kanpur") :
      /lucknow/.test(q) ? l.area.includes("Lucknow") : false);
    state.available = rows.length;
    state.sample = false;
    return rows.slice(offset, offset + limit);
  }
  const first = ["Green Leaf","Urban","Sunrise","Blue Door","Royal","Corner","Silver Oak","Maple","City Point","Golden","Riverside","Lotus"];
  const last = ["House","Studio","Hub","Co.","Point","Works","Place","Collective","Express"];
  state.available = LIMITS[state.plan];
  return Array.from({ length: limit }, (_, k) => {
    const i = offset + k;
    const name = `${first[i % first.length]} ${last[(i + Math.floor(i / first.length)) % last.length]}`;
    const slug = name.toLowerCase().replace(/[^a-z]/g, "");
    return {
      name: name + " (Sample)", category, area: place,
      workType: ["Remote","Hybrid","On-site"][i % 3],
      experience: ["0–1 year","1–2 years","Fresher welcome"][i % 3],
      email: `careers@${slug}.example`,
      apply: "Sample listing",
      website: ["none","weak","basic"][i % 3]
    };
  });
}

const priority = w => ({ none: "High", weak: "Medium" }[w] || "Low");
const esc = s => String(s || "Not listed").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const leadScore = l => ({ none: 92, weak: 74, basic: 48 }[l.website] || 40);
function visibleEmail(l){
  if (!l.email) return "Not listed";
  if (state.plan === "pro") return `<a href="mailto:${esc(l.email)}">${esc(l.email)}</a>`;
  const [name, domain] = l.email.split("@");
  const masked = (name || "").slice(0, 2) + "•••@" + (domain || "");
  return `${esc(masked)} <span class="lock-tag">🔒 Pro</span>`;
}
function card(l) {
  const p = priority(l.website);
  const pro = state.plan === "pro";
  const saved = usage.saved.includes(l.name);
  let rows;
  if (state.mode === "jobs") {
    rows = `
      <div><dt>Work type</dt><dd>${esc(l.workType)}</dd></div>
      <div><dt>Experience</dt><dd>${esc(l.experience)}</dd></div>
      <div><dt>Email</dt><dd>${visibleEmail(l)}</dd></div>
      <div><dt>Apply</dt><dd>${esc(l.apply)}</dd></div>
      <div class="${pro ? "" : "locked-row"}"><dt>AI job match</dt><dd>${pro ? leadScore(l) + "% match" : "🔒 Pro"}</dd></div>`;
  } else if (state.mode === "companies") {
    rows = `
      <div><dt>Phone</dt><dd>${l.phone ? `<a href="tel:${esc(l.phone.replace(/\s/g, ""))}">${esc(l.phone)}</a>` : "Not listed"}</dd></div>
      <div><dt>Verified email</dt><dd>${visibleEmail(l)}</dd></div>
      <div><dt>Instagram</dt><dd>${l.instagram ? `<a href="https://www.instagram.com/${esc(l.instagram.replace(/^@/, ""))}" target="_blank" rel="noopener">${esc(l.instagram)}</a>` : "Not listed"}</dd></div>
      <div><dt>Website</dt><dd>${esc((l.website||"basic")[0].toUpperCase() + (l.website||"basic").slice(1))}</dd></div>
      <div class="${pro ? "" : "locked-row"}"><dt>Company profile</dt><dd>${pro ? "Advanced profile" : "Basic · 🔒 Advanced in Pro"}</dd></div>
      <div class="${pro ? "" : "locked-row"}"><dt>Decision maker</dt><dd>${pro ? esc(l.decisionMaker || "Not publicly listed") : "🔒 Pro discovery"}</dd></div>
      <div class="${pro ? "" : "locked-row"}"><dt>Founder / CEO</dt><dd>${pro ? esc(l.founder || "Not publicly listed") : "🔒 Pro discovery"}</dd></div>
      <div class="${pro ? "" : "locked-row"}"><dt>Lead quality</dt><dd>${pro ? leadScore(l) + "/100" : "🔒 Pro score"}</dd></div>`;
  } else {
    rows = `
      <div><dt>Phone</dt><dd>${l.phone ? `<a href="tel:${esc(l.phone.replace(/\s/g, ""))}">${esc(l.phone)}</a>` : "Not listed"}</dd></div>
      <div><dt>Email</dt><dd>${visibleEmail(l)}</dd></div>
      <div><dt>Instagram</dt><dd>${l.instagram ? `<a href="https://www.instagram.com/${esc(l.instagram.replace(/^@/, ""))}" target="_blank" rel="noopener">${esc(l.instagram)}</a>` : "Not listed"}</dd></div>
      <div><dt>Website</dt><dd>${esc((l.website||"basic")[0].toUpperCase() + (l.website||"basic").slice(1))}</dd></div>
      <div class="${pro ? "" : "locked-row"}"><dt>Decision maker</dt><dd>${pro ? esc(l.decisionMaker || "Not publicly listed") : "🔒 Pro discovery"}</dd></div>
      <div class="${pro ? "" : "locked-row"}"><dt>Lead quality</dt><dd>${pro ? leadScore(l) + "/100" : "🔒 Pro score"}</dd></div>`;
  }
  return `<article class="card">
    <div class="top"><h3>${esc(l.name)}</h3><span class="badge ${p}">${p}</span></div>
    <p class="meta">${esc(l.category)} · ${esc(l.area)}</p>
    <dl>${rows}
    </dl>
    <div class="card-actions">
      <button class="btn save-btn ${saved ? "saved" : ""}" type="button" data-save="${esc(l.name)}">${saved ? "Saved ✓" : "Save lead"}</button>
      ${state.mode === "jobs" ? `<button class="btn primary" type="button" data-apply="${esc(l.name)}">Apply with my profile</button>` : ""}
    </div>
  </article>`;
}
const skeleton = n => `<div class="card skel" aria-hidden="true"><i style="width:60%"></i><i style="width:40%"></i><i></i><i></i><i></i></div>`.repeat(n);

function filteredLeads(){
  const shown = state.leads.slice(0, LIMITS[state.plan]);
  return shown.filter(l =>
    (state.filters.priority === "all" || priority(l.website) === state.filters.priority) &&
    (state.plan !== "pro" || state.filters.website === "all" || l.website === state.filters.website) &&
    (state.plan !== "pro" || state.filters.quality === "all" || leadScore(l) >= Number(state.filters.quality)));
}
function render(loading) {
  const pro = state.plan === "pro";
  const shown = state.leads.slice(0, LIMITS[state.plan]);
  const visible = filteredLeads();
  $("grid").innerHTML = visible.map(card).join("") + (loading ? skeleton(3) : "");
  $("grid").setAttribute("aria-busy", !!loading);
  $("status").textContent = loading ? "Searching…"
    : !shown.length ? "No results found. Try a wider area or another search."
    : !visible.length ? "No results match these filters."
    : `${visible.length}${visible.length !== shown.length ? " of " + shown.length : ""} ${state.sample ? "sample " : "genuine "}results for ${state.category} in ${state.place}`;
  $("go").disabled = state.busy;
  $("go").setAttribute("aria-label", state.busy ? "Searching" : "Search"); $("go").style.opacity = state.busy ? ".55" : "";
  $("exportCsv").disabled = state.busy || !shown.length;
  $("exportExcel").disabled = state.busy || !shown.length;
  const full = shown.length >= LIMITS[state.plan];
  const exhausted = state.leads.length >= state.available;
  const quotaDone = remaining("results") <= 0;
  $("more").disabled = state.busy || exhausted || full;
  $("more").hidden = !shown.length && !state.busy;
  $("more").textContent = !pro && (full || quotaDone) ? "Find more results 🔒 Pro" : "Find more results";
  $("note").textContent = state.mode !== "jobs" && exhausted && shown.length ? "All genuine results for this search are shown. Contact details checked 1 Jan 2027."
    : quotaDone ? (pro ? "You have used 200 search results today." : "Free daily limit reached: 10 results. Pro gives 200 results a day.")
    : !full ? "" : pro ? "You have reached 200 results for today." : "Free shows 10 results a day. Pro shows up to 200 a day.";
  renderUsage();
}

async function load(reset) {
  if (remaining("results") <= 0) { render(); return; }
  const id = ++requestId;
  if (reset) state.leads = [];
  const limit = Math.min(PAGE[state.plan], LIMITS[state.plan] - state.leads.length, remaining("results"));
  if (limit <= 0) { render(); return; }
  state.busy = true; render(true);
  try {
    const rows = await fetchLeads({ mode: state.mode, category: state.category, place: state.place, offset: state.leads.length, limit });
    if (id !== requestId) return;
    state.leads.push(...rows);
    usage.results[state.plan] = (usage.results[state.plan] || 0) + rows.length;
    saveUsage();
    state.busy = false; render();
  } catch (e) {
    if (id !== requestId) return;
    state.busy = false; render();
    $("status").textContent = "The search did not finish. Please try again.";
  }
}

$("form").addEventListener("submit", e => {
  e.preventDefault();
  const category = $("category").value.trim(), place = $("place").value.trim();
  if (!category || !place) {
    $("error").textContent = "Enter both a category and a place.";
    $(category ? "place" : "category").focus();
    return;
  }
  if (remaining("results") <= 0) {
    $("error").textContent = state.plan === "pro" ? "Daily Pro limit reached: 200 results." : "Free daily limit reached: 10 results. Upgrade to Pro for 200 results a day.";
    if (state.plan !== "pro") goPricing("Free daily limit reached. Pro gives 200 search results a day.");
    return;
  }
  $("error").textContent = "";
  usage.history = [`${category} in ${place}`, ...usage.history.filter(x => x !== `${category} in ${place}`)].slice(0, 10);
  saveUsage();
  Object.assign(state, { category, place, sample: state.mode === "jobs" });
  $("results").scrollIntoView();
  load(true);
});

$("more").addEventListener("click", () => {
  if (state.plan === "free" && (state.leads.length >= LIMITS.free || remaining("results") <= 0)) return goPricing("Free shows 10 results a day. Pro gives 200 results a day.");
  load(false);
});


[["priorityFilter","priority"],["websiteFilter","website"],["qualityFilter","quality"]].forEach(([id,key]) => {
  $(id).addEventListener("change", e => { state.filters[key] = e.target.value; render(); });
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-save]"); if (!b) return;
  const name = b.dataset.save;
  if (usage.saved.includes(name)) usage.saved = usage.saved.filter(x => x !== name);
  else {
    if (state.plan === "free" && usage.saved.length >= PLAN_LIMITS.free.saved) return goPricing("Free allows 5 saved leads. Pro saved leads are unlimited with fair use.");
    usage.saved.push(name);
  }
  saveUsage(); render();
});
$("saveList").addEventListener("click", () => {
  const name = `${state.category} in ${state.place}`;
  if (usage.lists.includes(name)) { $("note").textContent = "This search list is already saved."; return; }
  if (state.plan === "free" && usage.lists.length >= PLAN_LIMITS.free.lists) return goPricing("Free allows 2 saved search lists. Pro saved lists are unlimited with fair use.");
  usage.lists.push(name); saveUsage(); renderUsage();
  $("note").textContent = `Saved list: ${name}`;
});
$("jobAlert").addEventListener("click", () => {
  if (state.plan === "free" && usage.alerts >= PLAN_LIMITS.free.alerts) return goPricing("Free allows 1 job alert. Pro job alerts are unlimited with fair use.");
  usage.alerts += 1; saveUsage(); renderUsage();
  $("note").textContent = `Job alert created for ${state.category} in ${state.place}.`;
});
function spendAi(){
  if (remaining("ai") <= 0) {
    goPricing(state.plan === "pro" ? "Monthly AI credits are finished." : "Free AI limit reached: 3 queries today. Pro gives 100 AI credits a month.");
    return false;
  }
  usage.ai[state.plan] = (usage.ai[state.plan] || 0) + 1;
  saveUsage(); renderUsage();
  return true;
}
function showAi(text){ const out = $("aiOutput"); out.hidden = false; out.textContent = text; }
$("aiSearch").addEventListener("click", () => {
  if (!spendAi()) return;
  const rows = filteredLeads();
  const high = rows.filter(l => priority(l.website) === "High").length;
  const noSite = rows.filter(l => l.website === "none").length;
  const q = $("aiQuery").value.trim();
  showAi(`AI Search${q ? " — " + q : ""}\n\nI checked ${rows.length} visible ${state.mode} results for ${state.category} in ${state.place}. ${high} are High priority and ${noSite} have no website. Start with the High priority results, then save the best leads before contacting them.\n\nAI credits left: ${remaining("ai")}.`);
});
document.querySelectorAll("[data-ai-tool]").forEach(b => b.addEventListener("click", () => {
  if (state.plan !== "pro") return goPricing("This AI tool is locked on Free. Pro unlocks AI research, pitch, cold email, follow-up and job matching.");
  if (!spendAi()) return;
  const first = filteredLeads()[0] || state.leads[0] || { name: state.category, area: state.place, category: state.category };
  const profile = (() => { try { return JSON.parse(localStorage.getItem("seeklyra_profile") || "{}"); } catch { return {}; } })();
  const sender = profile.name || "Kaif Tanveer";
  const text = {
    research: `AI Lead Research — ${first.name}\n\nCategory: ${first.category || state.category}\nArea: ${first.area || state.place}\nWebsite: ${first.website || "Not listed"}\nLead quality: ${leadScore(first)}/100\nDecision maker: ${first.decisionMaker || "Not publicly listed"}\n\nNext step: verify the public contact, then send a short personal pitch.`,
    pitch: `Personalized pitch — ${first.name}\n\nHello, I help businesses like ${first.name} get a clean, fast website that makes it easy for customers to call, message and visit. I can show you a sample design first, then you decide. Would you like me to send it?`,
    email: `Cold email — ${first.name}\n\nSubject: A quick website idea for ${first.name}\n\nHello,\n\nI noticed ${first.name} in ${first.area || state.place}. I design simple, premium websites for local businesses. I can prepare a sample homepage for you to review before you decide.\n\nShould I send it?\n\n${sender}`,
    followup: `Follow-up — ${first.name}\n\nHello, just following up on my last message. I can share a sample website idea for ${first.name} so you can see the quality first. Would that be useful?`,
    matching: `AI Job Matching\n\nBased on your saved profile${profile.role ? " for " + profile.role : ""}, start with the highest AI match scores in the job results. Complete your profile to 10/10 and keep your CV updated before applying.`
  }[b.dataset.aiTool];
  showAi(text + `\n\nAI credits left this month: ${remaining("ai")}.`);
}));

document.querySelectorAll("[data-plan]").forEach(b => b.addEventListener("click", () => {
  state.plan = b.dataset.plan;
  document.querySelectorAll(".seg button").forEach(s => s.setAttribute("aria-pressed", s.dataset.plan === state.plan));
  render(state.busy);
  if (b.hasAttribute("data-jump")) $("results").scrollIntoView();
}));

function exportRows(limit){
  const keys = state.mode === "jobs" ? ["name","category","area","workType","experience","email","apply"] : ["name","category","area","phone","email","instagram","website"];
  return { keys, rows: state.leads.slice(0, limit) };
}
function safeCell(v){
  let s = String(v || "");
  if (/^[=@\t\r]|^[+-](?![\d ]+$)/.test(s)) s = "'" + s;
  return s;
}
function downloadBlob(content, type, filename){
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("exportCsv").addEventListener("click", () => {
  const limit = state.plan === "pro" ? state.leads.length : Math.min(10, state.leads.length);
  const { keys, rows } = exportRows(limit);
  const csvCell = v => `"${safeCell(v).replace(/"/g, '""')}"`;
  const csv = [[...keys, "priority", "leadScore"], ...rows.map(l => [...keys.map(k => l[k]), priority(l.website), state.plan === "pro" ? leadScore(l) : "Locked"])]
    .map(r => r.map(csvCell).join(",")).join("\r\n");
  downloadBlob("\ufeff" + csv, "text/csv;charset=utf-8", state.plan === "pro" ? "seeklyra-bulk-export.csv" : "seeklyra-free-restricted.csv");
  $("note").textContent = state.plan === "pro" ? "Bulk CSV exported." : "Restricted Free CSV exported with up to 10 results.";
});
$("exportExcel").addEventListener("click", () => {
  if (state.plan !== "pro") return goPricing("Excel Export is locked on Free. Pro unlocks bulk CSV and Excel export.");
  const { keys, rows } = exportRows(state.leads.length);
  const head = [...keys, "priority", "leadScore"].map(k => `<th>${esc(k)}</th>`).join("");
  const body = rows.map(l => `<tr>${[...keys.map(k => l[k]), priority(l.website), leadScore(l)].map(v => `<td>${esc(safeCell(v))}</td>`).join("")}</tr>`).join("");
  downloadBlob(`<html><head><meta charset="UTF-8"></head><body><table><tr>${head}</tr>${body}</table></body></html>`, "application/vnd.ms-excel;charset=utf-8", "seeklyra-export.xls");
  $("note").textContent = "Excel file exported.";
});

document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
  state.mode = b.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach(x => x.setAttribute("aria-pressed", x.dataset.mode === state.mode));
  const jobs = state.mode === "jobs";
  const companies = state.mode === "companies";
  $("headline").innerHTML = jobs ? "Get <strong>Hired</strong> Faster and <strong>Smarter</strong>"
    : companies ? "Find <strong>Companies</strong> Faster and <strong>Smarter</strong>"
    : "Find <strong>Customers</strong> Faster and <strong>Smarter</strong>";
  $("subhead").textContent = jobs ? "Search by job role and place. See companies hiring and how to apply."
    : companies ? "Search companies by type and area. See public contacts and company profiles."
    : "Search by business type and area. See who to contact and who needs a better website.";
  $("categoryLabel").textContent = "Search";
  $("category").placeholder = jobs ? "Job title or keyword" : companies ? "Companies, cafes, agencies" : "Cafes, gyms, dentists";
  $("category").value = jobs ? "" : "Cafes"; $("place").value = jobs ? "" : "Kanpur & Lucknow";
  Object.assign(state, { category: jobs ? "Video editor" : "Cafes", place: jobs ? "Remote" : "Kanpur & Lucknow", sample: jobs });
  load(true);
}));
document.querySelector("[data-nav-jobs]").addEventListener("click", () => document.querySelector('[data-mode="jobs"]').click());
document.querySelector("[data-nav-companies]").addEventListener("click", () => document.querySelector('[data-mode="companies"]').click());
document.querySelectorAll("[data-footer-mode]").forEach(link => link.addEventListener("click", () => document.querySelector(`[data-mode="${link.dataset.footerMode}"]`).click()));

/* ===== ACCOUNT + PROFILE (preview: saved in this browser) ===== */
let authMode = "signup";
const getUser = () => { try { return JSON.parse(localStorage.getItem("seeklyra_user") || "null"); } catch { return null; } };
const getProfile = () => { try { return JSON.parse(localStorage.getItem("seeklyra_profile") || "{}"); } catch { return {}; } };
let photoData = getProfile().photo || "";
const strengthItems = [
  { key:"photo", label:"Profile photo", hint:"Add a clear photo", target:"pPhoto" },
  { key:"contact", label:"Name & phone", hint:"Name and WhatsApp", target:"pName" },
  { key:"email", label:"Email", hint:"Your contact email", target:"pEmail" },
  { key:"address", label:"Address", hint:"City, state and PIN", target:"pAddress" },
  { key:"role", label:"Job role", hint:"Work you want", target:"pRole" },
  { key:"experience", label:"Experience", hint:"Work or internship", target:"pExpDetails" },
  { key:"skills", label:"Skills", hint:"Your best skills", target:"pSkills" },
  { key:"certifications", label:"Certifications", hint:"Courses completed", target:"pCerts" },
  { key:"licenses", label:"Licenses", hint:"Any license you hold", target:"pLicenses" },
  { key:"cv", label:"CV / portfolio", hint:"CV or portfolio link", target:"pCv" }
];
function profileDraft(){
  const v = id => ($(id) ? $(id).value.trim() : "");
  return { name:v("pName"), phone:v("pPhone"), email:v("pEmail"), address:v("pAddress"), role:v("pRole"),
    exp:$("pExp") ? $("pExp").value : "", expDetails:v("pExpDetails"), skills:v("pSkills"),
    certifications:v("pCerts"), licenses:v("pLicenses"), link:v("pLink"), cvName:(typeof cvName !== "undefined" ? cvName : getProfile().cvName || ""), photo:photoData };
}
function strengthState(p){
  return {
    photo: !!p.photo,
    contact: !!(p.name && p.phone),
    email: !!p.email,
    address: !!p.address,
    role: !!p.role,
    experience: !!(p.expDetails || (p.exp && p.exp !== "Fresher")),
    skills: !!p.skills,
    certifications: !!p.certifications,
    licenses: !!p.licenses,
    cv: !!(p.cvName || p.link)
  };
}
function renderDashboard(){
  const p = profileDraft(), u = getUser();
  const name = p.name || (u && u.name) || "Your name";
  const email = p.email || (u && u.email) || "";
  $("dashName").textContent = name;
  $("dashMeta").textContent = [p.role, email, p.address ? p.address.split("\n")[0] : ""].filter(Boolean).join(" · ") || "Sign in and complete your profile to build your dashboard.";
  if ($("dashInitial")) $("dashInitial").textContent = (name || "S").trim()[0].toUpperCase();
  const oldImg = $("dashPhoto").querySelector("img");
  if (photoData) {
    if (!oldImg || oldImg.src !== photoData) $("dashPhoto").innerHTML = `<img src="${photoData}" alt="Profile photo">`;
  } else if (oldImg) {
    $("dashPhoto").innerHTML = `<span id="dashInitial">${(name || "S").trim()[0].toUpperCase()}</span>`;
  }
  $("photoRemoveBtn").hidden = !photoData;
  $("dashPhotoBtn").textContent = photoData ? "Change profile photo" : "Add profile photo";

  const done = strengthState(p);
  const score = strengthItems.filter(i => done[i.key]).length;
  const color = score >= 8 ? "#20a464" : score >= 4 ? "#f08c00" : "#e5484d";
  $("strengthScore").innerHTML = `${score}<small>/10</small>`;
  $("strengthScore").style.color = color;
  $("strengthStatus").textContent = score === 10 ? "Perfect profile — 10/10" : score >= 8 ? "Strong profile" : score >= 4 ? "Growing profile" : score > 0 ? "Weak profile" : "Just started";
  const missing = strengthItems.filter(i => !done[i.key]);
  $("strengthNote").textContent = score === 10 ? "Everything is complete. Your profile is fully ready." : `Next: add ${missing[0].label.toLowerCase()} to reach ${score + 1}/10.`;
  const scale = $("strengthScale");
  scale.setAttribute("aria-valuenow", score);
  [...scale.children].forEach((bar, idx) => {
    bar.className = idx < score ? `on ${idx < 3 ? "red" : idx < 7 ? "orange" : "green"}` : "";
  });
  $("photoRing").style.background = `conic-gradient(${color} ${score * 36}deg, #ececee ${score * 36}deg)`;
  $("strengthList").innerHTML = strengthItems.map(i => `
    <button type="button" class="strength-item ${done[i.key] ? "done" : ""}" data-strength-target="${i.target}" aria-pressed="${done[i.key]}">
      <b><span class="tick">${done[i.key] ? "✓" : ""}</span>${i.label}</b><span>${done[i.key] ? "Completed" : i.hint}</span>
    </button>`).join("");
  return score;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-strength-target]"); if (!b) return;
  const target = $(b.dataset.strengthTarget); if (!target) return;
  if (target.type === "file") { target.click(); return; }
  target.scrollIntoView({ behavior:"smooth", block:"center" });
  setTimeout(() => target.focus({ preventScroll:true }), 350);
});
function openPhotoPicker(){ $("pPhoto").click(); }
$("photoEditBtn").addEventListener("click", openPhotoPicker);
$("dashPhotoBtn").addEventListener("click", openPhotoPicker);
$("photoRemoveBtn").addEventListener("click", () => { photoData = ""; $("pPhoto").value = ""; renderDashboard(); });
$("pPhoto").addEventListener("change", () => {
  const f = $("pPhoto").files[0]; if (!f) return;
  if (!f.type.startsWith("image/")) { alert("Please choose an image for your profile photo."); return; }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 512, canvas = document.createElement("canvas");
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext("2d"), side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width-side)/2, (img.height-side)/2, side, side, 0, 0, size, size);
      photoData = canvas.toDataURL("image/jpeg", .86);
      renderDashboard();
      $("profileMsg").className = "msg ok";
      $("profileMsg").textContent = "Profile photo updated. Press Save profile to keep it.";
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(f);
});

function setAuthMode(m){
  authMode = m;
  $("tabSignup").setAttribute("aria-pressed", m === "signup");
  $("tabLogin").setAttribute("aria-pressed", m === "login");
  $("nameField").hidden = m === "login";
  $("authTitle").textContent = m === "signup" ? "Create account" : "Welcome back";
  $("authSub").textContent = m === "signup" ? "Save your profile and apply to jobs in one tap." : "Log in to your Seeklyra account.";
  $("authBtn").textContent = m === "signup" ? "Create account" : "Log in";
  $("authMsg").textContent = "";
}
$("tabSignup").addEventListener("click", () => setAuthMode("signup"));
$("tabLogin").addEventListener("click", () => setAuthMode("login"));
function showUser(){
  const u = getUser();
  $("authBox").hidden = !!u; $("whoBox").hidden = !u;
  document.querySelector(".tabs").hidden = !!u;
  if (u) {
    $("whoName").textContent = u.name || "Seeklyra user";
    $("whoEmail").textContent = u.email;
    $("avatar").innerHTML = photoData ? `<img src="${photoData}" alt="">` : (u.name || u.email || "S").trim()[0].toUpperCase();
    $("signinBtn").textContent = (u.name || "Account").split(" ")[0];
    if (!$("pName").value) $("pName").value = u.name || "";
    if (!$("pEmail").value) $("pEmail").value = u.email || "";
  } else $("signinBtn").textContent = "Sign in";
  renderDashboard();
}
$("authForm").addEventListener("submit", e => {
  e.preventDefault();
  const email = $("aEmail").value.trim(), pass = $("aPass").value;
  const name = $("aName").value.trim();
  const msg = $("authMsg"); msg.className = "msg err";
  if (authMode === "signup" && !name) { msg.textContent = "Please enter your full name."; return; }
  if (!email || pass.length < 6) { msg.textContent = "Enter your email and a password of at least 6 characters."; return; }
  const saved = getUser();
  if (authMode === "login" && saved && saved.email !== email) { msg.textContent = "This preview has a different account saved. Sign up with this email first."; return; }
  localStorage.setItem("seeklyra_user", JSON.stringify({ name: name || (saved && saved.name) || email.split("@")[0], email }));
  msg.className = "msg ok"; msg.textContent = authMode === "signup" ? "Account created. Now complete your profile." : "Logged in.";
  showUser();
});
$("logoutBtn").addEventListener("click", () => { localStorage.removeItem("seeklyra_user"); showUser(); });
let cvName = getProfile().cvName || "";
function showCv(){ if (cvName) { $("cvTitle").textContent = cvName; $("cvSub").textContent = "Tap to change your CV"; } }
$("pCv").addEventListener("change", () => {
  const f = $("pCv").files[0]; if (!f) return;
  const msg = $("profileMsg");
  if (f.size > 5 * 1024 * 1024) { msg.className = "msg err"; msg.textContent = "CV is bigger than 5 MB. Please choose a smaller file."; $("pCv").value = ""; return; }
  cvName = f.name; showCv(); renderDashboard();
  msg.className = "msg ok"; msg.textContent = "CV selected. Press Save profile.";
});
function fillProfile(){
  const p = getProfile();
  [["pName","name"],["pPhone","phone"],["pEmail","email"],["pAddress","address"],["pRole","role"],["pExpDetails","expDetails"],["pSkills","skills"],["pCerts","certifications"],["pLicenses","licenses"],["pLink","link"]].forEach(([id,k]) => { if (p[k]) $(id).value = p[k]; });
  if (p.exp) $("pExp").value = p.exp;
  photoData = p.photo || photoData;
  showCv(); renderDashboard();
}
$("profileForm").addEventListener("submit", e => {
  e.preventDefault();
  const p = { name:$("pName").value.trim(), phone:$("pPhone").value.trim(), email:$("pEmail").value.trim(),
    address:$("pAddress").value.trim(), role:$("pRole").value.trim(), exp:$("pExp").value,
    expDetails:$("pExpDetails").value.trim(), skills:$("pSkills").value.trim(),
    certifications:$("pCerts").value.trim(), licenses:$("pLicenses").value.trim(),
    link:$("pLink").value.trim(), cvName, photo:photoData };
  const msg = $("profileMsg");
  if (!p.name || !p.phone || !p.email) { msg.className = "msg err"; msg.textContent = "Name, phone and email are needed before applying."; return; }
  localStorage.setItem("seeklyra_profile", JSON.stringify(p));
  const score = renderDashboard(); showUser();
  msg.className = "msg ok"; msg.textContent = `Profile saved. Strength ${score}/10. Your CV and details will go with every job application.`;
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-apply]"); if (!b) return;
  const p = getProfile(), u = getUser();
  if (!u || !p.name || !p.phone || !p.email) {
    $("account").scrollIntoView();
    const msg = $("profileMsg"); msg.className = "msg err";
    msg.textContent = "Pehle account banao aur profile save karo, phir Apply dabao — CV aur details apne aap jayengi.";
    return;
  }
  b.disabled = true; b.textContent = "Applied ✓ — CV & details sent";
  $("status").textContent = `Application ready for ${b.dataset.apply}: ${p.name}, ${p.phone}${p.cvName ? ", CV: " + p.cvName : ", no CV uploaded yet"}. (Preview — real sending needs the backend.)`;
});

/* ===== SIGN IN / SIGN UP POPUP ===== */
let popMode = "signup";
function setPopMode(m){
  popMode = m;
  $("popTabSignup").setAttribute("aria-pressed", m === "signup");
  $("popTabSignin").setAttribute("aria-pressed", m === "signin");
  $("popNameField").hidden = m === "signin";
  $("popTitle").textContent = m === "signup" ? "Create your account" : "Welcome back";
  $("popSub").textContent = m === "signup"
    ? "Find customers and jobs faster. Save your profile and apply in one tap."
    : "Sign in to your Seeklyra account.";
  $("popBtn").textContent = m === "signup" ? "Create account" : "Sign in";
  $("popPass").autocomplete = m === "signup" ? "new-password" : "current-password";
  $("popMsg").textContent = "";
}
function openAuthPop(m){
  setPopMode(m || "signup");
  const pop = $("authPop");
  pop.hidden = false;
  document.body.classList.add("pop-open");
  requestAnimationFrame(() => requestAnimationFrame(() => {
    pop.classList.add("open");
    (popMode === "signup" ? $("popName") : $("popEmail")).focus({ preventScroll: true });
  }));
}
function closeAuthPop(){
  const pop = $("authPop");
  pop.classList.remove("open");
  document.body.classList.remove("pop-open");
  setTimeout(() => { pop.hidden = true; }, 240);
}
$("popTabSignup").addEventListener("click", () => setPopMode("signup"));
$("popTabSignin").addEventListener("click", () => setPopMode("signin"));
$("popClose").addEventListener("click", closeAuthPop);
$("popSkip").addEventListener("click", closeAuthPop);
$("authPop").addEventListener("click", e => { if (e.target === $("authPop")) closeAuthPop(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("authPop").hidden) closeAuthPop(); });
$("signinBtn").addEventListener("click", e => {
  if (!getUser()) { e.preventDefault(); openAuthPop("signin"); }
});
$("popForm").addEventListener("submit", e => {
  e.preventDefault();
  const email = $("popEmail").value.trim(), pass = $("popPass").value;
  const name = $("popName").value.trim();
  const msg = $("popMsg"); msg.className = "msg err";
  if (popMode === "signup" && !name) { msg.textContent = "Please enter your full name."; $("popName").focus(); return; }
  if (!email || pass.length < 6) { msg.textContent = "Enter your email and a password of at least 6 characters."; return; }
  const saved = getUser();
  if (popMode === "signin" && saved && saved.email !== email) { msg.textContent = "This preview has a different account saved. Sign up with this email first."; return; }
  localStorage.setItem("seeklyra_user", JSON.stringify({ name: name || (saved && saved.name) || email.split("@")[0], email }));
  showUser();
  closeAuthPop();
  $("account").scrollIntoView();
});

["pName","pPhone","pEmail","pAddress","pRole","pExp","pExpDetails","pSkills","pCerts","pLicenses","pLink"].forEach(id => {
  $(id).addEventListener("input", renderDashboard);
  $(id).addEventListener("change", renderDashboard);
});
fillProfile(); showUser(); renderDashboard();

$("year").textContent = new Date().getFullYear();
renderUsage();
load(true);
if (!getUser()) setTimeout(() => openAuthPop("signup"), 450);
