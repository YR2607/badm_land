export type Day='mon'|'tue'|'wed'|'thu'|'fri'|'sat'|'sun';
export type Audience='children'|'adults';
export type Lang='ro'|'ru'|'en';
export type Slot={audience:Audience;days:Day[];start:string;end:string;group?:string};

export const DAYS:Day[]=['mon','tue','wed','thu','fri','sat','sun'];
const LABELS:Record<Lang,string[]>={
 ru:['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],
 en:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
 ro:['Lu','Ma','Mi','Jo','Vi','Sâ','Du']
};
export const dayLabel=(day:Day,lang:Lang)=>LABELS[lang][DAYS.indexOf(day)];

const RU=LABELS.ru.join('|');
const DAY=`(?<!\\p{L})(${RU})(?!\\p{L})`;
const TOKEN=new RegExp(`${DAY}(?:\\s*[-–]\\s*(${RU})(?!\\p{L}))?|(\\d{1,2})[:.](\\d{2})\\s*[-–]\\s*(\\d{1,2})[:.](\\d{2})`,'giu');
const RU_LOWER=LABELS.ru.map(d=>d.toLowerCase());
const validClock=(h:string,m:string)=>+h<=23&&+m<=59;
const pad=(h:string,m:string)=>h.padStart(2,'0')+':'+m;

export function parseLegacySchedule(raw:string,audience:Audience):Slot[]{
 const parts=(raw||'').split('|');
 const russian=parts.length>1?parts[0]:raw||'';
 const slots:Slot[]=[];
 let days=new Set<Day>(),seenTime=false;
 for(const m of russian.matchAll(TOKEN)){
  if(m[1]){
   if(seenTime){days=new Set();seenTime=false}
   const from=RU_LOWER.indexOf(m[1].toLowerCase()),to=m[2]?RU_LOWER.indexOf(m[2].toLowerCase()):from;
   for(let i=from;;i=(i+1)%7){days.add(DAYS[i]);if(i===to)break}
  }else{
   seenTime=true;
   if(days.size&&validClock(m[3],m[4])&&validClock(m[5],m[6]))
    slots.push({audience,days:DAYS.filter(d=>days.has(d)),start:pad(m[3],m[4]),end:pad(m[5],m[6])});
  }
 }
 return slots;
}

export function summarizeSlots(slots:Slot[],lang:Lang):string{
 const byDays=new Map<string,string[]>();
 for(const s of slots){
  const key=s.days.map(d=>dayLabel(d,lang)).join(' / ');
  byDays.set(key,[...(byDays.get(key)||[]),`${s.start}–${s.end}`]);
 }
 return [...byDays].map(([days,times])=>`${days}: ${times.join(', ')}`).join('; ');
}

export function groupByDay(slots:Slot[]):Record<Day,Slot[]>{
 const out=Object.fromEntries(DAYS.map(d=>[d,[] as Slot[]])) as Record<Day,Slot[]>;
 for(const s of slots)for(const d of s.days)out[d].push(s);
 for(const d of DAYS)out[d].sort((a,b)=>a.start.localeCompare(b.start));
 return out;
}

type LegacyBlock={title?:string;times?:string;details?:string};
export type GymScheduleSource={
 slots?:Slot[];
 hasChildren?:boolean;
 hasAdults?:boolean;
 schedule?:{children?:LegacyBlock;adults?:LegacyBlock};
};

export function slotsFromGym(g:GymScheduleSource):Slot[]{
 if(g.slots?.length)return g.slots;
 const out:Slot[]=[];
 if(g.hasChildren!==false)out.push(...parseLegacySchedule(g.schedule?.children?.times||'','children'));
 if(g.hasAdults!==false)out.push(...parseLegacySchedule(g.schedule?.adults?.times||'','adults'));
 return out;
}

export const FULL_SCHEDULE:Record<Lang,string>={ru:'Всё расписание',ro:'Tot programul',en:'Full schedule'};
export const ALL:Record<Lang,{all:string;allGyms:string}>={ru:{all:'Все',allGyms:'Все залы'},ro:{all:'Toți',allGyms:'Toate sălile'},en:{all:'All',allGyms:'All gyms'}};
