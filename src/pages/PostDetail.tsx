import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { useParams } from 'react-router-dom';
import LocalizedLink from '../components/LocalizedLink';
import { useTranslation } from 'react-i18next';
import { PortableText } from '@portabletext/react';
import Booking from '../components/Booking';
import { PostLink, useClubPosts } from '../components/ClubNews';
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
  const others = useClubPosts(i18n.language).filter((p) => p.slug !== slug);
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      if (!isCmsEnabled || !slug) { setLoading(false); return; }
      try {
        const data = await fetchPostBySlug(slug, i18n.language);
        setPost(data || null);
      } catch {
        setError(t('common.error'));
        setPost(null);
      } finally {
        setLoading(false);
      }
    };
    load();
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

  // Same kind first: after a guide the reader gets guides, after a report other reports.
  const kind = (category?: string) => category === 'article';
  const more = [...others].sort((a, b) => Number(kind(b.category) === kind(post.category)) - Number(kind(a.category) === kind(post.category))).slice(0, 3);
  const locale = LOCALE_MAP[i18n.language] || 'ru-RU';
  const formattedDate = post.date
    ? new Date(post.date).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="min-h-screen bg-zenith-white">
      <SEO
        title={post.seoTitle || post.title}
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
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 relative z-20">
        <Breadcrumbs
          items={[
            { label: t('navigation.home'), path: '/' },
            { label: t('navigation.news'), path: '/blog' },
            { label: post.title }
          ]}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 pt-10 pb-16">
        <LocalizedLink
          to="/blog"
          className="inline-flex items-center gap-2 group text-zenith-black font-semibold text-sm mb-12 hover:text-zenith-crimson transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-zenith-black text-white flex items-center justify-center group-hover:bg-zenith-crimson transition-colors">
            ←
          </span>
          {t('news.backToList', 'Назад к новостям')}
        </LocalizedLink>

        <h1
          className="type-title text-zenith-black mb-12"
        >
          {post.title}
        </h1>

        {post.image && (
          <div
            data-post-cover
            className="max-w-4xl mx-auto aspect-[3/2] rounded-2xl overflow-hidden bg-gray-100 mb-12 relative"
          >
            <img
              src={proxied(post.image, 1200)}
              alt={post.imageAlt || post.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const fallback = target.parentElement?.querySelector('.fallback-bg') as HTMLElement;
                if (fallback) fallback.style.display = 'block';
              }}
            />
            <div className="fallback-bg w-full h-full bg-zenith-black flex items-center justify-center" style={{ display: 'none' }}>
              <Globe className="w-16 h-16 text-white/20" />
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-6 mb-12 pb-12 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-zenith-black text-white flex items-center justify-center font-semibold text-xl">
                {post.author?.[0] || 'A'}
              </div>
              <div>
                <div className="text-xs font-semibold text-zenith-black/75 mb-1">{t('news.author', 'Автор')}</div>
                <div className="font-semibold text-zenith-black">{post.author || 'Altius Team'}</div>
              </div>
            </div>
            <div className="w-px h-12 bg-gray-100" />
            <div>
              <div className="text-xs font-semibold text-zenith-black/75 mb-1">{t('news.publishedOn', 'Дата публикации')}</div>
              <div className="font-semibold text-zenith-black">
                {formattedDate}
              </div>
            </div>
          </div>

          <div className="prose prose-lg max-w-none prose-p:font-medium prose-p:text-gray-700 prose-headings:font-bold prose-headings:tracking-tighter prose-headings:text-zenith-black">
            {post.excerpt && <p className="text-lg text-zenith-black leading-tight mb-12">{post.excerpt}</p>}
            {post.content && <PortableText value={post.content} />}
          </div>
          {post.photos?.length > 0 && (
            <div className="sm:columns-2 gap-4 mt-12" data-post-photos>
              {post.photos.map((src: string) => (
                <a key={src} href={src} target="_blank" rel="noreferrer" className="block mb-4 break-inside-avoid">
                  <img src={sized(src, 800)} alt={post.title} loading="lazy" className="w-full h-auto rounded-2xl" />
                </a>
              ))}
            </div>
          )}
          <div className="mt-12"><Booking /></div>
        </div>
        {more.length > 0 && (
          <section data-read-more className="mt-16 pt-10 border-t border-gray-200">
            <h2 className="type-sub text-zenith-black mb-2">{t('news.readNext')}</h2>
            {more.map((p) => <PostLink key={p.slug} post={p} lang={i18n.language} />)}
          </section>
        )}
      </div>
    </div>
  );
};

export default PostDetail;
