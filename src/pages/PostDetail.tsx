import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useParams } from 'react-router-dom';
import LocalizedLink from '../components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import { PortableText } from '@portabletext/react';
import Booking from '../components/Booking';
import { PostLink, useClubPosts } from '../components/ClubNews';
import PostPhotos, { ratio } from '../components/PostPhotos';
import PostResults, { shortTitle } from '../components/PostResults';
import Breadcrumbs from '../components/Breadcrumbs';
import SEO from '../components/SEO';
import JsonLd from '../components/JsonLd';
import { articleSchema, canonicalUrl } from '../lib/seo';
import { proxied } from '../utils/blockFacebookImages';
import { isCmsEnabled, fetchPostBySlug, sized } from '../lib/cms';

const LOCALE_MAP: Record<string, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  ro: 'ro-RO',
};

// SEO/OG images must be absolute URLs — social crawlers don't resolve relative paths
const toAbsoluteUrl = (url?: string): string | undefined =>
  url ? (url.startsWith('http') ? url : `https://altius.md${url.startsWith('/') ? '' : '/'}${url}`) : undefined;

const PostDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { t, i18n } = useTranslation();
  const all = useClubPosts(i18n.language);
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setError(null);
      if (!isCmsEnabled || !slug) { setLoading(false); return; }
      try {
        const data = await fetchPostBySlug(slug, i18n.language);
        if (active) setPost(data || null);
      } catch {
        if (!active) return;
        setError(t('common.error'));
        setPost(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [slug, t, i18n.language]);

  if (loading) return <div className="min-h-screen bg-zenith-white flex items-center justify-center font-semibold text-zenith-black/20">{t('common.loading')}</div>;

  if (error || !post) {
    return (
      <div className="min-h-screen bg-zenith-white flex flex-col items-center justify-center gap-6 px-4">
        <p className=" text-zenith-crimson text-lg">{error || t('news.postNotFound', 'Материал не найден')}</p>
        <LocalizedLink to="/blog" className="px-8 py-4 bg-zenith-black text-white font-semibold text-sm rounded-full hover:bg-zenith-crimson transition-colors">
          {t('news.backToList', 'Назад к новостям')}
        </LocalizedLink>
      </div>
    );
  }

  // News lead to older news and guides to guides; the last one leads back to the newest.
  const isGuide = (p: { category?: string }) => p.category === 'article';
  const same = all.filter((p) => isGuide(p) === isGuide(post)), at = same.findIndex((p) => p.slug === slug);
  const queue = [...same.slice(at + 1), ...same.slice(0, Math.max(at, 0)), ...all.filter((p) => isGuide(p) !== isGuide(post))].filter((p) => p.slug !== slug);
  const next = queue[0], more = queue.slice(1, 4);
  const locale = LOCALE_MAP[i18n.language] || 'ru-RU';
  const formattedDate = post.date
    ? new Date(post.date).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="min-h-screen bg-zenith-white">
      <SEO
        title={post.seoTitle || (post.results?.length ? t('news.results.seoTitle', { name: shortTitle(post.title) }) : post.title)}
        description={post.seoDescription || post.excerpt || ''}
        image={toAbsoluteUrl(post.image) || 'https://altius.md/og-post.jpg'}
        type="article"
        author={post.author || 'Altius Badminton Club'}
        publishedTime={post.date}
        modifiedTime={post._updatedAt || post.date}
      />
      <JsonLd data={articleSchema({
        title: post.seoTitle || post.title,
        description: post.seoDescription || post.excerpt || '',
        url: canonicalUrl(`/blog/${slug}`, i18n.language),
        image: toAbsoluteUrl(post.image) || 'https://altius.md/og-post.jpg',
        publishedAt: post.date,
        updatedAt: post._updatedAt || post.date,
        author: post.author || 'Altius Badminton Club',
        language: i18n.language,
      })} />
      <article className="club-wrap pt-24 pb-20">
        <Breadcrumbs
          className="!bg-transparent !border-none !p-0"
          items={[
            { label: t('navigation.home'), path: '/' },
            { label: t('navigation.news'), path: '/blog' },
            { label: post.title }
          ]}
        />

        <header data-post-head className={post.image ? 'post-head' : 'post-head no-cover'}>
          <div>
            <p className="post-meta">
              <LocalizedLink to={isGuide(post) ? '/blog#articles' : '/blog#club-news'}>{t(isGuide(post) ? 'news.categories.article' : 'news.categories.club')}</LocalizedLink>
              {formattedDate && <time dateTime={post.date}>{formattedDate}</time>}
              {post.author && <span>{post.author}</span>}
            </p>
            <h1>{post.title}</h1>
            {post.excerpt && <p className="post-lead">{post.excerpt}</p>}
          </div>
          {post.image && (
            <div data-post-cover className="post-cover" style={{ aspectRatio: Math.min(1.6, Math.max(1.2, ratio(post.image))) }}>
              <img key={post.image} src={proxied(sized(post.image, 1200), 1200)} alt={post.imageAlt || ''} />
            </div>
          )}
        </header>

        <div className="post-body">
          <div data-post-text className="post-text">
            <div className="prose max-w-none">{post.content && <PortableText value={post.content} />}</div>
            <div className="mt-10"><Booking /></div>
          </div>
          {post.results?.length > 0 && <PostResults key={`results-${slug}`} results={post.results} url={post.resultsUrl} others={all.filter((p) => p.hasResults && p.slug !== slug)} />}
          {post.photos?.length > 0 && <PostPhotos key={slug} photos={post.photos} title={post.title} />}
          {more.length > 0 && (
            <aside data-read-more className="post-rail">
              {/* The column ends with the text, so the sticky part stops before the photos. */}
              <div>
                <h2 className="type-card font-bold">{t('news.readNext')}</h2>
                {more.map((p) => <PostLink key={p.slug} post={p} lang={i18n.language} />)}
              </div>
            </aside>
          )}
        </div>

        {next && (
          <LocalizedLink data-next-post to={`/blog/${next.slug}`} className="post-next">
            <span>
              <span className="post-next-label">{t(isGuide(next) ? 'news.nextArticle' : 'news.nextPost')}</span>
              <strong>{next.title}</strong>
              {next.excerpt && <span className="post-next-text">{next.excerpt}</span>}
              <span className="action">{t('news.readMore')}<ArrowRight size={18} aria-hidden /></span>
            </span>
            {next.image && <img src={sized(next.image, 1000)} alt="" loading="lazy" decoding="async" />}
          </LocalizedLink>
        )}
      </article>
    </div>
  );
};

export default PostDetail;
