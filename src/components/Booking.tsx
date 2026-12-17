import {useRef, useState} from 'react';
import {Phone, ArrowUpRight, X, Navigation, MessageCircle} from 'lucide-react';
import LocalizedLink from './LocalizedLink';
import {clubPhone, directions,tel,timetable,useClub,useGyms} from '../lib/club';
import {CmsGym} from '../lib/cms';
import {summarizeSlots,FULL_SCHEDULE,type Audience} from '../lib/schedule';
import {bookingText,contactName,normalizePhone,telegramUrl,viberUrl,whatsappUrl} from '../lib/messengers';

export function Times({gym,audience}:{gym:CmsGym;audience?:Audience}){
 const c=useClub();
 return <div className="space-y-2 my-4">{(['children','adults'] as const).map(key=>{
 if(audience&&key!==audience)return null;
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
const WRITE={ru:'Написать',ro:'Scrie',en:'Message'};
const CONTACT={ru:'Контактное лицо',ro:'Persoană de contact',en:'Contact person'};
const WHO={ru:'Для кого',ro:'Pentru cine',en:'Who is it for'};
const serves=(g:CmsGym,a:Audience)=>(a==='children'?g.hasChildren:g.hasAdults)!==false;
// Links only: no form, nothing typed on this site is stored or sent anywhere.
export function MessengerLinks({gym,audience,trainer}:{gym?:CmsGym;audience?:Audience;trainer?:string}){
 const c=useClub();
 const phone=normalizePhone(gym?.phone,clubPhone);
 const who=contactName(gym?.phone||clubPhone,gym?.contactName);
 const text=bookingText(c.lang,{gym:gym?.name,audience,trainer,contact:who});
 const telegram=gym?.telegram?telegramUrl(gym.telegram,text):null;
 const links:[string,string,string][]=[['whatsapp','WhatsApp',whatsappUrl(phone,text)],['viber','Viber',viberUrl(phone)],...(telegram?[['telegram','Telegram',telegram] as [string,string,string]]:[])];
 return <div className="mt-2">
 {who&&<p className="text-sm text-gray-600">{CONTACT[c.lang]}: <strong>{who}</strong></p>}
 <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label={who?`${WRITE[c.lang]}: ${who}`:WRITE[c.lang]}>
 {links.map(([id,name,href])=><a key={id} data-messenger={id} className="action secondary" href={href} {...(id==="viber"?{}:{target:"_blank",rel:"noopener noreferrer"})}><MessageCircle size={16}/>{name}</a>)}
 </div>
 </div>
}
function Choices({dismiss,slugs,trainer}:{dismiss:()=>void;slugs?:string[];trainer?:string}){
 const gyms=useGyms(),c=useClub(),[audience,setAudience]=useState<Audience>();
 const scoped=gyms?.filter(g=>!slugs?.length||slugs.includes(g.slug));
 const inScope=scoped?.length?scoped:gyms;
 const shown=inScope?.filter(g=>!audience||serves(g,audience));
 return <>
 <p className="text-gray-600 mb-3">{c.instruction}</p>
 <LocalizedLink className="inline-flex items-center gap-2 mb-5 underline font-bold" to="/schedule" onClick={dismiss}>{FULL_SCHEDULE[c.lang]}<ArrowUpRight size={16}/></LocalizedLink>
 <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label={WHO[c.lang]}>
 {(['children','adults'] as const).map(a=><button type="button" key={a} aria-pressed={audience===a} className={'action '+(audience===a?'':'secondary')} onClick={()=>setAudience(audience===a?undefined:a)}>{a==='children'?c.kids:c.adults}</button>)}
 </div>
 {Array.isArray(gyms)&&!shown?.length&&<><a href={tel(clubPhone)} className="action">{c.call} {clubPhone}</a><MessengerLinks audience={audience} trainer={trainer}/></>}
 {shown?.map(g=><details key={g.id} className="border-t py-4">
 <summary className="cursor-pointer font-bold text-lg">{g.name}<span className="block font-normal text-sm text-gray-600">{g.address}</span></summary>
 <Times gym={g} audience={audience}/><GymActions gym={g}/><MessengerLinks gym={g} audience={audience} trainer={trainer}/>
 <LocalizedLink className="inline-flex items-center gap-2 mt-4 underline" to={'/gyms/'+g.slug} onClick={dismiss}>{c.details}<ArrowUpRight size={16}/></LocalizedLink>
 </details>)}
 </>
}
export default function Booking({label,gyms,trainer}:{label?:string;gyms?:string[];trainer?:string}){
 const c=useClub(),ref=useRef<HTMLDialogElement>(null),[open,set]=useState(false);
 return <>
 <button type="button" data-book className="action" aria-haspopup="dialog" aria-label={trainer?`${label||c.book}: ${trainer}`:undefined} onClick={()=>{set(true);ref.current?.showModal()}}>{label||c.book}<ArrowUpRight size={18}/></button>
 <dialog ref={ref} aria-label={c.schedule} className="booking" onClose={()=>set(false)} onClick={e=>{if(e.target===ref.current)ref.current.close()}}>
 <div className="p-5 sm:p-8">
 <div className="flex justify-between items-start gap-2 mb-4"><div><h2 className="text-2xl leading-tight">{c.schedule}</h2>{trainer&&<p className="text-gray-600 mt-1">{trainer}</p>}</div><button aria-label={c.close} className="p-2 bg-gray-100 rounded-full" onClick={()=>ref.current?.close()}><X/></button></div>
 {open&&<Choices dismiss={()=>ref.current?.close()} slugs={gyms} trainer={trainer}/>}
 </div></dialog></>
}
