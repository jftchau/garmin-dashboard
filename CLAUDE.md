# CLAUDE.md — Garmin Run Dashboard

Self-hosted, multi-user Garmin **running** dashboard. Flask + SQLite backend,
React + Vite + Tailwind v4 frontend. No auth (home-LAN only). Read `README.md`
for the full picture and `docs/plan.md` for history/status.

## ⚠️ Raspberry Pi display fit — READ BEFORE ANY UI CHANGE

The dashboard's target hardware is a **1024×600, 7" Raspberry Pi monitor,
display-only (no touch / keyboard / mouse)**. This is a hard design constraint,
not a preference. It keeps getting broken by well-meaning feature additions, so:

- **Every slide MUST fit 1024×600 with NO scroll** — you cannot scroll a display-
  only screen, so anything below the fold is invisible forever. After *any*
  view/chart change, verify at 1024×600 that `document.body.scrollHeight <= 600`
  on **every** slide, for **both** runners (resize to 1024×600, then click each
  `button[aria-label]` in the nav and measure). Content budget is 549px (600 −
  48px header − 3px progress rule).
- **The display is read from several metres away.** One idea per slide, rendered
  as large as the budget allows — do NOT pack four panels onto a screen. If a
  slide is getting crowded, split it into two slides; there is no cost to adding
  slides, and that is the standing fix for "too small to read".
- **Every slide is on the v2 "dark glass" design in `design/`.** The screen is
  read from **2.25 m**: numbers 104–208px, labels 44–56px, **nothing below
  24px**; one font, Outfit, self-hosted (never from Google Fonts — the kiosk
  must render identically offline). Sizes, colours and rules come from
  `design/README.md` (rules), `design/tokens.json` / `tokens.css` (values) and
  `design/legibility.md` (the maths). Build slides from `components/glass.jsx`
  (`GlassSlide`, `GlassCard`, `RunnerHead`, `GlassStat`, `LabelStat`,
  `MiniStats`, `CardTitle`, `AlertChip`) and the `.t-*` type classes in
  `index.css` — never Tailwind `text-sm`/`text-lg` sizes. Every slide leads
  with a number ≥ 104px; a chart is the evidence beneath it.
- **Widths are tight; measure, don't guess.** A head-to-head card is 396px
  inside; a half-card cell 186px. Three digits fit `stat-xl` there; `GlassStat`
  steps a size down past `stepAt` digits rather than overflow. After a layout
  change, test the widest plausible values (a 4-digit total, a 10K over an
  hour), not just today's data.
- **Charts use `components/chart.jsx`.** 28px axis ticks (`xAxisProps`,
  `yAxisProps`), `chartMargin` (top 20, or the top tick clips),
  `niceTicks()` for 3–4 round steps, and `yAxisWidth()` to size every
  `YAxis` from its own labels — a fixed width clipped "49.2" to "9.2" in v1.
  One lit mark per chart (the latest run, this week) — except the training-log
  dots, where every run is in the runner's colour: everything else is
  `MARK_UNLIT`; cross-training is `STRENGTH` / `OTHER` (warm greys). Two-runner
  lines use `TwoLineChart`, lit at their live end. Axis dates use `axisDate()`.
- **Every slide shows a page number** (`NN/total`) at the top-left of the header,
  from the slide's index in `slides.jsx`. It's there so a viewer can say "page 7
  is wrong" — keep slide order stable-ish, or expect the numbers to shift.
- **Loading is a skeleton, never text.** A slide returns `<Loading />` while its
  data is in flight; `SlideStage` (wrapped round every slide in `App.jsx`) shows
  blank glass cards after 250ms, holds them 400ms, crossfades in 240ms, and only
  then "reveals" the slide: its motion plays (`useSlideRevealed()`) and the 14s
  dwell starts. Full-width slides set `layout: "full"` in `slides.jsx` so the
  skeleton shows one card instead of two.
- **Slides fill the screen via flexbox, not pixel heights.** The app root is
  `h-screen flex flex-col`; `GlassSlide` is `flex-1 min-h-0` (a grid); a chart
  sits in a `flex-1 min-h-0` box inside its `GlassCard` and takes
  `height="100%"`.
  Don't reintroduce fixed `height={220}` chart props — they leave dead space.
- **Both runners are shown head-to-head** — there is NO user switcher (nothing to
  click on the Pi). Slides fetch both users with `useTwoUsers()`, or one with
  `useOneUser()` when a head-to-head would halve the graphic. Runner colors are
  `RUNNER_COLORS` / `RUNNER_RGB` + `runnerName()` in `utils.js` (Runner A =
  Jeffrey, copper `#ff8342`; Runner B = Eugenia, seafoam `#00caae`). Keep `RUNNER_RGB` in
  sync with the hexes — the HR-zone shades ramp their own rgba() from it.
- **The app auto-rotates** through the slides in `slides.jsx` every `ROTATE_MS`
  (=14s) in `App.jsx`; the header ⏸/▶ button or clicking the position bar pauses
  it. Add a slide by appending to `SLIDES` — the nav and rotation pick it up.
  Slides needing a second runner set `requiresRunner: 1` so a one-runner install
  doesn't rotate through blanks.
- **The palette is four layers, and nothing may invent a fifth** (defined with
  the reasoning at the top of `index.css`). Before adding *any* color, place it
  in one of these:
  1. **Identity — two hues.** `--color-runner-a` copper `#ff8342` = Runner A,
     `--color-runner-b` seafoam `#00caae` = Runner B. These two answer "whose data
     is this" and are used for nothing else, ever. On v2 slides they live in
     light (room haze, card glow) and marks (bars, dots) only — numbers and
     names stay `--color-chalk`.
  2. **Emphasis — the same hue, different opacity.** More/less of the *same*
     person never changes hue: the heart-rate zones step through
     `INTENSITY_STEPS` (`utils.js`) via `intensity(rgb, step)` / `zoneColor()`.
     HR zones are shades of that runner's own color, NOT five separate hues.
  3. **Neutrals — everything that isn't a person.** Told apart by lightness, not
     hue: `--color-slate` (strength), `--color-slate-dim` (other cross-training),
     `--color-chalk`, `--color-muted`, `--color-line`. Chrome (header dot, nav,
     focus ring, hovers) is neutral too — it used to be a third yellow, which
     read as a third runner.
  4. **Alert — one hue.** `--color-ember` `#ff2d55`, for genuine extremes only:
     30°C+ months, the peak temperature, a form metric outside its band, and the
     header's data-health warnings ("⚠ Stale" sync, "⚠ Demo data" chips). Never
     decorative, and never more than one or two on a slide.
  Deltas (week-over-week change) are **not** color-coded — the sign carries it;
  a lighter week is not a failure. There is no zone palette and no `--color-volt`
  any more; a slide rendering more than ~4 hues has broken the system.
  **Tailwind v4 fails silently here:** a class naming a colour that isn't in
  `@theme` (e.g. a leftover `text-zone4`) just generates no CSS — no build error.
  After touching the palette, grep for classes using removed tokens.
- **Fixed px, sized for the Pi.** The v2 type scale and spacing are fixed px
  for the 1024×600 panel; there is no compact mode to keep in sync. The
  `short:` variant (`max-height: 700px` in `index.css`) survives only to hide
  the desktop-only header controls on the Pi. On a taller desktop window cards
  and charts grow into the extra height — that's expected.

**Adding a feature?** Prefer a NEW slide over cramming it onto an existing one,
then re-verify no-scroll at 1024×600 for both runners. Worked example: the
weekly training chart carries four series (this week's km, last week's ghosted
km, strength hours, other-training hours), so it gets a whole slide **per
runner** rather than a head-to-head half-width panel.

## Run it (Windows dev machine)

This machine's default encoding is **GBK** — prefix Python with `PYTHONUTF8=1`.

```bash
# Backend (from backend/)
PYTHONUTF8=1 ./venv/Scripts/python.exe app.py            # Flask on 127.0.0.1:5000

# Fetcher (from backend/)
PYTHONUTF8=1 ./venv/Scripts/python.exe fetch_garmin.py             # incremental sync, all users
PYTHONUTF8=1 ./venv/Scripts/python.exe fetch_garmin.py --full      # re-fetch everything
PYTHONUTF8=1 ./venv/Scripts/python.exe fetch_garmin.py --backfill  # Tier-1 cols from raw_json (no API)
PYTHONUTF8=1 ./venv/Scripts/python.exe fetch_garmin.py --wellness 90  # daily-wellness history

# Frontend (from frontend/)
npm run dev            # http://127.0.0.1:5173  (proxies /api -> 127.0.0.1:5000)
npm run build          # prod build -> dist/
```

- `pip install` also needs `PYTHONUTF8=1` (a transitive dep builds from source).
- Vite is pinned to IPv4 (`server.host: 127.0.0.1`) because Windows `localhost`
  can resolve to `::1` while Flask is IPv4-only. If Vite won't start after a
  fresh `npm install`, run `npm rebuild esbuild` (npm 11 blocks its postinstall).
- To preview/verify UI changes use the `preview_*` tools, not raw `npm`.

## Architecture facts that matter

- **Garmin login needs 2FA — a human.** Email/password alone won't authenticate.
  `fetch_garmin.py --login` does the interactive login (prompts for the code) and
  caches a session token per user (`.garmin_tokens*`); every later sync reuses it.
  Unattended runs (cron) never prompt — `get_client()` raises `GarminAuthRequired`
  with a "run --login" message when stdin isn't a tty, so cron fails loudly instead
  of hanging. A dead fetcher surfaces on the kiosk as an ember "⚠ stale" header
  badge after 24h (`LastSyncBadge.jsx`).
- **Multi-user**: `users` table + `user_id` on every data table. API endpoints
  take `?user=<id>` (default = first user). Credentials per slot in `.env`
  (`GARMIN_EMAIL[_2]` / `GARMIN_PASSWORD[_2]`). Names live in `users.name`,
  seeded from `USER<n>_NAME`; the kiosk has no rename UI, so change one with
  `PATCH /api/users/<id>`. **Don't** overwrite a set name from env on sync.
  The weekly goal (`users.goal_distance_km`, km per Monday–Sunday week) is set
  the same way; the goal slide hides until a runner has one.
- **Personal records come from Garmin**, not from our own maths: each sync
  copies Garmin's PR list (`client.get_personal_record()`, typeIds 1/3/4/5/6 →
  1K/5K/10K/half/marathon) into `personal_records`, replacing what was there.
  Garmin's are best efforts *within* any run, which whole-run matching can't
  reproduce. A failed call leaves the stored PRs alone.
- **DB migrations** run automatically in `db.py init_db()` → `_migrate()`
  (adds columns, rebuilds composite-PK tables). Safe to re-run.
- **Two VO₂max numbers**: `activities.vo2max` = per-run (the "VO₂max · 30 days"
  slide); `user_metrics.vo2max` = watch's Max-Metrics value (the
  "Today's readiness" number, matches the device).
- **Incremental fetch**: skips known `garmin_id`s and stops paging at the first
  already-synced activity. Use `--full` to force reprocessing.
- **Non-runs = cross-training context**: the fetcher stores *all* activity types
  (`activities.activity_type` = Garmin typeKey), but non-runs are lightweight —
  no splits/polyline detail calls. Every run-only stat filters on the `RUN_ONLY`
  predicate (`app.py`) / `LIKE '%running%'`. Non-runs surface in three places:
  the training-log slides (a ring on run-less days, from `/api/calendar`'s
  `cross_train`), the weekly-volume slide
  (per-day strength/other **hours** from `/api/this-week`) and the training-mix
  slide (`/api/training-mix`, weekly hours by bucket). `categorize_activity()`
  in `app.py` is the single place that maps a typeKey to run/strength/other —
  extend `STRENGTH_HINTS` there, not in the frontend. Legacy rows
  have `activity_type = NULL` (treated as running via COALESCE). **Historical
  non-runs only appear after a `--full` re-sync** — incremental won't backfill
  them (paging stops at the first already-synced activity).
- **Mock fallback**: `frontend/src/api.js` returns mock data on any fetch error
  — a broken backend can look like real (wrong) data. The header's
  `DataSourceBadge` shows a "⚠ Demo data" chip when that happens (live data
  shows nothing). When
  mock values appear (e.g. 5K = 23:10), suspect the backend, not the frontend.
- **On the Pi, two separate mechanisms keep things fresh.** *Code:* the
  `garmin-update.timer` (04:30 daily) runs `deploy/update.sh`, which deploys
  **`main` only** and hard-resets to it (hand edits to tracked files on the Pi
  are lost). *Data:* an hourly **cron** job from `deploy/cron_setup.sh`. The
  header Refresh button (`POST /api/sync-now`) runs the fetcher from the
  `garmin-api` service as the same user, cwd and no-tty path as cron — so if
  Refresh works but data only updates when it's pressed, the fetcher is fine
  and the cron job is missing (`crontab -l`). Until 2026-09-10 `cron_setup.sh`
  installed an *empty* crontab for a user with no other jobs (fixed in PR #13).
- Flask `FLASK_DEBUG` is off by default (no reloader) — **restart `app.py`** to
  pick up backend route changes.

## Pushing changes & opening a PR

**Never commit straight to `main`** — it's the default branch and is protected
from force-pushes. Always branch → push → open a PR that a human reviews and
merges on the GitHub website.

1. **Branch** off the current work: `git checkout -b <short-descriptive-name>`.
2. **Commit.** `.env`, `*.db`, `*.db.bak`, and `.garmin_tokens*` are gitignored —
   don't force-add them. End commit messages with the
   `Co-Authored-By: Claude <noreply@anthropic.com>` trailer.
3. **Push:** `git push -u origin <branch>`. Git uses the machine-wide proxy
   (Clash Verge, `http.proxy = http://127.0.0.1:7897` in the global git config;
   the old repo-local `:3213` proxy is gone) and a PAT cached in Git Credential
   Manager, so this works without prompting. Don't push with
   `-c credential.helper=` — that bypasses the cached token and the push fails
   asking for a username.
4. **Open a PR targeting `main`:** the `gh` CLI is installed, so
   `gh pr create --base main --head <branch> --title "…" --body-file -` works
   directly. Or open the "Create a pull request" URL the push prints. The user
   reviews & merges on GitHub. Merging is what deploys: the Pi picks up `main`
   at its next 04:30 run.
5. **Never force-push `main`.** The user verifies and merges the PR on GitHub.

## Don't

- Commit `.env`, `*.db`, `*.db.bak`, `.garmin_tokens*`, or `backend/backups/`
  (all gitignored). The repo is **public**.
- Assume training status/readiness data exists (empty/unsupported on the test
  account — UI already handles the "—" case).

## Current state / next steps

Both runners are populated and connected — **Jeffrey** (user 1) and **Eugenia**
(user 2). The UI is the two-runner auto-rotating kiosk (23 slides; see the
display-fit section above). **Deployed on the Pi** at
`/home/jftchau/garmin-dashboard`, running as user `jftchau` (not `pi`), with the
04:30 self-update and the hourly cron sync. See "Deploying to the Raspberry Pi"
and "Troubleshooting" in `README.md`.
Note: Eugenia's daily-wellness history may be thin until
`fetch_garmin.py --wellness 90` is run for user 2.
