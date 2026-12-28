import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,X} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {sized} from '../lib/cms';

/** Width / height, read from the Sanity file name (…-1600x1200.jpg). */
export const ratio=(src:string)=>{const m=src.match(/-(\d+)x(\d+)\./);return m?Number(m[1])/Number(m[2]):1.5};

/** Splits the photos into rows of similar total width, so every row can fill the page at one height. */
export function photoRows(photos:string[]){
 const total=photos.reduce((sum,src)=>sum+ratio(src),0),count=Math.max(1,Math.round(total/3.6)),rows:string[][]=Array.from({length:count},()=>[]);
 let passed=0;
 for(const src of photos){rows[Math.min(count-1,Math.floor((passed+ratio(src)/2)/total*count))].push(src);passed+=ratio(src)}
 return rows.filter(row=>row.length);
}

export default function PostPhotos({photos,title}:{photos:string[];title:string}){
 const {t}=useTranslation(),dialog=useRef<HTMLDialogElement>(null),[open,show]=useState<number|null>(null);
 const step=(by:number)=>show(i=>i===null?i:(i+by+photos.length)%photos.length);
 useEffect(()=>{if(open!==null&&!dialog.current?.open)dialog.current?.showModal()},[open]);
 return <div className="post-photos" data-post-photos>
 {photoRows(photos).map(row=><div key={row[0]} className="post-photo-row" style={{maxWidth:row.reduce((sum,src)=>sum+ratio(src),0)*640}}>{row.map(src=>
  <button type="button" key={src} aria-label={t('news.openPhoto',{number:photos.indexOf(src)+1})} style={{flexGrow:ratio(src),aspectRatio:ratio(src)}} onClick={()=>show(photos.indexOf(src))}><img src={sized(src,900)} alt="" loading="lazy" decoding="async"/></button>)}
 </div>)}
 <dialog ref={dialog} className="photo-dialog" aria-label={title} onClose={()=>show(null)} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}
  onKeyDown={e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)}}>
 {open!==null&&<><img src={photos[open]} alt={`${title}, ${open+1}/${photos.length}`}/>
 <button type="button" className="close" aria-label={t('news.closePhoto')} onClick={()=>dialog.current?.close()}><X/></button>
 {photos.length>1&&<><button type="button" className="prev" aria-label={t('news.prevPhoto')} onClick={()=>step(-1)}><ChevronLeft/></button>
 <button type="button" className="next" aria-label={t('news.nextPhoto')} onClick={()=>step(1)}><ChevronRight/></button></>}</>}
 </dialog>
 </div>
}
