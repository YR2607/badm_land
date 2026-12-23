// SEO/GEO validation of the production build output in dist/.
// Classifies findings as CRITICAL / HIGH / MEDIUM / LOW and exits non-zero
// only when CRITICAL issues are present.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'fs';
import { join, relative } from 'path';
import { load as loadHtml } from 'cheerio';

const DIST = join(process.cwd(), 'dist');
const BASE_URL = 'https://altius.md';
const LANGS = ['ro', 'ru', 'en'];

const findings = [];
const RICH_PAGES = /(schedule|badminton-copii|badminton-adulti|antrenamente-individuale|inchiriere-teren)\/index\.html$/;

function report(severity, message, file) {
  findings.push({ severity, message, file: file ? relative(DIST, file) : undefined });
}
const critical = (m, f) => report('CRITICAL', m, f);
const high = (m, f) => report('HIGH', m, f);
const medium = (m, f) => report('MEDIUM', m, f);

function collectHtml(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'admin' || entry === 'static' || entry === 'vendor') continue;
      collectHtml(full, out);
    } else if (entry.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

function validateHtmlFile(file) {
  const html = readFileSync(file, 'utf-8');
  const $ = loadHtml(html);
  const rel = relative(DIST, file);

  const title = $('head title').first().text().trim();
  if (!title) critical('missing <title>', file);
  else if (title.length < 20) medium(`title very short (${title.length} chars): "${title}"`, file);
  else if (title.length > 65) medium(`title long (${title.length} chars)`, file);

  const desc = $('meta[name="description"]').attr('content') || '';
  if (!desc) critical('missing meta description', file);
  else if (desc.length < 50) medium(`meta description short (${desc.length} chars)`, file);
  else if (desc.length > 170) medium(`meta description long (${desc.length} chars)`, file);

  const canonical = $('link[rel="canonical"]').attr('href') || '';
  if (!canonical) critical('missing canonical link', file);
  else {
    if (!canonical.startsWith(BASE_URL)) high(`canonical not on ${BASE_URL}: ${canonical}`, file);
    const m = canonical.replace(BASE_URL, '').match(/^\/(ro|ru|en)(\/|$)/);
    if (!m) high(`canonical missing language prefix: ${canonical}`, file);
  }

  const robots = $('meta[name="robots"]').attr('content') || '';
  if (/noindex/i.test(robots)) high(`unexpected noindex directive on public page`, file);

  const hreflangs = $('link[rel="alternate"][hreflang]');
  const hreflangValues = hreflangs.map((_, el) => $(el).attr('hreflang')).get();
  for (const lang of LANGS) {
    if (!hreflangValues.includes(lang)) high(`missing hreflang for "${lang}"`, file);
  }
  if (!hreflangValues.includes('x-default')) medium('missing x-default hreflang', file);

  if (!$('meta[property="og:title"]').attr('content')) high('missing og:title', file);
  if (!$('meta[property="og:description"]').attr('content')) medium('missing og:description', file);
  if (!$('meta[property="og:image"]').attr('content')) medium('missing og:image', file);
  if (!$('meta[name="twitter:card"]').attr('content')) medium('missing twitter:card', file);

  let jsonLdCount = 0;
  $('script[type="application/ld+json"]').each((_, el) => {
    jsonLdCount += 1;
    const raw = $(el).html() || '';
    try {
      const parsed = JSON.parse(raw);
      if (!parsed['@context'] || !parsed['@type']) {
        high('JSON-LD block missing @context or @type', file);
      }
    } catch (error) {
      critical(`invalid JSON-LD: ${error.message}`, file);
    }
  });
  if (jsonLdCount === 0) medium('no JSON-LD structured data', file);

  // Thin pages get "Crawled - currently not indexed" in Search Console.
  const mainWords = $('main').text().trim().split(/\s+/).filter(Boolean).length;
  if (RICH_PAGES.test(relative(DIST, file)) && mainWords < 150) high(`thin static content (${mainWords} words in <main>)`, file);

  const h1s = $('h1');
  if (h1s.length === 0) high('missing <h1>', file);
  else if (h1s.length > 1) medium(`multiple <h1> elements (${h1s.length})`, file);

  const htmlLang = $('html').attr('lang') || '';
  if (!LANGS.includes(htmlLang)) medium(`unexpected <html lang>: "${htmlLang}"`, file);

  return { rel, title, desc, canonical };
}

function validateSitemap() {
  const path = join(DIST, 'sitemap.xml');
  if (!existsSync(path)) {
    critical('dist/sitemap.xml not found');
    return [];
  }
  const xml = readFileSync(path, 'utf-8');
  if (!xml.includes('<urlset')) critical('sitemap.xml missing <urlset>');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urls.length === 0) critical('sitemap.xml contains no <loc> entries');

  const pageUrls = urls.filter((u) => !u.match(/\.(jpg|jpeg|png|webp|mp4|webm)(\?|$)/i));
  for (const url of pageUrls) {
    if (!url.startsWith(BASE_URL)) high(`sitemap URL not on canonical host: ${url}`);
    if (!url.replace(BASE_URL, '').match(/^\/(ro|ru|en)(\/|$)/)) {
      high(`sitemap URL missing language prefix: ${url}`);
    }
    if (url.includes('/admin')) critical(`private route in sitemap: ${url}`);
  }
  const dupes = pageUrls.filter((u, i) => pageUrls.indexOf(u) !== i);
  if (dupes.length) high(`duplicate sitemap URLs: ${[...new Set(dupes)].slice(0, 5).join(', ')}`);

  for (const url of pageUrls) {
    const rel = url.replace(BASE_URL, '');
    const file = join(DIST, rel, 'index.html');
    if (!existsSync(file)) high(`sitemap URL has no prerendered file: ${rel}`);
  }
  return pageUrls;
}

function validateRobots() {
  const path = join(DIST, 'robots.txt');
  if (!existsSync(path)) {
    critical('dist/robots.txt not found');
    return;
  }
  const text = readFileSync(path, 'utf-8');
  if (!/^Sitemap:\s*https:\/\/altius\.md\/sitemap\.xml/m.test(text)) {
    high('robots.txt missing canonical Sitemap reference');
  }
  if (/^Disallow:\s*\/\s*$/m.test(text.replace(/User-agent:\s*(GPTBot|ClaudeBot|CCBot|Bytespider|Google-Extended|GrokBot)[\s\S]*?(?=User-agent:|$)/g, ''))) {
    critical('robots.txt appears to block all crawling (Disallow: / outside training-bot groups)');
  }
  if (!/Disallow:\s*\/admin/.test(text)) medium('robots.txt does not disallow /admin');
  if (/Disallow:\s*\/assets/.test(text)) high('robots.txt blocks /assets (JS/CSS must stay crawlable)');
}

function validateLlms() {
  const path = join(DIST, 'llms.txt');
  if (!existsSync(path)) {
    high('dist/llms.txt not found');
    return;
  }
  const text = readFileSync(path, 'utf-8');
  if (text.length < 500) medium('llms.txt suspiciously short');
  if (!text.includes('altius.md')) medium('llms.txt missing site URLs');
}

function main() {
  if (!existsSync(DIST)) {
    console.error('[seo-validate] dist/ not found — run npm run build first');
    process.exit(1);
  }

  const htmlFiles = collectHtml(DIST).filter(
    (f) => !f.endsWith(join('admin', 'index.html')) && f !== join(DIST, '404.html'),
  );
  const notFoundFile = join(DIST, '404.html');
  if (!existsSync(notFoundFile)) critical('dist/404.html not found');
  else if (!/name="robots" content="noindex/.test(readFileSync(notFoundFile, 'utf-8'))) high('404.html is indexable');
  console.log(`[seo-validate] checking ${htmlFiles.length} prerendered HTML files`);

  const meta = htmlFiles.map(validateHtmlFile);

  // Duplicates only matter within the same language: cross-language alternates
  // are expected to share proper nouns and are disambiguated by hreflang.
  const titleGroups = new Map();
  const descGroups = new Map();
  const langOf = (rel) => rel.split(/[\\/]/)[0];
  for (const m of meta) {
    if (m.title) {
      const key = `${langOf(m.rel)}|${m.title}`;
      if (!titleGroups.has(key)) titleGroups.set(key, []);
      titleGroups.get(key).push(m.rel);
    }
    if (m.desc) {
      const key = `${langOf(m.rel)}|${m.desc}`;
      if (!descGroups.has(key)) descGroups.set(key, []);
      descGroups.get(key).push(m.rel);
    }
  }
  for (const [key, files] of titleGroups) {
    if (files.length > 1) high(`duplicate title "${key.split('|')[1]}" within language on: ${files.join(', ')}`);
  }
  for (const [key, files] of descGroups) {
    if (files.length > 1) high(`duplicate meta description within language on: ${files.join(', ')}`);
  }

  const sitemapUrls = validateSitemap();
  validateRobots();
  validateLlms();

  // Every prerendered localized page should appear in the sitemap.
  for (const m of meta) {
    const urlPath = '/' + m.rel.replace(/\/index\.html$/, '').replace(/\\/g, '/');
    const abs = `${BASE_URL}${urlPath}`;
    if (m.rel === 'index.html') continue;
    if (!sitemapUrls.includes(abs)) medium(`prerendered page missing from sitemap: ${urlPath}`);
  }

  const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);
  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const f of findings) counts[f.severity] += 1;

  console.log('\n===== SEO VALIDATION REPORT =====');
  for (const f of findings) {
    console.log(`[${f.severity}] ${f.message}${f.file ? ` (${f.file})` : ''}`);
  }
  console.log(`\npages: ${meta.length} | sitemap URLs: ${sitemapUrls.length}`);
  console.log(`CRITICAL: ${counts.CRITICAL} | HIGH: ${counts.HIGH} | MEDIUM: ${counts.MEDIUM}`);

  const summary = {
    generatedAt: new Date().toISOString(),
    pages: meta.length,
    sitemapUrls: sitemapUrls.length,
    counts,
    findings,
  };
  writeFileSync(join(DIST, 'seo-report.json'), JSON.stringify(summary, null, 2));
  console.log('report written to dist/seo-report.json');

  if (counts.CRITICAL > 0) {
    console.error(`\n[seo-validate] FAILED: ${counts.CRITICAL} critical issue(s)`);
    process.exit(1);
  }
  console.log('\n[seo-validate] PASSED (no critical issues)');
}

main();
