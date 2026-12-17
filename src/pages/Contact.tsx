import {clubPhone,tel,useClub} from '../lib/club';
import {CONTACT_LABEL,contactName} from '../lib/messengers';
import { lazy,Suspense,type FC,type ReactNode, useEffect, useRef, useState } from 'react';
import { MapPin, Phone, Mail, Clock, ExternalLink } from 'lucide-react';
import { isCmsEnabled, fetchContactHero, type CmsHero, fetchContactInfo, type CmsContactInfo, fetchContactGymsCards, type CmsContactGymCard } from '../lib/cms';
import { addCmsDevMarkers } from '../utils/cmsDevMarker';
import { useTranslation } from 'react-i18next';
import SEO from '../components/SEO';
import JsonLd from '../components/JsonLd';
import { canonicalUrl } from '../lib/seo';
import InnerHero from '../components/InnerHero';

const GymMap=lazy(()=>import('../components/GymMap'));
// Mounts children only once the box is near the viewport, so the map and its tiles never compete with the first screen.
function WhenVisible({className,children}:{className:string;children:ReactNode}){
  const ref=useRef<HTMLDivElement>(null);
  const [seen,setSeen]=useState(false);
  useEffect(()=>{
    const el=ref.current;
    if(!el||seen)return;
    const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setSeen(true);io.disconnect()}},{rootMargin:'300px'});
    io.observe(el);
    return ()=>io.disconnect();
  },[seen]);
  return <div ref={ref} data-club-map className={className}>{seen&&children}</div>;
}
const Contact: FC = () => {
  const { t, i18n } = useTranslation();
  const { lang } = useClub()
  const [heroData, setHeroData] = useState<CmsHero | null>(null);
  const [contactCms, setContactCms] = useState<CmsContactInfo | null>(null);
  const [contactGyms, setContactGyms] = useState<CmsContactGymCard[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      if (!isCmsEnabled) {
        setLoading(false);
        return;
      }
      try {
        const [hero, contactInfo, gymsCards] = await Promise.all([
          fetchContactHero(i18n.language as string),
          fetchContactInfo(),
          fetchContactGymsCards(i18n.language as string)
        ]);
        if (hero) setHeroData(addCmsDevMarkers(hero));
        if (contactInfo) setContactCms(addCmsDevMarkers(contactInfo));
        if (gymsCards?.length) setContactGyms(addCmsDevMarkers(gymsCards));
      } finally {
        setLoading(false);
      }
    })();
  }, [i18n.language]);


  const contacts=contactCms?.contacts||[];
  const phone=contacts.find(c=>c.type==='phone')?.value||clubPhone;
  const mail=contacts.find(c=>c.type==='email')?.value;
  return (
    <div className="min-h-screen bg-zenith-white">
      <SEO
        title={`Altius — ${t('navigation.contacts')}`}
        description={t('contact.heroDescription')}
        image="https://altius.md/og-contact.jpg"
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsActivityLocation",
          "name": "Altius Badminton Club",
          "url": canonicalUrl('/contact', i18n.language),
          ...((contactCms?.contacts || []).find(c => c.type === 'phone')?.value && {
            "telephone": (contactCms?.contacts || []).find(c => c.type === 'phone')?.value
          }),
          ...((contactCms?.contacts || []).find(c => c.type === 'email')?.value && {
            "email": (contactCms?.contacts || []).find(c => c.type === 'email')?.value
          }),
          "address": {
            "@type": "PostalAddress",
            ...((contactCms?.contacts || []).find(c => c.type === 'address')?.value && {
              "streetAddress": (contactCms?.contacts || []).find(c => c.type === 'address')?.value
            }),
            "addressLocality": "Chișinău",
            "addressCountry": "MD"
          }
        }}
      />
      <InnerHero
        title={heroData?.title || t('navigation.contacts')}
        subtitle={heroData?.subtitle || t('contact.heroDescription')}
      />

      {/* Contact Info Cards */}
      <div className="club-wrap flex flex-wrap gap-3 py-6">
      <a className="action" href={tel(phone)}><Phone size={18}/>{phone}</a>
      {contactName(phone)&&<span data-club-phone-name className="self-center text-sm text-gray-700">{CONTACT_LABEL[lang]}: <strong>{contactName(phone)}</strong></span>}
      {mail&&<a className="action secondary" href={'mailto:'+mail}><Mail size={18}/>{mail}</a>}
      </div>
      <section><div className="club-wrap pb-16"><div className="grid gap-5 lg:grid-cols-3">
            {loading && [0, 1, 2].map((i) => (
              <div key={i} className="animate-pulse rounded-[2.5rem] bg-gray-100 h-[600px] lg:h-[708px]" />
            ))}
            {!loading && contactGyms.length === 0 && (
              <div className="col-span-full text-center text-gray-400">{t('contact.emptySection')}</div>
            )}
            {!loading && contactGyms.map((g, idx) => (
              <div key={g.id || idx}>
                <div className="h-full bg-white rounded-[2.5rem] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.05)] border border-gray-100 overflow-hidden flex flex-col group hover:border-zenith-crimson/20 transition-all duration-500">
                  <div className="p-6 flex flex-col h-full">
                    <div className="flex items-center justify-between mb-8">
                      <div className="w-16 h-16 bg-zenith-black rounded-[1.25rem] flex items-center justify-center group-hover:bg-zenith-crimson transition-colors duration-500 shadow-lg">
                        <MapPin className="w-8 h-8 text-white" />
                      </div>
                      {g.badge && (
                        <span className="bg-zenith-black text-white px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                          {g.badge}
                        </span>
                      )}
                    </div>

                    <h3 className="text-xl md:text-3xl font-black text-zenith-black mb-2 uppercase tracking-tight group-hover:text-zenith-crimson transition-colors break-words">{idx+1}. {g.name}</h3>
                    {(g.hasChildren || g.hasAdults) && (
                      <div className="flex flex-wrap gap-2 mb-8">
                        {g.hasChildren && <span className="text-[10px] font-black text-zenith-crimson uppercase tracking-widest">{t('gyms.tags.children')}</span>}
                        {g.hasAdults && <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">{t('gyms.tags.adults')}</span>}
                      </div>
                    )}

                    <div className="space-y-6 mb-10 flex-grow">
                      <div className="flex items-start gap-4">
                        <div className="mt-1 w-2 h-2 rounded-full bg-zenith-crimson shrink-0" />
                        <div>
                          {g.address && <p className="font-black text-zenith-black uppercase tracking-tight leading-tight mb-1">{g.address}</p>}
                          {g.description && <p className="text-xs font-bold text-gray-600 uppercase tracking-widest">{g.description}</p>}
                        </div>
                      </div>

                      <div className="pt-6 border-t border-gray-50 space-y-3">
                        {g.phone && (
                          <a href={`tel:${g.phone}`} className="flex items-center gap-3 text-sm font-black text-zenith-black/60 hover:text-zenith-crimson transition-colors uppercase tracking-widest">
                            <Phone className="w-4 h-4" />
                            {g.phone}
                          </a>
                        )}
                        {g.phone && contactName(g.phone,g.contactName) && (
                          <p data-contact-name className="text-xs font-bold text-gray-600">{CONTACT_LABEL[lang]}: <strong>{contactName(g.phone,g.contactName)}</strong></p>
                        )}
                        {g.email && (
                          <a href={`mailto:${g.email}`} className="flex items-center gap-3 text-sm font-black text-zenith-black/60 hover:text-zenith-crimson transition-colors uppercase tracking-widest">
                            <Mail className="w-4 h-4" />
                            {g.email}
                          </a>
                        )}
                      </div>
                    </div>

                    <button data-map
                      onClick={() => window.open(g.mapUrl || `https://maps.google.com/?q=${encodeURIComponent(g.address || g.name)}`, '_blank', 'noopener')}
                      className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-zenith-black text-white rounded-2xl hover:bg-zenith-crimson transition-all duration-500 font-black uppercase tracking-widest text-xs shadow-xl hover:shadow-zenith-crimson/20"
                    >
                      <MapPin className="w-4 h-4" />
                      {t('contact.openMap')}
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {(loading || contactGyms.length > 0) && (
            <WhenVisible className="mt-6 h-80 rounded-2xl">
              {!!contactGyms.length && <Suspense fallback={null}><GymMap gyms={contactGyms}/></Suspense>}
            </WhenVisible>
          )}
        </div>
      </section>
    </div>
  );
};

export default Contact;
