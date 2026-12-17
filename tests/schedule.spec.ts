import {test,expect} from '@playwright/test';
import {parseLegacySchedule,summarizeSlots,groupByDay} from '../src/lib/schedule';

test.beforeEach(async ({},info)=>{test.skip(info.project.name!=='desktop')});
const THREE='Пн / Ср / Пт: 15:30–17:00, 17:00–18:30 ; Сб / Вс: 09:00–11:00  |  Luni / Miercuri / Vineri: 15:30–17:00, 17:00–18:30 ;Sâmbătă / Duminică: 09:00–11:00  | Mon / Wed / Fri: 15:30–17:00, 17:00–18:30 ; Sat / Sun: 09:00–11:00';
const MWF=['mon','wed','fri'];

test('parses a weekday range with hyphens',()=>{
 expect(parseLegacySchedule('Пн-Пт 18:00-21:00','adults')).toEqual([{audience:'adults',days:['mon','tue','wed','thu','fri'],start:'18:00',end:'21:00'}]);
});
test('parses the Russian part of a three-language string',()=>{
 const slots=parseLegacySchedule(THREE,'children');
 expect(slots).toEqual([
  {audience:'children',days:MWF,start:'15:30',end:'17:00'},
  {audience:'children',days:MWF,start:'17:00',end:'18:30'},
  {audience:'children',days:['sat','sun'],start:'09:00',end:'11:00'}]);
});
test('parses weekend range',()=>{
 expect(parseLegacySchedule('Сб-Вс 10:00-12:00','children')).toEqual([{audience:'children',days:['sat','sun'],start:'10:00',end:'12:00'}]);
});
test('by-arrangement, empty and junk give no slots',()=>{
 for(const raw of ['По договоренности','','abc'])expect(parseLegacySchedule(raw,'adults')).toEqual([]);
});
test('summarizes merged days per language',()=>{
 const slots=parseLegacySchedule(THREE,'children');
 expect(summarizeSlots(slots,'ru')).toBe('Пн / Ср / Пт: 15:30–17:00, 17:00–18:30; Сб / Вс: 09:00–11:00');
 expect(summarizeSlots(slots,'en')).toBe('Mon / Wed / Fri: 15:30–17:00, 17:00–18:30; Sat / Sun: 09:00–11:00');
 expect(summarizeSlots(slots,'ro')).toBe('Lu / Mi / Vi: 15:30–17:00, 17:00–18:30; Sâ / Du: 09:00–11:00');
});
test('groups by day sorted by start',()=>{
 const byDay=groupByDay([{audience:'children',days:['mon'],start:'17:00',end:'18:30'},{audience:'children',days:['mon'],start:'15:30',end:'17:00'}]);
 expect(byDay.mon.map(s=>s.start)).toEqual(['15:30','17:00']);
 expect(byDay.tue).toEqual([]);
});
