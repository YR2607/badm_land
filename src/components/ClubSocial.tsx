import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Play,X} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {fetchFooter,isCmsEnabled} from '../lib/cms';
import {clubPhotos,coverUrl} from '../lib/covers';
import {useClub} from '../lib/club';
import {socialProfiles} from '../lib/social';
import LocalizedLink from './LocalizedLink';

type Video={id:string;title:string;thumbnail:string;publishedAt:string};

// The channel also posts the club's private parties; those stay off the site.
const privateParty=/christmas/i;

async function loadVideos():Promise<Video[]>{
 for(const url of ['/api/youtube-videos','/data/youtube_videos.json']){
  try{const r=await fetch(url);if(r.ok)return ((await r.json()).videos||[]).filter((v:Video)=>!privateParty.test(v.title))}catch{/* try the next source */}
 }
 return [];
}

// Titles on YouTube carry hashtags and emoji for its own search; here only the words matter.
const cleanTitle=(title:string)=>title.replace(/#\S+/g,'').replace(/[\p{Extended_Pictographic}\uFE0F]/gu,'').replace(/\s+/g,' ').replace(/\s+!/g,'!').trim()||title;

function Videos({lang,closeLabel}:{lang:string;closeLabel:string}){
 const box=useRef<HTMLDivElement>(null),dialog=useRef<HTMLDialogElement>(null);
 const [videos,set]=useState<Video[]|null>(null),[playing,play]=useState<Video|null>(null);
 // The list is requested only when the visitor gets close to it.
 useEffect(()=>{
  if(!box.current)return;
  let active=true;
  const near=new IntersectionObserver(([e])=>{if(e.isIntersecting){near.disconnect();loadVideos().then(v=>{if(active)set(v)})}},{rootMargin:'600px'});
  near.observe(box.current);
  return ()=>{active=false;near.disconnect()};
 },[]);
 if(videos&&!videos.length)return null;
 const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Europe/Chisinau'});
 return <div ref={box} data-club-videos className="mt-8">
 <div className="club-grid">
 {(videos?.slice(0,3)||[null,null,null]).map((v,i)=>v
  ?<button type="button" key={v.id} className="club-video" onClick={()=>{play(v);dialog.current?.showModal()}}>
   <span className="club-video-frame"><img alt="" loading="lazy" decoding="async" src={v.thumbnail.replace('maxresdefault','hqdefault')}/><Play size={22} fill="currentColor"/></span>
   <span className="line-clamp-2 font-semibold">{cleanTitle(v.title)}</span><time className="text-sm text-gray-600" dateTime={v.publishedAt}>{date.format(new Date(v.publishedAt))}</time>
  </button>
  :<div key={i} aria-hidden="true" className="club-video"><span className="club-video-frame"/><span className="h-[4.75rem]"/></div>)}
 </div>
 <dialog ref={dialog} aria-label={playing?cleanTitle(playing.title):undefined} className="video-dialog" onClose={()=>play(null)} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
 {playing&&<><button type="button" aria-label={closeLabel} onClick={()=>dialog.current?.close()}><X/></button>
 <iframe title={playing.title} src={`https://www.youtube.com/embed/${playing.id}?autoplay=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/></>}
 </dialog></div>
}

export default function ClubSocial(){
 const {t}=useTranslation(),c=useClub();
 const [cms,set]=useState<Record<string,string>|null>(null);
 useEffect(()=>{if(isCmsEnabled)fetchFooter().then(f=>set(f?.socialMedia||null)).catch(()=>undefined)},[]);
 return <section data-club-social className="club-wrap strip">
 <h2>{t('socialHub.title')}</h2>
 <LocalizedLink to="/gallery" data-club-photos className="club-photos" aria-label={t('navigation.gallery')}>
 {clubPhotos.map(([url,focus],i)=><img key={url} alt="" loading="lazy" decoding="async" style={{objectPosition:focus}}
  src={coverUrl(url,800)} srcSet={[400,800,1200].map(w=>`${coverUrl(url,w)} ${w}w`).join(',')} sizes={i?'(max-width:900px) 45vw, 22vw':'(max-width:900px) 90vw, 45vw'}/>)}
 </LocalizedLink>
 <nav className="flex flex-wrap gap-3 mt-7" aria-label={t('socialHub.title')}>
 {socialProfiles(cms).map(p=><a key={p.id} className="action secondary" href={p.href} target="_blank" rel="noopener noreferrer">{p.icon(18)}{p.label}</a>)}
 <LocalizedLink className="action secondary" to="/gallery">{t('navigation.gallery')}<ArrowUpRight size={18}/></LocalizedLink>
 </nav>
 <Videos lang={c.lang} closeLabel={t('socialHub.close')}/>
 </section>
}
