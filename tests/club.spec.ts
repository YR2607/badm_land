import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{
 await page.route(/googletagmanager|facebook\.net|tiktok\.com/,r=>r.abort());
});
test('Choose a gym and call, then return with Escape',async({page})=>{
 await page.goto('/ro');
 await page.locator('main [data-book]').first().click();
 const dialog=page.getByRole('dialog');
 await expect(dialog.locator('summary')).toHaveCount(3,{timeout:15000});
 await dialog.locator('summary').first().click();
 await expect(dialog.locator('a[href^="tel:"]').first()).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden();
 await expect(page.locator('main [data-book]').first()).toBeFocused();
});
test('Mobile menu and language switch',async({page},info)=>{
 test.skip(info.project.name!=='phone');
 await page.goto('/ro/contact');
 const button=page.locator('[aria-controls="mobile-nav"]');
 await expect(button).toBeVisible();
 await button.focus();await page.keyboard.press('Tab');
 expect(await page.evaluate(()=>!!document.activeElement?.closest('#mobile-nav'))).toBe(false);
 await button.click();await page.locator('#mobile-nav a[href="/ru/contact"]').click();
 await expect(page).toHaveURL(/ru\/contact$/);
 await expect(page.locator('main a[href^="tel:"]').first()).toBeInViewport();
});
test('Mobile menu is keyboard and screen reader accessible',async({page},info)=>{
 test.skip(info.project.name!=='phone');
 await page.goto('/ro/contact');
 const button=page.locator('[aria-controls="mobile-nav"]');
 await expect(button).toHaveAttribute('aria-expanded','false');
 await expect(page.locator('#mobile-nav')).toBeHidden();
 await button.focus();await page.keyboard.press('Enter');
 await expect(button).toHaveAttribute('aria-expanded','true');
 await expect(page.getByRole('navigation',{name:'Meniu principal'})).toBeVisible();
 await expect(page.locator('#mobile-nav a[aria-current="page"]')).toHaveAttribute('href','/ro/contact');
 await page.keyboard.press('Escape');
 await expect(button).toHaveAttribute('aria-expanded','false');
 await expect(button).toBeFocused();
});
test('Club gallery opens and closes',async({page})=>{
 await page.goto('/ro/gallery');await page.locator('[data-album-cover]').first().click({timeout:12500});
 await page.locator('[data-post-photos] button').first().click({timeout:12500});
 await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toBeHidden();
});
test('Main heading and contacts survive a CMS outage',async({page})=>{
 await page.route(/\.sanity\.io/,r=>r.abort());await page.goto('/en');
 await expect(page.locator('h1')).toContainText(/badminton/i);
 await page.locator('main [data-book]').first().click();await expect(page.locator('dialog[open] a[href^="tel:"]')).toBeVisible();
});
for(const path of ['ro/services','en/gyms','ru/contact','ro/gyms/club-sportiv-altius','ro/badminton-copii','ru/badminton-adulti','en/inchiriere-teren','ro/antrenamente-individuale']){
 test(path,async({page})=>{
 await page.goto('/'+path);
 await expect(page.locator('h1')).toBeVisible({timeout:12000});
 await expect(page.locator('footer a[href^="tel:"]')).toBeVisible({timeout:12000});
 if(path.includes('club-sportiv'))await expect(page.locator('main')).toContainText('Sâ / Du: 10:00–12:00');
 if(path.includes('/services'))await expect(page.locator('article [data-book]').first()).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(await page.locator('main').innerText()).not.toMatch(/\d+\s*(?:MDL|лей|lei\b)|06:00-22:00/i);
 })
}
test('Map shows all club markers and opens directions',async({page})=>{
 await page.goto('/ro/contact');
 await page.locator('[data-club-map]').scrollIntoViewIfNeeded();
 const pins=page.locator('.venue-pin');
 await expect(pins).toHaveCount(3,{timeout:12000});
 await pins.first().click();
 await expect(page.locator('.leaflet-popup a[href^="https://maps.app.goo.gl"]')).toBeVisible();
});
test('Booking analytics omit player and contact details',async({page})=>{
 await page.goto('/ro');
 await page.evaluate(()=>{window['gtag']=(...args)=>window['lastEvent']=args});
 await page.locator('main [data-book]').first().click();
 expect(await page.evaluate(()=>window['lastEvent'])).toEqual(['event','booking_click',{language:'ro',section:'home'}]);
});
test('Gym page shows the structured schedule',async({page})=>{
 await page.goto('/ru/gyms/club-sportiv-altius');
 await expect(page.locator('main')).toContainText('Пн / Вт / Ср / Чт / Пт: 18:00–21:00',{timeout:15000});
});
test('Booking dialog links to the full schedule',async({page})=>{
 await page.goto('/ro');
 await page.locator('main [data-book]').first().click();
 await expect(page.getByRole('dialog').locator('a[href="/ro/schedule"]')).toBeVisible({timeout:15000});
});
test('Schedule page lists every gym with call and directions',async({page})=>{
 await page.goto('/ro/schedule');
 await expect(page.locator('[data-gym]')).toHaveCount(3,{timeout:15000});
 await expect(page.locator('[data-gym] a[href^="tel:"]')).toHaveCount(3);
 await expect(page.locator('[data-gym] a[target="_blank"]')).toHaveCount(3);
 await expect(page.locator('h1')).toHaveText('Orar');
 await expect(page.locator('main')).not.toContainText('schedule');
});
test('Schedule page filters by audience from the URL and from the buttons',async({page})=>{
 await page.goto('/ru/schedule?for=adults');
 await expect(page.locator('[data-gym]')).toHaveCount(2,{timeout:15000});
 await expect(page.locator('[data-gym]').filter({hasText:'18:00–21:00'})).toHaveCount(1);
 await page.getByRole('button',{name:'Дети'}).click();
 await expect(page).toHaveURL(/for=children/);
 await expect(page.locator('[data-gym]')).toHaveCount(2);
 await page.getByRole('button',{name:'Все'}).first().click();
 await expect(page.locator('[data-gym]')).toHaveCount(3);
});
test('Schedule page ignores invalid filters',async({page})=>{
 await page.goto('/en/schedule?gym=nonexistent&for=zzz');
 await expect(page.locator('[data-gym]')).toHaveCount(3,{timeout:15000});
 await expect(page.locator('h1')).toHaveText('Schedule');
});
test('Schedule page falls back to the club phone when the CMS is down',async({page})=>{
 await page.route(/\.sanity\.io/,r=>r.abort());await page.goto('/ru/schedule');
 await expect(page.locator('h1')).toHaveText('Расписание');
 await expect(page.locator('main a[href="tel:+37369509892"]')).toBeVisible();
});

test('Program pages show only their own group',async({page})=>{
 await page.goto('/ru/badminton-copii');
 const card=page.locator('article').filter({hasText:/altius/i}).first();
 await expect(card).toContainText('Сб',{timeout:15000});
 await expect(card).not.toContainText('Взрослые');
 await page.goto('/ru/badminton-adulti');
 const adults=page.locator('article').filter({hasText:/altius/i}).first();
 await expect(adults).toContainText('Пн',{timeout:15000});
 await expect(adults).not.toContainText('Дети');
});
async function openFirstGym(page){
 await page.locator('main [data-book]').first().click();
 const dialog=page.getByRole('dialog');
 await dialog.locator('summary').first().click({timeout:15000});
 return dialog;
}
test('Quick booking offers messenger links and no form',async({page})=>{
 await page.goto('/ro');
 const dialog=await openFirstGym(page);
 await expect(dialog.locator('a[href^="https://wa.me/"]').first()).toBeVisible();
 await expect(dialog.locator('a[href^="viber://chat"]').first()).toBeVisible();
 await expect(dialog.locator('form, input, textarea')).toHaveCount(0);
});
test('Quick booking audience chip changes the WhatsApp text',async({page})=>{
 await page.goto('/ro');
 const dialog=await openFirstGym(page);
 const link=dialog.locator('a[href^="https://wa.me/"]').first();
 await expect(link).not.toHaveAttribute('href',/copii/);
 await dialog.getByRole('button',{name:'Copii'}).click();
 await expect(link).toHaveAttribute('href',/text=.*copii/);
});
test('Quick booking still works when the CMS is down',async({page})=>{
 await page.route(/\.sanity\.io/,r=>r.abort());await page.goto('/ru');
 await page.locator('main [data-book]').first().click();
 const dialog=page.getByRole('dialog');
 await expect(dialog.locator('a[href="tel:+37369509892"]')).toBeVisible();
 await expect(dialog.locator('a[href^="https://wa.me/37369509892"]')).toBeVisible();
});
test('Messenger click analytics carry only the channel',async({page})=>{
 await page.goto('/ro');
 const dialog=await openFirstGym(page);
 await page.evaluate(()=>{window['gtag']=(...args)=>window['lastEvent']=args;document.addEventListener('click',e=>e.preventDefault(),true)});
 await dialog.locator('a[href^="https://wa.me/"]').first().click();
 expect(await page.evaluate(()=>window['lastEvent'])).toEqual(['event','messenger_click',{language:'ro',section:'home',channel:'whatsapp'}]);
});
// Same CDN the site reads from, so expectations match what visitors get right after publishing.
const SANITY='https://ctgwxc8c.apicdn.sanity.io/v2023-05-03/data/query/production?query=';
const fromSanity=async(request,groq:string)=>(await (await request.get(SANITY+encodeURIComponent(groq))).json()).result;
const trainersQuery='*[_type=="trainer"]{name,"gyms":count(*[_type=="gym" && references(^._id)])}';
test('Home shows a card for every trainer',async({page,request})=>{
 const trainers=await fromSanity(request,trainersQuery);
 test.skip(!trainers.length,'no trainers to show');
 await page.goto('/ru');
 await expect(page.locator('[data-trainer]')).toHaveCount(trainers.length,{timeout:15000});
 for(const t of trainers)await expect(page.locator('[data-trainer]').filter({has:page.getByRole('heading',{name:t.name,exact:true})})).toHaveCount(1);
});
test('Trainer booking is scoped to the trainer gyms and names the trainer',async({page,request})=>{
 const trainers=await fromSanity(request,trainersQuery),totalGyms=await fromSanity(request,'count(*[_type=="gym"])');
 test.skip(!trainers.length,'no trainers to book');
 await page.goto('/ru');
 await expect(page.locator('[data-trainer]').first()).toBeVisible({timeout:15000});
 for(const t of trainers){
  const card=page.locator('[data-trainer]').filter({has:page.getByRole('heading',{name:t.name,exact:true})});
  await card.locator('[data-book]').click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.locator('summary')).toHaveCount(t.gyms||totalGyms,{timeout:15000});
  await dialog.locator('summary').first().click();
  await expect(dialog.locator('a[href^="https://wa.me/"]').first()).toHaveAttribute('href',new RegExp(encodeURIComponent(t.name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  await page.keyboard.press('Escape');
 }
});
test('Gym page trainers can be booked for that gym only',async({page,request})=>{
 const slug=await fromSanity(request,'*[_type=="gym" && count(trainers[defined(@->_id)])>0][0].slug.current');
 test.skip(!slug,'no gym with trainers');
 await page.goto('/ru/gyms/'+slug);
 await page.locator('[data-trainer-booking] [data-book]').first().click({timeout:15000});
 await expect(page.getByRole('dialog').locator('summary')).toHaveCount(1,{timeout:15000});
});
test('Booking dialog does not offer the club phone while gyms are still loading',async({page})=>{
 await page.route(/ctgwxc8c\.api(cdn)?\.sanity\.io.*gym/,async route=>{await new Promise(r=>setTimeout(r,2500));await route.continue()});
 await page.goto('/ru');
 await page.locator('main [data-book]').first().click();
 await page.waitForTimeout(600);
 await expect(page.getByRole('dialog').locator('a[href^="https://wa.me/37369509892"]')).toHaveCount(0);
});
test('Trainer booking button names the trainer and the dialog shows who was picked',async({page,request})=>{
 const trainers=await fromSanity(request,trainersQuery);
 test.skip(!trainers.length,'no trainers');
 await page.goto('/ru');
 const card=page.locator('[data-trainer]').filter({has:page.getByRole('heading',{name:trainers[0].name,exact:true})}).first();
 await expect(card).toBeVisible({timeout:15000});
 await expect(card.getByRole('button',{name:new RegExp('Записаться.*'+trainers[0].name)})).toBeVisible();
 await card.locator('[data-book]').click();
 await expect(page.getByRole('dialog').getByText(trainers[0].name,{exact:true})).toBeVisible();
});
for(const width of [412,960,1440])test(`Home reserves the trainers section height at ${width}px`,async({page,request},info)=>{
 test.skip(info.project.name!=='desktop');
 const trainers=await fromSanity(request,trainersQuery);
 test.skip(trainers.length!==1,'reserved height is tuned for the one published trainer');
 await page.setViewportSize({width,height:900});
 await page.route(/ctgwxc8c\.api(cdn)?\.sanity\.io.*trainer/,async route=>{await new Promise(r=>setTimeout(r,2000));await route.continue()});
 await page.goto('/ru');
 const placeholder=page.locator('[data-trainers-placeholder]');
 await expect(placeholder).toBeAttached();
 const before=(await placeholder.boundingBox())!.height;
 await expect(page.locator('[data-trainer]').first()).toBeVisible({timeout:15000});
 const after=(await page.locator('[data-trainer]').first().locator('xpath=ancestor::section[1]').boundingBox())!.height;
 expect(Math.abs(before-after)).toBeLessThan(60);
});

test('Viber link opens in the same tab so a missing app does not leave an empty tab',async({page})=>{
 await page.goto('/ro');
 const dialog=await openFirstGym(page);
 const viber=dialog.locator('a[href^="viber://chat"]').first();
 await expect(viber).toBeVisible();
 await expect(viber).not.toHaveAttribute('target','_blank');
 await expect(dialog.locator('a[href^="https://wa.me/"]').first()).toHaveAttribute('target','_blank');
});
test('Audience chips have their own label and narrow the gyms and times shown',async({page,request})=>{
 const gyms=await fromSanity(request,'*[_type=="gym"]{hasChildren,hasAdults}');
 const kidsGyms=gyms.filter(g=>g.hasChildren!==false).length;
 await page.goto('/ro');
 await page.locator('main [data-book]').first().click();
 const dialog=page.getByRole('dialog');
 await expect(dialog.locator('summary').first()).toBeVisible({timeout:15000});
 await expect(dialog.getByRole('group',{name:'Pentru cine'})).toBeVisible();
 await dialog.getByRole('button',{name:'Copii'}).click();
 await expect(dialog.locator('summary')).toHaveCount(kidsGyms);
 await dialog.locator('summary').first().click();
 await expect(dialog.locator('strong',{hasText:'Adulți'})).toHaveCount(0);
});
test('Home links the trainers heading to the About page coaches',async({page})=>{
 await page.goto('/ru');
 await expect(page.locator('main a[href="/ru/about#coaches"]').first()).toBeVisible({timeout:15000});
});

test('Booking dialog shows who answers each number and greets them in the message',async({page,request})=>{
 const owners={'+37369509892':'Dumitru','+37369111553':'Marian'};
 const gyms=await fromSanity(request,'*[_type=="gym"]{name,phone}');
 await page.goto('/ro');
 await page.locator('main [data-book]').first().click();
 const dialog=page.getByRole('dialog');
 await expect(dialog.locator('summary')).toHaveCount(gyms.length,{timeout:15000});
 for(const g of gyms){
  const name=owners[(g.phone||'').replace(/\s/g,'')];
  if(!name)continue;
  const block=dialog.locator('details').filter({has:page.locator('summary',{hasText:g.name})});
  await block.locator('summary').click();
  await expect(block).toContainText(name);
  await expect(block.locator('a[href^="https://wa.me/"]')).toHaveAttribute('href',new RegExp('text=.*'+name));
 }
});
test('Home reserves the height remembered from the last visit',async({page},info)=>{
 test.skip(info.project.name!=='desktop');
 await page.setViewportSize({width:1440,height:900});
 await page.addInitScript(()=>localStorage.setItem('altius:trainers-h:ru:wide','777'));
 await page.route(/ctgwxc8c\.api(cdn)?\.sanity\.io.*trainer/,async route=>{await new Promise(r=>setTimeout(r,2000));await route.continue()});
 await page.goto('/ru');
 const placeholder=page.locator('[data-trainers-placeholder]');
 await expect(placeholder).toBeAttached();
 expect(Math.round((await placeholder.boundingBox())!.height)).toBe(777);
});
test('Home remembers the trainers section height for the next visit',async({page},info)=>{
 test.skip(info.project.name!=='desktop');
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/ru');
 await expect(page.locator('[data-trainer]').first()).toBeVisible({timeout:15000});
 const real=Math.round((await page.locator('[data-trainer]').first().locator('xpath=ancestor::section[1]').boundingBox())!.height);
 const saved=Number(await page.evaluate(()=>localStorage.getItem('altius:trainers-h:ru:wide')));
 expect(Math.abs(saved-real)).toBeLessThanOrEqual(2);
});
const gymPhones='*[_type=="gym" && defined(phone)]{"slug":slug.current,phone,contactName}';
const OWNER:Record<string,string>={'37369509892':'Dumitru','37369111553':'Marian'};
const nameFor=(g:{phone:string;contactName?:string})=>g.contactName?.trim()||OWNER[g.phone.replace(/\D/g,'').replace(/^3730/,'373')];
test('Contact page shows who answers each phone',async({page,request})=>{
 const gyms=(await fromSanity(request,gymPhones)).filter(nameFor);
 test.skip(!gyms.length,'no gym with a known contact person');
 await page.goto('/ru/contact');
 await expect(page.locator('[data-contact-name]').first()).toBeVisible({timeout:15000});
 for(const g of gyms)await expect(page.locator(`a[href="tel:${g.phone}"] ~ [data-contact-name], [data-contact-name]:near(a[href="tel:${g.phone}"])`).filter({hasText:nameFor(g)}).first()).toBeVisible();
 await expect(page.locator('[data-club-phone-name]')).toContainText('Dumitru');
});
test('Gym page shows who answers the phone',async({page,request})=>{
 const g=(await fromSanity(request,gymPhones)).find(nameFor);
 test.skip(!g,'no gym with a known contact person');
 await page.goto('/ru/gyms/'+g.slug);
 await expect(page.locator('[data-contact-name]').first()).toContainText(nameFor(g)!,{timeout:15000});
});
const PROGRAMS=['/badminton-copii','/badminton-adulti','/antrenamente-individuale','/inchiriere-teren'];
for(const path of [...PROGRAMS,'/schedule'])test(`${path} explains the topic and links to the related pages`,async({page})=>{
 await page.goto('/ru'+path);
 await expect(page.locator('[data-page-sections] h2').first()).toBeVisible({timeout:15000});
 expect(await page.locator('[data-page-sections] h2').count()).toBeGreaterThanOrEqual(3);
 for(const other of [...PROGRAMS,'/schedule'].filter(p=>p!==path))await expect(page.locator(`[data-related] a[href="/ru${other}"]`)).toHaveCount(1);
 await expect(page.locator(`[data-related] a[href="/ru${path}"]`)).toHaveCount(0);
});
for(const path of ['/badminton-copii','/badminton-adulti'])test(`${path} says the first session and its racket are free`,async({page})=>{
 await page.goto('/ru'+path);
 await expect(page.locator('main')).toContainText('Первое занятие бесплатное, ракетку на него тоже даём бесплатно.',{timeout:15000});
});
test('Court rental page says rackets are free the first time',async({page})=>{
 await page.goto('/ru/inchiriere-teren');
 await expect(page.locator('main')).toContainText('В первый раз ракетки даём бесплатно.',{timeout:15000});
});
test('Services FAQ says rackets are free for the first session only',async({page})=>{
 await page.goto('/ru/services');
 await expect(page.locator('main')).toContainText('Нужно ли свое оборудование?',{timeout:15000});
 await page.getByText('Нужно ли свое оборудование?').click();
 await expect(page.locator('main')).toContainText('На первое занятие ракетку даём бесплатно');
});
