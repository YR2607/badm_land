# Trainers and Quick Booking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Form-less quick booking through call/WhatsApp/Viber/Telegram links, and trainer cards that open the booking dialog scoped to the trainer's gyms.

**Architecture:** Pure helpers in `src/lib/messengers.ts` build links and prefilled text. The existing booking dialog (`src/components/Booking.tsx`) gains audience chips, messenger buttons and optional scoping props. A new `TrainerCards` component replaces the home trainer list and is reused on the gym page. Sanity gets two optional fields.

**Tech Stack:** Vite + React 19, Sanity (GROQ), Playwright (also used for pure-function tests), existing analytics in `ClubEvents.tsx`.

**Spec:** `docs/superpowers/specs/2026-12-17-trainers-quick-booking-design.md` (repo `../altius-refresh`, branch `feat/trainers-quick-booking`).

## Global Constraints

- No form, no server endpoint, no stored personal data; analytics events carry action names only.
- No prices anywhere. Home page CLS must stay 0 (reserve space while trainers load; re-measure placeholder heights).
- All copy in ro/ru/en. Route and styling conventions as in existing code (`club-*` classes, `LocalizedLink`).
- `npm run check`, `npx playwright test`, `npm run build` (SEO validation 0 critical/high/medium) green at the end of every task touching code.
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Work in `../altius-refresh` on `feat/trainers-quick-booking`.
- Tests run against the dev server on port 3333; stop any other server on that port first.

## Review Focus

- Phone formats: `+373 69 509 892`, `37369509892`, `069509892`, empty/garbage → valid link or the club phone, never a broken URL.
- Message text with Romanian diacritics, quotes and `&` is encoded correctly and survives in the URL.
- Trainer with no gyms (currently one in production) still shows and opens the full gym list.
- Gym without a phone uses the club phone; no gyms loaded (CMS outage) still offers Call and WhatsApp to the club phone.
- Telegram button appears only when a gym has a handle; handle given with `@` or URL form is normalized.
- Dialog Escape closes it and returns focus to the trigger; messenger links open in a new tab with `rel="noopener noreferrer"`.
- Analytics carries only the channel name, never gym phone, text or trainer name.

---

### Task 1: Messenger link helpers

**Files:**
- Create: `src/lib/messengers.ts`
- Test: `tests/messengers.spec.ts` (desktop project only, like `tests/schedule.spec.ts`)

**Interfaces:**
- Produces:
  - `normalizePhone(raw: string | undefined, fallback: string): string` → digits with country code and no plus, e.g. `37369509892`; `0XXXXXXXX` (9 digits) becomes `373XXXXXXXX`; anything unusable returns `normalizePhone(fallback)` digits.
  - `bookingText(lang: 'ro'|'ru'|'en', ctx: {gym?: string; audience?: 'children'|'adults'; trainer?: string}): string`
  - `whatsappUrl(phone: string, text: string): string` → `https://wa.me/<digits>?text=<encoded>`
  - `viberUrl(phone: string): string` → `viber://chat?number=%2B<digits>`
  - `telegramUrl(handle: string, text: string): string | null` → `https://t.me/<username>?text=<encoded>`; accepts `@name`, `name`, `https://t.me/name`; invalid → `null`.

- [ ] **Step 1: Write failing tests** with assertions: `normalizePhone('+373 69 509 892','x')==='37369509892'`; `'069509892'` → `'37369509892'`; `'373-69-509-892'` → same; `''` and `'abc'` return the fallback digits; `whatsappUrl('37369509892','Salut & «Altius»')` equals `https://wa.me/37369509892?text=` + `encodeURIComponent` of that text; `viberUrl('37369509892')==='viber://chat?number=%2B37369509892'`; `telegramUrl('@altius_md','Hi')==='https://t.me/altius_md?text=Hi'`, `telegramUrl('https://t.me/altius_md','Hi')` same, `telegramUrl('not valid!','Hi')===null`; `bookingText('ru',{gym:'Altius',audience:'children',trainer:'Ксения'})` contains `Altius`, `дет` and `Ксения`; `bookingText('en',{})` is a non-empty generic request.
- [ ] **Step 2: Run** `npx playwright test tests/messengers.spec.ts --project=desktop`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the five functions in `src/lib/messengers.ts` (copy tables for ro/ru/en inside the module; telegram username must match `^[A-Za-z][A-Za-z0-9_]{4,31}$`).
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(booking): messenger link helpers`.

### Task 2: Data layer and Sanity fields

**Files:**
- Modify: `altius/schemaTypes/trainer.ts` (add `order`: number, optional), `altius/schemaTypes/gym.ts` (add `telegram`: string, optional), `src/lib/cms.ts` (`CmsTrainer`, `CmsGym`, `fetchTrainers`, gym queries)
- Test: `tests/club.spec.ts`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces: `CmsTrainer` gains `id: string`, `gyms: Array<{ slug: string; name: string }>`; `CmsGym` gains `telegram?: string`. `fetchTrainers(lang)` returns trainers ordered by `order` ascending (unset last) then `_createdAt`, each with the localized names of gyms that reference them (`*[_type=="gym" && references(^._id)]`, localized name like the existing gym queries).

- [ ] **Step 1: Failing test** in `tests/club.spec.ts`: on `/ru` the trainers section contains the text of the gym name for the trainer that is attached to a gym (Ксения Гуцу → a gym name), asserted via `[data-trainer]` cards (cards come in Task 4; for this task assert through a Playwright `page.evaluate` call of the CMS API URL is not allowed, so the failing test is added in Task 4 and this task is verified by `npm run check` plus `npm run build:studio` succeeding and a one-off GROQ check run in the shell returning gyms for Ксения Гуцу). State this as the verification instead of a test.
- [ ] **Step 2: Implement** schema fields, types and `fetchTrainers` change.
- [ ] **Step 3: Verify** `npm run check`, `npm run build:studio` (exit 0), and the shell GROQ query shows `gyms` non-empty for Ксения Гуцу and empty for Кирилл Чернов.
- [ ] **Step 4: Commit** `feat(cms): trainer order and gyms, gym telegram handle`.

### Task 3: Quick booking in the dialog

**Files:**
- Modify: `src/components/Booking.tsx`, `src/components/ClubEvents.tsx` (analytics), `src/lib/club.ts` (copy for audience chips/messenger labels, ro/ru/en)
- Test: `tests/club.spec.ts`

**Interfaces:**
- Consumes: Task 1 helpers, `CmsGym.telegram`.
- Produces: `Booking({label, gyms, trainer}: {label?: string; gyms?: string[]; trainer?: string})` — `gyms` is a list of gym slugs limiting the dialog; `trainer` is the display name for the prefilled text. Inside each gym block: audience chips (Children/Adults, `aria-pressed`, default none), buttons Call, WhatsApp, Viber, Telegram (only with handle), Directions. Links use `normalizePhone(gym.phone, clubPhone)`; WhatsApp/Telegram text from `bookingText` with the chosen audience. External links: `target="_blank" rel="noopener noreferrer"`, carry `data-messenger="whatsapp|viber|telegram"`. The analytics sender fires `messenger_click` with `{language, section, channel}` and nothing else.

- [ ] **Step 1: Failing tests**: (a) on `/ro` open booking, expand the first gym: dialog has `a[href^="https://wa.me/"]` and `a[href^="viber://chat"]`, no `form`, no `input`; (b) after pressing the `Copii` chip the WhatsApp href contains `text=` with the encoded gym name; (c) `Booking gyms=['club-sportiv-altius']` scope proven via the trainer test in Task 4; (d) CMS outage (`page.route(/\.sanity\.io/, abort)`) dialog still shows Call and a `wa.me/37369509892` link; (e) the existing analytics-privacy test is extended: clicking WhatsApp sends an event whose payload keys are only `language`, `section`, `channel`.
- [ ] **Step 2: Run** `npx playwright test -g "quick booking|messenger" --project=desktop`. Expected: FAIL.
- [ ] **Step 3: Implement** in `Booking.tsx` (choices block, chips, buttons, props) and the analytics hook in `ClubEvents.tsx` for `[data-messenger]` clicks.
- [ ] **Step 4: Run** `npm run check` and full `npx playwright test`. Expected: all pass (existing dialog tests included).
- [ ] **Step 5: Commit** `feat(booking): quick booking via call, WhatsApp, Viber and Telegram`.

### Task 4: Trainer cards

**Files:**
- Create: `src/components/TrainerCards.tsx`
- Modify: `src/components/ClubOverview.tsx` (replace name list), `src/pages/GymDetail.tsx` (booking button per trainer)
- Test: `tests/club.spec.ts`

**Interfaces:**
- Consumes: `CmsTrainer` from Task 2, `Booking` props from Task 3.
- Produces: `TrainerCards({trainers, gymSlug}: {trainers: CmsTrainer[]; gymSlug?: string})` rendering one `[data-trainer]` card per trainer: photo (lazy, sized via `sized()`), name, specialization, experience, gym names, and a `Booking` button scoped with `gyms = gymSlug ? [gymSlug] : trainer.gyms.map(g => g.slug)` (empty list = all gyms) and `trainer = trainer.name`.

- [ ] **Step 1: Failing tests**: (a) `/ru` shows exactly 3 `[data-trainer]` cards; (b) the card of Ксения Гуцу has a button that opens a dialog whose gym blocks equal her gyms only (2) and whose WhatsApp text contains her name; (c) the card of Кирилл Чернов (no gyms) opens the dialog with all 3 gyms; (d) gym page `/ru/gyms/complexul-sportiv-usmf-nicolae-testemitanu` shows a booking button for its trainer.
- [ ] **Step 2: Run**; expected FAIL.
- [ ] **Step 3: Implement** the component and wire it into `ClubOverview` (keep the loading placeholder, then re-measure real section height at 412px and 1440px widths with a Playwright script and set the placeholder `min-h` values to those heights) and `GymDetail`.
- [ ] **Step 4: Verify** full test suite, `npm run build` (SEO 0 issues), and Lighthouse mobile on `/ro` with `npx serve dist -l 3333` (stop the Playwright dev server first): CLS 0, performance not below 90.
- [ ] **Step 5: Commit** `feat(trainers): trainer cards with scoped booking`.

### Task 5: Studio bundle, CI and hand-over

**Files:** `public/admin/*` (rebuilt Studio bundle).

- [ ] **Step 1:** `npm run build:studio`, commit the rebuilt bundle `chore(studio): rebuild with trainer order and gym telegram fields`.
- [ ] **Step 2:** Push the branch, `gh workflow run "SEO Audit" --ref feat/trainers-quick-booking`, watch to success.
- [ ] **Step 3:** Report to the owner: what ships, that call/WhatsApp/Viber use each gym's phone (confirm those are real WhatsApp/Viber numbers), that Telegram appears only after a handle is filled in Studio, and that nothing was merged to `main`.
