import {useEffect,useState} from 'react';
import {Pin} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {fetchPosts,sized,type ClubPost} from '../lib/cms';
import LocalizedLink from './LocalizedLink';

/** Club articles in the reader's language, newest first; empty until loaded. */
export function useClubPosts(lang:string){
 const [posts,set]=useState<ClubPost[]>([]);
 useEffect(()=>{let active=true;fetchPosts(lang).then(p=>{if(active)set(p)}).catch(()=>undefined);return ()=>{active=false}},[lang]);
 return posts;
}

export function PostLink({post,lang,lead=false}:{post:ClubPost;lang:string;lead?:boolean}){
 const {t}=useTranslation(),date=new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'Europe/Chisinau'}).format(new Date(post.date));
 return <LocalizedLink to={`/blog/${post.slug}`} className={lead?'news-lead':'news-row'}>
 {post.image&&<img alt="" loading="lazy" decoding="async" src={sized(post.image,lead?1000:400)}/>}
 <span>{lead&&post.pinned&&<span className="pinned"><Pin size={16} aria-hidden/>{t('news.pinned')}</span>}<time dateTime={post.date}>{date}</time><h3>{post.title}</h3>{lead&&<p>{post.excerpt}</p>}</span>
 </LocalizedLink>
}

export default function ClubNews(){
 const {t,i18n}=useTranslation(),posts=useClubPosts(i18n.language);
 const pinned=posts.find(p=>p.pinned),rest=posts.filter(p=>p!==pinned);
 const news=[...(pinned?[pinned]:[]),...rest.filter(p=>p.category!=='article')].slice(0,5),articles=rest.filter(p=>p.category==='article').slice(0,3);
 if(!news.length)return null;
 return <section data-home-news className="club-wrap strip">
 <div className="flex flex-wrap items-center justify-between gap-5"><h2>{t('home.clubNews.title')}</h2><LocalizedLink className="action secondary" to="/blog">{t('home.clubNews.viewAll')}</LocalizedLink></div>
 <div className="news-split"><PostLink post={news[0]} lang={i18n.language} lead/><div>{news.slice(1).map(p=><PostLink key={p.slug} post={p} lang={i18n.language}/>)}</div></div>
 {articles.length>0&&<><h3 className="type-sub mt-12 mb-2">{t('home.clubNews.articles')}</h3><div className="club-grid">{articles.map(p=><PostLink key={p.slug} post={p} lang={i18n.language}/>)}</div></>}
 </section>
}
