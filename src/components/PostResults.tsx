import {useEffect,useRef,useState} from 'react';
import {ExternalLink} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import type {ClubPost,ResultEvent} from '../lib/cms';
import LocalizedLink from './LocalizedLink';

/** "Toamna Chișinău 2026: итоги турнира" → "Toamna Chișinău 2026" */
export const shortTitle=(title:string)=>title.split(':')[0];

/** Winners of a tournament, one category at a time. */
export default function PostResults({results,url,others}:{results:ResultEvent[];url?:string;others:ClubPost[]}){
 const {t}=useTranslation(),box=useRef<HTMLElement>(null);
 const categories=[...new Set(results.map(r=>r.category))],[category,pick]=useState(categories[0]);
 const shown=results.filter(r=>r.category===category),junior=/^U\d/.test(category);
 // The article loads after the page opens, so the browser cannot find #results by itself.
 useEffect(()=>{if(location.hash==='#results')box.current?.scrollIntoView({behavior:'auto',block:'start'})},[]);
 const name=(c:string)=>c==='S'?t('news.results.adults'):c;
 return <section id="results" ref={box} data-post-results className="post-results">
 <div className="results-head">
  <h2 className="type-title">{t('news.results.title')}</h2>
  {url&&<a className="action secondary" href={url} target="_blank" rel="noopener noreferrer">{t('news.results.official')}<ExternalLink size={17} aria-hidden/></a>}
 </div>
 {categories.length>1&&<div className="results-tabs" role="group" aria-label={t('news.results.category')}>{categories.map(c=><button key={c} type="button" aria-pressed={c===category} onClick={()=>pick(c)}>{name(c)}</button>)}</div>}
 <div className="results-grid">{shown.map(r=><div key={r.event}>
  <h3 className="type-card">{t(`news.results.${junior?'juniors':'events'}.${r.event}`)}</h3>
  <ol>{r.places.map((p,i)=><li key={i}><span className="place" data-place={p.place}>{p.place}<span className="sr-only"> {t('news.results.place')}</span></span> <span>{p.names.split(' / ').map((n,j)=><span key={j} className="block">{n}</span>)}</span></li>)}</ol>
 </div>)}</div>
 {shown.some(r=>r.places.some(p=>p.place.includes('–')))&&<p data-results-note className="results-note">{t('news.results.open')}</p>}
 {others.length>0&&<nav data-other-results aria-label={t('news.results.others')} className="results-others">
  <h3 className="type-card">{t('news.results.others')}</h3>
  <div>{others.map(p=><LocalizedLink key={p.slug} to={`/blog/${p.slug}#results`}>{shortTitle(p.title)}</LocalizedLink>)}</div>
 </nav>}
 </section>
}
