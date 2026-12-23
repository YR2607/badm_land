import {useSearchParams} from 'react-router-dom';
import pages from '../lib/seo-pages.json';
import InnerHero from '../components/InnerHero';
import SEO from '../components/SEO';
import ScheduleView from '../components/ScheduleView';
import PageSections from '../components/PageSections';
import Booking from '../components/Booking';
import {clubPhone,tel,useClub,useGyms} from '../lib/club';
import {ALL,Audience} from '../lib/schedule';

const AUDIENCES:Audience[]=['children','adults'];

export default function Schedule(){
 const c=useClub(),gyms=useGyms(),page=pages[c.lang]['/schedule'],[params,setParams]=useSearchParams();
 const audience=AUDIENCES.find(a=>a===params.get('for'));
 const gym=gyms?.find(g=>g.slug===params.get('gym'))?.slug;
 const set=(key:'for'|'gym',value?:string)=>{const next=new URLSearchParams(params);if(value)next.set(key,value);else next.delete(key);setParams(next,{replace:true})};
 const chip=(active:boolean)=>'action '+(active?'':'secondary');
 return <>
 <SEO title={page.title} description={page.desc} image="https://altius.md/og-gyms.jpg"/>
 <InnerHero title={page.h1} subtitle={page.desc}/>
 <section className="club-wrap strip">
  <p className="text-xl max-w-3xl mb-6">{page.body}</p>
  {!!gyms?.length&&<div className="flex flex-col gap-3 mb-8">
   <div className="flex flex-wrap gap-2" role="group" aria-label={c.schedule}>
    <button type="button" aria-pressed={!audience} className={chip(!audience)} onClick={()=>set('for')}>{ALL[c.lang].all}</button>
    {AUDIENCES.map(a=><button type="button" key={a} aria-pressed={audience===a} className={chip(audience===a)} onClick={()=>set('for',a)}>{a==='children'?c.kids:c.adults}</button>)}
   </div>
   <div className="flex flex-wrap gap-2" role="group" aria-label={c.choose}>
    <button type="button" aria-pressed={!gym} className={chip(!gym)} onClick={()=>set('gym')}>{ALL[c.lang].allGyms}</button>
    {gyms.map(g=><button type="button" key={g.id} aria-pressed={gym===g.slug} className={chip(gym===g.slug)} onClick={()=>set('gym',g.slug)}>{g.name}</button>)}
   </div>
  </div>}
  <h2 className="sr-only">{c.choose}</h2>
  {gyms?.length?<ScheduleView gyms={gyms} gym={gym} audience={audience}/>
   :gyms?<a href={tel(clubPhone)} className="action">{c.call} {clubPhone}</a>:null}
  <div className="mt-10"><Booking/></div>
  <PageSections path="/schedule"/>
 </section></>
}
