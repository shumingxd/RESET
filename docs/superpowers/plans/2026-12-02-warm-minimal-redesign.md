# RESET Warm Minimal Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild RESET's look, navigation and motion to the approved warm, minimal design (4 tabs, frosted liquid tab bar, mood bubbles, energy sphere, late-night mode, Sunday look-back, no outfit shop) without losing any user data.

**Architecture:** Keep the single-file PWA (`index.html` + `sw.js` + manifest, no build step). Replace the stacked V1–V20 CSS layers with one token stylesheet, add four tab views (`home`, `mind`, `planner`, `me`) and keep every other page as a sub-page reached from them. New logic lives in small named functions inside the existing `<script>`. Fonts are self-hosted in `fonts/` so the app stays offline.

**Tech Stack:** HTML/CSS/vanilla JS, View Transitions API + Web Animations API (with fallback), Canvas 2D, service worker. Tests: Node + Playwright (preinstalled; `require('playwright')`), run against `python3 -m http.server`.

**Spec:** `docs/superpowers/specs/2026-12-02-warm-minimal-redesign-design.md` — its **"Final decisions"** section overrides earlier sections. Visual reference: `docs/superpowers/specs/assets/2026-12-02-approved-preview.html` (copy CSS values, keyframes, the blob animation and the sphere renderer from it; do not copy its sample data).

## Global Constraints

- Storage key stays `reset-app-v1`; every existing field is read as before. New fields: `lastSheetDate: ''`, `lastLookbackDate: ''` (add to `DEFAULT`).
- Light tokens: paper `#F8F4F1`, surface `#FFFDFB`, ink `#2D2629`, muted `#6F6469`, line `#ECE3E0`; spectrum `--c1 #FFB48A`, `--c2 #FF8FA6`, `--c3 #D49CF0`, `--c4 #9FB6F7`, `--c5 #FFCB8E`.
- Dark / dusk tokens: paper `#1A1618` (dusk `#130F14`), surface `#241F22`, ink `#F4ECEE`, muted `#B7AAB0`, line `#382F34`.
- One typeface: Nunito 400/600/700/800, self-hosted woff2 in `fonts/`, fallback `ui-rounded, system-ui, sans-serif`.
- No emoji as UI icons (inline SVG line icons, 2px stroke). Mochi's accessories may remain emoji but the shop is removed.
- Motion: page out 380 ms, page in 850 ms (+120 ms delay, blur 12px → 0, rise 16px); tab blob 1150 ms `cubic-bezier(.45,.05,.25,1)`; sheet 800 ms. `prefers-reduced-motion` or `data.reduceMotion` → no blob stretch, no blur, sphere static.
- Text contrast ≥ 4.5:1 in both themes; tap targets ≥ 44px; tab buttons carry `aria-current="page"` when active.
- Helplines (NTU 6790 4462, NCPG 1800-6-668-668, SOS 1767, 995) live only in Me → Support, shown as selectable text.
- Bump `sw.js` `VERSION` to `reset-v2.0.0` and add `fonts/*.woff2` to `FILES`.

## Review Focus

1. **An existing user upgrades:** their saved data (coins, owned outfits, logs, events, streakStart) loads with no console errors, numbers unchanged, and Today renders. → test in Task 1.
2. **Week boundaries:** on a Sunday the graph still shows Monday–Sunday of *that* week (ending today), and on a Monday it starts today. → tests in Task 3.
3. **Risk window over midnight (22:00–03:00):** at 01:30 late-night mode is on; at 03:00 and 21:59 it is off; equal start/end is never on. → tests in Task 8.
4. **Reduced motion:** taps still switch tabs and start the routine; no blob animation runs and the sphere draws one still frame. → tests in Tasks 2 and 5.
5. **Updating an installed copy offline:** after the new service worker activates, a reload with the network off still renders Today in Nunito. → test in Task 9.

---

### Task 1: Test harness, tokens, fonts, upgrade safety

**Files:**
- Create: `tests/helpers.js`, `tests/run.js`, `tests/base.test.js`, `fonts/nunito-latin-400.woff2`, `fonts/nunito-latin-600.woff2`, `fonts/nunito-latin-700.woff2`, `fonts/nunito-latin-800.woff2`
- Modify: `index.html` (`<style>`: delete every layer from the first rule through `/* V20 … */` and the later "App build" block; replace with one token sheet), `README.md` (add "Run tests: `node tests/run.js`")

**Interfaces:**
- Produces: `openApp(browser, {profile?, now?, reducedMotion?, colorScheme?, offline?}) -> Promise<Page>` in `tests/helpers.js` (starts/reuses one `http.server` on port 8770; `profile` is written to `localStorage['reset-app-v1']` via `addInitScript`; `now` is an ISO string applied with `page.clock.setFixedTime`; waits for `#content` to have children). `tests/run.js` runs every `tests/*.test.js`, each exporting `[{name, fn: async (browser) => {}}]`, prints `PASS/FAIL name`, exits 1 on any failure. `ONBOARDED` profile constant exported from helpers (onboarded:true, name:'Sam', reminders:true, gamblingStart:'22:00', gamblingEnd:'03:00').
- Produces (CSS): tokens `--paper --surface --ink --muted --line --c1..--c5 --iri --iri-soft --glow --glass --glass-edge --shadow --ease-out --ease-soft --font`; class `.dusk` on `<body>` switches to dusk tokens.

- [ ] **Step 1: Write the failing tests** in `tests/base.test.js`:
  - `light tokens`: `getComputedStyle(document.body).backgroundColor === 'rgb(248, 244, 241)'`.
  - `dark tokens`: with `colorScheme:'dark'` → `'rgb(26, 22, 24)'`.
  - `nunito loaded offline-capable`: `document.fonts.check('16px Nunito')` true and `performance.getEntriesByType('resource')` has no `fonts.googleapis.com` entry.
  - `upgrade keeps data`: profile `{...ONBOARDED, coins:85, petXP:140, owned:['none','bow','hat'], equipped:'hat', logs:[{date:'2026-12-01',level:2}], events:[{id:1,date:'2026-12-04',title:'Midterm',stress:5}], streakStart:'2026-11-20'}`, `now:'2026-12-02T20:00:00+08:00'` → no `pageerror`, `ui.page==='home'`, `data.coins===85`, `JSON.parse(localStorage['reset-app-v1']).owned` still contains `'hat'`.
- [ ] **Step 2: Run** `node tests/run.js` — Expected: FAIL (helpers missing / colours differ).
- [ ] **Step 3: Implement** helpers + runner; download Nunito latin woff2 (400/600/700/800) from `https://registry.npmjs.org/@fontsource/nunito` tarball (`files/nunito-latin-<w>-normal.woff2`) into `fonts/`; add `@font-face` rules with `font-display:swap`; write the token sheet (values from Global Constraints and the preview's `:root` / dark blocks; dark applies under `prefers-color-scheme: dark` and `body.dusk`). Remove the Google Fonts dependency.
- [ ] **Step 4: Run** `node tests/run.js` — Expected: all base tests PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "Add test harness, warm token sheet and self-hosted Nunito"`

### Task 2: Four-tab frosted bar and slow page transitions

**Files:**
- Modify: `index.html` (`navs`, `render()`, `go()`, nav markup/CSS)
- Test: `tests/nav.test.js`

**Interfaces:**
- Consumes: `openApp`, `ONBOARDED`, tokens.
- Produces: `const TABS = [['home','Today'],['mind','Pause'],['planner','Plan'],['me','Me']]`; `tabFor(page: string) -> 'home'|'mind'|'planner'|'me'` (sub-pages `pet, road, savings, money, settings, coping, resetHours` → `'me'`; `forecast` → `'planner'`; onboarding/pause/complete → `null`, bar hidden); `moveBlob(fromTab, toTab)` (stretch keyframes exactly as the preview, 1150 ms); `go(page)` uses `document.startViewTransition` when available and motion allowed, else a WAAPI fade on `#content`; the bar has `view-transition-name: tabbar`, content `view-transition-name: page`; `motionOK() -> boolean` (false if `prefers-reduced-motion` or `data.reduceMotion`).

- [ ] **Step 1: Write the failing tests**
  - `four tabs`: nav button texts `['Today','Pause','Plan','Me']`, each contains an `<svg>`, none contains an emoji (`/\p{Extended_Pictographic}/u` false).
  - `sub-page highlights Me`: `go('settings')` → `.tab[aria-current="page"]` text is `Me`; back button on the sub-page returns to `me`.
  - `blob lands on active tab`: click Plan, wait 1500 ms → blob `left`/`width` equal the Plan button's offset box ±1px.
  - `rapid taps settle on last`: click Pause, Plan, Me within 150 ms → after 2 s `ui.page==='me'` and only the Me section is rendered.
  - `reduced motion`: `reducedMotion:true`, click Plan → `ui.page==='planner'` and `blob.getAnimations().length===0`.
- [ ] **Step 2: Run** `node tests/run.js` — Expected: nav tests FAIL.
- [ ] **Step 3: Implement** `TABS`, `tabFor`, `moveBlob`, `motionOK`, bar markup (floating glass pill, `backdrop-filter: blur(24px) saturate(180%)`) and transition CSS from the preview; add `me()` as an empty placeholder view returning a heading so the tab works (filled in Task 7).
- [ ] **Step 4: Run** `node tests/run.js` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Four-tab frosted bar with liquid highlight and slow transitions"`

### Task 3: Today — stats, goal, week graph

**Files:**
- Modify: `index.html` (`home()`; add week helpers)
- Test: `tests/today.test.js`

**Interfaces:**
- Consumes: `riskLevel(date)`, `checkinStreak()`, `localISO()`, `TODAY`.
- Produces: `weekDays(iso: string) -> string[7]` (Monday-first ISO dates of the week containing `iso`); `weekLoads(days: string[]) -> {date, level: 0|1|2, label}[]` (level 2 heavy if `riskLevel ≥ 4`, 1 busy if ≥ 2, else 0); `weekHint(loads) -> string` (heaviest upcoming day, e.g. `"Friday looks heavy with Midterm. Plan an early night on Thursday."`; `"A lighter week. Keep your evenings calm."` if none); `plansAhead() -> number` (events with `date >= TODAY`).

- [ ] **Step 1: Write the failing tests**
  - `stats`: profile with 4 consecutive check-ins ending today, `coins:62`, two future events → `.stat b` texts `['4','62','2']`.
  - `week is Monday-first (Wednesday)`: `now 2026-12-02` → `weekDays(TODAY)[0]==='2026-11-30'`, last `'2026-12-06'`, graph labels `M T W T F S S`.
  - `week on Sunday`: `now 2026-12-06T21:00` → first `'2026-11-30'`, last `'2026-12-06'`.
  - `week on Monday`: `now 2026-12-07T09:00` → first `'2026-12-07'`.
  - `heavy day coloured`: event stress 5 on Fri → that column has class `hot`; hint contains `Friday`.
  - `goal edits`: tapping the goal line opens Settings with `#settingsGoal` focused.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** helpers and the new `home()` layout in this order: date · greeting · goal line · stats row · check-in block (`<div id="checkin">`, filled by Task 4) · "Take 90 seconds" button (`begin()`) · "Your week" graph + hint · install banner (quiet one-liner). Remove the old cards, charts, money card and quick tiles from Home.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Today: stats, goal line and Monday-first week graph"`

### Task 4: Mood bubbles and once-a-day check-in sheet

**Files:**
- Modify: `index.html` (replace `setMindStress`, `showCheckinOverlay`, `chooseStressAction`, `claimStressAction` with the functions below)
- Test: `tests/checkin.test.js`

**Interfaces:**
- Consumes: `earn(n, reason)`, `begin()`, `data.logs`, `data.stress`, `data.stressClaimDate`.
- Produces: `MOODS = ['Calm','Settled','Okay','Tense','Heavy']`, sizes `[40,44,48,52,56]`; `checkIn(level: 1..5)` (replaces today's log entry, sets `data.stress`, saves, then `openCheckinSheet(level)` if `data.lastSheetDate !== TODAY` and sets `lastSheetDate`, else shows `#checkinNote` "Updated to <word>"); `openCheckinSheet(level)` / `closeCheckinSheet()` (bottom sheet, focus to its button, Escape closes; level ≥ 4 offers "Take 90 seconds" plus the small-action +10 step, claimable once per day via `stressClaimDate`).

- [ ] **Step 1: Write the failing tests**
  - `bubble sizes`: rendered `.bub i` widths `[40,44,48,52,56]` and their centres share one `y` (±1px).
  - `first check-in opens sheet`: tap Tense → sheet visible, `data.logs` has one entry for today with level 4, `data.lastSheetDate===TODAY`.
  - `second check-in is quiet`: then tap Calm → sheet stays hidden, note reads `Updated to calm`, still one log for today with level 1.
  - `next day opens again`: profile `lastSheetDate:'2026-12-01'`, `now 2026-12-02` → first tap opens sheet.
  - `heavy offers pause`: level 5 sheet button text `Take 90 seconds`; clicking it → `ui.page==='pause'`.
  - `reward once a day`: claim the small action twice → `data.coins` increased by 10 total.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** bubbles markup/CSS (five equal columns, 72px row, picked scale 1.04, others opacity .4; no lens) and the functions above. Remove the old full-screen overlay CSS.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Mood bubbles with once-a-day check-in sheet"`

### Task 5: Pause tab — energy sphere, double-tap to start

**Files:**
- Modify: `index.html` (`mind()`, add sphere module)
- Test: `tests/pause.test.js`

**Interfaces:**
- Consumes: `begin()`, `motionOK()`, `.dusk` tokens.
- Produces: `createSphere(canvas) -> {setActive(on: boolean), destroy()}` (renderer from the preview: 4,200 Fibonacci points, flowing noise, edge flares/spray, 10 s breathe, drag to spin, press to charge; when `!motionOK()` draws a single frame and stops); `isDoubleTap(prev: {t,x,y}|null, cur: {t,x,y}) -> boolean` (true when both taps are under 300 ms press, moved < 10px, and 320 ms apart or less). `mind()` renders: date "Pause", `h1` "Take a breath", canvas, one `<p>` "Double-tap the light to begin your 90 seconds." Entering `mind` adds `body.dusk`; leaving removes it and calls `setActive(false)`.

- [ ] **Step 1: Write the failing tests**
  - `one sentence, no helplines`: `mind` page has exactly one `p` and no text matching `/6790|1767|1800/`.
  - `dusk while on Pause`: `body.classList.contains('dusk')` on Pause, false after going to Today.
  - `single tap does nothing`: one click on canvas → `ui.page==='mind'`.
  - `drag does nothing`: two 60px drags → `ui.page==='mind'`.
  - `double tap starts`: two clicks 120 ms apart → `ui.page==='pause'` and `ui.step===1`.
  - `keyboard starts`: focus canvas, press Enter → `ui.page==='pause'`.
  - `stops when hidden`: after leaving Pause, count `requestAnimationFrame` callbacks over 500 ms from the sphere → 0 (expose `window.__sphereFrames` counter).
  - `reduced motion still frame`: `reducedMotion:true` → `__sphereFrames` stays at 1 after 1 s; double tap still starts.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** `createSphere`, `isDoubleTap`, new `mind()`; remove the orb, mood row, mini stats and disclaimer from the old `mind()`.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Pause: energy sphere with double-tap to start"`

### Task 6: Plan tab

**Files:**
- Modify: `index.html` (`planner()`, `forecast()`, `calendar()` markup/CSS)
- Test: `tests/plan.test.js`

**Interfaces:**
- Consumes: `weekDays`, `weekLoads`, `addEvent`, `removeEvent`, `logStress`, `importICS`, `exportICS`.
- Produces: `planner()` renders: heading · Monday-first week strip (today outlined, dot per load level) · "Coming up" list (future events only, with stress `n / 5` and remove control) · "Add a deadline" form (title, date, expected stress 1–5) · collapsible "Month view" calendar · "Import timetable (.ics)" and "Export" controls. `forecast` redirects to `planner`.

- [ ] **Step 1: Write the failing tests**
  - `strip Monday-first`: first strip day label `Mon`.
  - `past events hidden`: event dated yesterday not in "Coming up"; tomorrow's is.
  - `add deadline`: fill form → event appears in list and Today's `plansAhead()` increases by 1.
  - `ics import still works`: import a two-event `.ics` (one `DTSTART:20261209T230000Z` with `timezoneId:'Asia/Singapore'`) → dates `2026-12-10` and `2026-12-11`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** the layout; keep existing handlers; one stress chart only.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Plan tab: week strip, coming up, add deadline"`

### Task 7: Me tab, Support, no outfit shop

**Files:**
- Modify: `index.html` (`me()`, `pet()`, `coping()`, `savings()`, `money()`, `road()`, `settings()`, `resetHours()`; remove `shop`, `buy()`)
- Test: `tests/me.test.js`

**Interfaces:**
- Consumes: `streakDays()`, `restartStreak()`, `petStage()`, `cutePet()`, savings helpers.
- Produces: `me()` renders Mochi (warm spectrum SVG, stage + care-point bar) then rows linking to sub-pages: Gambling-free (`streakDays()` days) → `pet`; Savings → `savings`; Your journey → `road`; Support → `coping`; Reset Hours → `resetHours`; Settings → `settings`. Every sub-page starts with `backRow()` → `go('me')`. `coping()` shows the four helplines as selectable text plus existing coping cards and NCPG link. `pet()` has no shop and no Unlock/Wear buttons; equipped accessory (if any) still shows.

- [ ] **Step 1: Write the failing tests**
  - `me rows`: row titles include `Gambling-free`, `Savings`, `Your journey`, `Support`, `Settings`.
  - `helplines in support`: `go('coping')` text contains `6790 4462`, `1800-6-668-668`, `1767`, `995`.
  - `no shop`: `pet` page has no button matching `/Unlock|Wear|Equipped/` and `typeof buy === 'undefined'`.
  - `old equipped kept`: profile `equipped:'hat'` → pet art includes the hat.
  - `back returns to me`: from `savings`, click back → `ui.page==='me'`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** with the new row/list styles (hairline rows, 38px icon tiles, chevrons) from the preview; restyle sub-pages to the token sheet with no emoji headings.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Me tab with Support; remove outfit shop"`

### Task 8: Late-night mode and Sunday look-back

**Files:**
- Modify: `index.html` (`inRiskWindow`, `home()`, `render()`)
- Test: `tests/night.test.js`

**Interfaces:**
- Consumes: `toMin`, `data.gamblingStart/End`, `data.reminders`, `data.logs`, `data.reflections`, `weekLoads`.
- Produces: `lateNight() -> boolean` (`data.reminders && inRiskWindow()`); when true `render()` adds `body.dusk` on every tab and Today's greeting line becomes "It's late. Want to take 90 seconds?" with the Take-90 button first. `weekLookback(iso) -> {checkins, pauses, hardest: string|null}|null` (non-null only when `iso` is a Sunday; counts this week's logs and reflections; hardest = weekday name with highest load); Today shows it as one card dismissible per week via `lastLookbackDate`.

- [ ] **Step 1: Write the failing tests**
  - `late at 01:30`: `now 2026-12-03T01:30+08:00` → `body.dusk` on Today and text `It's late`.
  - `not at 03:00`: `now …T03:00` → no `It's late`.
  - `not at 21:59`: → no `It's late`.
  - `equal window never`: start=end=`22:00`, `now 22:30` → off.
  - `reminders off`: `reminders:false`, `now 01:30` → off.
  - `lookback on Sunday`: `now 2026-12-06T19:00`, three logs and one reflection this week → card shows `3 check-ins`, `1 pause`.
  - `no lookback on Saturday`, and `dismissed stays dismissed` the same week.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** `lateNight`, `weekLookback`, card and dusk hook; delete `riskNudge()` (late-night mode replaces it).
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Late-night mode and Sunday look-back"`

### Task 9: Onboarding, routine, offline update, full regression

**Files:**
- Modify: `index.html` (`onboarding()`, `pause()`, `complete()` restyle), `sw.js` (`VERSION`, `FILES`), `README.md`
- Test: `tests/flow.test.js`

**Interfaces:**
- Consumes: everything above.
- Produces: restyled onboarding (3 steps, tab bar hidden), RESET routine and completion screens on the token sheet with no emoji; `sw.js` `VERSION='reset-v2.0.0'`, `FILES` += four `fonts/*.woff2`.

- [ ] **Step 1: Write the failing tests**
  - `fresh user flow`: no profile → onboarding; finish → Today; check in; Take 90 seconds → skip breathing → pick trigger → pick action → completion → `data.reflections.length===1`.
  - `backup round trip`: download backup, change name, restore → name restored.
  - `delete all data` → onboarding.
  - `offline after update`: load once, wait for SW control, `context.setOffline(true)`, reload → Today renders and `document.fonts.check('16px Nunito')`.
  - `no console errors` across visiting every page id.
- [ ] **Step 2: Run** — Expected: FAIL on SW version/fonts and any restyle gaps.
- [ ] **Step 3: Implement** restyles and `sw.js` changes; update README (tabs, tests).
- [ ] **Step 4: Run** `node tests/run.js` — Expected: all PASS.
- [ ] **Step 5: Commit** `git commit -am "Restyle onboarding and routine; offline update for v2"`
