import { FC, useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Pin, Trophy, Search, Filter, Newspaper, BookOpen, CalendarDays } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { fetchClubEmbeds, fetchPosts, sized, type ClubPost } from '../lib/cms';
import LocalizedLink from '../components/LocalizedLink';
import { proxied } from '../utils/blockFacebookImages';
import { useTranslation } from 'react-i18next';
import SEO from '../components/SEO';
import InnerHero from '../components/InnerHero';
import JsonLd from '../components/JsonLd';
import { canonicalUrl } from '../lib/seo';
import { NewsCardSkeleton } from '../components/Skeletons';

type BwfItem = { title: string; href: string; img?: string; preview?: string; date?: string };

// We rely only on automated feeds on this page

const LOCALE_MAP: Record<string, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  ro: 'ro-RO',
};

const Blog: FC = () => {
  const { t, i18n } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(18);
  const listTopRef = useRef<HTMLDivElement | null>(null)
  const filtersRef = useRef<HTMLElement | null>(null)
  const [loading, setLoading] = useState<boolean>(true);
  const [bwf, setBwf] = useState<BwfItem[] | null>(null);
  const [embeds, setEmbeds] = useState<any[]>([]);
  const [posts, setPosts] = useState<ClubPost[]>([]);
  // FB feeds disabled for clean slate

  // We now include manual embeds from CMS

  useEffect(() => {
    // Switch category by URL hash (e.g., /blog#world-news)
    const hash = (location.hash || '').replace('#', '');
    const map: Record<string, string> = {
      'world-news': 'world',
      'club-news': 'news',
      'articles': 'article',
      'results': 'results',
      'event-news': 'event',
      'all-news': 'all',
    };
    if (map[hash]) {
      setSelectedCategory(map[hash]);
      // slight delay to allow layout before scroll into view
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }
  }, [location.hash]);

  // Loading indicator controlled by BWF and CMS loaders

  // FB feeds removed for now

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [r1, cmsList, postList] = await Promise.all([
          fetch('/data/bwf_news.json?t=' + Date.now(), { cache: 'no-store' }),
          fetchClubEmbeds().catch(() => [] as any[]),
          fetchPosts(i18n.language).catch(() => [] as ClubPost[]),
        ]);
        if (r1.ok) {
          const j = await r1.json();
          const items: BwfItem[] = (j?.items || []) as BwfItem[];
          if (alive) setBwf(items);
        } else {
          if (alive) setBwf([]);
        }
        if (alive) setEmbeds(Array.isArray(cmsList) ? cmsList : []);
        if (alive) setPosts(postList);
      } catch {
        if (alive) {
          setBwf([]);
          setEmbeds([]);
        }
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();

    // Add interval for periodic CMS data updates
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        load();
      }
    }, 120000); // Update every 2 minutes

    const onVisibility = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      alive = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [i18n.language]);

  // No manual embeds: we rely only on automated FB/BWF feeds

  const categories = [
    { value: 'all', label: t('news.categories.all'), icon: <Filter className="w-4 h-4" /> },
    { value: 'news', label: t('news.categories.club'), icon: <Newspaper className="w-4 h-4" /> },
    { value: 'article', label: t('news.categories.article'), icon: <BookOpen className="w-4 h-4" /> },
    { value: 'results', label: t('news.results.filter'), icon: <Trophy className="w-4 h-4" /> },
    { value: 'event', label: t('news.categories.events'), icon: <CalendarDays className="w-4 h-4" /> },
    { value: 'world', label: t('news.categories.world'), icon: <Globe className="w-4 h-4" /> },
  ];

  const merged = useMemo(() => {
    const world = (bwf || []).map((it, idx) => ({
      id: `bwf-${idx}`,
      title: it.title,
      excerpt: '',
      image: it.img,
      date: it.date || new Date().toISOString(),
      category: 'world' as const,
      author: undefined,
      featured: false,
      _external: true as const,
      _href: it.href,
    }))
    const fromCms = (embeds || []).map((i: any, idx: number) => {
      const raw = (i?.url || '').trim()
      const isIframe = /<\s*iframe[\s\S]*?>/i.test(raw)
      // Extract external URL from iframe src href param if present
      let external = undefined as string | undefined
      if (isIframe) {
        try {
          const m = raw.match(/<iframe[^>]*\s+src=["']([^"']+)["'][^>]*>/i)
          const src = m?.[1]
          if (src) {
            const u = new URL(src, window.location.origin)
            const hrefParam = u.searchParams.get('href')
            external = hrefParam ? decodeURIComponent(hrefParam) : src
          }
        } catch { /* noop */ }
      }
      return {
        id: `cms-${idx}-${i?.publishedAt || ''}`,
        title: i?.title || '',
        excerpt: i?.description || '',
        image: proxied(i?.cover || i?.coverUrl),
        date: i?.publishedAt || new Date().toISOString(),
        category: (i?.kind === 'event' ? 'event' : 'news') as 'news' | 'event',
        author: undefined,
        featured: false,
        _external: true,
        _href: isIframe ? external : raw,
      }
    })
    const own = posts.map((p) => ({
      id: `post-${p.slug}`,
      title: p.title,
      excerpt: p.excerpt || '',
      image: p.image,
      date: p.date,
      category: (['event', 'article'].includes(p.category) ? p.category : 'news') as 'news' | 'event' | 'article',
      author: undefined,
      featured: p.pinned === true,
      results: p.hasResults === true,
      _external: false,
      _href: `/blog/${p.slug}`,
    }))
    return [...world, ...fromCms, ...own]
  }, [bwf, embeds, posts])

  // A filter that would show an empty page is not offered.
  const shownCategories = categories.filter((c) => c.value === 'all' || c.value === selectedCategory
    || merged.some((n: any) => n.category === c.value || (c.value === 'results' && n.results)))

  const filteredNews = useMemo(() => {
    const list = merged
      .slice()
      .sort((a: any, b: any) => {
        // The club's own news come first, the world's after them.
        const world = Number(a.category === 'world') - Number(b.category === 'world');
        if (world) return world;
        const pinned = Number(b.featured) - Number(a.featured);
        if (pinned) return pinned;
        const da = new Date(a?.date || 0).getTime();
        const db = new Date(b?.date || 0).getTime();
        return db - da;
      })
    return list.filter(n => {
      const matchesCategory = selectedCategory === 'all' || n.category === selectedCategory || (selectedCategory === 'results' && (n as any).results)
      const inTitle = (n.title || '').toLowerCase().includes(searchTerm.toLowerCase())
      const inExcerpt = (n.excerpt || '').toLowerCase().includes(searchTerm.toLowerCase())
      return matchesCategory && (inTitle || inExcerpt)
    })
  }, [merged, selectedCategory, searchTerm])

  // Reset to page 1 when filters/search change
  useEffect(() => { setPage(1) }, [selectedCategory, searchTerm])

  // Scroll to filters section when the reader turns the page (not on first open)
  const shownPage = useRef(page)
  useEffect(() => {
    if (shownPage.current === page) return
    shownPage.current = page
    const el = filtersRef.current || listTopRef.current
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [page])

  const totalPages = Math.max(1, Math.ceil(filteredNews.length / pageSize))
  const pageItems = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredNews.slice(start, start + pageSize)
  }, [filteredNews, page, pageSize])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const locale = LOCALE_MAP[i18n.language] || 'ru-RU';
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'news': return t('news.categories.club');
      case 'article': return t('news.categories.article');
      case 'world': return t('news.categories.world');
      case 'event': return t('news.categories.events');
      default: return category;
    }
  };

  const Empty: FC<{ text: string }> = ({ text }) => (
    <div className="text-center py-10 md:py-14 bg-white rounded-[3rem] border border-dashed border-gray-200">
      <div className="text-8xl mb-6">🗞️</div>
      <h3 className="type-card text-zenith-black mb-2">{text}</h3>
    </div>
  );

  return (
    <div className="min-h-screen bg-zenith-white">
      <SEO
        title={`Altius — ${t('navigation.news')}`}
        description={t('news.hero.subtitle')}
        image="https://altius.md/og-blog.jpg"
      />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Blog",
        "name": "Altius News",
        "url": canonicalUrl('/blog', i18n.language),
        "publisher": {
          "@type": "Organization",
          "name": "Altius Badminton Club",
          "logo": "https://altius.md/altLGOO.jpg"
        }
      }} />

      <InnerHero
        title={t('navigation.news')}
        subtitle={t('news.hero.subtitle')}
      />

      <section ref={filtersRef as any} className="py-10 bg-zenith-white scroll-mt-28 md:scroll-mt-32">
        <div className="club-wrap">
          <div className="flex flex-col lg:flex-row gap-8 items-center justify-between ">
            <div className="relative flex-grow lg:max-w-md w-full">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder={t('news.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-full focus:ring-2 focus:ring-zenith-crimson/20 transition-all font-bold text-zenith-black placeholder:text-gray-400"
              />
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              {shownCategories.map((category) => (
                <button
                  key={category.value}
                  onClick={() => setSelectedCategory(category.value)}
                  className={`flex items-center space-x-2 px-5 py-3 rounded-full text-sm font-semibold transition-colors ${selectedCategory === category.value ? 'bg-zenith-black text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                >
                  <span className={selectedCategory === category.value ? 'text-zenith-crimson' : ''}>{category.icon}</span>
                  <span>{category.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="pt-2 pb-24">
        <div className="club-wrap">
          {/* Anchors for deep links */}
          <div ref={listTopRef} className="sr-only" id="all-news" />
          <div className="sr-only" id="world-news" />
          <div className="sr-only" id="club-news" />
          <div className="sr-only" id="articles" />
          <div className="sr-only" id="results" />
          <div className="sr-only" id="event-news" />
          {loading && merged.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <NewsCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredNews.length === 0 ? (
            <Empty text={t('news.noNews')} />
          ) : (
            <div className="news-list">
              {pageItems.map((news, index) => {
                const isExternal = (news as any)._external
                const href = (news as any)._href
                const lead = index === 0 && page === 1 && !isExternal
                const Card = (
                  <article className={lead ? 'news-card lead' : 'news-card'}>
                    <div className="cover">
                      {news.image ? (
                        <img
                          src={proxied(sized(news.image, lead ? 1200 : 800), 800)}
                          alt=""
                          loading={lead ? 'eager' : 'lazy'}
                          decoding="async"
                          onError={(e) => { e.currentTarget.style.display = 'none' }}
                        />
                      ) : <Globe className="w-12 h-12" aria-hidden />}
                    </div>
                    <div className="about">
                      <p className="post-meta">
                        {lead && news.featured && <span className="pinned"><Pin size={16} aria-hidden />{t('news.pinned')}</span>}
                        <span className="news-kind">{getCategoryLabel((news as any).category)}</span>
                        <time dateTime={(news as any).date}>{formatDate((news as any).date)}</time>
                        {(news as any).results && <span className="news-results"><Trophy size={15} aria-hidden />{t('news.results.title')}</span>}
                      </p>
                      <h3>{news.title}</h3>
                      {(news as any).excerpt && <p className="line-clamp-3">{(news as any).excerpt}</p>}
                    </div>
                  </article>
                )
                return isExternal ? (
                  <a key={(news as any).id || index} href={href} target="_blank" rel="noreferrer" className="block h-full">{Card}</a>
                ) : (
                  <LocalizedLink key={(news as any).id || index} to={href} className="block h-full">{Card}</LocalizedLink>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Pagination Controls */}
      {
        filteredNews.length > pageSize && (
          <section className="pb-24">
            <div className="club-wrap">
              <div className="flex items-center justify-between gap-3 sm:gap-8 bg-white p-4 sm:p-6 rounded-[2rem] border border-gray-100 shadow-sm">
                <button
                  className={`px-4 sm:px-8 py-3 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${page > 1 ? 'bg-zenith-black text-white hover:bg-zenith-crimson' : 'bg-gray-100 text-gray-300 cursor-not-allowed'}`}
                  onClick={() => page > 1 && setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  ← {t('common.previous')}
                </button>
                <div className="text-xs font-semibold text-zenith-black/75 hidden md:block">
                  {t('common.page')} {page} {t('common.of')} {totalPages} • {t('common.showing')} {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredNews.length)} {t('common.of')} {filteredNews.length}
                </div>
                <button
                  className={`px-4 sm:px-8 py-3 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${page < totalPages ? 'bg-zenith-black text-white hover:bg-zenith-crimson' : 'bg-gray-100 text-gray-300 cursor-not-allowed'}`}
                  onClick={() => page < totalPages && setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  {t('common.next')} →
                </button>
              </div>
            </div>
          </section>
        )
      }
    </div >
  );
};

export default Blog;
