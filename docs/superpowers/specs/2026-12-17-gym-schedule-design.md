# Gym schedule — design

## Intent
Visitors (parents, adult players) should see in seconds when and where they can train, then call or get directions. Stage 3 of the project plan.

## Goals
- One structured schedule source per gym in Sanity, used everywhere (gym page, program pages, booking dialog, new schedule page).
- New localized page `/{ro,ru,en}/schedule` (route slug localized like other pages): filter by gym and by children/adults, weekly view on desktop, day list on phone, per-slot call and directions actions.
- No prices shown anywhere.

## Non-goals
- Coach or level per slot (decided: not in v1; optional group name only). Trainers are a separate Stage 3 item.
- Online booking/payment; availability counts.

## Constraints
- Existing free-text `schedule.{children,adults}.times*` stays readable as a fallback until migrated; nothing published may disappear.
- Day and label translations come from the site i18n, not from Sanity strings.
- Stack: Vite/React/Sanity, prerendered pages, Playwright tests, SEO validation must still pass.

## Approaches
1. **Structured slots in Sanity (chosen):** array of {audience, days[], start, end, groupName?}. Clean, translatable, filterable; needs a one-time data migration.
2. Parse the existing text at runtime: no migration, but fragile (a gym already mixes RO/RU/EN in one string).
3. Separate `scheduleSlot` documents: most flexible, but heavier editing for a 3-gym club.

## Design
- Schema: `gym.slots[]` objects as above; old `schedule` kept, marked deprecated.
- Migration script produces a reviewed diff of parsed slots; unparsable entries stay as legacy text. Nothing is written to Sanity without the owner reviewing the result.
- Shared helper turns slots into localized text and weekly groups; used by all consumers.
- Schedule page: filters (gym, audience), weekly grid / day list, call + directions per slot; added to prerender, sitemap, llms, hreflang.

## Left to the builder
Exact visual styling (follow existing club-* classes), slug names, empty-state wording.
