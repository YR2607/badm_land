import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LOCALE_MAP,
  SITE_NAME,
  SUPPORTED_LANGS,
  buildSeoMetadata,
  hreflangAlternates,
  isSupportedLang,
  staticSeo,
  type SupportedLang,
} from '../lib/seo';

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article';
  keywords?: string;
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  noIndex?: boolean;
}

const SEO = ({
  title = 'Altius - Бадминтонный клуб в Кишиневе',
  description = 'Профессиональный бадминтонный клуб Altius в Кишиневе. Тренировки для детей и взрослых, индивидуальные и групповые занятия, участие в турнирах.',
  image = 'https://altius.md/og-image.jpg',
  url,
  type = 'website',
  keywords,
  author = SITE_NAME,
  publishedTime,
  modifiedTime,
  noIndex = false,
}: SEOProps) => {
  const location = useLocation();
  const { i18n } = useTranslation();
  const language: SupportedLang = isSupportedLang(i18n.language) ? i18n.language : 'ro';
  const page = staticSeo(location.pathname, language);
  const metadata = buildSeoMetadata({
    title: page?.title ?? title,
    description: page?.desc ?? description,
    ogImage: image,
    canonicalUrl: url,
    type,
    keywords,
    author,
    publishedAt: publishedTime,
    updatedAt: modifiedTime,
    noIndex,
    language,
    pathname: location.pathname,
  });
  const currentLocale = LOCALE_MAP[language];

  useEffect(() => {
    document.title = metadata.title;
    document.documentElement.lang = language;

    const updateMetaTag = (name: string, content: string, isProperty = false) => {
      const attribute = isProperty ? 'property' : 'name';
      let element = document.querySelector(`meta[${attribute}="${name}"]`);

      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }

      element.setAttribute('content', content);
    };

    const removeMetaTags = (selector: string) => {
      document.querySelectorAll(selector).forEach((element) => element.remove());
    };

    updateMetaTag('description', metadata.description);
    updateMetaTag('author', metadata.author || SITE_NAME);
    updateMetaTag('robots', metadata.noIndex ? 'noindex, nofollow' : 'index, follow');

    if (metadata.keywords) updateMetaTag('keywords', metadata.keywords);
    else removeMetaTags('meta[name="keywords"]');

    updateMetaTag('og:title', metadata.title, true);
    updateMetaTag('og:description', metadata.description, true);
    updateMetaTag('og:image', metadata.ogImage, true);
    updateMetaTag('og:image:width', '1200', true);
    updateMetaTag('og:image:height', '630', true);
    updateMetaTag('og:url', metadata.canonicalUrl, true);
    updateMetaTag('og:type', metadata.type, true);
    updateMetaTag('og:site_name', SITE_NAME, true);
    updateMetaTag('og:locale', currentLocale, true);

    removeMetaTags('meta[property="og:locale:alternate"]');
    SUPPORTED_LANGS.filter((lang) => lang !== language).forEach((lang) => {
      const element = document.createElement('meta');
      element.setAttribute('property', 'og:locale:alternate');
      element.setAttribute('content', LOCALE_MAP[lang]);
      document.head.appendChild(element);
    });

    removeMetaTags('meta[property^="twitter:"]');
    updateMetaTag('twitter:card', 'summary_large_image');
    updateMetaTag('twitter:title', metadata.title);
    updateMetaTag('twitter:description', metadata.description);
    updateMetaTag('twitter:image', metadata.ogImage);
    updateMetaTag('twitter:url', metadata.canonicalUrl);

    removeMetaTags('meta[property^="article:"]');
    if (metadata.type === 'article') {
      if (metadata.publishedAt) updateMetaTag('article:published_time', metadata.publishedAt, true);
      if (metadata.updatedAt) updateMetaTag('article:modified_time', metadata.updatedAt, true);
      updateMetaTag('article:author', metadata.author || SITE_NAME, true);
    }

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', metadata.canonicalUrl);

    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((element) => element.remove());
    hreflangAlternates(location.pathname).forEach(({ hreflang, href }) => {
      const link = document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('hreflang', hreflang);
      link.setAttribute('href', href);
      document.head.appendChild(link);
    });
  }, [
    metadata.title,
    metadata.description,
    metadata.author,
    metadata.noIndex,
    metadata.keywords,
    metadata.ogImage,
    metadata.canonicalUrl,
    metadata.type,
    metadata.publishedAt,
    metadata.updatedAt,
    currentLocale,
    language,
    location.pathname,
  ]);

  return null;
};

export default SEO;
