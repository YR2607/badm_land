# SEO Checklist for Development

Quick checklist — full details in `docs/SEO_IMPLEMENTATION.md`.

## When adding a page

- [ ] Route added to `src/lib/seo-pages.json` with title/desc/h1/body in **ro + ru + en**
- [ ] Path added to `CORE_PAGES` (`scripts/prerender.mjs`) and `STATIC_ROUTES` (`scripts/seo-routes.mjs`)
- [ ] Redirect for the bare (non-prefixed) path in `vercel.json` if needed
- [ ] `npm run build` passes with zero CRITICAL/HIGH validation findings

## When touching metadata

- [ ] Edit `src/lib/seo-pages.json` — never hardcode meta in components
- [ ] Titles ≤ 65 chars, descriptions ≤ 160 chars, unique per page within a language
- [ ] Never use `noindex` on public pages; `/admin` must stay non-indexable
- [ ] Canonical always includes the language prefix (`/ro`, `/ru`, `/en`)

## When adding CMS content types

- [ ] Extend `fetchSeoContent` in `scripts/seo-core.mjs` with the GROQ query
- [ ] Wire the type into prerender + sitemap generators with real slugs
- [ ] `lastmod` only from real timestamps — never fabricate dates
- [ ] JSON-LD only with real data — no invented ratings, reviews or claims

## Before merging a PR

- [ ] `npm run build` passes locally (includes seo validation)
- [ ] CI `SEO Audit` workflow is green; review `seo-report.json` artifact
- [ ] Lighthouse advisory report shows no perf/seo regression trend
- [ ] Broken-link check passed

## Periodic (quarterly)

- [ ] Review AI crawler policy in `public/robots.txt` against current vendor docs
- [ ] Check Google Search Console: indexing coverage, hreflang errors, sitemap status
- [ ] Check Bing Webmaster Tools
- [ ] Verify `llms.txt` still reflects the actual club facts (phones, addresses, services)
