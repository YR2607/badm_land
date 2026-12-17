import {programs} from '../lib/programs';
import Breadcrumbs from './Breadcrumbs';
import {usePathWithoutLang} from '../hooks/usePathWithoutLang';
import {covers} from '../lib/covers';
import {useClub} from '../lib/club';

export default function InnerHero({title,subtitle}:{title:string;subtitle?:string}){
 const path=usePathWithoutLang(),photo=covers[path]||covers[['kids','adult','/services','court'][programs.findIndex(p=>p===path)]],c=useClub();
 return <section className={'inner-cover '+(!photo?'compact':'')}>
 {photo&&<img alt="" src={photo+'?w=1280&auto=format'} srcSet={[640,1000,1600].map(w=>photo+'?auto=format&w='+w+' '+w+'w').join(',')} sizes="(max-width:768px) 100vw, 70vw"/>}
 <div className="club-wrap relative">
 <Breadcrumbs items={programs.some(p=>p===path)?[{label:c.training,path:"/services"},{label:title}]:undefined} className="!bg-transparent !border-none !p-0" isDark/>
 <h1>{title}</h1>
 <p>{path==='/contact'?c.instruction:path==='/gyms'?c.hours:subtitle}</p>
 </div></section>
}
