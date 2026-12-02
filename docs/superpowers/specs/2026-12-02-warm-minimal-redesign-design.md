# RESET warm, minimal redesign

## Intent
RESET is opened by an NTU student in a stressed or tempted moment, often late at night. Today the app is busy: Home has ~12 blocks, 6 tabs, emoji in nearly every heading and a different pastel gradient per card. The owner wants it **minimalist and warm**, with **calm, slow, smooth** motion: a **frosted, liquid-glass tab bar** and soft page transitions. Apple's iOS design is the reference for the feel. **Do not copy it** (no SF Symbols, no Apple screens or layouts reproduced, no Apple fonts bundled).

## Goals
- Fewer things per screen; one obvious action on each.
- Warm, quiet palette and one rounded typeface; no emoji used as icons.
- Bottom bar: floating frosted glass with a soft "liquid" highlight that glides and stretches between tabs.
- Page changes: slow cross-fade with a slight rise and soft blur, never a hard cut.
- Works at 1 AM: a warm dark theme that follows the phone's setting.

## Non-goals
- No new features, no backend, no change to what data is stored (same `reset-app-v1` key, same fields).
- No framework or build step: stays a single `index.html` + `sw.js` + manifest, works offline.

## Anti-goals (failure even if it "works")
- Motion that feels slow to *use*: taps must respond instantly; only the transition is slow.
- Glass that hurts legibility (text under 4.5:1 contrast).
- Anything that reads as an Apple clone.
- Losing existing users' data.

## Approaches
**Structure** (chosen by owner: B)
- A. Restyle only. Rejected: Home stays long, not minimal.
- **B. Restyle + simplify into 4 tabs.** Chosen.
- C. Single screen. Rejected: hides planning and savings too deep.

**Motion** (builder's call, recommended)
- **View Transitions API + Web Animations API, no library.** Native cross-fade between renders; graceful fallback (CSS animation) where unsupported; tiny, offline. Chosen.
- GSAP: richer, but adds a dependency and offline caching for little gain.
- CSS-only: can't animate between two renders of the same container smoothly.

## Design
### Structure: 4 tabs
| Tab | Contains | From today's pages |
|---|---|---|
| **Today** | greeting · personal goal as one quiet line (tap to edit) · inline mood check-in (5 dots) · "Take 90 seconds" · next deadline · one line: **check-in streak** + pet | home, mind check-in |
| **Pause** | the breathing orb to start RESET · quick support lines | mind, coping |
| **Plan** | 7-day strip · calendar · add deadline · daily check-in history | planner, forecast |
| **Me** | pet (smaller) · savings & spending · journey · settings · support | pet, savings, money, road, settings, coping |
Sub-pages (settings, money, support, reset hours, journey) open from Me with a back button; the tab bar stays.
Risk-window nudge and install banner stay on Today, restyled as single quiet lines.

### Look
- **Palette (owner can change):** warm paper ground `#F7F2EC`, raised surface `#FFFCF8`, ink cocoa `#2E2622`, secondary text `#7B6E64`, hairline `#E9E0D6`, accent honey `#D9914A` (used sparingly: active tab, primary glow, progress), calm sage `#8FA88B` for "steady / done". Dark: ground `#1C1714`, surface `#26201C`, ink `#F3EBE3`, muted `#B3A597`, accent `#E7A766`.
- **Type:** Nunito (rounded, warm), self-hosted variable woff2 for offline; one family, weights 400/600/750. Scale 13 / 15 / 17 / 22 / 30.
- **Shape:** large radii (20–28px), almost no shadows; separation by space and one hairline, not by boxes.
- **Icons:** simple inline SVG line icons (2px stroke, rounded caps) drawn for RESET. The pet stays as the one illustration, re-tinted to honey/peach.

### Motion
- Tab bar: floating pill, `backdrop-filter: blur(24px) saturate(160%)`, translucent warm fill, 1px inner light edge. Active highlight is a blob that, on tab change, stretches toward the target then settles (≈600 ms, soft overshoot). Icons ease their colour; tap gives an instant 0.96 press.
- Pages: outgoing fades + blurs 4px (≈260 ms), incoming fades in rising 10px and unblurring (≈520 ms, gentle decelerate). Tab bar is excluded so it never flickers.
- `prefers-reduced-motion`: plain quick cross-fade, no blob stretch, no blur.

## Constraints
- Single-file app; must keep offline (`sw.js` cache list updated, VERSION bumped).
- Keep all existing data fields and behaviours (check-in, RESET routine, calendar import/export, backup/restore, pet shop, savings).
- Accessibility: 4.5:1 text contrast in both themes, 44px tap targets, visible focus, nav buttons labelled, current tab marked `aria-current`.

## Decided after review
- **Goal** stays on Today as one quiet line, tap to edit (owner).
- **Streak** on Today is the check-in streak; the gambling-free streak stays on Me (owner).
- **After a check-in** (builder's call): the pop-up stays, restyled as a calm bottom sheet; the stress-5 "small action, +10 points" step is kept unchanged in behaviour.
- **Pet accessories** (builder's call): keep the existing emoji as the pet's decorations (they are illustration, not icons); item IDs unchanged.
- **Reduce motion** setting in the app triggers the same reduced path as the phone setting (builder's call).
- Onboarding and the RESET routine keep the tab bar hidden; old `go('…')` targets map to the new tabs (builder's call).
- Honey is used only for non-text accents; text stays ink/muted so contrast holds (builder's call).

## Left to the builder
Exact icon drawings, spacing values, easing curves within the stated feel, copy tweaks for brevity, which minor blocks are dropped when merging pages (state them in the summary).
