import {programs} from '../lib/programs';
import Breadcrumbs from './Breadcrumbs';
import {usePathWithoutLang} from '../hooks/usePathWithoutLang';
import {covers,coverFocus,coverSizes,coverSrcSet,coverUrl} from '../lib/covers';
import {useClub} from '../lib/club';

export default function InnerHero({title,subtitle}:{title:string;subtitle?:string}){
 const path=usePathWithoutLang(),cover=covers[path]?path:['kids','adult','/services','court'][programs.findIndex(p=>p===path)],photo=covers[cover],c=useClub();
 return <section className={'inner-cover '+(!photo?'compact':'')}>
 {photo&&<img alt="" fetchPriority="high" decoding="async" src={coverUrl(photo,1280)} srcSet={coverSrcSet(photo)} sizes={coverSizes} style={{objectPosition:coverFocus[cover]}}/>}
 <div className="club-wrap relative">
 <Breadcrumbs items={programs.some(p=>p===path)?[{label:c.training,path:"/services"},{label:title}]:undefined} className="!bg-transparent !border-none !p-0" isDark/>
 <h1>{title}</h1>
 <p>{path==='/contact'?c.instruction:path==='/gyms'?c.hours:subtitle}</p>
 </div></section>
}
