import {useRef, useState} from 'react';
import {Phone, ArrowUpRight, X, Navigation} from 'lucide-react';
import LocalizedLink from './LocalizedLink';
import {clubPhone, directions,tel,timetable,useClub,useGyms} from '../lib/club';
import {CmsGym} from '../lib/cms';
import {summarizeSlots,FULL_SCHEDULE} from '../lib/schedule';

export function Times({gym}:{gym:CmsGym}){
 const c=useClub();
 return <div className="space-y-2 my-4">{(['children','adults'] as const).map(key=>{
 if((key==="children"?gym.hasChildren:gym.hasAdults)===false)return null;
 const slots=(gym.slots||[]).filter(s=>s.audience===key);
 const legacy=gym.schedule?.[key]?.times;
 const text=slots.length?summarizeSlots(slots,c.lang):legacy?timetable(legacy,c.lang):'';
 return text?<div key={key} className="text-sm leading-relaxed"><strong>{key==='children'?c.kids:c.adults}</strong> · {text}</div>:null
 })}</div>
}
export function GymActions({gym}:{gym:CmsGym}){
 const c=useClub();
 return <div className="flex flex-wrap gap-2"><a className="action" href={tel(gym.phone||clubPhone)}><Phone size={16}/>{c.call}</a><a className="action secondary" href={directions(gym)} target="_blank" rel="noopener noreferrer"><Navigation size={16}/>{c.route}</a></div>
}
function Choices({dismiss}:{dismiss:()=>void}){
 const gyms=useGyms(),c=useClub();
 return <>
 <p className="text-gray-600 mb-3">{c.instruction}</p>
 <LocalizedLink className="inline-flex items-center gap-2 mb-5 underline font-bold" to="/schedule" onClick={dismiss}>{FULL_SCHEDULE[c.lang]}<ArrowUpRight size={16}/></LocalizedLink>
 {!gyms?.length&&<a href={tel(clubPhone)} className="action">{c.call} {clubPhone}</a>}
 {gyms?.map(g=><details key={g.id} className="border-t py-4">
 <summary className="cursor-pointer font-bold text-lg">{g.name}<span className="block font-normal text-sm text-gray-600">{g.address}</span></summary>
 <Times gym={g}/><GymActions gym={g}/>
 <LocalizedLink className="inline-flex items-center gap-2 mt-4 underline" to={'/gyms/'+g.slug} onClick={dismiss}>{c.details}<ArrowUpRight size={16}/></LocalizedLink>
 </details>)}
 </>
}
export default function Booking({label}:{label?:string}){
 const c=useClub(),ref=useRef<HTMLDialogElement>(null),[open,set]=useState(false);
 return <>
 <button type="button" data-book className="action" aria-haspopup="dialog" onClick={()=>{set(true);ref.current?.showModal()}}>{label||c.book}<ArrowUpRight size={18}/></button>
 <dialog ref={ref} aria-label={c.schedule} className="booking" onClose={()=>set(false)} onClick={e=>{if(e.target===ref.current)ref.current.close()}}>
 <div className="p-5 sm:p-8">
 <div className="flex justify-between items-start gap-2 mb-4"><h2 className="text-2xl leading-tight">{c.schedule}</h2><button aria-label={c.close} className="p-2 bg-gray-100 rounded-full" onClick={()=>ref.current?.close()}><X/></button></div>
 {open&&<Choices dismiss={()=>ref.current?.close()}/>}
 </div></dialog></>
}
