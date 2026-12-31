#!/usr/bin/env python3
"""Generate data.json for the Strider dashboard.

Runs in GitHub Actions on a schedule. Fetches public weather and repository
data, adds a rotating idea, and writes data.json. The deploy workflow then
publishes the refreshed site. No private data belongs in this file.
"""
import datetime
import json
import os
import urllib.request

IDEAS = [
    "Automate one small thing today and never do it manually again.",
    "Write the task down. A captured task is half managed.",
    "Ship the smallest useful version, then improve it in public.",
    "Review yesterday for five minutes before planning today.",
    "Turn a repeated request into a button, a template, or a workflow.",
    "Protect one hour for deep work. Everything else can queue.",
    "Back up the thing you would miss most.",
    "Ask Strider to research before you decide, not after.",
    "Clear one surface: inbox, desk, downloads, or task list.",
    "End the day by choosing tomorrow's first task.",
]


def fetch_json(url, token=None):
    headers = {"Accept": "application/json", "User-Agent": "Strider-Dashboard"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
        headers["Accept"] = "application/vnd.github+json"
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def main():
    now = datetime.datetime.now(datetime.timezone.utc)
    data = {
        "updated_at": now.isoformat().replace("+00:00", "Z"),
        "updated_by": "github-actions",
        "idea_of_the_day": IDEAS[now.timetuple().tm_yday % len(IDEAS)],
        "weather_tehran": None,
        "repository": None,
    }

    try:
        weather = fetch_json(
            "https://api.open-meteo.com/v1/forecast"
            "?latitude=35.6892&longitude=51.3890"
            "&current=temperature_2m,weather_code,wind_speed_10m"
            "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max"
            "&timezone=Asia%2FTehran&forecast_days=1"
        )
        data["weather_tehran"] = {
            "temperature_c": weather["current"]["temperature_2m"],
            "weather_code": weather["current"]["weather_code"],
            "wind_kmh": weather["current"]["wind_speed_10m"],
            "today_max_c": weather["daily"]["temperature_2m_max"][0],
            "today_min_c": weather["daily"]["temperature_2m_min"][0],
            "precipitation_probability_max": weather["daily"]["precipitation_probability_max"][0],
        }
    except Exception as exc:  # keep the site updating even if weather fails
        data["weather_error"] = str(exc)[:200]

    try:
        repo = fetch_json(
            "https://api.github.com/repos/miliworkacc1/miliworkacc1.github.io",
            token=os.environ.get("GITHUB_TOKEN"),
        )
        data["repository"] = {
            "full_name": repo["full_name"],
            "html_url": repo["html_url"],
            "size_kb": repo["size"],
            "open_issues": repo["open_issues_count"],
            "default_branch": repo["default_branch"],
            "pushed_at": repo["pushed_at"],
        }
    except Exception as exc:
        data["repository_error"] = str(exc)[:200]

    with open("data.json", "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
        f.write("\n")
    print(json.dumps(data, indent=2))


if __name__ == "__main__":
    main()
