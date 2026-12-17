// Links for quick booking without a form. Nothing here stores or sends personal data.
import type {Audience,Lang} from './schedule';

const digits=(raw?:string)=>(raw||'').replace(/\D/g,'');

function moldova(raw?:string):string|null{
 // Drop "(0)" trunk markers and a leading 00 international prefix: "+373 (0) 69…", "00373 69…".
 const d=digits((raw||'').replace(/\(0\)/g,'')).replace(/^00/,'');
 if(/^373\d{8}$/.test(d))return d;
 if(/^3730\d{8}$/.test(d))return '373'+d.slice(4);
 if(/^0\d{8}$/.test(d))return '373'+d.slice(1);
 if(/^\d{8}$/.test(d))return '373'+d;
 return null;
}

/** Digits with country code and no plus, e.g. 37369509892. Unusable input falls back to `fallback`. */
export function normalizePhone(raw:string|undefined,fallback:string):string{
 return moldova(raw)||moldova(fallback)||digits(fallback);
}

const TEXT:Record<Lang,{hello:(name?:string)=>string;start:string;children:string;adults:string;gym:(g:string)=>string;trainer:(t:string)=>string}>={
 ru:{hello:n=>n?`Здравствуйте, ${n}!`:'Здравствуйте!',start:'Хочу записаться на тренировку по бадминтону',children:' для детей',adults:' для взрослых',gym:g=>` в зал «${g}»`,trainer:t=>` (тренер: ${t})`},
 ro:{hello:n=>n?`Bună ziua, ${n}!`:'Bună ziua!',start:'Vreau să mă înscriu la antrenamente de badminton',children:' pentru copii',adults:' pentru adulți',gym:g=>` în sala „${g}”`,trainer:t=>` (antrenor: ${t})`},
 en:{hello:n=>n?`Hello, ${n}!`:'Hello!',start:'I would like to sign up for badminton training',children:' for children',adults:' for adults',gym:g=>` at the “${g}” gym`,trainer:t=>` with coach ${t}`}
};

export function bookingText(lang:Lang,ctx:{gym?:string;audience?:Audience;trainer?:string;contact?:string}):string{
 const c=TEXT[lang];
 return c.hello(ctx.contact)+' '+c.start+(ctx.audience?c[ctx.audience]:'')+(ctx.gym?c.gym(ctx.gym):'')+(ctx.trainer?c.trainer(ctx.trainer):'')+'.';
}

export const whatsappUrl=(phone:string,text:string)=>`https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
export const viberUrl=(phone:string)=>`viber://chat?number=%2B${phone}`;

export function telegramUrl(handle:string,text:string):string|null{
 const name=handle.trim().replace(/^https?:\/\/(www\.)?t\.me\//i,'').replace(/^t\.me\//i,'').replace(/^@/,'').replace(/\/+$/,'');
 return /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(name)?`https://t.me/${name}?text=${encodeURIComponent(text)}`:null;
}

// Who answers each club number. A gym's own `contactName` from Sanity wins over this list.
const OWNERS:Record<string,string>={'37369509892':'Dumitru','37369111553':'Marian'};
export function contactName(phone:string|undefined,explicit?:string):string|undefined{
 return explicit?.trim()||OWNERS[normalizePhone(phone,'')];
}

export const CONTACT_LABEL:Record<Lang,string>={ru:'Контактное лицо',ro:'Persoană de contact',en:'Contact person'};
