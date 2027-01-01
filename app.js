const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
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
