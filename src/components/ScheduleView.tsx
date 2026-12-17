import {CmsGym} from '../lib/cms';
import {Audience,DAYS,dayLabel,groupByDay} from '../lib/schedule';
import {useClub} from '../lib/club';
import LocalizedLink from './LocalizedLink';
import {GymActions,Times} from './Booking';

const AUDIENCES:Audience[]=['children','adults'];
const serves=(g:CmsGym,a:Audience)=>(a==='children'?g.hasChildren:g.hasAdults)!==false;

export default function ScheduleView({gyms,gym,audience}:{gyms:CmsGym[];gym?:string;audience?:Audience}){
 const c=useClub();
 const shown=gyms.filter(g=>(!gym||g.slug===gym)&&(!audience||serves(g,audience)));
 return <div className="club-grid">{shown.map(g=>{
  const audiences=AUDIENCES.filter(a=>(!audience||a===audience)&&serves(g,a));
  return <article data-gym className="rounded-2xl p-5 border flex flex-col gap-4" key={g.id}>
   <h3><LocalizedLink to={'/gyms/'+g.slug}>{g.name} ↗</LocalizedLink></h3>
   <p>{g.address}</p>
   {audiences.map(a=>{
    const byDay=groupByDay((g.slots||[]).filter(s=>s.audience===a));
    const days=DAYS.filter(d=>byDay[d].length);
    return <section key={a}>
     <h4 className="font-bold mb-2">{a==='children'?c.kids:c.adults}</h4>
     {days.length?<dl className="space-y-1 text-sm">{days.map(d=><div key={d} className="flex gap-3"><dt className="w-9 font-bold">{dayLabel(d,c.lang)}</dt><dd>{byDay[d].map(s=>`${s.start}–${s.end}`).join(', ')}</dd></div>)}</dl>
     :<Times gym={{...g,hasChildren:a==='children',hasAdults:a==='adults'}}/>}
    </section>})}
   <div className="mt-auto"><GymActions gym={g}/></div>
  </article>})}</div>
}
