import {useClub} from '../lib/club';
import Booking from './Booking';

const copy={
 ru:['Первое занятие — бесплатно','Ракетку на него тоже даём бесплатно. Возьмите воду и сменную обувь для зала.'],
 ro:['Prima ședință este gratuită','Îți dăm gratuit și racheta pentru ea. Ia cu tine apă și încălțăminte de sală.'],
 en:['Your first session is free','We also lend you a racket for it at no charge. Bring water and indoor shoes.']
};

export default function FirstVisit(){
 const c=useClub(),[title,text]=copy[c.lang];
 return <section data-first-visit className="first-visit"><div className="club-wrap">
 <h2 className="type-sub">{title}</h2><p>{text}</p><Booking/>
 </div></section>
}
