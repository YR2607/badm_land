import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { createClient } from '@sanity/client';

export const BASE_URL = 'https://altius.md';
export const SITE_NAME = 'Altius Badminton Club';
export const LANGS = ['ro', 'ru', 'en'];
export const DEFAULT_LANG = 'ro';
export const LOCALE_TAG = { ro: 'ro_RO', ru: 'ru_RU', en: 'en_US' };

export function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizePath(path = '/') {
  if (!path) return '/';
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  const clean = withSlash.split(/[?#]/)[0];
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean || '/';
}

export function localizedPath(pathWithoutLang, lang) {
  const clean = normalizePath(pathWithoutLang);
  return clean === '/' ? `/${lang}` : `/${lang}${clean}`;
}

export function canonicalUrl(pathWithoutLang, lang) {
  return `${BASE_URL}${localizedPath(pathWithoutLang, lang)}`;
}

export function absoluteUrl(value, fallback = '/og-image.jpg') {
  const candidate = value || fallback;
  if (/^https?:\/\//i.test(candidate)) return candidate;
  return `${BASE_URL}${candidate.startsWith('/') ? '' : '/'}${candidate}`;
}

export function truncate(text, maxLength = 160) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[.,;:—\-–]+$/, '')}…`;
}

export function isoDate(value) {
  if (!value) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString().split('T')[0];
}

export function loadEnvFiles() {
  // Build scripts run outside Vite, so load the non-secret production env file too.
  // Values already present in process.env always win.
  for (const name of ['.env', '.env.production']) {
    const path = join(process.cwd(), name);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, 'utf-8').split('\n')) {
      const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match || process.env[match[1]]) continue;
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

export function getSanityClient() {
  loadEnvFiles();
  const projectId = process.env.VITE_SANITY_PROJECT_ID || process.env.SANITY_PROJECT_ID;
  const dataset = process.env.VITE_SANITY_DATASET || process.env.SANITY_DATASET || 'production';
  const apiVersion = process.env.VITE_SANITY_API_VERSION || process.env.SANITY_API_VERSION || '2024-01-01';
  return projectId ? createClient({ projectId, dataset, apiVersion, useCdn: true }) : null;
}

export async function fetchSeoContent() {
  const client = getSanityClient();
  if (!client) return { posts: [], gyms: [], cmsEnabled: false };

  const [postsResult, gymsResult] = await Promise.allSettled([
    client.fetch(`
      *[_type == "post" && !(_id in path("drafts.**")) && defined(slug.current)]
        | order(coalesce(date, _createdAt) desc) {
        _id,
        _updatedAt,
        title,
        title_ro,
        title_en,
        seoTitle,
        seoDescription,
        excerpt,
        excerpt_ro,
        excerpt_en,
        "text": pt::text(content),
        "text_ro": pt::text(content_ro),
        "text_en": pt::text(content_en),
        "results": results[]{ category, event, "places": places[]{ place, names } },
        resultsUrl,
        "slug": slug.current,
        "date": coalesce(date, _createdAt),
        "image": image.asset->url,
        "author": author->name
      }
    `),
    client.fetch(`
      *[_type == "gym" && defined(slug.current)] | order(_createdAt asc) {
        _id,
        _updatedAt,
        name,
        name_en,
        name_ro,
        description,
        description_en,
        description_ro,
        seo,
        "slug": slug.current,
        address,
        phone,
        email,
        hasChildren,
        hasAdults,
        slots,
        schedule,
        "heroImage": heroImage.asset->url
      }
    `),
  ]);

  // A silently empty result would drop every gym page from the build.
  if (gymsResult.status === 'rejected') throw gymsResult.reason;

  return {
    posts: postsResult.status === 'fulfilled' && Array.isArray(postsResult.value) ? postsResult.value : [],
    gyms: gymsResult.status === 'fulfilled' && Array.isArray(gymsResult.value) ? gymsResult.value : [],
    cmsEnabled: true,
  };
}

export function localizedField(item, field, lang) {
  if (!item) return '';
  if (lang === 'en') return item[`${field}_en`] || item[field] || '';
  if (lang === 'ro') return item[`${field}_ro`] || item[field] || '';
  return item[field] || '';
}

const VIDEO_META = {
  ro: {
    title: 'Antrenament de badminton — clubul Altius',
    desc: 'Video: antrenament de badminton în sala clubului Altius din Chișinău.',
  },
  ru: {
    title: 'Тренировка по бадминтону — клуб Altius',
    desc: 'Видео: тренировка по бадминтону в зале клуба Altius в Кишиневе.',
  },
  en: {
    title: 'Badminton training at Altius club',
    desc: 'Video: badminton training session at the Altius club gym in Chisinau.',
  },
};

export function videoObjectSchema(lang) {
  const video = VIDEO_META[lang] || VIDEO_META.en;
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.desc,
    thumbnailUrl: absoluteUrl('/jump-poster.jpg'),
    uploadDate: '2026-09-04',
    duration: 'PT2S',
    contentUrl: absoluteUrl('/jump.MP4'),
  };
}

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SportsOrganization',
    '@id': `${BASE_URL}/#organization`,
    name: SITE_NAME,
    url: BASE_URL,
    logo: absoluteUrl('/altLGOO.jpg'),
    image: absoluteUrl('/og-image.jpg'),
    telephone: '+37369509892',
    email: 'info@altius.md',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'str. Ion Creangă 1/2',
      addressLocality: 'Chișinău',
      postalCode: 'MD-2069',
      addressCountry: 'MD',
    },
    sport: 'Badminton',
    areaServed: 'Chișinău, Moldova',
    sameAs: [
      'https://www.facebook.com/profile.php?id=61562124174747',
      'https://www.instagram.com/altius.badminton/',
      'https://www.youtube.com/@Badminton_4Life',
      'https://www.tiktok.com/@badmintonmoldova',
    ],
  };
}

export function webSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${BASE_URL}/#website`,
    name: SITE_NAME,
    url: BASE_URL,
    inLanguage: LANGS,
    publisher: { '@id': `${BASE_URL}/#organization` },
  };
}

export function webPageSchema({ title, description, url, lang, image, type = 'WebPage' }) {
  return compactSchema({
    '@context': 'https://schema.org',
    '@type': type,
    name: title,
    description,
    url,
    inLanguage: lang,
    image: image ? absoluteUrl(image) : undefined,
    isPartOf: { '@id': `${BASE_URL}/#website` },
    publisher: { '@id': `${BASE_URL}/#organization` },
  });
}

export function blogSchema({ url, lang }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Altius News',
    url,
    inLanguage: lang,
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: absoluteUrl('/altLGOO.jpg'),
    },
  };
}

export function articleSchema({ title, description, url, image, publishedAt, updatedAt, author, lang }) {
  return compactSchema({
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: title,
    description,
    image: image ? [absoluteUrl(image)] : undefined,
    datePublished: publishedAt,
    dateModified: updatedAt || publishedAt,
    inLanguage: lang,
    author: {
      '@type': author && author !== SITE_NAME ? 'Person' : 'Organization',
      name: author || SITE_NAME,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/altLGOO.jpg'),
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
  });
}

export function sportsActivityLocationSchema({ name, description, url, image, address, telephone, email }) {
  return compactSchema({
    '@context': 'https://schema.org',
    '@type': 'SportsActivityLocation',
    name,
    description,
    url,
    telephone,
    email,
    image: image ? [absoluteUrl(image)] : undefined,
    address: address
      ? {
          '@type': 'PostalAddress',
          streetAddress: address,
          addressLocality: 'Chișinău',
          addressCountry: 'MD',
        }
      : undefined,
    sport: 'Badminton',
    parentOrganization: { '@id': `${BASE_URL}/#organization` },
  });
}

export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => compactSchema({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: item.url,
    })),
  };
}

export function compactSchema(value) {
  if (Array.isArray(value)) return value.map(compactSchema).filter((item) => item !== undefined);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      const cleaned = compactSchema(item);
      if (cleaned !== undefined) out[key] = cleaned;
    }
    return out;
  }
  return value;
}

export function schemaKey(data) {
  const type = data && typeof data === 'object' ? data['@type'] : 'schema';
  return String(Array.isArray(type) ? type.join('-') : type || 'schema')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
}

export function schemaScript(data, key = schemaKey(data)) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `    <script type="application/ld+json" data-schema-key="${escapeHtml(key)}">${json}</script>`;
}

function videoSitemapEntry(lang) {
  const video = VIDEO_META[lang] || VIDEO_META.en;
  return `    <video:video>
      <video:thumbnail_loc>${escapeXml(absoluteUrl('/jump-poster.jpg'))}</video:thumbnail_loc>
      <video:title>${escapeXml(video.title)}</video:title>
      <video:description>${escapeXml(video.desc)}</video:description>
      <video:content_loc>${escapeXml(absoluteUrl('/jump.MP4'))}</video:content_loc>
      <video:duration>2</video:duration>
      <video:publication_date>2026-09-04</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>`;
}

export function buildSitemapXml(routes) {
  const unique = new Map();
  for (const route of routes) {
    const path = normalizePath(route.path === '/' ? '' : route.path);
    if (!unique.has(path)) unique.set(path, route);
  }

  const entries = [...unique.entries()].map(([path, route]) => LANGS.map((lang) => {
    const loc = canonicalUrl(path, lang);
    const alternates = LANGS.map((alternateLang) =>
      `      <xhtml:link rel="alternate" hreflang="${alternateLang}" href="${escapeXml(canonicalUrl(path, alternateLang))}" />`
    ).join('\n');
    const xDefault = `      <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(canonicalUrl(path, DEFAULT_LANG))}" />`;
    const lastmod = isoDate(route.lastmod);
    return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>${escapeXml(route.changefreq || 'weekly')}</changefreq>
    <priority>${escapeXml(route.priority || '0.7')}</priority>${route.video ? `\n${videoSitemapEntry(lang)}` : ''}
${alternates}
${xDefault}
  </url>`;
  }).join('\n')).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${entries}
</urlset>`;
}

export function ogImageForPath(path) {
  if (!path || path === '/') return '/og-home.jpg';
  if (path.startsWith('/blog/')) return '/og-post.jpg';
  if (path.startsWith('/gyms/')) return '/og-gym.jpg';
  const known = {
    '/about': '/og-about.jpg',
    '/services': '/og-services.jpg',
    '/gyms': '/og-gyms.jpg',
    '/schedule': '/og-gyms.jpg',
    '/gallery': '/og-gallery.jpg',
    '/blog': '/og-blog.jpg',
    '/contact': '/og-contact.jpg',
  };
  return known[path] || '/og-image.jpg';
}
