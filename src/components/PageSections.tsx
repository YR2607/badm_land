import sections from '../lib/page-sections.json';
import pages from '../lib/seo-pages.json';
import {programs} from '../lib/programs';
import {useClub} from '../lib/club';
import LocalizedLink from './LocalizedLink';

const RELATED={ru:'Смотрите также',ro:'Vezi și',en:'See also'};
type Path=typeof programs[number]|'/schedule';
const LINKED:Path[]=[...programs,'/schedule'];

// The same texts and links are written into the static HTML by scripts/prerender.mjs.
export default function PageSections({path}:{path:Path}){
 const {lang}=useClub();
 return <>
 <div data-page-sections className="mt-14 grid gap-x-10 gap-y-8 md:grid-cols-2">{sections[lang][path].map(s=>
  <section key={s.h}><h2 style={{fontSize:'1.5rem',lineHeight:1.2,margin:'0 0 .75rem'}}>{s.h}</h2><p className="text-gray-700 leading-relaxed">{s.p}</p></section>)}
 </div>
 <nav data-related aria-label={RELATED[lang]} className="mt-12">
  <p className="font-bold mb-3">{RELATED[lang]}</p>
  <div className="flex flex-wrap gap-2">{LINKED.filter(p=>p!==path).map(p=><LocalizedLink key={p} to={p} className="action secondary">{pages[lang][p].h1}</LocalizedLink>)}</div>
 </nav></>
}
