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
const DAY_TOKEN=new RegExp(`(${RU})(?:\\s*[-–]\\s*(${RU}))?`,'g');
const TIME_RANGE=/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/g;
const pad=(h:string,m:string)=>h.padStart(2,'0')+':'+m;

export function parseLegacySchedule(raw:string,audience:Audience):Slot[]{
 const parts=(raw||'').split('|');
 const russian=parts.length===3?parts[0]:raw||'';
 const slots:Slot[]=[];
 for(const segment of russian.split(';')){
  const firstTime=segment.search(/\d{1,2}:\d{2}/);
  if(firstTime<0)continue;
  const days=new Set<Day>();
  for(const m of segment.slice(0,firstTime).matchAll(DAY_TOKEN)){
   const from=LABELS.ru.indexOf(m[1]),to=m[2]?LABELS.ru.indexOf(m[2]):from;
   if(to<from)continue;
   for(let i=from;i<=to;i++)days.add(DAYS[i]);
  }
  if(!days.size)continue;
  for(const t of segment.slice(firstTime).matchAll(TIME_RANGE))
   slots.push({audience,days:DAYS.filter(d=>days.has(d)),start:pad(t[1],t[2]),end:pad(t[3],t[4])});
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
