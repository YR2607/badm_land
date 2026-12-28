import {Facebook,Instagram,Youtube} from 'lucide-react';
import type {ReactNode} from 'react';

const TikTok=({size=24}:{size?:number})=><svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.9 2h2.4c.2 1.4 1 2.7 2.2 3.6a7 7 0 0 0 2.5 1v2.3a9.2 9.2 0 0 1-4.7-1.5v6.5c0 3-2.4 5.5-5.5 5.5S5.3 17 5.3 14c0-3 2.4-5.4 5.4-5.4c.3 0 .6 0 .9.1v2.5a3 3 0 1 0 2.3 2.9V2z"/></svg>;

const PROFILES:{id:string;label:string;href:string;icon:(size:number)=>ReactNode}[]=[
 {id:'instagram',label:'Instagram',href:'https://www.instagram.com/altius.badminton/',icon:size=><Instagram size={size}/>},
 {id:'facebook',label:'Facebook',href:'https://www.facebook.com/profile.php?id=61562124174747',icon:size=><Facebook size={size}/>},
 {id:'tiktok',label:'TikTok',href:'https://www.tiktok.com/@badmintonmoldova',icon:size=><TikTok size={size}/>},
 {id:'youtube',label:'YouTube',href:'https://www.youtube.com/@Badminton_4Life',icon:size=><Youtube size={size}/>}
];

/** Club profiles; an address filled in Sanity (footer → social media) wins over the default. */
export const socialProfiles=(cms?:Record<string,string|undefined>|null)=>PROFILES.map(p=>({...p,href:cms?.[p.id]||p.href}));
