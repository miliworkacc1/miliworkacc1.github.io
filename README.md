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

No scheduled GitHub Actions are used. The owner asked for scheduled
Actions to be disabled, so dynamic behaviour comes from safer layers:

1. **Live in the browser** — clock, weather from Open-Meteo, GitHub
   commits and Actions runs from the public GitHub API, idea of the day,
   tasks, notes, projects, and the focus timer update instantly.
   Personal dashboard data stays in browser local storage.
2. **Maintained by Strider** — Strider commits new sections and updates
   `status.json` directly through the GitHub API when asked, or during
   normal work. The only workflow is the official GitHub Pages deploy
   workflow, triggered by pushes, never by a schedule.
3. **Optional backend later** — a private, synced, multi-device version
   can add Cloudflare Workers with D1 and Cron Triggers, Supabase with
   pg_cron and Edge Functions, or Vercel functions. That backend, not
   GitHub Actions, would own any scheduling, login, and database.

Never embed a GitHub token or any secret in this public site.
