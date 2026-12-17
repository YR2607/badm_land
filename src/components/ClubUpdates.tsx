import {CmsHomePage} from '../lib/cms';
import {useClub} from '../lib/club';

export default function ClubUpdates({home}:{home:CmsHomePage|null}){
 const c=useClub();
 const reviews=home?.reviews?.filter(r=>r.text&&r.author);
 const events=home?.events?.filter(e=>e.title&&Date.parse(e.start)>=Date.now()).sort((a,b)=>a.start.localeCompare(b.start));
 if(!reviews?.length&&!events?.length)return null;
 const date=new Intl.DateTimeFormat(c.lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Chisinau'});
 return <section className="club-wrap strip"><h2>{c.life}</h2>
 <div className="club-grid">
 {events?.map(e=><article key={e.start+e.title} className="border-t pt-5"><time className="block text-red-700 font-bold mb-2" dateTime={e.start}>{date.format(new Date(e.start))}</time><h3>{e.title}</h3><p>{e.venue}</p></article>)}
 {reviews?.map(r=><figure className="rounded-xl bg-gray-100 p-6" key={r.author+r.text}><blockquote className="text-lg">{r.text}</blockquote><figcaption className="mt-4 font-bold">{r.author}</figcaption></figure>)}
 </div></section>
}
