import {useEffect,useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {CmsTrainer,fetchTrainers,sized} from '../lib/cms';
import {useClub,useGyms} from '../lib/club';
import LocalizedLink from './LocalizedLink';
import {Times} from './Booking';

export default function ClubOverview(){
 const gyms=useGyms(),c=useClub();
 const [team,set]=useState<CmsTrainer[]|null>(null);
 useEffect(()=>{let active=true;fetchTrainers(c.lang).then(data=>{if(active)set(data)}).catch(()=>{if(active)set([])});return ()=>{active=false}},[c.lang]);
 return <>
 {/* Reserve the final height while CMS data loads so the sections below do not jump (CLS). */}
 {!gyms&&<section aria-hidden="true" className="bg-neutral-900 min-h-[837px] md:min-h-[478px]"/>}
 {!!gyms?.length&&<section className="bg-neutral-900 text-white"><div className="club-wrap strip">
 <h2>{c.schedule}</h2>
 <div className="club-grid">{gyms.map(g=><LocalizedLink className="gym-row" key={g.id} to={'/gyms/'+g.slug}>
 <h3>{g.name}</h3><p>{g.address}</p><Times gym={g}/><span>{c.details} <ArrowUpRight size={18}/></span>
 </LocalizedLink>)}</div></div></section>}
 {!team&&<section aria-hidden="true" className="min-h-[414px] md:min-h-[327px]"/>}
 {!!team?.length&&<section className="club-wrap strip"><h2>{c.coaches}</h2><div className="club-grid">{team.map(person=>
 <LocalizedLink to="/about#coaches" key={person.name} className="flex items-center gap-4 font-bold text-lg">
 {person.photo&&<img className="rounded-full w-20 h-20 object-cover" loading="lazy" src={sized(person.photo,180)} alt=""/>}{person.name}<ArrowUpRight size={18}/></LocalizedLink>)}</div></section>}
 </>
}
