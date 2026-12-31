# Strider Command Center

Strider is mili's personal agent, in robot form. This repository is mili's
management website, built and maintained by Strider and published with
GitHub Pages.

## Sections

- **Command center** — one-tap prompts to copy to Strider, plus a custom
  request box.
- **Today board** — tasks with priority and due dates, progress at a glance.
- **Idea inbox and weekly reset** — capture ideas, run a weekly checklist.
- **Projects and goals** — progress sliders for ongoing work.
- **Scratchpad** — auto-saved notes.
- **Focus timer** — 5, 25, and 50 minute sessions.
- **GitHub live** — repository, latest commits, and Actions runs from the
  public GitHub API.
- **Launchpad** — Gmail, Calendar, Drive, and GitHub.
- **Weather and Tehran clock** — Open-Meteo, with optional browser location.

## Data and privacy

This is a public static site with no backend. Tasks, notes, ideas, and
projects are stored only in the visitor's browser local storage and are
never uploaded. Export and import a JSON backup from the Your data section.
Do not store secrets in the dashboard, and no private account details belong
in this repository.

## Files

- `index.html`, `style.css`, `app.js` — the dashboard.
- `status.json` — Strider's machine-readable state.
- `.github/workflows/deploy-pages.yml` — deploys to GitHub Pages on every
  push to `main`, and can be run manually.

## Dynamic architecture

This site is dynamic in three layers, without a traditional server:

1. **Live in the browser** — clock, weather, GitHub commits and Actions
   runs, tasks, notes, projects, and the focus timer update instantly.
   Personal dashboard data stays in browser local storage.
2. **Scheduled by GitHub Actions** — `update-data.yml` runs hourly,
   executes `scripts/update_data.py`, writes `data.json` (idea of the day,
   Tehran weather snapshot, repository snapshot), commits it, and the
   deploy workflow republishes the site. The page re-reads `data.json`
   every minute.
3. **Maintained by Strider** — Strider can commit new sections, update
   `status.json`, and change workflows directly through the GitHub API.

A private, synced, multi-device version would add a backend with login
and a database, for example Cloudflare Workers with D1, or Supabase.
Never embed a GitHub token or any secret in this public site.
