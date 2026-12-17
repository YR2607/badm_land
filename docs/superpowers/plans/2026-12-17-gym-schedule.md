# Gym Schedule Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace free-text gym schedules with structured slots in Sanity and add a localized `/schedule` page (filter by gym and children/adults) that shares one data source with the gym page, program pages and booking dialog.

**Architecture:** A pure module `src/lib/schedule.ts` owns the slot type, legacy-text parsing, grouping and localized formatting. `cms.ts` exposes `gym.slots` (structured, with legacy text parsed as fallback). `Times` (existing, in `Booking.tsx`) and the new `Schedule` page both render from slots. A one-off script migrates Sanity data after owner review.

**Tech Stack:** Vite + React 19, react-router, Sanity (GROQ, `@sanity/client`), Playwright (unit-style tests run through Playwright; there is no other runner), existing prerender/sitemap/SEO scripts.

**Spec:** `docs/superpowers/specs/2026-12-17-gym-schedule-design.md` (repo: `../altius-refresh`, branch `feat/club-refresh`).

## Global Constraints

- No prices anywhere (owner decision).
- Day names and labels come from `src/lib/schedule.ts` (ro/ru/en), never from Sanity strings.
- Existing legacy `schedule.{children,adults}.times*` must keep rendering until migrated; nothing published may disappear.
- Route slug is `/schedule` in all languages (like `/gyms`, `/services`).
- Gym with only "По договоренности" (by arrangement) has no slots and must show the existing "By arrangement" text plus call action.
- `npm run check`, `npx playwright test` and `npm run build` (incl. SEO validation, 0 critical/high/medium) must pass at the end of every task that touches code.
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Work on branch `feat/club-refresh`, in `../altius-refresh`.

## Review Focus

- Legacy string with three languages joined by `|` (gym `complexul-sportiv-usmf-nicolae-testemitanu`): the Russian segment is parsed, RO/EN segments never leak into slots.
- Hyphen vs en dash, with/without spaces (`Пн-Пт 18:00-21:00` vs `Пн / Ср / Пт: 15:30–17:00`) both parse to the same slots.
- "По договоренности" and unparsable text yield no slots and fall back to showing the original text (not blank).
- Gym with `hasChildren:false` or `hasAdults:false` never appears under that audience filter.
- Invalid `?gym=` / `?for=` URL values are ignored (show all), not an empty page or crash.
- CMS outage (no gyms loaded): page shows the call-the-club fallback, not a spinner.

---

### Task 1: Schedule core module

**Files:**
- Create: `src/lib/schedule.ts`
- Test: `tests/schedule.spec.ts`

**Interfaces:**
- Produces:
  - `type Day = 'mon'|'tue'|'wed'|'thu'|'fri'|'sat'|'sun'`; `const DAYS: Day[]` (Mon→Sun)
  - `type Audience = 'children'|'adults'`
  - `type Slot = {audience: Audience; days: Day[]; start: string; end: string; group?: string}` (`start`/`end` are `HH:MM`)
  - `parseLegacySchedule(raw: string, audience: Audience): Slot[]`
  - `summarizeSlots(slots: Slot[], lang: 'ro'|'ru'|'en'): string` — slots with identical days merged: `Пн / Ср / Пт: 15:30–17:00, 17:00–18:30; Сб / Вс: 09:00–11:00`
  - `groupByDay(slots: Slot[]): Record<Day, Slot[]>` (each day sorted by `start`)
  - `dayLabel(day: Day, lang): string`

- [ ] **Step 1: Write failing tests** in `tests/schedule.spec.ts` (import from `../src/lib/schedule`; skip unless project is `desktop`), asserting:
  - `parseLegacySchedule('Пн-Пт 18:00-21:00','adults')` → one slot `{audience:'adults',days:['mon','tue','wed','thu','fri'],start:'18:00',end:'21:00'}`
  - the real three-language string from `complexul-sportiv-usmf-nicolae-testemitanu` (`'Пн / Ср / Пт: 15:30–17:00, 17:00–18:30 ; Сб / Вс: 09:00–11:00  |  Luni / Miercuri … | Mon / Wed …'`, `'children'`) → 3 slots: Mon/Wed/Fri 15:30–17:00, Mon/Wed/Fri 17:00–18:30, Sat/Sun 09:00–11:00
  - `'Сб-Вс 10:00-12:00'` → Sat+Sun 10:00–12:00
  - `'По договоренности'` and `''` and `'abc'` → `[]`
  - `summarizeSlots` of the 3 slots above in `ru` equals `Пн / Ср / Пт: 15:30–17:00, 17:00–18:30; Сб / Вс: 09:00–11:00`; in `en` uses `Mon / Wed / Fri`, in `ro` `Lu / Mi / Vi` and `Sâ / Du`
  - `groupByDay` puts the two Monday slots in start order
- [ ] **Step 2: Run** `npx playwright test tests/schedule.spec.ts --project=desktop`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement `src/lib/schedule.ts`.** Parser: if raw splits on `|` into 3 parts take part 0; split segments on `;`; each segment = day list (ranges with `-`/`–`, lists with `/` or `,`; Russian abbreviations Пн Вт Ср Чт Пт Сб Вс) then time ranges `HH:MM[-–]HH:MM` separated by commas. A segment that fails to match contributes nothing; if nothing parsed return `[]`. Labels: ru `Пн Вт Ср Чт Пт Сб Вс`, en `Mon Tue Wed Thu Fri Sat Sun`, ro `Lu Ma Mi Jo Vi Sâ Du`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(schedule): slot model, legacy parser and formatters`.

### Task 2: Sanity schema and CMS data

**Files:**
- Modify: `altius/schemaTypes/gym.ts` (add `slots`), `src/lib/cms.ts` (type, both gym GROQ queries around lines 715–745 and 780–810, mapping near line 119)
- Test: `tests/schedule.spec.ts` (add case)

**Interfaces:**
- Consumes: `Slot`, `Audience`, `Day`, `parseLegacySchedule` from Task 1.
- Produces: `CmsGym.slots: Slot[]` — always an array. Equals CMS `slots` when non-empty, otherwise `[...parse(children.times,'children'), ...parse(adults.times,'adults')]` honoring `hasChildren/hasAdults === false`. Pure helper `slotsFromGym(g: {slots?: Slot[]; schedule?: CmsGym['schedule']; hasChildren?: boolean; hasAdults?: boolean}): Slot[]` exported from `src/lib/schedule.ts` (add there; `cms.ts` calls it).

- [ ] **Step 1: Failing tests** for `slotsFromGym`: prefers `slots` when present; falls back to legacy; `hasChildren:false` drops children slots; empty input → `[]`.
- [ ] **Step 2: Run** the test file; expect FAIL.
- [ ] **Step 3: Implement** `slotsFromGym` in `src/lib/schedule.ts`; in `gym.ts` add field `slots` (array of objects: `audience` string with options children/adults, `days` array of strings with the 7 day options, `start`, `end` strings validated `^\d{2}:\d{2}$`, `group`, `group_ro`, `group_en` optional strings) and mark old `schedule` title as deprecated in its description; in `cms.ts` add `slots[]{audience,days,start,end,"group":select($lang=="en" && defined(group_en)=>group_en, $lang=="ro" && defined(group_ro)=>group_ro, group)}` to both gym queries and set `slots` in the mapped gym object via `slotsFromGym`.
- [ ] **Step 4: Run** tests + `npm run check`; expect PASS. Run `npm run build:studio` and confirm schema extraction succeeds.
- [ ] **Step 5: Commit** `feat(schedule): structured slots in Sanity and CMS layer`.

### Task 3: Migration script (dry-run first)

**Files:**
- Create: `scripts/migrate-schedule.mjs`
- Modify: `package.json` (`"schedule:migrate": "node scripts/migrate-schedule.mjs"`)

**Interfaces:**
- Consumes: `parseLegacySchedule` (import compiled-free: script imports `../src/lib/schedule.ts` via `node --experimental-strip-types`; if Node version lacks it, use `npx tsx`).
- Produces: CLI. No args = dry run: prints per gym the legacy text and the parsed slots, and lists gyms left on legacy text. `--apply` requires env `SANITY_WRITE_TOKEN`; patches `slots` on each gym that has parsed slots, never deletes legacy `schedule`.

- [ ] **Step 1:** Implement the script reading gyms with `@sanity/client` (projectId `ctgwxc8c`, dataset `production`, no token for dry run).
- [ ] **Step 2: Verify** `npm run schedule:migrate` prints: gym 1 → 3 slots, `club-sportiv-altius` → adults Mon–Fri 18:00–21:00 and children Sat–Sun 10:00–12:00, the third gym → "left on legacy text". Expected output matches this.
- [ ] **Step 3:** Show the dry-run output to the owner and get approval. **Do not run `--apply` without their yes and a token.**
- [ ] **Step 4: Commit** `feat(schedule): migration script with dry run`.

### Task 4: Render slots in Times, gym page and dialog

**Files:**
- Modify: `src/components/Booking.tsx` (`Times`), `src/pages/GymDetail.tsx` (schedule block near line 128), `src/lib/club.ts` (add `all` label "Full schedule" ro/ru/en to the copy table — or a new small `schedule` copy table in `schedule.ts`, builder's call)
- Test: `tests/club.spec.ts`

**Interfaces:**
- Consumes: `CmsGym.slots`, `summarizeSlots`.
- Produces: `Times` renders `summarizeSlots(slots of that audience, lang)` per audience; if an audience has no slots it falls back to existing `timetable(legacyText)` (so "By arrangement" still shows). Booking dialog gets a link to `/schedule` (`LocalizedLink`) labelled "Full schedule" localized.

- [ ] **Step 1: Failing test** in `tests/club.spec.ts`: on `/ru/gyms/club-sportiv-altius` main contains `Пн / Вт / Ср / Чт / Пт: 18:00–21:00`; the booking dialog on `/ro` contains a link `a[href="/ro/schedule"]`.
- [ ] **Step 2: Run** `npx playwright test -g "schedule"`; expect FAIL.
- [ ] **Step 3: Implement** the `Times` change and dialog link; make GymDetail use `Times`/slots so it never disagrees with other pages.
- [ ] **Step 4: Run** full `npx playwright test`; expect all pass (existing 28 + new).
- [ ] **Step 5: Commit** `feat(schedule): render structured slots on gym page and dialog`.

### Task 5: `/schedule` page, routing, SEO

**Files:**
- Create: `src/pages/Schedule.tsx`, `src/components/ScheduleView.tsx`
- Modify: `src/App.tsx` (route `schedule`), `src/lib/seo-pages.json` (`/schedule` for ro/ru/en: title, desc, h1, body), `scripts/seo-routes.mjs` (STATIC_ROUTES `/schedule`, priority `0.9`, changefreq `weekly`), `scripts/prerender.mjs` (NAV_LABELS `/schedule` in 3 languages), `src/components/Header.tsx` (nav item), 3 locale JSON files (`navigation.schedule`)
- Test: `tests/club.spec.ts`

**Interfaces:**
- Consumes: `useGyms()`, `groupByDay`, `summarizeSlots`, `dayLabel`, `GymActions` (from `Booking.tsx`).
- Produces: `ScheduleView({gyms, gym, audience}: {gyms: CmsGym[]; gym?: string; audience?: Audience})`. `Schedule` reads `gym` (slug) and `for` (`children|adults`) from `useSearchParams`; unknown values ignored. Desktop: 7-column weekly grid per gym; phone: list by day. Each gym block ends with `GymActions`; a gym with no slots shows its legacy/"By arrangement" text from `Times` plus call.

- [ ] **Step 1: Failing tests**: (a) `/ro/schedule` shows 3 gym blocks each with a `tel:` link and a directions link; (b) `/ru/schedule?for=adults` hides gyms with `hasAdults===false`; (c) `/en/schedule?gym=nonexistent&for=zzz` shows all gyms (invalid params ignored); (d) with `/data` / Sanity requests aborted via `page.route(/api\.sanity\.io/,r=>r.abort())` the page shows the club phone link (`tel:+37369509892`); (e) page `<h1>` equals the seo-pages `h1` for each language.
- [ ] **Step 2: Run**; expect FAIL (route missing).
- [ ] **Step 3: Implement** page/components/route/nav/SEO data/prerender labels/locale keys. Reuse `InnerHero`, `SEO`, `club-wrap` styling. Add the nav item and visually check the header at 1280px and 375px for overflow.
- [ ] **Step 4: Run** `npm run check`, `npx playwright test`, `npm run build`. Expected: all green; SEO report shows 45 pages (3 added), 0 critical/high/medium; `dist/sitemap.xml` contains `/ro/schedule`, `/ru/schedule`, `/en/schedule` with hreflang.
- [ ] **Step 5: Commit** `feat(schedule): schedule page with filters, routing and SEO`.

### Task 6: Verify on CI and hand over

**Files:** none new (docs: add a short "Schedule" section to `docs/SEO_CHECKLIST.md` only if it lists routes).

- [ ] **Step 1:** Push the branch; run `gh workflow run "SEO Audit" --ref feat/club-refresh` and watch to completion. Expected: success.
- [ ] **Step 2:** Start the app locally (`npm run dev`), screenshot `/ru/schedule` at 1440 and 375 widths, and check no horizontal overflow.
- [ ] **Step 3:** Report to the owner: what ships, that data migration (`--apply`) is waiting for their approval and a write token, and which gym stays on legacy text.
