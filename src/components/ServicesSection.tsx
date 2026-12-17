import LocalizedLink from './LocalizedLink';
import pages from '../lib/seo-pages.json';
import {programs} from '../lib/programs';
import {CmsHomePage} from '../lib/cms';
import {covers} from '../lib/covers';
import {useClub} from '../lib/club';
import Booking from './Booking';

export default function ServicesSection({cmsData}:{cmsData?:CmsHomePage['servicesSection']}){
 const c=useClub();
 if(!cmsData?.services?.length)return null;
 return <section className="club-wrap strip">
 <h2>{cmsData.title||c.training}</h2>
 <div className="club-grid">
 {cmsData.services.map((s,i)=><article key={s.title} className="sport-card">
 <img alt="" loading="lazy" src={(covers[s.icon]||[covers.kids,covers.adult,covers.court][i%3])+'?w=720&auto=format'}/>
 <div><h3>{s.title}</h3><p>{s.description}</p>
 <ul>{s.features?.map(f=><li key={f}>{f}</li>)}</ul>
 <Booking label={c.choose}/></div>
 </article>)}
 </div><nav className="flex gap-3 flex-wrap mt-7">{programs.map(path=><LocalizedLink className="action secondary" key={path} to={path}>{pages[c.lang][path].h1} ↗</LocalizedLink>)}</nav></section>
}
