const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
};
const KEYS = { tasks:"strider.tasks.v1", ideas:"strider.ideas.v1", projects:"strider.projects.v1", notes:"strider.notes.v1", weekly:"strider.weekly.v1" };

/* Clock, greeting, status */
function tickClock() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone:"Asia/Tehran", weekday:"short", day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false });
  $("#clock").textContent = "Tehran · " + fmt.format(now);
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone:"Asia/Tehran", hour:"2-digit", hour12:false }).format(now));
  $("#greeting").textContent = (hour < 5 ? "Up late, mili" : hour < 12 ? "Good morning, mili" : hour < 18 ? "Good afternoon, mili" : "Good evening, mili");
}
tickClock(); setInterval(tickClock, 1000);

fetch("status.json").then(r => r.json()).then(s => {
  if (s.state_label || s.state) $("#state").textContent = s.state_label || s.state;
  if (s.updated_at) $("#updated").textContent = "Last updated " + s.updated_at;
}).catch(() => {});

/* Weather (Open-Meteo, no key) */
async function weather(lat, lon, label) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`;
    const d = await (await fetch(url)).json();
    const c = d.current;
    const icons = {0:"Clear",1:"Mostly clear",2:"Partly cloudy",3:"Cloudy",45:"Fog",48:"Fog",51:"Drizzle",61:"Rain",63:"Rain",65:"Heavy rain",71:"Snow",73:"Snow",80:"Showers",95:"Thunderstorm"};
    $("#weather").textContent = `${label} · ${Math.round(c.temperature_2m)}°C · ${icons[c.weather_code] || "Weather"} · wind ${Math.round(c.wind_speed_10m)} km/h`;
  } catch { $("#weather").textContent = "Weather unavailable"; }
}
weather(35.6892, 51.3890, "Tehran");
$("#locate").addEventListener("click", () => {
  if (!navigator.geolocation) return;
  $("#weather").textContent = "Locating…";
  navigator.geolocation.getCurrentPosition(
    p => weather(p.coords.latitude.toFixed(3), p.coords.longitude.toFixed(3), "Your location"),
    () => weather(35.6892, 51.3890, "Tehran")
  );
});

/* Command center */
const COMMANDS = [
  ["Send me my day", "Show my schedule for today, then send it every morning.", "Send me my schedule for today, and set up a morning summary."],
  ["Plan my week", "Look at my calendar and tasks, then propose a realistic plan.", "Plan my week from my calendar and priorities."],
  ["Clear my inbox", "Find what needs a reply and draft answers for my approval.", "Check my email, tell me what needs a reply, and draft answers."],
  ["Research something", "Compare options with sources, prices, and a recommendation.", "Research this for me and give me a sourced recommendation: "],
  ["Build me a tool", "A page, document, tracker, or small app — built for me.", "Build me a tool for: "],
  ["Watch this for me", "Prices, deadlines, flights, or changes — alert me when it matters.", "Watch this and alert me when it changes: "],
  ["Tidy my Drive", "Find clutter and duplicates, show me what could go.", "Tidy up my Drive and show me what could go."],
  ["GitHub work", "Create, commit, push, run Actions — Strider handles the repo.", "Work on my GitHub repo: "]
];
$("#commands").innerHTML = COMMANDS.map(([t,d,p],i) =>
  `<button class="command" type="button" data-command="${i}"><strong>${esc(t)}</strong><span>${esc(d)}</span></button>`).join("");
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); $("#copy-feedback").textContent = msg; }
  catch { $("#copy-feedback").textContent = "Copy failed — select and copy manually: " + text; }
}
document.querySelectorAll("[data-command]").forEach(btn => btn.addEventListener("click", () => {
  const [, , prompt] = COMMANDS[Number(btn.dataset.command)];
  copyText(prompt, "Copied — paste it to Strider in chat.");
}));
$("#copy-request").addEventListener("click", () => {
  const v = $("#custom-request").value.trim();
  if (v) copyText(v, "Copied — paste it to Strider in chat.");
});

/* Tasks */
let tasks = store.get(KEYS.tasks, []);
let filter = "all";
function renderTasks() {
  const open = tasks.filter(t => !t.done).length;
  const done = tasks.length - open;
  $("#open-count").textContent = open;
  $("#task-progress").style.width = tasks.length ? Math.round(done / tasks.length * 100) + "%" : "0%";
  $("#today-summary").textContent = !tasks.length ? "Add your first task below and I'll keep the board tidy."
    : open === 0 ? "All clear. Everything on the board is done."
    : `${done} done, ${open} to go. One at a time.`;
  const shown = tasks.filter(t => filter === "all" || (filter === "open" ? !t.done : t.done));
  $("#tasks").innerHTML = shown.length ? shown.map(t => `
    <li class="task ${t.done ? "done" : ""}">
      <input type="checkbox" data-task-toggle="${t.id}" ${t.done ? "checked" : ""} aria-label="Mark done">
      <div class="task-main"><span class="task-title">${esc(t.title)}</span>
        <div class="task-meta"><span class="badge ${esc(t.priority)}">${esc(t.priority)}</span>${t.due ? " · due " + esc(t.due) : ""}</div></div>
      <button class="icon-btn" data-task-delete="${t.id}" type="button" aria-label="Delete task">×</button>
    </li>`).join("") : `<li class="muted" style="padding:14px 0">Nothing here.</li>`;
  document.querySelectorAll("[data-task-toggle]").forEach(el => el.addEventListener("change", () => {
    const t = tasks.find(x => x.id === el.dataset.taskToggle); if (t) t.done = el.checked;
    store.set(KEYS.tasks, tasks); renderTasks();
  }));
  document.querySelectorAll("[data-task-delete]").forEach(el => el.addEventListener("click", () => {
    tasks = tasks.filter(x => x.id !== el.dataset.taskDelete);
    store.set(KEYS.tasks, tasks); renderTasks();
  }));
}
$("#task-form").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("#task-title").value.trim(); if (!title) return;
  tasks.unshift({ id: Date.now().toString(36), title, priority: $("#task-priority").value, due: $("#task-due").value, done:false });
  store.set(KEYS.tasks, tasks); e.target.reset(); renderTasks();
});
document.querySelectorAll("[data-filter]").forEach(btn => btn.addEventListener("click", () => {
  filter = btn.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("active", b === btn));
  renderTasks();
}));
$("#clear-done").addEventListener("click", () => { tasks = tasks.filter(t => !t.done); store.set(KEYS.tasks, tasks); renderTasks(); });
renderTasks();

/* Ideas + weekly reset */
let ideas = store.get(KEYS.ideas, []);
function renderIdeas() {
  $("#ideas").innerHTML = ideas.length ? ideas.map((idea,i) =>
    `<li>${esc(idea)} <button class="icon-btn" data-idea-delete="${i}" type="button" aria-label="Delete idea">×</button></li>`).join("")
    : `<li class="muted">No ideas captured yet.</li>`;
  document.querySelectorAll("[data-idea-delete]").forEach(el => el.addEventListener("click", () => {
    ideas.splice(Number(el.dataset.ideaDelete), 1); store.set(KEYS.ideas, ideas); renderIdeas();
  }));
}
$("#idea-form").addEventListener("submit", e => {
  e.preventDefault(); const v = $("#idea-title").value.trim(); if (!v) return;
  ideas.unshift(v); store.set(KEYS.ideas, ideas); e.target.reset(); renderIdeas();
});
renderIdeas();

const WEEKLY = ["Review calendar for the week", "Clear inbox to zero or near it", "Pick the week's top 3 priorities", "Back up important files", "Plan one thing just for fun"];
let weekly = store.get(KEYS.weekly, {});
function renderWeekly() {
  $("#weekly").innerHTML = WEEKLY.map((item,i) =>
    `<li><label><input type="checkbox" data-weekly="${i}" ${weekly[i] ? "checked" : ""}> <span>${esc(item)}</span></label></li>`).join("");
  document.querySelectorAll("[data-weekly]").forEach(el => el.addEventListener("change", () => {
    weekly[el.dataset.weekly] = el.checked; store.set(KEYS.weekly, weekly);
  }));
}
renderWeekly();

/* Projects */
let projects = store.get(KEYS.projects, null);
if (projects === null) {
  projects = [
    { id:"seed-site", title:"Strider command center website", progress:70 },
    { id:"seed-agent", title:"Set up Strider as my daily agent", progress:60 }
  ];
  store.set(KEYS.projects, projects);
}
function renderProjects() {
  $("#project-grid").innerHTML = projects.length ? projects.map(p => `
    <article class="card project">
      <div class="project-top"><strong>${esc(p.title)}</strong>
      <button class="icon-btn" data-project-delete="${p.id}" type="button" aria-label="Delete project">×</button></div>
      <p class="muted"><span id="pct-${p.id}">${p.progress}</span>% complete</p>
      <input type="range" min="0" max="100" step="5" value="${p.progress}" data-project-range="${p.id}" aria-label="Progress">
    </article>`).join("") : `<p class="muted">No projects yet.</p>`;
  document.querySelectorAll("[data-project-range]").forEach(el => el.addEventListener("input", () => {
    const p = projects.find(x => x.id === el.dataset.projectRange);
    if (p) { p.progress = Number(el.value); $("#pct-" + p.id).textContent = p.progress; store.set(KEYS.projects, projects); }
  }));
  document.querySelectorAll("[data-project-delete]").forEach(el => el.addEventListener("click", () => {
    projects = projects.filter(x => x.id !== el.dataset.projectDelete);
    store.set(KEYS.projects, projects); renderProjects();
  }));
}
$("#project-form").addEventListener("submit", e => {
  e.preventDefault(); const v = $("#project-title").value.trim(); if (!v) return;
  projects.unshift({ id: Date.now().toString(36), title:v, progress:0 });
  store.set(KEYS.projects, projects); e.target.reset(); renderProjects();
});
renderProjects();

/* Notes */
const notesArea = $("#notes-area");
notesArea.value = store.get(KEYS.notes, "");
function renderWordCount() {
  const n = notesArea.value.trim() ? notesArea.value.trim().split(/\s+/).length : 0;
  $("#word-count").textContent = n + (n === 1 ? " word" : " words");
}
notesArea.addEventListener("input", () => { store.set(KEYS.notes, notesArea.value); renderWordCount(); });
renderWordCount();
$("#copy-notes").addEventListener("click", () => copyText(notesArea.value, "Notes copied."));
$("#clear-notes").addEventListener("click", () => { notesArea.value = ""; store.set(KEYS.notes, ""); renderWordCount(); });

/* Focus timer */
let totalSeconds = 25 * 60, remaining = totalSeconds, timerId = null;
function renderTimer() {
  const m = String(Math.floor(remaining / 60)).padStart(2,"0"), s = String(remaining % 60).padStart(2,"0");
  $("#timer").textContent = `${m}:${s}`;
  document.title = timerId ? `${m}:${s} · Focus · Strider` : "Strider Command Center — mili";
}
function stopTimer(label) {
  clearInterval(timerId); timerId = null;
  $("#timer-toggle").textContent = "Start focus";
  if (label) $("#timer-label").textContent = label;
  renderTimer();
}
$("#timer-toggle").addEventListener("click", () => {
  if (timerId) { stopTimer("Paused. Pick it back up when ready."); return; }
  if (remaining <= 0) remaining = totalSeconds;
  $("#timer-toggle").textContent = "Pause";
  $("#timer-label").textContent = "Focusing… Strider is standing by.";
  timerId = setInterval(() => {
    remaining--; renderTimer();
    if (remaining <= 0) {
      stopTimer("Done. Take a breath — nice work.");
      try { new AudioContext().resume(); } catch {}
      if (Notification && Notification.permission === "granted") new Notification("Focus complete", { body:"Time for a break." });
    }
  }, 1000);
  renderTimer();
});
$("#timer-reset").addEventListener("click", () => { remaining = totalSeconds; stopTimer("Ready when you are."); });
document.querySelectorAll("[data-minutes]").forEach(btn => btn.addEventListener("click", () => {
  totalSeconds = remaining = Number(btn.dataset.minutes) * 60;
  stopTimer(Number(btn.dataset.minutes) === 5 ? "Break mode." : "Ready when you are.");
}));
renderTimer();

/* GitHub live (public API) */
const REPO = "miliworkacc1/miliworkacc1.github.io";
async function gh(path) { const r = await fetch("https://api.github.com" + path, { headers:{ Accept:"application/vnd.github+json" } }); if (!r.ok) throw new Error(r.status); return r.json(); }
(async () => {
  try {
    const repo = await gh(`/repos/${REPO}`);
    $("#repo-info").innerHTML = `<p><a href="${esc(repo.html_url)}" target="_blank" rel="noopener">${esc(repo.full_name)}</a></p>
      <p>${esc(repo.description || "")}</p><p>Branch <strong>${esc(repo.default_branch)}</strong> · ${repo.size} KB · updated ${esc(new Date(repo.updated_at).toLocaleString())}</p>`;
  } catch { $("#repo-info").textContent = "Could not load repository (GitHub rate limit?)."; }
  try {
    const commits = await gh(`/repos/${REPO}/commits?per_page=5`);
    $("#commits").innerHTML = commits.map(c =>
      `<li><a href="${esc(c.html_url)}" target="_blank" rel="noopener">${esc(c.commit.message.split("\n")[0])}</a><br><span class="muted small">${esc(c.sha.slice(0,7))} · ${esc(new Date(c.commit.author.date).toLocaleString())}</span></li>`).join("");
  } catch { $("#commits").innerHTML = `<li class="muted">Could not load commits.</li>`; }
  try {
    const data = await gh(`/repos/${REPO}/actions/runs?per_page=5`);
    $("#runs").innerHTML = data.workflow_runs.length ? data.workflow_runs.map(r =>
      `<li><a href="${esc(r.html_url)}" target="_blank" rel="noopener">${esc(r.name)}</a><br><span class="muted small">${esc(r.status)}${r.conclusion ? " · " + esc(r.conclusion) : ""} · ${esc(new Date(r.created_at).toLocaleString())}</span></li>`).join("")
      : `<li class="muted">No runs yet.</li>`;
  } catch { $("#runs").innerHTML = `<li class="muted">Could not load Actions runs.</li>`; }
})();

/* Export / import / reset */
$("#export-data").addEventListener("click", () => {
  const data = {}; Object.values(KEYS).forEach(k => data[k] = store.get(k, null));
  const blob = new Blob([JSON.stringify(data, null, 2)], { type:"application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "strider-dashboard-backup.json"; a.click();
  URL.revokeObjectURL(a.href);
});
$("#import-data").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    Object.values(KEYS).forEach(k => { if (k in data) store.set(k, data[k]); });
    location.reload();
  } catch { alert("That backup file could not be read."); }
});
$("#reset-data").addEventListener("click", () => {
  if (!confirm("Reset all local dashboard data in this browser?")) return;
  Object.values(KEYS).forEach(k => localStorage.removeItem(k));
  location.reload();
});

/* Installable app (PWA) */
if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

/* Dynamic briefing: live in the browser, no scheduled GitHub Actions */
const IDEAS = [
  "Automate one small thing today and never do it manually again.",
  "Write the task down. A captured task is half managed.",
  "Ship the smallest useful version, then improve it in public.",
  "Review yesterday for five minutes before planning today.",
  "Turn a repeated request into a button, a template, or a workflow.",
  "Protect one hour for deep work. Everything else can queue.",
  "Back up the thing you would miss most.",
  "Ask Strider to research before you decide, not after.",
  "Clear one surface: inbox, desk, downloads, or task list.",
  "End the day by choosing tomorrow's first task."
];
async function loadDynamic() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const day = Math.floor((now - start) / 86400000);
  $("#dyn-idea").textContent = IDEAS[day % IDEAS.length];
  try {
    const w = await (await fetch("https://api.open-meteo.com/v1/forecast?latitude=35.6892&longitude=51.3890&current=temperature_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTehran&forecast_days=1")).json();
    $("#dyn-weather").innerHTML =
      `<p><strong>${Math.round(w.current.temperature_2m)}°C</strong> now · wind ${Math.round(w.current.wind_speed_10m)} km/h</p>
       <p>Today ${Math.round(w.daily.temperature_2m_min[0])}° to ${Math.round(w.daily.temperature_2m_max[0])}°C · rain chance ${w.daily.precipitation_probability_max[0] ?? "—"}%</p>`;
  } catch { $("#dyn-weather").textContent = "Weather is unavailable right now."; }
  try {
    const r = await gh(`/repos/${REPO}`);
    $("#dyn-repo").innerHTML =
      `<p><a href="${esc(r.html_url)}" target="_blank" rel="noopener">${esc(r.full_name)}</a></p>
       <p>Branch ${esc(r.default_branch)} · ${r.size} KB · ${r.open_issues_count} open issues</p>`;
  } catch { $("#dyn-repo").textContent = "Repository data is unavailable right now."; }
  $("#dyn-updated").textContent = "Refreshed in your browser at " + now.toLocaleTimeString() + ". No scheduled Actions are used.";
  try {
    const s = await (await fetch("https://strider-backend.miliworkacc1.workers.dev/api/status")).json();
    $("#backend-status").textContent = `Backend: Cloudflare Worker ${s.ok ? "online" : "degraded"} · database ${s.database} · private sync ${s.private_api_ready ? "ready" : "waiting for DASHBOARD_KEY secret"}`;
  } catch { $("#backend-status").textContent = "Backend: Cloudflare Worker unreachable from this browser right now."; }
}
loadDynamic();
setInterval(loadDynamic, 60000);

/* Supabase account + cloud sync (publishable key is public, RLS protects data) */
const SUPABASE_URL = "https://urvyfamrqrmpwtanxhbr.supabase.co";
const SUPABASE_KEY = "sb_publishable_OX07kF_jpZnbklZgbQ8emw_OjsP9G2B";
let sbSession = store.get("strider.supabase.session", null);
function sbStatus(msg) { const el = $("#sync-status"); if (el) el.textContent = msg; }
function sbRenderSession() {
  sbStatus(sbSession?.user?.email
    ? `Logged in as ${sbSession.user.email}. Upload or download to sync this device.`
    : "Not logged in. Create your account once, then log in on each device.");
}
async function sbAuth(path, payload) {
  const r = await fetch(SUPABASE_URL + path, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.msg || data.message || data.error_description || ("HTTP " + r.status));
  return data;
}
async function sbRest(path, options = {}) {
  if (!sbSession?.access_token) throw new Error("Log in first.");
  const r = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: "Bearer " + sbSession.access_token,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(options.headers || {}),
    },
  });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error(data?.message || ("HTTP " + r.status));
  return data;
}
function sbCreds() {
  return { email: $("#sync-email").value.trim(), password: $("#sync-password").value };
}
$("#sync-signup")?.addEventListener("click", async () => {
  try {
    const data = await sbAuth("/auth/v1/signup", sbCreds());
    if (data.access_token) { sbSession = data; store.set("strider.supabase.session", sbSession); }
    sbStatus(data.access_token ? "Account created and logged in." : "Account created. Now log in.");
    sbRenderSession();
  } catch (e) { sbStatus("Sign up failed: " + e.message); }
});
$("#sync-login")?.addEventListener("click", async () => {
  try {
    sbSession = await sbAuth("/auth/v1/token?grant_type=password", sbCreds());
    store.set("strider.supabase.session", sbSession);
    sbRenderSession();
  } catch (e) { sbStatus("Log in failed: " + e.message); }
});
$("#sync-logout")?.addEventListener("click", () => {
  sbSession = null; localStorage.removeItem("strider.supabase.session"); sbRenderSession();
});
$("#sync-upload")?.addEventListener("click", async () => {
  try {
    sbStatus("Uploading this device to cloud…");
    for (const table of ["tasks", "ideas", "projects"]) {
      await sbRest(table + "?id=not.is.null", { method: "DELETE" });
    }
    if (tasks.length) await sbRest("tasks", { method: "POST", body: JSON.stringify(
      tasks.map(t => ({ title: t.title, priority: t.priority || "normal", due: t.due || null, done: !!t.done }))) });
    if (ideas.length) await sbRest("ideas", { method: "POST", body: JSON.stringify(
      ideas.map(text => ({ text }))) });
    if (projects.length) await sbRest("projects", { method: "POST", body: JSON.stringify(
      projects.map(p => ({ name: p.title, progress: p.progress || 0 }))) });
    await sbRest("notes?on_conflict=user_id,key", { method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify([{ key: "scratchpad", value: notesArea.value }]) });
    sbStatus("Uploaded. Cloud copy now matches this device.");
  } catch (e) { sbStatus("Upload failed: " + e.message); }
});
$("#sync-download")?.addEventListener("click", async () => {
  try {
    sbStatus("Downloading cloud copy…");
    const [ct, ci, cp, cn] = await Promise.all([
      sbRest("tasks?select=*&order=created_at.desc"),
      sbRest("ideas?select=*&order=created_at.desc"),
      sbRest("projects?select=*&order=created_at.asc"),
      sbRest("notes?select=*&key=eq.scratchpad"),
    ]);
    tasks = ct.map(t => ({ id: t.id, title: t.title, priority: t.priority, due: t.due || "", done: t.done }));
    ideas = ci.map(i => i.text);
    projects = cp.map(p => ({ id: p.id, title: p.name, progress: p.progress }));
    notesArea.value = cn[0]?.value || "";
    store.set(KEYS.tasks, tasks); store.set(KEYS.ideas, ideas);
    store.set(KEYS.projects, projects); store.set(KEYS.notes, notesArea.value);
    renderTasks(); renderIdeas(); renderProjects(); renderWordCount();
    sbStatus("Downloaded. This device now matches the cloud copy.");
  } catch (e) { sbStatus("Download failed: " + e.message); }
});
sbRenderSession();

/* Apps status snapshot (GitHub, Cloudflare, Supabase) */
async function loadAppsStatus() {
  const grid = $("#apps-grid");
  if (!grid) return;
  try {
    const data = await (await fetch("apps-status.json?ts=" + Date.now())).json();
    $("#apps-updated").textContent =
      "Snapshot " + new Date(data.generated_at).toLocaleString() + " · " + data.generated_by;
    grid.innerHTML = data.apps.map(app => `
      <article class="app-card">
        <div class="app-head">
          <div><h3>${esc(app.name)}</h3><p class="muted">${esc(app.summary)}</p>
          <p class="muted small">${app.domains.map(esc).join(" · ")}</p></div>
          <span class="state-pill">${esc(app.state)}</span>
        </div>
        <div class="metrics">
          ${app.metrics.map(m => `<div class="metric"><span>${esc(m.label)}</span><strong>${esc(m.value)}</strong></div>`).join("")}
        </div>
        <div class="service-list">
          ${app.services.map(s => `
            <div class="service">
              <h4>${esc(s.name)} <span class="badge">${esc(s.state)}</span></h4>
              <p>${esc(s.what)}</p>
              <p class="for-us">${esc(s.for_us)}</p>
              <div class="service-meta">Count: ${esc(s.count)}<br>Usage: ${esc(s.usage)}<br>Limit: ${esc(s.limit)}</div>
            </div>`).join("")}
        </div>
      </article>`).join("");
  } catch {
    grid.innerHTML = `<article class="card"><p class="muted">Apps status snapshot could not load. Ask Strider to refresh it.</p></article>`;
  }
}
loadAppsStatus();
