# SEO + GEO/AEO Implementation — Altius Badminton Club

This document describes the automated SEO/GEO infrastructure of this repository:
architecture, generation pipeline, validation, CI, and maintenance instructions.

## 1. Architecture

The site is a **React 18 + TypeScript + Vite SPA** deployed on **Vercel** (`https://altius.md`),
with content in **Sanity CMS** and three languages: `ro` (default), `ru`, `en`.
Because SPAs are client-rendered, SEO is enforced at **build time** through a static
prerendering pipeline:

```
vite build
  → scripts/prerender.mjs        per-route HTML with correct head metadata + content skeleton
  → scripts/generate-sitemap.mjs dist/sitemap.xml (static routes + gyms + posts, hreflang, video)
  → scripts/generate-llms.mjs    dist/llms.txt + dist/llms-full.txt
  → scripts/seo-validate.mjs     validates everything, fails build on CRITICAL issues
```

`npm run build` runs the whole chain. The validator writes `dist/seo-report.json`.

### Single source of truth

- **`src/lib/seo-pages.json`** — per-language titles, descriptions, H1s and body summaries
  for all static routes (ro/ru/en). Edit this file to change static-page metadata.
- **`scripts/seo-core.mjs`** — shared helpers: canonical URL construction, escaping,
  schema.org JSON-LD builders (SportsOrganization, WebSite, WebPage, Article, BreadcrumbList,
  SportsActivityLocation, VideoObject), Sanity content fetching.
- **`scripts/seo-routes.mjs`** — static route list + fallback gym slugs shared by the
  sitemap generator and the dynamic sitemap API.
- **`src/lib/seo.ts`** — runtime SEO model used by React components (`SEO.tsx`, `JsonLd.tsx`)
  for client-side navigation after hydration.

Both layers (build-time prerender and runtime React) derive from the same data, so
crawlers and users always see consistent metadata.

## 2. Installed dependencies

No new runtime dependencies were added. Build/CI-time tools:

| Tool | Purpose | Where |
|---|---|---|
| `cheerio` (devDependency, already present) | HTML parsing in the validator | `scripts/seo-validate.mjs` |
| `linkinator` (npx, JustinBeckwith) | broken-link checking | CI workflow |
| `lighthouse@12` (npx, GoogleChrome) | performance/SEO/a11y audits | CI workflow |
| `serve@14` (npx) | static file server for CI checks | CI workflow |
| `booltools/booltools-seo-crawler@v0` | weekly GEO/SEO crawl incl. AI-readiness rules | CI workflow (advisory) |

Selected after comparing maintenance activity and capability: linkinator and lighthouse
are the de-facto maintained standards; booltools is small but the only open crawler with
explicit GEO/AEO rule coverage, so it runs **advisory-only** (`continue-on-error`) on
weekly schedules and never blocks deploys. "SEO PR Audit" and "SearchFIT SEO Toolkit"
were evaluated and rejected (unclear maintenance / prompt collections, not automation).

## 3. Metadata implementation

Every indexable page gets, in static HTML:

- unique `<title>` and `<meta name="description">` (length-constrained, validated)
- `<link rel="canonical">` pointing at the language-prefixed URL (`https://altius.md/ro/...`)
- Open Graph: `og:type`, `og:url`, `og:title`, `og:description`, `og:image` (per-section
  images in `public/og-*.jpg`), `og:locale` + `og:locale:alternate`, `og:site_name`
- Twitter cards: `summary_large_image`
- article pages (when posts exist in CMS): `article:published_time`, `article:modified_time`, author

The bare `dist/index.html` SPA fallback is overwritten with the rendered Romanian homepage
shell, so even unmatched routes serve correct metadata to crawlers (canonical → `/ro`).

## 4. International SEO

- URLs are language-prefixed: `/ro`, `/ru`, `/en` — `/` and bare paths 301-redirect to `/ro...` (vercel.json)
- every page emits `hreflang` alternates for ro/ru/en **plus `x-default` → ro**
- canonical URLs always include the language prefix (fixed in this implementation —
  previously JSON-LD `url` fields pointed at non-prefixed URLs)
- `og:locale` per language (`ro_RO`, `ru_RU`, `en_US`)
- cross-language duplicates of proper nouns (gym names) are legitimate hreflang
  alternates; the validator only flags duplicates **within** one language

## 5. Structured data (JSON-LD)

Build-time injected per page type, deduplicated against the static blocks in `index.html`:

- `SportsOrganization` + `WebSite` — static in `index.html` (organization identity, sameAs)
- `SportsActivityLocation` — gym detail pages, with real address/phone from CMS
- `WebPage` — every page
- `Article` — blog posts (when present), with author + publication dates
- `BreadcrumbList` — nested pages
- `VideoObject` — homepage training video

Rules: no invented ratings/reviews, no fake data, all validated as parseable JSON-LD
with `@context`/`@type` by `seo-validate.mjs`.

## 6. Sitemap

`dist/sitemap.xml` — generated at build time, includes:

- all static routes × 3 languages, with `xhtml:link` hreflang alternates + x-default
- gym detail pages from Sanity CMS (a Vercel build fails if the CMS returns none; other URLs get dist/404.html)
- blog posts from Sanity when present (currently the CMS has no `post` documents)
- video sitemap entries for the homepage training video
- `lastmod` only from real CMS timestamps (`_updatedAt`) — never fabricated

Served at `/sitemap.xml`. Note: `vercel.json` still contains a rewrite to `api/sitemap`
(dynamic serverless version using the same `seo-core`); the static file takes precedence
on Vercel because it exists in the build output. The API endpoint remains as a dynamic
fallback at `/api/sitemap`. Both generate identical content from shared code.

## 7. robots.txt and AI crawler policy

`public/robots.txt` — explicit per-crawler groups. Policy summary:

**Allowed (search/answer engines — public pages only, `/admin` disallowed):**
- `Googlebot` — Google Search incl. AI Overviews/AI Mode eligibility
- `Bingbot` — Bing/Copilot search surfaces
- `OAI-SearchBot` — ChatGPT search indexing (per OpenAI docs, independent from GPTBot)
- `ChatGPT-User` — user-triggered fetches (OpenAI notes robots.txt may not apply)
- `Claude-SearchBot` — Anthropic search crawler (independent from ClaudeBot)
- `Claude-User` — Anthropic user-triggered fetcher
- `PerplexityBot` — Perplexity search indexing (Perplexity states it is not used for
  foundation-model training)
- `Perplexity-User` — user-triggered fetcher

**Blocked (training/model-development crawlers — site owner's existing policy preserved):**
- `GPTBot` (OpenAI training), `ClaudeBot` (Anthropic training), `Google-Extended`
  (Gemini training/grounding control — does NOT affect Search/AI Overviews), `CCBot`,
  `Bytespider`, `GrokBot` (xAI, widely reported as training crawler; no official docs
  published — blocked as a precaution under the training-opt-out policy)

`/admin` (Sanity Studio) is disallowed for all agents. No CSS/JS/assets are blocked.
This configuration controls access only — it cannot guarantee indexing or citations.

## 8. GEO / AEO (AI search readiness)

- **`llms.txt`** at the site root — generated at build time by `scripts/generate-llms.mjs`:
  club facts, locations with real addresses/phones from CMS, page index with links,
  services, contact info, social profiles
- **`llms-full.txt`** — extended version with per-language page summaries
- semantic HTML content skeleton inside every prerendered page: single `<h1>`,
  descriptive intro paragraph, nav with internal links, gym cross-links — visible to
  crawlers before hydration (React replaces it on load)
- descriptive `og:image`/alt strategy, breadcrumbs, publication dates on articles
- organization identity consistently repeated in schema + content

## 9. Validation — `scripts/seo-validate.mjs`

Runs automatically at the end of every build. Checks the **actual build output** in `dist/`:

| Check | Severity |
|---|---|
| missing `<title>` / meta description | CRITICAL |
| invalid JSON-LD (unparseable) | CRITICAL |
| private `/admin` route in sitemap | CRITICAL |
| robots.txt / sitemap.xml missing | CRITICAL |
| missing canonical / canonical without language prefix | HIGH |
| missing hreflang for ro/ru/en, unexpected `noindex` | HIGH |
| duplicate title/description within one language | HIGH |
| sitemap URL without prerendered file | HIGH |
| missing `<h1>` / `og:title` | HIGH |
| title/description length, missing x-default / og:image / twitter card | MEDIUM |
| prerendered page missing from sitemap | MEDIUM |

Exit code 1 only on CRITICAL. Report saved to `dist/seo-report.json` (uploaded as a
CI artifact — this is the "SEO dashboard"; a public dashboard was deliberately not built
because audit internals must not be exposed and the CI report is sufficient).

Run manually: `npm run seo:validate` (after a build).

## 10. GitHub Actions — `.github/workflows/seo-audit.yml`

Triggers: pull requests, pushes to `main`/`redesign`, weekly schedule (Mon 06:00 UTC), manual.

**Job `build-and-validate`** (blocking):
1. `npm ci` + `npm run build` — fails on CRITICAL SEO regressions
2. SEO report artifact upload + console summary
3. Broken-link check: serves `dist/` locally, feeds **every sitemap URL** to linkinator
   with host rewriting (`altius.md` → localhost) — fails on broken internal links
4. Lighthouse (advisory, `|| true` guarded): performance/a11y/best-practices/seo for
   `/ro`, `/ro/services`, `/ro/blog`, `/ro/contact` — artifacts uploaded, never blocks

**Job `weekly-crawl`** (schedule only, advisory): booltools SEO/GEO crawler against the
production site with `continue-on-error` — external service flakiness must not block anything.

Required CI configuration: repository variable `VITE_SANITY_PROJECT_ID` (and optionally
`VITE_SANITY_DATASET`) in *Settings → Secrets and variables → Actions → Variables*.

## 11. Search engine integrations (manual steps required)

Automated account verification is impossible without credentials — nothing was invented
or claimed. Remaining manual steps:

### Google Search Console
1. Verify property `https://altius.md` (DNS TXT or the HTML file/meta tag method —
   the meta tag can be added to `index.html`)
2. Submit sitemap: `https://altius.md/sitemap.xml`
3. Monitor: Pages (indexing), hreflang, video indexing, Core Web Vitals

### Bing Webmaster Tools
1. Import from Google Search Console (fastest) or verify via meta tag
2. Submit the same sitemap; enable IndexNow optionally for faster Bing/Yandex indexing

### Optional analytics
- GA4: create property, add the `G-XXXX` tag to `index.html` (currently none present)
- Microsoft Clarity: create project, paste snippet — both optional, no keys committed

## 12. Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `VITE_SANITY_PROJECT_ID` | `.env` / CI variables / Vercel | Sanity read access for content + SEO generation |
| `VITE_SANITY_DATASET` | same | defaults to `production` |
| `VITE_SANITY_API_VERSION` | same | defaults to `2024-01-01` |

No secrets are required for read-only public content. Never commit tokens.

## 13. How to add SEO metadata to a new page

1. Add the route to React Router as usual
2. Add title/desc/h1/body for **all three languages** in `src/lib/seo-pages.json`
3. Add the path to `CORE_PAGES` in `scripts/prerender.mjs` and to `STATIC_ROUTES`
   in `scripts/seo-routes.mjs`
4. Add a redirect for the bare path in `vercel.json` if it should 301 to `/ro/...`
5. Run `npm run build` — the validator verifies the result automatically

## 14. How to add a new language

1. Add the language code to `LANGS` in `scripts/seo-core.mjs` (+ `LOCALE_TAG`)
2. Add a full translation block to `src/lib/seo-pages.json`
3. Update i18n resources and the language switcher in the app
4. hreflang alternates, sitemap entries and prerendered pages generate automatically

## 15. Maintenance

- Metadata edits: `src/lib/seo-pages.json` only — both build-time and runtime layers pick it up
- Weekly: review the `SEO Audit` scheduled workflow artifacts (seo-report.json, Lighthouse)
- After adding CMS content types with public pages: extend the GROQ queries in
  `scripts/seo-core.mjs` (`fetchSeoContent`) and the prerender/sitemap generators
- Keep lastmod honest: never fabricate dates; use CMS `_updatedAt` or omit
- Review AI crawler policy quarterly — vendor documentation changes:
  - OpenAI: https://platform.openai.com/docs/bots
  - Anthropic: https://support.anthropic.com (crawler documentation)
  - Perplexity: https://docs.perplexity.ai/guides/bots
