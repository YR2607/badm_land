import {useEffect,useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {CmsTrainer,fetchTrainers} from '../lib/cms';
import {useClub,useGyms} from '../lib/club';
import LocalizedLink from './LocalizedLink';
import {Times} from './Booking';
import TrainerCards from './TrainerCards';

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
 {!team&&<section aria-hidden="true" data-trainers-placeholder className="min-h-[892px] min-[901px]:min-h-[513px]"/>}
 {!!team?.length&&<section className="club-wrap strip"><h2><LocalizedLink to="/about#coaches">{c.coaches}</LocalizedLink></h2><TrainerCards trainers={team}/></section>}
 </>
}
