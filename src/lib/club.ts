import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { CmsGym, fetchGyms } from './cms';

const copy = {
  ro: ['Înscrie-te','Alege sala','Sună','Traseu','Joacă','badminton','Antrenamente pentru copii și adulți în Chișinău. De la primii pași până la competiții.','Copii','Adulți','La cerere','Antrenorii noștri','Închide','Program și înscriere','Sună la sala aleasă pentru a confirma locul și ora antrenamentului.','Vezi sala','Programul diferă în funcție de sală.','În grup sau individual','Antrenamente','Din club'],
  ru: ['Записаться','Выбрать зал','Позвонить','Маршрут','Играй в','бадминтон','Тренировки для детей и взрослых в Кишинёве. От первых ударов до соревнований.','Дети','Взрослые','По договорённости','Наши тренеры','Закрыть','Расписание и запись','Позвоните в выбранный зал, чтобы уточнить время и наличие мест.','О зале','У каждого зала своё расписание.','В группе или индивидуально','Тренировки','Жизнь клуба'],
  en: ['Sign up','Choose a gym','Call','Directions','Play','badminton','Training for children and adults in Chișinău. From your first rally to tournament play.','Children','Adults','By arrangement','Our coaches','Close','Schedule and sign-up','Call your chosen gym to confirm the time and availability.','View gym','Each gym has its own schedule.','Group and individual sessions','Training','Club life']
};

export function useClub(){
 const {i18n}=useTranslation();
 const lang:keyof typeof copy=i18n.language==='ru'||i18n.language==='en'?i18n.language:'ro';
 const [book,choose,call,route,lead,sport,description,kids,adults,arrange,coaches,close,schedule,instruction,details,hours,formats,training,life]=copy[lang];
 return {lang:lang as keyof typeof copy,book,choose,call,route,lead,sport,description,kids,adults,arrange,coaches,close,schedule,instruction,details,hours,formats,training,life};
}

export function useGyms(){
 const {lang}=useClub();
 const [gyms,set]=useState<CmsGym[]>();
 useEffect(()=>{let active=true; set(undefined);fetchGyms(lang).then(data=>{if(active)set(data)}).catch(()=>{if(active)set([])});return ()=>{active=false}},[lang]);
 return gyms;
}
export const clubPhone='+37369509892';
export const tel=(value:string)=>'tel:'+value.replace(/[^+0-9]/g,'');
export const directions=(gym:CmsGym)=>gym.mapUrl || 'https://maps.google.com/?q='+encodeURIComponent(gym.address||gym.name);
export function timetable(raw:string,lang:'ru'|'en'|'ro'){
 const times=raw.split('|');
 const value=(times.length===3?times[{ru:0,ro:1,en:2}[lang]]:raw).trim();
 if(lang==='ru')return value;
 return value.replace(/Пн-Пт/g,lang==='ro'?'Lu–Vi':'Mon–Fri').replace(/Сб-Вс/g,lang==='ro'?'Sâ–Du':'Sat–Sun').replace(/По договоренности/i,copy[lang][9]);
}
