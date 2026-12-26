import pages from './seo-pages.json';

export const SITE_URL = 'https://altius.md';
export const SITE_NAME = 'Altius Badminton Club';
export const DEFAULT_LANG = 'ro';
export const SUPPORTED_LANGS = ['ro', 'ru', 'en'] as const;
export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

export const LOCALE_MAP: Record<SupportedLang, string> = {
  ro: 'ro_RO',
  ru: 'ru_RU',
  en: 'en_US',
};

export interface SeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImage: string;
  noIndex: boolean;
  language: SupportedLang;
  publishedAt?: string;
  updatedAt?: string;
  author?: string;
  keywords?: string;
  type: 'website' | 'article';
}

export interface SeoInput {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  ogImage?: string;
  noIndex?: boolean;
  language?: string;
  pathname?: string;
  publishedAt?: string;
  updatedAt?: string;
  author?: string;
  keywords?: string;
  type?: 'website' | 'article';
}

export interface HreflangAlternate {
  hreflang: string;
  href: string;
}

const LANG_PREFIX_RE = /^\/(ro|ru|en)(?=\/|$)/;

export function isSupportedLang(value: string | undefined): value is SupportedLang {
  return Boolean(value && (SUPPORTED_LANGS as readonly string[]).includes(value));
}

export function normalizePath(path: string = '/'): string {
  if (!path) return '/';
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  const withoutQuery = withSlash.split(/[?#]/)[0];
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) return withoutQuery.slice(0, -1);
  return withoutQuery || '/';
}

export function stripLangPrefix(pathname: string): string {
  return normalizePath(pathname.replace(LANG_PREFIX_RE, '') || '/');
}

export function langFromPath(pathname: string): SupportedLang | null {
  const match = pathname.match(LANG_PREFIX_RE);
  return match && isSupportedLang(match[1]) ? match[1] : null;
}

export function localizedPath(pathWithoutLang: string, lang: SupportedLang): string {
  const clean = stripLangPrefix(pathWithoutLang);
  return clean === '/' ? `/${lang}` : `/${lang}${clean}`;
}

/** Title/description of a static route in the given language, if it has one. */
export function staticSeo(pathname: string, language: string): { title: string; desc: string } | undefined {
  const path = stripLangPrefix(pathname);
  const lang = isSupportedLang(language) ? language : DEFAULT_LANG;
  return (pages[lang] as Record<string, { title: string; desc: string }>)[path === '/' ? '' : path];
}

export function absoluteUrl(value?: string, fallback = '/og-image.jpg'): string {
  const candidate = value || fallback;
  if (/^https?:\/\//i.test(candidate)) return candidate;
  return `${SITE_URL}${candidate.startsWith('/') ? '' : '/'}${candidate}`;
}

export function canonicalUrl(pathname: string, language?: string): string {
  const pathWithoutLang = stripLangPrefix(pathname);
  const lang = isSupportedLang(language) ? language : langFromPath(pathname) || DEFAULT_LANG;
  return `${SITE_URL}${localizedPath(pathWithoutLang, lang)}`;
}

export function hreflangAlternates(pathname: string): HreflangAlternate[] {
  const pathWithoutLang = stripLangPrefix(pathname);
  const alternates: HreflangAlternate[] = SUPPORTED_LANGS.map((lang) => ({
    hreflang: lang,
    href: `${SITE_URL}${localizedPath(pathWithoutLang, lang)}`,
  }));
  alternates.push({
    hreflang: 'x-default',
    href: `${SITE_URL}${localizedPath(pathWithoutLang, DEFAULT_LANG)}`,
  });
  return alternates;
}

export function normalizeDescription(value: string | undefined, maxLength = 160): string {
  const text = (value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  const sliced = text.slice(0, maxLength - 1);
  return `${sliced.slice(0, Math.max(sliced.lastIndexOf(' '), 0)).trim()}…`;
}

export function buildSeoMetadata(input: SeoInput = {}): SeoMetadata {
  const pathname = input.pathname || '/';
  const language = isSupportedLang(input.language) ? input.language : langFromPath(pathname) || DEFAULT_LANG;
  return {
    title: input.title || 'Altius Badminton Club',
    description: normalizeDescription(input.description || 'Professional badminton club in Chișinău, Moldova.'),
    canonicalUrl: input.canonicalUrl ? absoluteUrl(input.canonicalUrl) : canonicalUrl(pathname, language),
    ogImage: absoluteUrl(input.ogImage),
    noIndex: input.noIndex === true,
    language,
    publishedAt: input.publishedAt,
    updatedAt: input.updatedAt,
    author: input.author || SITE_NAME,
    keywords: input.keywords,
    type: input.type || 'website',
  };
}

type SchemaObject = Record<string, unknown>;

function withoutUndefined(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutUndefined).filter((item) => item !== undefined);
  if (value && typeof value === 'object') {
    const out: SchemaObject = {};
    for (const [key, item] of Object.entries(value as SchemaObject)) {
      const cleaned = withoutUndefined(item);
      if (cleaned !== undefined) out[key] = cleaned;
    }
    return out;
  }
  return value;
}

export function schemaObject<T extends SchemaObject>(value: T): T {
  return withoutUndefined(value) as T;
}

export const organizationIdentity = {
  name: SITE_NAME,
  url: SITE_URL,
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
  sameAs: [
    'https://www.facebook.com/profile.php?id=61562124174747',
    'https://www.instagram.com/altius.badminton/',
    'https://www.youtube.com/@Badminton_4Life',
    'https://www.tiktok.com/@badmintonmoldova',
  ],
};

export function organizationSchema(): SchemaObject {
  return schemaObject({
    '@context': 'https://schema.org',
    '@type': 'SportsOrganization',
    '@id': `${SITE_URL}/#organization`,
    ...organizationIdentity,
    sport: 'Badminton',
    areaServed: 'Chișinău, Moldova',
  });
}

export function webSiteSchema(language: SupportedLang = DEFAULT_LANG): SchemaObject {
  return schemaObject({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: [...SUPPORTED_LANGS],
    publisher: { '@id': `${SITE_URL}/#organization` },
    about: { '@id': `${SITE_URL}/#organization` },
    mainEntityOfPage: canonicalUrl('/', language),
  });
}

export function webPageSchema(input: {
  title: string;
  description: string;
  url: string;
  language?: string;
  type?: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  image?: string;
  publishedAt?: string;
  updatedAt?: string;
}): SchemaObject {
  const lang = isSupportedLang(input.language) ? input.language : DEFAULT_LANG;
  return schemaObject({
    '@context': 'https://schema.org',
    '@type': input.type || 'WebPage',
    name: input.title,
    description: input.description,
    url: input.url,
    inLanguage: lang,
    image: input.image ? absoluteUrl(input.image) : undefined,
    datePublished: input.publishedAt,
    dateModified: input.updatedAt || input.publishedAt,
    isPartOf: { '@id': `${SITE_URL}/#website` },
    publisher: { '@id': `${SITE_URL}/#organization` },
  });
}

export function articleSchema(input: {
  title: string;
  description: string;
  url: string;
  image?: string;
  publishedAt?: string;
  updatedAt?: string;
  author?: string;
  language?: string;
}): SchemaObject {
  const lang = isSupportedLang(input.language) ? input.language : DEFAULT_LANG;
  const published = input.publishedAt;
  return schemaObject({
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: input.title,
    description: normalizeDescription(input.description, 200),
    image: input.image ? [absoluteUrl(input.image)] : undefined,
    datePublished: published,
    dateModified: input.updatedAt || published,
    inLanguage: lang,
    author: {
      '@type': input.author && input.author !== SITE_NAME ? 'Person' : 'Organization',
      name: input.author || SITE_NAME,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: organizationIdentity.logo,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': input.url,
    },
  });
}

export function breadcrumbSchema(items: Array<{ label: string; url?: string }>): SchemaObject {
  return schemaObject({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: item.url ? absoluteUrl(item.url) : undefined,
    })),
  });
}

export function sportsActivityLocationSchema(input: {
  name: string;
  url: string;
  description?: string;
  image?: string;
  address?: string;
  telephone?: string;
  email?: string;
}): SchemaObject {
  return schemaObject({
    '@context': 'https://schema.org',
    '@type': 'SportsActivityLocation',
    name: input.name,
    description: input.description,
    url: input.url,
    telephone: input.telephone,
    email: input.email,
    image: input.image ? [absoluteUrl(input.image)] : undefined,
    address: input.address
      ? {
          '@type': 'PostalAddress',
          streetAddress: input.address,
          addressLocality: 'Chișinău',
          addressCountry: 'MD',
        }
      : undefined,
    sport: 'Badminton',
    parentOrganization: { '@id': `${SITE_URL}/#organization` },
  });
}
