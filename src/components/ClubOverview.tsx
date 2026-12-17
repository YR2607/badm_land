import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {CmsTrainer,fetchTrainers} from '../lib/cms';
import {useClub,useGyms} from '../lib/club';
import LocalizedLink from './LocalizedLink';
import {Times} from './Booking';
import TrainerCards from './TrainerCards';

// CMS sections load after first paint. Remember each section's real height per language and screen
// size, so the next visit reserves exactly that much room and nothing below jumps (CLS).
const storageKey=(name:string,lang:string)=>`altius:${name}-h:${lang}:${window.matchMedia('(min-width:901px)').matches?'wide':'narrow'}`;
function remembered(name:string,lang:string):number|undefined{
 try{const v=Number(localStorage.getItem(storageKey(name,lang)));return v>0?v:undefined}catch{return undefined}
}
function useRememberHeight(name:string,lang:string,ready:boolean){
 const ref=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{
  if(ready&&ref.current)try{localStorage.setItem(storageKey(name,lang),String(Math.round(ref.current.getBoundingClientRect().height)))}catch{}
 },[ready,name,lang]);
 return ref;
}

export default function ClubOverview(){
 const gyms=useGyms(),c=useClub();
 const [team,set]=useState<CmsTrainer[]|null>(null);
 const gymsRef=useRememberHeight('gyms',c.lang,!!gyms?.length),teamRef=useRememberHeight('trainers',c.lang,!!team?.length);
 const gymsReserved=remembered('gyms',c.lang),teamReserved=remembered('trainers',c.lang);
 useEffect(()=>{let active=true;fetchTrainers(c.lang).then(data=>{if(active)set(data)}).catch(()=>{if(active)set([])});return ()=>{active=false}},[c.lang]);
 return <>
 {/* Reserve the final height while CMS data loads so the sections below do not jump (CLS). */}
 {!gyms&&<section aria-hidden="true" style={gymsReserved?{minHeight:gymsReserved}:undefined} className={'bg-neutral-900 '+(gymsReserved?'':'min-h-[837px] min-[901px]:min-h-[416px] min-[1200px]:min-h-[calc(172px+21.25vw)]')}/>}
 {!!gyms?.length&&<section ref={gymsRef} className="bg-neutral-900 text-white"><div className="club-wrap strip">
 <h2>{c.schedule}</h2>
 <div className="club-grid">{gyms.map(g=><LocalizedLink className="gym-row" key={g.id} to={'/gyms/'+g.slug}>
 <h3>{g.name}</h3><p>{g.address}</p><Times gym={g}/><span>{c.details} <ArrowUpRight size={18}/></span>
 </LocalizedLink>)}</div></div></section>}
 {!team&&<section aria-hidden="true" data-trainers-placeholder style={teamReserved?{minHeight:teamReserved}:undefined} className={teamReserved?'':'min-h-[892px] min-[901px]:min-h-[calc(264px+17.25vw)]'}/>}
 {!!team?.length&&<section ref={teamRef} className="club-wrap strip"><h2><LocalizedLink to="/about#coaches">{c.coaches}</LocalizedLink></h2><TrainerCards trainers={team}/></section>}
 </>
}
