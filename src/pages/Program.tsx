import {programs} from '../lib/programs';
import pages from '../lib/seo-pages.json';
import InnerHero from '../components/InnerHero';
import SEO from '../components/SEO';
import {useClub,useGyms} from '../lib/club';
import Booking,{GymActions, Times} from '../components/Booking';
import PageSections from '../components/PageSections';
import LocalizedLink from '../components/LocalizedLink';

export default function Program({path}:{path:typeof programs[number]}){
 const c=useClub(),gyms=useGyms(),page=pages[c.lang][path];
 const group=path===programs[0]?'children':path===programs[1]?'adults':null;
 return <>
 <SEO title={page.title} description={page.desc} image="https://altius.md/og-services.jpg"/>
 <InnerHero title={page.h1} subtitle={page.desc}/>
 <section className="club-wrap strip">
 <p className="text-xl max-w-3xl mb-6">{page.body}</p>
 <Booking/>
 <h2 className="mt-14">{group?c.schedule:c.choose}</h2>
 <div className="club-grid">{gyms?.filter(g=>!group||((group==='children'?g.hasChildren:g.hasAdults)??!!g.schedule?.[group])).map(g=>
 <article className="rounded-2xl p-5 border flex flex-col gap-4" key={g.id}>
 <h3><LocalizedLink to={'/gyms/'+g.slug}>{g.name} ↗</LocalizedLink></h3>
 <p>{g.address}</p>
 {group&&<Times gym={{...g,schedule:{[group]:g.schedule?.[group]},slots:g.slots?.filter(s=>s.audience===group)}}/>}
 <div className="mt-auto"><GymActions gym={g}/></div>
 </article>)}</div>
 <PageSections path={path}/>
 </section></>
}
