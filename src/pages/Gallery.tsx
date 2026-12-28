import { type FC, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { sized, fetchTournamentCategories, isCmsEnabled, type TournamentCategoryCms } from '../lib/cms';
import AlbumView, { KINDS, albumPhotos } from '../components/AlbumView';
import LocalizedLink from '../components/LocalizedLink';
import InnerHero from '../components/InnerHero';
import SEO from '../components/SEO';
import JsonLd from '../components/JsonLd';
import { canonicalUrl } from '../lib/seo';

type Album = TournamentCategoryCms;

const Gallery: FC = () => {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [kind, setKind] = useState<string>('all');
  const [query, setQuery] = useState('');
  const listScroll = useRef(0);

  useEffect(() => {
    let active = true;
    fetchTournamentCategories().catch(() => []).then((list) => { if (active) setAlbums(list); });
    return () => { active = false; };
  }, []);

  const albumId = params.get('album');
  const at = albumId && albums ? albums.findIndex((a) => a.id === albumId) : -1;
  const opened = at >= 0;

  // An album starts at its top; going back returns to the card the reader left from.
  useLayoutEffect(() => {
    window.scrollTo(0, albumId ? 0 : listScroll.current);
  }, [albumId]);

  if (albumId && !albums) return <div className="min-h-screen bg-zenith-white" aria-busy="true" />;
  if (opened) return <AlbumView album={albums![at]} next={albums![(at + 1) % albums!.length]} />;

  const words = query.trim().toLowerCase();
  const shown = (albums || []).filter((a) => (kind === 'all' || a.kind === kind) && a.name.toLowerCase().includes(words));
  const years = Array.from(new Set(shown.map((a) => a.year)));
  const kinds = KINDS.filter((k) => albums?.some((a) => a.kind === k));

  const card = (album: Album, lead: boolean) => {
    const photos = albumPhotos(album);
    return (
      <LocalizedLink key={album.id} to={`/gallery?album=${encodeURIComponent(album.id)}`} className={lead ? 'album lead' : 'album'} onClick={() => { listScroll.current = window.scrollY; }}>
        <span data-album-cover className="album-cover">
          {album.cover && <img src={sized(album.cover, lead ? 1200 : 800)} alt="" loading="lazy" decoding="async" />}
        </span>
        <span className="album-about">
          <strong>{album.name}</strong>
          {photos.length > 0 && <span data-album-count>{t('gallery.photos', { count: photos.length })}</span>}
        </span>
        {lead && <span className="album-peek" aria-hidden>{photos.slice(1, 5).map((src) => <img key={src} src={sized(src, 400)} alt="" loading="lazy" decoding="async" />)}</span>}
      </LocalizedLink>
    );
  };

  return (
    <div className="min-h-screen bg-zenith-white">
      <SEO
        title={`Altius — ${t('navigation.gallery')}`}
        description={t('gallery.subtitle')}
        image="https://altius.md/og-gallery.jpg"
      />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": `Altius — ${t('navigation.gallery')}`,
        "url": canonicalUrl('/gallery', i18n.language),
        "description": t('gallery.subtitle'),
        "isPartOf": { "@type": "WebSite", "name": "Altius Badminton Club", "url": "https://altius.md/" }
      }} />

      <InnerHero title={t('navigation.gallery')} subtitle={t('gallery.subtitle')} />

      <section className="club-wrap pt-10 pb-24">
        <div className="album-tools">
          <div className="album-kinds">
            {['all', ...kinds].map((k) => (
              <button type="button" key={k} data-kind={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{t(`gallery.kinds.${k}`)}</button>
            ))}
          </div>
          <label className="album-search">
            <Search size={18} aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('gallery.searchTournament')} aria-label={t('gallery.searchTournament')} />
          </label>
        </div>

        {!albums ? (
          <div className="album-grid mt-12" aria-hidden>{Array.from({ length: 6 }, (_, i) => <span key={i} className="album-cover animate-pulse" />)}</div>
        ) : shown.length === 0 ? (
          <p className="py-24 text-center text-lg text-gray-600">{t(albums.length ? 'gallery.nothingFound' : isCmsEnabled ? 'gallery.noMaterials' : 'gallery.cmsNotConfigured')}</p>
        ) : years.map((year) => {
          const list = shown.filter((a) => a.year === year);
          // The newest album leads the year when there is enough around it.
          const lead = list.length > 2 && albumPhotos(list[0]).length > 4;
          return (
            <section key={year ?? 'other'} className="album-year">
              <h2>{year ?? t('gallery.other')}</h2>
              <div className="album-grid">{list.map((album, i) => card(album, lead && i === 0))}</div>
            </section>
          );
        })}
      </section>
    </div>
  );
};

export default Gallery;
