import {test,expect} from '@playwright/test';
import {normalizePhone,bookingText,whatsappUrl,viberUrl,telegramUrl,contactName} from '../src/lib/messengers';

test.beforeEach(async ({},info)=>{test.skip(info.project.name!=='desktop')});
const FALLBACK='+373 69 509 892';

test('normalizes Moldovan phone formats',()=>{
 for(const raw of ['+373 69 509 892','37369509892','069509892','373-69-509-892'])expect(normalizePhone(raw,FALLBACK)).toBe('37369509892');
});
test('unusable phones fall back to the club phone',()=>{
 for(const raw of ['','abc',undefined])expect(normalizePhone(raw,FALLBACK)).toBe('37369509892');
});
test('whatsapp url encodes the text',()=>{
 const text='Salut & «Altius» ăîșț';
 expect(whatsappUrl('37369509892',text)).toBe('https://wa.me/37369509892?text='+encodeURIComponent(text));
});
test('viber url opens the chat',()=>{
 expect(viberUrl('37369509892')).toBe('viber://chat?number=%2B37369509892');
});
test('telegram url accepts handle forms and rejects junk',()=>{
 for(const h of ['@altius_md','altius_md','https://t.me/altius_md'])expect(telegramUrl(h,'Hi')).toBe('https://t.me/altius_md?text=Hi');
 expect(telegramUrl('not valid!','Hi')).toBeNull();
});
test('booking text names the gym, audience and trainer',()=>{
 const ru=bookingText('ru',{gym:'Altius',audience:'children',trainer:'Ксения'});
 expect(ru).toContain('Altius');expect(ru).toContain('дет');expect(ru).toContain('Ксения');
 expect(bookingText('en',{}).length).toBeGreaterThan(5);
});

test('phone formats with a trunk zero in brackets or 00 prefix normalize',()=>{
 for(const raw of ['+373 (0) 69 509 892','00373 69 509 892','+373 (069) 509 892'])expect(normalizePhone(raw,'+373 22 000 000')).toBe('37369509892');
});
test('telegram url tolerates a trailing slash',()=>{
 expect(telegramUrl('https://t.me/altius_md/','Hi')).toBe('https://t.me/altius_md?text=Hi');
});
test('prefilled text uses a neutral coach label that works for any name',()=>{
 expect(bookingText('ru',{trainer:'Ксения Гуцу'})).toContain('тренер: Ксения Гуцу');
 expect(bookingText('ro',{trainer:'Xenia Gutu'})).toContain('antrenor: Xenia Gutu');
 expect(bookingText('ru',{trainer:'Ксения Гуцу'})).not.toContain('к тренеру');
});

test('known phone numbers belong to their contact person',()=>{
 expect(contactName('+37369509892')).toBe('Dumitru');
 expect(contactName('+373 69 111 553')).toBe('Marian');
 expect(contactName('069111553')).toBe('Marian');
 expect(contactName('+37322000000')).toBeUndefined();
 expect(contactName('+37322000000','Ion')).toBe('Ion');
});
test('greeting names the contact person when known',()=>{
 expect(bookingText('ru',{contact:'Marian'})).toMatch(/^Здравствуйте, Marian!/);
 expect(bookingText('ro',{contact:'Marian'})).toMatch(/^Bună ziua, Marian!/);
 expect(bookingText('en',{contact:'Marian'})).toMatch(/^Hello, Marian!/);
 expect(bookingText('ru',{})).toMatch(/^Здравствуйте!/);
});
