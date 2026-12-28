import {ArrowRight} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {sized,type TournamentCategoryCms} from '../lib/cms';
import Breadcrumbs from './Breadcrumbs';
import LocalizedLink from './LocalizedLink';
import PostPhotos from './PostPhotos';
import SEO from './SEO';

export const KINDS=['home','abroad','camp'] as const;

/** The photos of an album; a poster standing in for missing photos is not counted. */
export const albumPhotos=(album:TournamentCategoryCms)=>album.photos.filter(src=>src!==album.cover||album.photos.length>1);

export default function AlbumView({album,next}:{album:TournamentCategoryCms;next:TournamentCategoryCms}){
 const {t}=useTranslation(),count=albumPhotos(album).length;
 return <article className="club-wrap pt-24 pb-20">
 <SEO title={`${album.name} | Altius`} description={t('gallery.subtitle')} image={album.cover}/>
 <Breadcrumbs className="!bg-transparent !border-none !p-0" items={[{label:t('navigation.home'),path:'/'},{label:t('navigation.gallery'),path:'/gallery'},{label:album.name}]}/>
 <header className="album-head">
 <div>
  <p className="post-meta">{album.kind&&<span className="album-kind" data-kind={album.kind}>{t(`gallery.kinds.${album.kind}`)}</span>}{count>0&&<span>{t('gallery.photos',{count})}</span>}</p>
  <h1>{album.name}</h1>
 </div>
 {album.post&&<div className="album-links">{album.hasResults&&<LocalizedLink className="action secondary" to={`/blog/${album.post}#results`}>{t('news.results.title')}</LocalizedLink>}<LocalizedLink className="action" to={`/blog/${album.post}`}>{t('gallery.readStory')}<ArrowRight size={18} aria-hidden/></LocalizedLink></div>}
 </header>
 {album.photos.length>0?<div className="album-photos"><PostPhotos key={album.id} photos={album.photos} title={album.name}/></div>:!album.videos.length&&<p className="text-lg text-gray-600">{t('gallery.photosComingSoon')}</p>}
 {album.videos.length>0&&<div className="album-videos">{album.videos.map(src=><video key={src} src={src} controls preload="metadata"/>)}</div>}
 {next.id!==album.id&&<LocalizedLink data-next-album to={`/gallery?album=${encodeURIComponent(next.id)}`} className="post-next">
 <span><span className="post-next-label">{t('gallery.nextAlbum')}</span><strong>{next.name}</strong><span className="action">{t('gallery.openAlbum')}<ArrowRight size={18} aria-hidden/></span></span>
 {next.cover&&<img src={sized(next.cover,1000)} alt="" loading="lazy" decoding="async"/>}
 </LocalizedLink>}
 </article>
}
