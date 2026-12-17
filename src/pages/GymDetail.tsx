import Booking,{Times,GymActions} from '../components/Booking';
import { FC, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import LocalizedLink from '../components/LocalizedLink'
import { useTranslation } from 'react-i18next'
import { MapPin, Phone, Mail, ArrowLeft, Clock, CheckCircle } from 'lucide-react'
import { useClub } from '../lib/club'
import { CONTACT_LABEL, contactName } from '../lib/messengers'
import { fetchGymBySlug, sized, type CmsGym } from '../lib/cms'
import { addCmsDevMarkers } from '../utils/cmsDevMarker'
import Breadcrumbs from '../components/Breadcrumbs'
import SEO from '../components/SEO'
import JsonLd from '../components/JsonLd'
import { canonicalUrl } from '../lib/seo'

// SEO/OG images must be absolute URLs — social crawlers don't resolve relative paths
const toAbsoluteUrl = (url?: string): string | undefined =>
  url ? (url.startsWith('http') ? url : `https://altius.md${url.startsWith('/') ? '' : '/'}${url}`) : undefined;

const GymDetail: FC = () => {
  const { slug } = useParams<{ slug: string }>()
  const { t, i18n } = useTranslation()
  const { lang } = useClub()
  const [gym, setGym] = useState<CmsGym | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        if (!slug) { setError(t('common.error')); setLoading(false); return }
        const g = await fetchGymBySlug(slug, i18n.language)
        setGym(g ? addCmsDevMarkers(g) : null)
        setError(null)
      } catch (e) {
        setError(t('common.error'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [slug, i18n.language, t])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('gyms.loading')}</p>
        </div>
      </div>
    )
  }

  if (error || !gym) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || t('news.postNotFound', 'Материал не найден')}</p>
          <LocalizedLink to="/gyms" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            {t('gyms.backToSelection')}
          </LocalizedLink>
        </div>
      </div>
    )
  }

  const featureLabels:Record<string,string[]>={
    'Профессиональное оборудование':['Echipament profesional','Professional equipment'],
    'Индивидуальные тренировки':['Antrenamente individuale','Individual coaching'],
    'Видеоанализ':['Analiză video','Video analysis']
  };
  const cover=gym.gallery?.[0]||gym.heroImage||'/jump-poster.jpg';
  return (
    <div className="min-h-screen bg-zenith-white">
      <SEO
        title={`${gym.name} | Altius`}
        description={gym.description || gym.badge || t('gyms.heroSubtitle', 'Современные залы с профессиональным оборудованием')}
        image={toAbsoluteUrl(cover) || 'https://altius.md/og-gym.jpg'}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsActivityLocation",
          "name": gym.name,
          "url": canonicalUrl(`/gyms/${slug}`, i18n.language),
          ...(gym.phone && { "telephone": gym.phone }),
          "address": gym.address ? {
            "@type": "PostalAddress",
            "streetAddress": gym.address,
            "addressLocality": "Chișinău",
            "addressCountry": "MD"
          } : undefined,
          "image": [toAbsoluteUrl(cover)].filter(Boolean)
        }}
      />

      <section className="inner-cover venue">
        <img src={cover} srcSet={[480,800,1280,1600].map(w=>sized(cover,w)+' '+w+'w').join(',')} sizes="(max-width:768px) 100vw,70vw" alt=""/>
        <div className="club-wrap relative">
          <Breadcrumbs className="!bg-transparent !border-none !p-0" isDark items={[{label:t('navigation.home'),path:'/'},{label:t('navigation.gyms'),path:'/gyms'},{label:gym.name}]}/>
          <h1>{gym.name}</h1><p>{gym.address}</p>
          <div className="mt-6"><GymActions gym={gym}/></div>
        </div>
      </section>
      <div className="club-wrap pt-8"><h2 className="text-2xl">{t('gyms.schedule.title')}</h2><Times gym={gym}/><p>{gym.description}</p></div>
      <section className="py-10 bg-zenith-white relative overflow-hidden">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Left Column - Features & Schedule */}
            <div className="lg:col-span-2 space-y-16">
              {/* Features */}
              {gym.features && gym.features.length > 0 && (
                <div className="bg-white rounded-[2.5rem] p-5 md:p-10 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.05)] border border-gray-100">
                  <h2 className="text-2xl md:text-4xl font-black font-display text-zenith-black uppercase tracking-tight mb-10">
                    {t('gyms.features.title')}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {gym.features.map((f, i) => (
                      <div key={i} className="flex items-center gap-4 p-5 rounded-2xl bg-gray-50 border border-transparent hover:border-zenith-crimson/20 transition-all group">
                        <div className="w-3 h-3 rounded-full bg-zenith-crimson shadow-[0_0_10px_rgba(220,38,38,0.4)]" />
                        <span className="font-bold text-zenith-black text-sm">{i18n.language==="ru"?f:featureLabels[f.trim()]?.[i18n.language==="ro"?0:1]||f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Schedule */}
              {gym.gallery && gym.gallery.length > 0 && (
                <div className="bg-white rounded-[2.5rem] p-5 md:p-10 shadow-[0_20px_50px_-12_rgba(0,0,0,0.05)] border border-gray-100">
                  <h2 className="text-2xl md:text-4xl font-black font-display text-zenith-black uppercase tracking-tight mb-10">
                    {t('gyms.gallery.title')}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {gym.gallery.map((src, idx) => (
                      <a
                        key={idx}
                        href={src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block aspect-[4/5] bg-gray-100 rounded-[2rem] overflow-hidden shadow-lg border-2 border-transparent hover:border-zenith-crimson transition-all hover:scale-[1.03]"
                      >
                        <img src={sized(src, 600)} loading="lazy" alt={`${gym.name} ${idx + 1}`} className="w-full h-full object-cover" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column - Contact & Trainers */}
            <div className="space-y-12">
              <div className="bg-zenith-black rounded-[2.5rem] p-5 md:p-10 shadow-2xl relative overflow-hidden text-white">
                <div className="absolute top-0 right-0 w-32 h-32 bg-zenith-crimson/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                <div className="flex items-center gap-4 mb-10 relative z-10">
                  <div className="w-12 h-12 bg-zenith-crimson text-white flex items-center justify-center rounded-xl shadow-lg shadow-zenith-crimson/20">
                    <Phone className="w-5 h-5" />
                  </div>
                  <h2 className="text-2xl font-black font-display uppercase tracking-tight">
                    {t('gyms.contact.title')}
                  </h2>
                </div>

                <div className="space-y-8 relative z-10">
                  {gym.address && (
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 mt-1">
                        <MapPin className="w-4 h-4 text-zenith-crimson" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">{t('gyms.contact.address')}</p>
                        <p className="font-bold leading-tight">{gym.address}</p>
                      </div>
                    </div>
                  )}
                  {gym.phone && (
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 mt-1">
                        <Phone className="w-4 h-4 text-zenith-crimson" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">{t('gyms.contact.phone')}</p>
                        <a href={`tel:${gym.phone}`} className="text-lg font-black font-display text-white hover:text-zenith-crimson transition-colors">
                          {gym.phone}
                        </a>
                        {contactName(gym.phone,gym.contactName)&&<p data-contact-name className="mt-1 text-sm text-white/70">{CONTACT_LABEL[lang]}: <strong>{contactName(gym.phone,gym.contactName)}</strong></p>}
                      </div>
                    </div>
                  )}
                  {gym.email && (
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 mt-1">
                        <Mail className="w-4 h-4 text-zenith-crimson" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">{t('gyms.contact.email')}</p>
                        <a href={`mailto:${gym.email}`} className="font-bold hover:text-zenith-crimson transition-colors">
                          {gym.email}
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {gym.mapUrl && (
                  <a
                    href={gym.mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-12 w-full bg-white text-zenith-black py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] hover:bg-zenith-crimson hover:text-white transition-all duration-300 flex items-center justify-center gap-3 shadow-xl relative z-10"
                  >
                    <MapPin className="w-4 h-4" />
                    {t('gyms.contact.openMap')}
                  </a>
                )}
              </div>

              {/* Trainers */}
              {gym.trainers && gym.trainers.length > 0 && (
                <div className="bg-white rounded-[2.5rem] p-5 md:p-10 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.05)] border border-gray-100">
                  <div className="flex items-center gap-4 mb-10">
                    <div className="w-12 h-12 bg-gray-100 text-zenith-black flex items-center justify-center rounded-xl">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                    <h2 className="text-2xl font-black font-display text-zenith-black uppercase tracking-tight">
                      {t('gyms.trainers.title')}
                    </h2>
                  </div>
                  <div className="space-y-6">
                    {gym.trainers.map((tr, i) => (
                      <div key={i} className="flex items-center gap-5 p-5 bg-gray-50 rounded-2xl hover:bg-white hover:shadow-xl transition-all border border-transparent hover:border-gray-100 group">
                        {tr.photo ? (
                          <img
                            src={sized(tr.photo, 200)}
                            alt={tr.name}
                            className="w-16 h-16 rounded-2xl object-cover shadow-lg group-hover:scale-110 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-2xl bg-gray-200 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                            <CheckCircle className="w-8 h-8 text-white" />
                          </div>
                        )}
                        <div>
                          <h3 className="font-black text-zenith-black text-lg uppercase tracking-tight">{tr.name}</h3>
                          {tr.experience && <p className="text-[10px] font-black text-zenith-crimson uppercase tracking-widest leading-none mt-1">{tr.experience}</p>}
                          {tr.specialization && <p className="text-xs text-gray-500 font-medium mt-1 uppercase tracking-tight">{tr.specialization}</p>}
                          <div data-trainer-booking className="mt-3"><Booking gyms={[gym.slug]} trainer={tr.name} /></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default GymDetail
