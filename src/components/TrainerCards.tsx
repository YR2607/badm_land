import {CmsTrainer,sized} from '../lib/cms';
import {useClub} from '../lib/club';
import Booking from './Booking';

// Each card opens the booking dialog scoped to the trainer's gyms (all gyms when the trainer has none).
export default function TrainerCards({trainers}:{trainers:CmsTrainer[]}){
 const c=useClub();
 return <div className="club-grid">{trainers.map(t=>
 <article data-trainer key={t.id||t.name} className="rounded-2xl p-5 border flex flex-col gap-3">
 <div className="flex items-center gap-4">
 {t.photo&&<img className="rounded-full w-20 h-20 object-cover shrink-0" loading="lazy" width={80} height={80} src={sized(t.photo,180)} alt=""/>}
 <div><h3 className="!text-xl">{t.name}</h3>{t.specialization&&<p className="text-sm text-gray-600">{t.specialization}</p>}</div>
 </div>
 {t.experience&&<p className="text-sm font-bold">{t.experience}</p>}
 {!!t.gyms?.length&&<p className="text-sm text-gray-600">{t.gyms.map(g=>g.name).join(' · ')}</p>}
 <div className="mt-auto"><Booking label={c.book} gyms={t.gyms?.map(g=>g.slug)} trainer={t.name}/></div>
 </article>)}</div>
}
