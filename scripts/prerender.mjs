/**
 * Post-build prerender script.
 *
 * Vite builds one SPA index.html. This script writes per-route HTML copies with
 * correct static metadata, canonical/hreflang alternates, JSON-LD and a small
 * crawler-visible content skeleton. React replaces the skeleton on hydration.
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'fs';
import { join } from 'path';
import { slotsFromGym, summarizeSlots } from '../src/lib/schedule.ts';
import { truncate,
  BASE_URL,
  DEFAULT_LANG,
  LANGS,
  LOCALE_TAG,
  absoluteUrl,
  articleSchema,
  blogSchema,
  breadcrumbSchema,
  canonicalUrl,
  escapeHtml,
  fetchSeoContent,
  localizedField,
  localizedPath,
  ogImageForPath,
  organizationSchema,
  schemaScript,
  sportsActivityLocationSchema,
  videoObjectSchema,
  webPageSchema,
  webSiteSchema,
} from './seo-core.mjs';

const DIST = join(process.cwd(), 'dist');
const template = readFileSync(join(DIST, 'index.html'), 'utf-8');
const META = JSON.parse(readFileSync(join(process.cwd(), 'src/lib/seo-pages.json'), 'utf-8'));

import { STATIC_ROUTES } from './seo-routes.mjs';
const CORE_PAGES = STATIC_ROUTES.map(route => route.path);

const NAV_LABELS = {
  ro: { '': 'Acasă', '/about': 'Despre', '/services': 'Servicii', '/gyms': 'Săli', '/schedule': 'Orar', '/gallery': 'Galerie', '/blog': 'Știri', '/contact': 'Contact' },
  ru: { '': 'Главная', '/about': 'О нас', '/services': 'Услуги', '/gyms': 'Залы', '/schedule': 'Расписание', '/gallery': 'Галерея', '/blog': 'Новости', '/contact': 'Контакты' },
  en: { '': 'Home', '/about': 'About', '/services': 'Services', '/gyms': 'Gyms', '/schedule': 'Schedule', '/gallery': 'Gallery', '/blog': 'News', '/contact': 'Contact' },
};

const FOOTER_NAP = 'str. Ion Creangă 1/2, Chișinău, MD-2069 · +373 69 509 892';

function pageMeta(lang, pagePath) {
  return META[lang]?.[pagePath] || META[lang]?.[''] || { title: 'Altius', desc: '', h1: 'Altius', body: '' };
}

function pageTypeFor(path) {
  if (path === '/about') return 'AboutPage';
  if (path === '/contact') return 'ContactPage';
  if (path === '/blog' || path === '/gyms' || path === '/gallery') return 'CollectionPage';
  return 'WebPage';
}

function breadcrumbFor(lang, pagePath, currentLabel) {
  if (!pagePath || pagePath === '/') return null;
  const items = [{ label: NAV_LABELS[lang][''], url: canonicalUrl('', lang) }];
  if (pagePath.startsWith('/gyms/')) {
    items.push({ label: NAV_LABELS[lang]['/gyms'], url: canonicalUrl('/gyms', lang) });
  } else if (pagePath.startsWith('/blog/')) {
    items.push({ label: NAV_LABELS[lang]['/blog'], url: canonicalUrl('/blog', lang) });
  } else {
    const parentPath = `/${pagePath.split('/')[1]}`;
    if (NAV_LABELS[lang][parentPath] && parentPath !== pagePath) {
      items.push({ label: NAV_LABELS[lang][parentPath], url: canonicalUrl(parentPath, lang) });
    }
  }
  items.push({ label: currentLabel, url: canonicalUrl(pagePath, lang) });
  return breadcrumbSchema(items);
}

function schemasFor({ lang, pagePath, canonical, title, desc, image, overrides }) {
  const schemas = [organizationSchema(), webSiteSchema()];

  if (!pagePath || pagePath === '/') {
    schemas.push(videoObjectSchema(lang));
  }

  schemas.push(webPageSchema({
    title,
    description: desc,
    url: canonical,
    lang,
    image,
    type: pageTypeFor(pagePath),
  }));

  if (pagePath === '/blog') {
    schemas.push(blogSchema({ url: canonical, lang }));
  }

  if (pagePath.startsWith('/gyms/')) {
    schemas.push(sportsActivityLocationSchema({
      name: overrides.h1 || title,
      description: overrides.body || desc,
      url: canonical,
      image,
      address: overrides.address,
      telephone: overrides.telephone,
      email: overrides.email,
    }));
  }

  if (pagePath.startsWith('/blog/')) {
    schemas.push(articleSchema({
      title: overrides.schemaTitle || overrides.h1 || title,
      description: overrides.body || desc,
      url: canonical,
      image,
      publishedAt: overrides.publishedAt,
      updatedAt: overrides.updatedAt,
      author: overrides.author,
      lang,
    }));
  }

  if (pagePath === '/services') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: lang,
      mainEntity: faqFor(lang).map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    });
  }

  const breadcrumbs = breadcrumbFor(lang, pagePath, overrides.h1 || title);
  if (breadcrumbs) schemas.push(breadcrumbs);
  return schemas;
}

function replaceMeta(html, pattern, replacement) {
  return html.replace(pattern, replacement);
}

const LOCALES = Object.fromEntries(LANGS.map((lang) => [
  lang,
  JSON.parse(readFileSync(join(process.cwd(), `src/i18n/locales/${lang}.json`), 'utf-8')),
]));

function faqFor(lang) {
  return Object.values(LOCALES[lang].services?.faq?.questions || {}).filter((item) => item.q && item.a);
}

const SECTIONS = JSON.parse(readFileSync(join(process.cwd(), 'src/lib/page-sections.json'), 'utf-8'));
const RELATED = { ru: 'Смотрите также', ro: 'Vezi și', en: 'See also' };
const AUDIENCE_LABEL = {
  children: { ru: 'Дети', ro: 'Copii', en: 'Children' },
  adults: { ru: 'Взрослые', ro: 'Adulți', en: 'Adults' },
};
const BY_ARRANGEMENT = { ru: 'По договорённости', ro: 'La cerere', en: 'By arrangement' };

// Mirrors Program.tsx / Schedule.tsx + PageSections.tsx: same texts, gyms and links.
function richPageContent(lang, pagePath, gyms) {
  const only = { '/badminton-copii': 'children', '/badminton-adulti': 'adults' }[pagePath];
  const audiences = only ? [only] : pagePath === '/schedule' ? ['children', 'adults'] : [];
  const serves = (gym, audience) => (audience === 'children' ? gym.hasChildren : gym.hasAdults) !== false;
  const gymHtml = gyms.filter((gym) => !only || serves(gym, only)).map((gym) => {
    const times = audiences.filter((audience) => serves(gym, audience)).map((audience) => {
      const slots = slotsFromGym(gym).filter((slot) => slot.audience === audience);
      const text = slots.length ? summarizeSlots(slots, lang) : BY_ARRANGEMENT[lang];
      return `        <p>${AUDIENCE_LABEL[audience][lang]}: ${escapeHtml(text)}</p>\n`;
    }).join('');
    return `      <section>
        <h2><a href="${canonicalUrl(`/gyms/${gym.slug}`, lang)}">${escapeHtml(localizedField(gym, 'name', lang))}</a></h2>
        <p>${[gym.address, gym.phone].filter(Boolean).map(escapeHtml).join(' · ')}</p>
${times}      </section>`;
  });
  const texts = SECTIONS[lang][pagePath].map((item) => `      <h2>${escapeHtml(item.h)}</h2>\n      <p>${escapeHtml(item.p)}</p>`);
  const links = Object.keys(SECTIONS[lang]).filter((path) => path !== pagePath)
    .map((path) => `        <li><a href="${canonicalUrl(path, lang)}">${escapeHtml(META[lang][path].h1)}</a></li>`);
  return `\n${[...gymHtml, ...texts].join('\n')}\n      <p>${RELATED[lang]}</p>\n      <ul>\n${links.join('\n')}\n      </ul>`;
}

// Text for crawlers that don't run JavaScript (most AI crawlers).
function extraContent(lang, pagePath, gyms) {
  let html = '';
  if (['', '/gyms', '/contact'].includes(pagePath) && gyms.length) {
    const items = gyms.map((gym) => {
      const description = localizedField(gym, 'description', lang);
      const details = [gym.address, gym.phone].filter(Boolean).map(escapeHtml).join(' · ');
      return `      <section>
        <h2><a href="${canonicalUrl(`/gyms/${gym.slug}`, lang)}">${escapeHtml(localizedField(gym, 'name', lang))}</a></h2>
        <p>${details}</p>
        <p>${escapeHtml(description)}</p>
      </section>`;
    });
    html += `\n${items.join('\n')}`;
  }
  if (SECTIONS[lang][pagePath]) html += richPageContent(lang, pagePath, gyms);
  if (['', '/services'].includes(pagePath)) {
    for(const path of CORE_PAGES.filter(p=>p.includes('-'))) {
      html += '<p><a href="'+canonicalUrl(path,lang)+'">'+escapeHtml(META[lang][path].h1)+'</a></p>';
    }
  }
  if (pagePath === '/services') {
    const faq = faqFor(lang).map((item) => `      <h3>${escapeHtml(item.q)}</h3>\n      <p>${escapeHtml(item.a)}</p>`);
    html += `\n      <h2>${escapeHtml(LOCALES[lang].services.faq.title)}</h2>\n${faq.join('\n')}`;
  }
  return html;
}

const paragraphs = (text) =>
  String(text || '').split(/\n+/).filter(Boolean).map((p) => `\n      <p>${escapeHtml(p)}</p>`).join('');

/** Links to the club's own articles for the static news page. */
const postLinks = (posts, lang) => posts.length
  ? `\n      <ul>\n${posts.map((post) => `        <li><a href="${canonicalUrl(`/blog/${post.slug}`, lang)}">${escapeHtml(localizedField(post, 'title', lang))}</a></li>`).join('\n')}\n      </ul>`
  : '';

/** Winners of a tournament for the static article page. */
const resultsHtml = (post, lang) => {
  if (!post.results?.length) return '';
  const words = LOCALES[lang].news.results;
  const rows = post.results.map(({ category, event, places }) => {
    const names = words[/^U\d/.test(category) ? 'juniors' : 'events'][event] || event;
    const list = (places || []).map((p) => `<li>${escapeHtml(`${p.place}. ${p.names}`)}</li>`).join('');
    return `\n      <h3>${escapeHtml(`${category === 'S' ? words.adults : category}: ${names}`)}</h3>\n      <ul>${list}</ul>`;
  });
  const link = post.resultsUrl ? `\n      <p><a href="${escapeHtml(post.resultsUrl)}">${escapeHtml(words.official)}</a></p>` : '';
  return `\n      <h2>${escapeHtml(words.title)}</h2>${rows.join('')}${link}`;
};

function generate(lang, pagePath, overrides = {}) {
  const meta = pageMeta(lang, pagePath);
  const rawTitle = overrides.title || meta.title;
  const rawDesc = truncate(overrides.desc || meta.desc, 160);
  const rawH1 = overrides.h1 || meta.h1 || meta.title;
  const rawBody = overrides.body || meta.body || meta.desc;
  const title = escapeHtml(rawTitle);
  const desc = escapeHtml(rawDesc);
  const h1 = escapeHtml(rawH1);
  const body = escapeHtml(rawBody);
  const canonical = canonicalUrl(pagePath, lang);
  const image = absoluteUrl(overrides.image || ogImageForPath(pagePath));
  const locale = LOCALE_TAG[lang];
  const type = overrides.type || 'website';

  const pathPart = pagePath || '';
  const hreflangs = LANGS.map((l) =>
    `    <link rel="alternate" hreflang="${l}" href="${canonicalUrl(pathPart, l)}" />`
  ).join('\n');
  const xDefault = `    <link rel="alternate" hreflang="x-default" href="${canonicalUrl(pathPart, DEFAULT_LANG)}" />`;

  const ogAlternates = LANGS
    .filter((l) => l !== lang)
    .map((l) => `    <meta property="og:locale:alternate" content="${LOCALE_TAG[l]}" />`)
    .join('\n');

  let html = template;
  // Strip any previously injected hreflang/canonical alternates so repeated
  // standalone runs stay idempotent (vite build always starts from a clean
  // dist, but this script can also be re-run on an existing one).
  html = html.replace(/\s*<link rel="alternate" hreflang="[^"]*"[^>]*\/?>/g, '');
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
  html = replaceMeta(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = replaceMeta(html, /<meta name="title" content="[^"]*"/, `<meta name="title" content="${title}"`);
  html = replaceMeta(html, /<meta name="description" content="[^"]*"/, `<meta name="description" content="${desc}"`);
  html = html.replace(/\s*<meta name="keywords" content="[^"]*" \/>/g, '');
  html = replaceMeta(html, /<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${canonical}"`);
  html = replaceMeta(html, /<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${title}"`);
  html = replaceMeta(html, /<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${desc}"`);
  html = replaceMeta(html, /<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${escapeHtml(image)}"`);
  html = replaceMeta(html, /<meta property="og:type" content="[^"]*"/, `<meta property="og:type" content="${type}"`);
  html = replaceMeta(html, /<meta property="og:locale" content="[^"]*"/, `<meta property="og:locale" content="${locale}"`);
  html = replaceMeta(html, /<meta name="twitter:url" content="[^"]*"/, `<meta name="twitter:url" content="${canonical}"`);
  html = replaceMeta(html, /<meta name="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${title}"`);
  html = replaceMeta(html, /<meta name="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${desc}"`);
  html = replaceMeta(html, /<meta name="twitter:image" content="[^"]*"/, `<meta name="twitter:image" content="${escapeHtml(image)}"`);

  html = html.replace(/<meta property="og:locale:alternate"[^>]*>\s*/g, '');
  html = html.replace(
    /(<meta property="og:locale" content="[^"]*" \/>)/,
    `$1\n${ogAlternates}`
  );

  html = html.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${canonical}" />\n${hreflangs}\n${xDefault}`
  );

  // The club block in index.html describes the club in Russian; use the page's language.
  html = html.replace(/("@id": "https:\/\/altius\.md\/#club"[\s\S]*?"description": )"[^"]*"/,
    (_, before) => before + JSON.stringify(META[lang][''].desc));

  // Dedupe against JSON-LD already present in the template (index.html ships
  // static Organization/WebSite blocks) — same @type must never appear twice.
  const templateTypes = new Set();
  for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed['@type']) templateTypes.add(parsed['@type']);
    } catch { /* static template blocks are maintained by hand */ }
  }
  const schemaHtml = schemasFor({
    lang,
    pagePath,
    canonical,
    title: rawTitle,
    desc: rawDesc,
    image,
    overrides,
  })
    .filter((schema) => !templateTypes.has(schema['@type']))
    .map((schema) => schemaScript(schema)).join('\n');

  const articleMeta = type === 'article'
    ? [
        overrides.publishedAt ? `    <meta property="article:published_time" content="${escapeHtml(overrides.publishedAt)}" />` : '',
        overrides.updatedAt ? `    <meta property="article:modified_time" content="${escapeHtml(overrides.updatedAt)}" />` : '',
        overrides.author ? `    <meta property="article:author" content="${escapeHtml(overrides.author)}" />` : '',
      ].filter(Boolean).join('\n')
    : '';

  // The home hero video is rendered by React, so its poster (the LCP element)
  // would only be discovered after the JS bundle runs. Preload it on the home page only.
  html = html.replace(/\s*<link rel="preload" href="\/jump-poster\.jpg"[^>]*>/g, '');
  const heroPreload = pathPart === ''
    ? '    <link rel="preload" href="/jump-poster.jpg" as="image" fetchpriority="high" />\n'
    : '';
  html = html.replace(
    '</head>',
    `${heroPreload}${schemaHtml}\n${articleMeta ? `${articleMeta}\n` : ''}  </head>`
  );

  const navLinks = Object.entries(NAV_LABELS[lang])
    .map(([path, label]) => `        <li><a href="${canonicalUrl(path, lang)}">${escapeHtml(label)}</a></li>`)
    .join('\n');

  const langSwitch = LANGS
    .filter((l) => l !== lang)
    .map((l) => `        <li><a href="${canonicalUrl(pathPart, l)}" hreflang="${l}">${l.toUpperCase()}</a></li>`)
    .join('\n');

  const gymLinks = (overrides.gymLinks || [])
    .map((gym) => `        <li><a href="${canonicalUrl(gym.path, lang)}">${escapeHtml(gym.label)}</a></li>`)
    .join('\n');

  const footerLinks = Object.entries(NAV_LABELS[lang])
    .map(([path, label]) => `        <li><a href="${canonicalUrl(path, lang)}">${escapeHtml(label)}</a></li>`)
    .join('\n');

  const publishedHtml = overrides.publishedAt
    ? `      <p>Published: <time datetime="${escapeHtml(overrides.publishedAt)}">${escapeHtml(String(overrides.publishedAt).slice(0, 10))}</time>${overrides.author ? ` by ${escapeHtml(overrides.author)}` : ''}</p>`
    : '';

  const bodyContent = `
    <header>
      <nav aria-label="Main navigation">
        <ul>
${navLinks}
        </ul>
      </nav>
      <nav aria-label="Language">
        <ul>
${langSwitch}
        </ul>
      </nav>
    </header>
    <main>
      <h1>${h1}</h1>
${SECTIONS[lang][pagePath] ? `      <p>${escapeHtml(rawDesc)}</p>\n` : ''}      <p>${body}</p>
${publishedHtml}${paragraphs(overrides.text)}${extraContent(lang, pagePath, overrides.gyms || [])}${overrides.extraHtml || ''}
    </main>
    <footer>
      <ul>
${footerLinks}
${gymLinks}
      </ul>
      <address>${FOOTER_NAP}</address>
    </footer>`;

  html = html.replace(
    /<div id="root"><\/div>/,
    `<div id="root" data-prerendered="true">${bodyContent}</div>`
  );

  return html;
}

function writeRoute(lang, pagePath, html) {
  const dir = join(DIST, lang, pagePath);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

function gymOverrides(gym, lang, fallbackPath) {
  const fallback = pageMeta(lang, '/gyms');
  const name = localizedField(gym, 'name', lang) || fallback.h1;
  const description = localizedField(gym, 'description', lang) || fallback.body;
  return {
    title: gym.seo?.metaTitle || `${name} | Altius Badminton`,
    desc: gym.seo?.metaDescription || description || fallback.desc,
    h1: name,
    body: description || fallback.body,
    image: gym.heroImage || ogImageForPath(fallbackPath),
    address: gym.address,
    telephone: gym.phone,
    email: gym.email,
  };
}

async function main() {
  const { posts, gyms, cmsEnabled } = await fetchSeoContent();
  // Fail the deploy instead of publishing a site without gym pages.
  if ((process.env.VERCEL || process.env.GITHUB_ACTIONS) && !gyms.length) {
    throw new Error('No gyms from Sanity: check VITE_SANITY_PROJECT_ID / VITE_SANITY_DATASET');
  }
  let count = 0;

  const gymLinksByLang = Object.fromEntries(LANGS.map((lang) => [
    lang,
    gyms.filter((gym) => gym.slug).map((gym) => ({
      path: `/gyms/${gym.slug}`,
      label: localizedField(gym, 'name', lang) || gym.slug,
    })),
  ]));

  for (const lang of LANGS) {
    for (const pagePath of CORE_PAGES) {
      writeRoute(lang, pagePath, generate(lang, pagePath, {
        gymLinks: gymLinksByLang[lang],
        gyms,
        extraHtml: ['', '/blog'].includes(pagePath) ? postLinks(posts.filter((post) => post.slug).slice(0, pagePath ? undefined : 8), lang) : '',
      }));
      count++;
    }
  }

  const gymRoutes = gyms.filter((gym) => gym.slug).map((gym) => ({ slug: gym.slug, gym }));

  for (const { slug, gym } of gymRoutes) {
    for (const lang of LANGS) {
      const pagePath = `/gyms/${slug}`;
      writeRoute(lang, pagePath, generate(lang, pagePath, {
        ...gymOverrides(gym, lang, pagePath),
        gymLinks: gymLinksByLang[lang],
      }));
      count++;
    }
  }

  for (const post of posts.filter((item) => item.slug)) {
    for (const lang of LANGS) {
      const pagePath = `/blog/${post.slug}`;
      const title = localizedField(post, 'title', lang);
      const seoTitle = lang === 'ru' ? post.seoTitle : '';
      // People search for the winners, so pages that list them say so in the title.
      const headTitle = post.results?.length ? LOCALES[lang].news.results.seoTitle.replace('{{name}}', title.split(':')[0]) : title;
      const excerpt = (lang === 'ru' && post.seoDescription) || localizedField(post, 'excerpt', lang);
      const postTitle = seoTitle || `${headTitle} | Altius`;
      const postDescription = excerpt || pageMeta(lang, '/blog').desc;
      writeRoute(lang, pagePath, generate(lang, pagePath, {
        title: postTitle,
        schemaTitle: seoTitle || title,
        desc: postDescription,
        h1: title,
        body: excerpt || pageMeta(lang, '/blog').body,
        text: localizedField(post, 'text', lang),
        extraHtml: resultsHtml(post, lang),
        image: post.image || ogImageForPath(pagePath),
        type: 'article',
        publishedAt: post.date,
        updatedAt: post._updatedAt || post.date,
        author: post.author || 'Altius Badminton Club',
        gymLinks: gymLinksByLang[lang],
      }));
      count++;
    }
  }

  // The bare dist/index.html is the SPA fallback served for unmatched routes.
  // Give it the fully-rendered Romanian homepage shell (canonical still points
  // to /ro, and / redirects there anyway) so even the fallback carries correct
  // metadata, hreflang alternates, structured data and semantic content.
  copyFileSync(join(DIST, 'ro', 'index.html'), join(DIST, 'index.html'));

  const notFound = template
    .replace(/<meta name="robots" content="[^"]*"/, '<meta name="robots" content="noindex, nofollow"')
    .replace(/\s*<link rel="canonical"[^>]*>/, '')
    .replace(/\s*<meta (?:property="og:url"|name="twitter:url")[^>]*>/g, '')
    .replace(/<title>[^<]*<\/title>/, '<title>404 | Altius Badminton Club</title>');
  writeFileSync(join(DIST, '404.html'), notFound);

  console.log(`[prerender] Generated ${count} prerendered HTML files in dist/ (${posts.length} posts, ${gymRoutes.length} gyms, cms=${cmsEnabled})`);
}

main().catch((error) => {
  console.error('[prerender] Error:', error);
  process.exit(1);
});
