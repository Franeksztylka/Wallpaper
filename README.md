# Dual-Monitor Live Dashboard Wallpaper

Two interactive [Wallpaper Engine](https://www.wallpaperengine.io/) web wallpapers that turn the desktop into a personal dashboard. Built with plain HTML, CSS, JavaScript and SVG, plus a small Node.js service for private data. No frameworks, no npm dependencies, no build step.

> The wallpaper UI is in Polish.

## Features

**Left monitor: glanceable widgets**
- Clock and date
- Current weather and tomorrow's forecast ([Open-Meteo](https://open-meteo.com/)), sunrise and sunset
- "Now playing" tile with cover art and progress bar (Wallpaper Engine media integration)
- Animated SVG waves

**Right monitor: interactive modes**
- Typed greeting that changes with the time of day, followed by a mode picker
- **Work mode:** an animated, HUD-style ring with assigned Linear issues, Slack mention and direct message counts, and upcoming Google Calendar events
- **Evening mode:** a daily goal tracker with a segmented progress ring, a click-only goal editor, and reading progress (match and book details are set in a config file)
- Returns to the greeting after the wallpaper has been paused for more than a minute

## Architecture

```
Wallpaper (browser)  ──HTTP──▶  Local helper (Node.js, 127.0.0.1)  ──▶  Linear GraphQL API
                                                                  ──▶  Slack Web API
                                                                  ──▶  Google Apps Script ──▶ Calendar
```

A web wallpaper is no safe place for API keys, so all credentials stay in the helper process.

- The server listens on `127.0.0.1` only and checks the `Host` header.
- Every request needs a random token, generated on first start.
- Secrets live in git-ignored files (`pomocnik/.env`, `prawy/secret.js`).
- Only counts are read out of Slack results; message text is never sent to the wallpaper.
- Responses are cached for two minutes to respect rate limits.
- Each data source is independent: a missing or failing one does not break the others.

## Project structure

| Path | Contents |
|---|---|
| `lewy/` | Left monitor wallpaper |
| `prawy/` | Right monitor wallpaper and `config.js` for personal settings |
| `pomocnik/` | Helper server, Apps Script for the calendar, Windows autostart script |
| `main.*` | Early prototype of the greeting screen |

## Setup

Requirements: Windows, Wallpaper Engine, and Node.js 18 or newer.

1. **Start the helper** (it also creates `prawy/secret.js`):
   ```powershell
   node pomocnik/server.js
   ```
2. **Import the wallpapers:** in the Wallpaper Engine editor, create a wallpaper from `lewy/lewy.html` and another from `prawy/prawy.html`, then assign one to each monitor. Wallpaper Engine keeps its own copy, so copy later changes (and `secret.js`) there.
3. **Connect data sources (optional):** copy `pomocnik/.env.example` to `pomocnik/.env` and fill in what you need.

   | Variable | Where to get it |
   |---|---|
   | `LINEAR_API_KEY` | Linear personal API key (read access) |
   | `SLACK_USER_TOKEN` | Slack app user token with the `search:read` scope |
   | `CALENDAR_URL`, `CALENDAR_TOKEN` | Deploy `pomocnik/google-kalendarz.gs` as an Apps Script web app and set the same random token in both places |

4. **Autostart (optional):**
   ```powershell
   powershell -ExecutionPolicy Bypass -File pomocnik/autostart.ps1
   ```

The weather location is set in `lewy/lewy.js`.

## How it was built

A personal learning project, developed with the help of an AI coding assistant (Claude Code). I directed the design and features and wrote parts of the code myself; the assistant wrote a large share of it, including most of the right monitor and the helper service.
