import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {programs} from '../lib/programs';

type AnalyticsWindow=Window & {gtag?:(type:'event', name:string, params:Record<string,string>)=>void};

// Only route categories and the interface language. Never send telephone numbers or input values.
export default function ClubEvents(){
 const {pathname}=useLocation();
 useEffect(()=>{
 const [,language,category,detail]=pathname.split('/');
 const send=(name:string,channel?:string)=>(window as AnalyticsWindow).gtag?.('event',name,channel?{language,section:category||'home',channel}:{language,section:category||'home'});
 if(category==='gyms'&&detail)send('gym_view');
 if(programs.some(p=>p==='/'+category))send('service_view');
 function click(event:MouseEvent){
 if(!(event.target instanceof Element))return;
 const el=event.target.closest('a,button,summary');
 if(!el)return;
 if(el.matches('[data-book]'))send('booking_click');
 else if(el.matches('[data-messenger]'))send('messenger_click',el.getAttribute('data-messenger')||undefined);
 else if(el.matches('a[href^="tel:"]'))send('phone_click');
 else if(el.matches('[data-map],a[href*="maps.app.goo.gl"],a[href*="maps.google.com"]'))send('directions_click');
 else if(el.matches('dialog summary')&&!el.parentElement?.hasAttribute('open'))send('schedule_view');
 else if(el.matches('header a')&&el.getAttribute('href')?.split('/')[1]!==language)send('language_change');
 }
 document.addEventListener('click',click);
 return ()=>document.removeEventListener('click',click);
 },[pathname]);
 return null;
}
