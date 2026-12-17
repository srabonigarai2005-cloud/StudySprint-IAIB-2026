# StudySprint — Smart Study Planner (IAIB 2026)

## Live Demo
- **Live App:** [https://study-sprint-iaib-2026.vercel.app/](https://study-sprint-iaib-2026.vercel.app/) *(Zero login, saved locally in browser `localStorage`)*
## Live Demo
- **Live App:** [https://study-sprint-iaib-2026.vercel.app/](https://study-sprint-iaib-2026.vercel.app/) *(Zero login, 100% browser-based `localStorage` persistence)*

## App Screenshots

### 1. Home Dashboard, Exam Countdown & Smart Alerts
![Home Dashboard & Smart Alerts](ss-01-dashboard.jpg)
*7-day rolling progress (`71% · 28.5h / 40.0h`), live second-by-second Exam Countdowns, priority `5d/3d/2d` revision alerts, weakest-subject flagging, and Subject Recency Tracker.*

| 2. Aim vs. Actual & Analytics Charts | 3. Subject & Topic Aims Manager |
| :---: | :---: |
| ![Aim vs. Actual & Analytics Charts](ss-02-analytics.jpg) | ![Subject & Topic Aims Manager](ss-03-aims.jpg) |
| **Side-by-side Aim vs. Actual bars, breakdown table, daily activity, subject share, and weakest confidence highlight (`Physics 2.0/5`).** | **40h weekly study goal, stream/subject toggle pills, unified Add Aim form with optional topics, and live aim progress bars.** |

| 4. Log Study Hours & Session History | 5. Search & Multi-Filter Analytics |
| :---: | :---: |
| ![Log Study Hours & Session History](ss-04-log.jpg) | ![Search & Multi-Filter Analytics](ss-05-search.jpg) |
| **Deliberate Hours + Minutes entry, 1–5 confidence rating, and newest-first date-grouped history with Edit/Delete.** | **Multi-criteria filtering by timeframe, keyword, subject, confidence, and custom dates (`14 records · 28.5 hrs · 3.7/5`).** |

| 6. Focus Timer & Rule-Based Coach | 7. Ask Coach, Reminders & Backups |
| :---: | :---: |
| ![Focus Timer & Rule-Based Coach](ss-06-timer-coach.jpg) | ![Ask Coach, Reminders & Backups](ss-07-reminders-settings.jpg) |
| **Timestamp-accurate Focus Timer, rule-based coaching insights, Subject Time Share, and Confidence Trend Analysis.** | **English/Bengali Q&A Study Coach, persistent reminders (`Log Now / Done`), stream manager, and JSON/CSV backup with Undo Reset.** |

## Mandatory Features (F1–F6) & Smart Capabilities

### F1 — Add Study Session & Validation
- Records **Date** (`YYYY-MM-DD`, future dates blocked), **Subject** (stream-filtered + custom subjects), **Minutes Studied** (`1–1440` integer with live hour conversion), **Confidence** (`1–5`), and optional **Topic**.
- **Duplicate Entry Prevention:** Detects identical `(date, subject, topic, minutes, confidence)` records before saving and shows a clear confirmation checkbox for intentional duplicate entries, plus a 1.5s rapid double-click guard.

### F2 — LocalStorage Persistence & Date-Grouped Display
- All sessions, weekly goals, subject/topic aims, exams, reminders, stream settings, theme, and language preferences persist safely in browser `localStorage` under `studysprint_app_v3` (with automatic migration from `studysprint_state_v1`, plus `studysprint_theme_v1` and `studysprint_timer_v1`).
- Displays saved records grouped by local calendar date in newest-first order with daily totals.

### F3 — Edit, Delete & 30-Second Undo
- Full inline edit support across all fields (`date`, `subject`, `topic`, `minutes`, `confidence`).
- Explicit inline delete confirmation followed by a **30-second Undo banner** with live countdown and one-click restoration that recalculates all analytics immediately.

### F4 — Search, Multi-Filter & History Analysis
- Combined filtering by **date presets** (`7 Days`, `30 Days`, `1 Year`, `5 Years`, `All Dates`) or custom `From` / `To` dates, **keyword/comma-separated topic search**, **subject**, and **confidence level**, with filtered record count, total study time, average confidence, and clean empty states.

### F5 — Weekly Goal, KPIs & Visualizations
- **Create & Edit Weekly Goal on Home & Aim:** Synchronized across Home KPIs and the Aim tab (`weeklyGoalMinutes`). First-time users start cleanly blank with a Quick Start card (`+ Log First Session` and `Load Realistic Demo Data`).
- **Dashboard Date/Window Switcher:** `Today`, `Yesterday`, `Pick Date` (with `< Prev` / `Next >` day navigation), `Last 7 Days`, and `Last 30 Days`.
- **Charts (Chart.js v4 — Mobile-Clean, Zero Blocking Floating Tooltips):**
  - **Aim vs. Actual:** Clean grouped rounded bars (`Bars` and `Progress Rings` modes) with a responsive Breakdown view (`Subject | Aim vs. Actual | Remaining | Confidence`), inline progress bars, tap-to-inspect details below the chart, zero double-counting between dated and general aims, and automatic Actual-hours fallback when no subject Aims are set.
  - **Subject-Wise Study Time Chart:** Horizontal bar breakdown showing hours, `%` share of total window time, session count, and average confidence per subject.
  - **Daily Study Activity** (7-day / 30-day rolling series) and **Average Confidence by Subject** (weakest subject highlighted in orange).

### F6 — Smart Study Intelligence (100% Deterministic & Rule-Based)
Every insight is computed locally on the client from actual saved `localStorage` data — **no fake analytics and no false generative-AI claims**:
1. **Subject Inactivity Detection (`>= 2 days`):** Scans active stream subjects, surfacing days since last study, last date, and recorded average confidence.
2. **Low-Confidence Subject Detection (`<= 3.0 / 5`):** Flags active weak subjects with session count and logged hours.
3. **Confidence Trend Analysis:** Compares the earlier half vs. recent half of logged sessions chronologically (overall and per-subject) to classify `Improving`, `Declining`, or `Steady` trends (with an honest fallback when fewer than 2 sessions exist).
4. **Subject Time Share Breakdown:** Computes each active subject's percentage of total study minutes alongside average confidence.
5. **Study Recovery Tracker & Catch-Up Plan:** Evaluates weekly shortfall, today's deficit, and streak-at-risk status, then recommends realistic daily recovery blocks (`sessions × minutes/day`) with 1-click **Log** and **Start Timer** actions.
6. **Interactive Rule-Based Study Coach Q&A & Optional Voice Input:** Answers direct student questions in **English** and **বাংলা** covering study hours, 7-day daily average vs. active-day average, weakest/strongest subjects, inactivity gaps, confidence trends, recovery pacing, and upcoming exams — with an optional browser Speech Recognition microphone button.

### Additional Student Productivity Modules
- **5-Tab Clean Architecture:** `Dashboard`, `Aim`, `Log`, `Search`, and `More`.
- **Subject & Topic Aims:** Supports general aims and date-windowed aims (`Hours + Minutes` inputs), exact topic matching, 7-day weekly study goal presets, and reminder shortcuts.
- **Timestamp-Accurate Focus & Break Timer:** Stopwatch, Pomodoro (25m), Deep Focus (45m), and Custom countdown (`hr min` preview) with **Pause (Take a Break)** break-time tracking and one-click `Finish & Log`.
- **Exam Countdown & Scheduled Reminders:** Live `Days / Hours / Mins` exam countdown directly on Home and More (`<= 7d`, `<= 30d` urgency highlights), local date + 24-hour time reminders, and optional browser notifications (including Service Worker `showNotification` fallback).
- **Transparent XP & Streak Rules:** `+5 XP` per logged study session, `-5 XP` for missed past-day reminders (clamped `>= 0`), and Streak-at-risk indicator.
- **Safe Backup & Danger Zone Reset:** JSON export/import, CSV export, Print view, and an isolated Danger Zone reset (never calls `localStorage.clear()`) that stores a local safety snapshot for one-click **Undo Reset**.
- **Full Localization & Theme:** English (`en`), বাংলা (`bn`), and हिन्दी (`hi`) with Light and Dark themes.

---

## Calculation Formulas

- **Weekly Goal Resolution:**
  `effectiveWeeklyGoalMinutes = state.weeklyGoalMinutes` (0 when unset)
- **Window Progress & Remaining Pace:**
  `remainingMinutes = max(0, targetMinutes - actualMinutes)`
  `progressPct = targetMinutes > 0 ? min(100, round((actualMinutes / targetMinutes) * 100)) : 0`
  `dailyPaceHours = (remainingMinutes / max(remainingDaysInWindow, 1) / 60).toFixed(1)`
- **Single-Date vs. Multi-Day Aim vs. Actual (Zero Double-Counting):**
  - Single day (`Today` / `Yesterday` / `Pick Date`): matches only date-windowed aims covering that date (exact 1-day aims take priority over pro-rated range aims).
  - Multi-day (`7d` / `30d`): uses overlapping date-specific aims pro-rated by overlapping days, falling back to the subject's General aim only when no dated aim exists in the window.
- **Weakest Subject Tie-Breaker:**
  Lowest average confidence (`1–5`), breaking ties by fewest logged minutes.
- **Confidence Trend Split:**
  Sessions sorted chronologically `(date, createdAt)`; requires `>= 2` sessions; compares `earlierHalf` (`0 .. floor(n/2) - 1`) vs. `recentHalf` (`floor(n/2) .. n - 1`), marking `improving` when `delta >= +0.2`, `declining` when `delta <= -0.2`, otherwise `steady`.

---

## Tech Stack, Libraries, Fonts & Development Tools

- **Framework & Language:** React `19.0.1`, TypeScript
- **Build Tool:** Vite `8.3.0`
- **Styling:** Tailwind CSS `4.3.3` (`@tailwindcss/vite`)
- **Charts:** Chart.js `4.6.3`
- **Icons:** Lucide React `0.546.0`
- **Typography (Google Fonts):** `Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`, `Noto Sans Bengali`, `Noto Sans Devanagari`
- **Persistence:** Browser `localStorage` only (no server database or authentication)
- **AI Development Assistant Disclosure:** Engineered and verified with Google AI Studio Build coding engine; all runtime coaching features in the app itself are 100% deterministic client-side rules with zero runtime AI API calls.

---

## Local Setup, Build & Verification

```bash
# Install dependencies
npm install

# Run local development server on port 3000
npm run dev

# Type-check with TypeScript
npm run lint

# Build production bundle
npm run build
```

## Deploy to Vercel via GitHub

1. Push this repository to GitHub (`git add . && git commit -m "Update StudySprint" && git push`).
2. Import the repository in [Vercel](https://vercel.com/new) — `vercel.json` is preconfigured for Vite (`npm run build` -> `dist/`).
3. Click **Deploy** (zero environment variables or backend setup required).

