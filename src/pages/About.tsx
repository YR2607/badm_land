import { type FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchAboutPage, CmsAboutPage, fetchAboutHero, type CmsHero, fetchAllFounders, fetchTrainers, sized, type CmsTrainer, fetchAboutStrategy, type CmsAboutStrategy, fetchAboutRoadmap, type CmsAboutRoadmap } from '../lib/cms';
import { addCmsDevMarkers } from '../utils/cmsDevMarker';
import SEO from '../components/SEO';
import InnerHero from '../components/InnerHero';
import JsonLd from '../components/JsonLd';
import { canonicalUrl } from '../lib/seo';

type Leader = { name: string; role?: string; photo?: string; description?: unknown; achievements?: string[] };

const STATUS: Record<string, string> = { done: 'about.roadmap.done', progress: 'about.roadmap.inProgress' };

// Sanity rich text to paragraphs. An unedited machine-written bio in the CMS is not shown.
function plainText(value: unknown): string {
  const text = Array.isArray(value)
    ? value.map((block) => (block.children || []).map((child: { text: string }) => child.text).join('')).join('\n')
    : String(value || '');
  return /appears to be a professional/i.test(text) ? '' : text.trim();
}

function Person({ name, role, photo, note, text, points }: { name: string; role?: string; photo?: string; note?: string; text?: string; points?: string[] }) {
  return <article data-person className="person rounded-3xl border border-gray-200 bg-white p-5 sm:p-7">
    {photo ? <img src={sized(photo, 480)} alt={name} loading="lazy" decoding="async" /> : <span aria-hidden="true" />}
    <div className="min-w-0">
      <h4 className="type-card font-semibold text-zenith-black">{name}</h4>
      {role && <p className="text-zenith-crimson mt-1">{role}</p>}
      {note && <p className="font-semibold mt-2">{note}</p>}
      {text && <p className="mt-4 text-gray-700 leading-relaxed whitespace-pre-line">{text}</p>}
      {!!points?.length && <ul className="bullets mt-4 text-gray-700">{points.map((point) => <li key={point}>{point}</li>)}</ul>}
    </div>
  </article>;
}

const About: FC = () => {
  const { t, i18n } = useTranslation();
  const [cmsData, setCmsData] = useState<CmsAboutPage | null>(null);
  const [heroData, setHeroData] = useState<CmsHero | null>(null);
  const [strategyData, setStrategyData] = useState<CmsAboutStrategy | null>(null);
  const [roadmapData, setRoadmapData] = useState<CmsAboutRoadmap | null>(null);
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [coaches, setCoaches] = useState<CmsTrainer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCmsData = async () => {
      try {
        const [data, hero, strategy, roadmapPage, founders, trainers] = await Promise.all([
          fetchAboutPage(i18n.language as string),
          fetchAboutHero(i18n.language as string),
          fetchAboutStrategy(i18n.language as string),
          fetchAboutRoadmap(i18n.language as string),
          fetchAllFounders(i18n.language as string),
          fetchTrainers(i18n.language as string)
        ]);
        if (data) setCmsData(addCmsDevMarkers(data));
        setLeaders([...founders, ...(data?.teamSection?.leaders || [])] as Leader[]);
        setCoaches(data?.teamSection?.coaches?.length ? data.teamSection.coaches as CmsTrainer[] : trainers || []);
        if (hero) setHeroData(addCmsDevMarkers(hero));
        if (strategy) setStrategyData(addCmsDevMarkers(strategy));
        if (roadmapPage) setRoadmapData(addCmsDevMarkers(roadmapPage));
      } catch (error) {
        setError(t('common.error'));
      } finally {
        setLoading(false);
      }
    };

    loadCmsData();
  }, [i18n.language]);

  const roadmap = roadmapData?.items || [];
  const list = (value: string[] | undefined, key: string): string[] => value || (t(key, { returnObjects: true }) as string[]);

  // The coaches list appears after the CMS answers, so a link to it has to be followed again then.
  useEffect(() => {
    if (!loading && window.location.hash === '#coaches') document.getElementById('coaches')?.scrollIntoView();
  }, [loading]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary-blue text-white rounded hover:bg-blue-600"
          >
            {t('common.retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <SEO
        title={cmsData?.seo?.metaTitle || `Altius — ${t('navigation.about')}`}
        description={cmsData?.seo?.metaDescription || heroData?.subtitle || t('about.hero.subtitle')}
        image="https://altius.md/og-about.jpg"
      />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": cmsData?.seo?.metaTitle || `Altius — ${t('navigation.about')}`,
        "url": canonicalUrl('/about', i18n.language),
        "description": cmsData?.seo?.metaDescription || heroData?.subtitle || t('about.hero.subtitle'),
        "isPartOf": {
          "@type": "WebSite",
          "name": "Altius Badminton Club",
          "url": "https://altius.md/"
        }
      }} />
      <InnerHero
        title={heroData?.title || t('navigation.about')}
        subtitle={heroData?.subtitle || t('about.hero.subtitle')}
      />

      {/* Who we are */}
      <section className="club-wrap strip">
        <h2>{strategyData?.mission?.title || t('about.strategy.mission.title')}</h2>
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:gap-16 text-lg leading-relaxed text-gray-700">
          <p>{strategyData?.mission?.text1 || t('about.strategy.mission.text1')}</p>
          <div className="text-base">
          <p className="font-semibold text-zenith-black mb-4">{strategyData?.currentState?.intro || t('about.strategy.currentState.intro')}</p>
          <ul className="bullets">
            {list(strategyData?.currentState?.points, 'about.strategy.currentState.points').map((point) => <li key={point}>{point}</li>)}
          </ul>
          </div>
        </div>
      </section>

      {/* Team */}
      <section data-team className="bg-zenith-white">
        <div className="club-wrap strip">
          <h2>{t('about.team.title')}</h2>
          {loading && <div aria-busy="true" aria-label={t('common.loading')} className="grid gap-6 lg:grid-cols-2">
            {[0, 1].map((i) => <div key={i} className="h-72 rounded-3xl bg-gray-100 animate-pulse" />)}
          </div>}
          <div className="grid gap-6 lg:grid-cols-2">
            {leaders.map((leader) => <Person key={leader.name} name={leader.name} role={leader.role} photo={leader.photo} text={plainText(leader.description)} points={leader.achievements} />)}
          </div>
          {!!coaches.length && <div id="coaches" className="scroll-mt-28 mt-14">
            <h3 className="type-sub text-zenith-black mb-6">{t('about.team.coaches')}</h3>
            <div className="grid gap-6 lg:grid-cols-2">
              {coaches.map((coach) => <Person key={coach.id || coach.name} name={coach.name} role={coach.specialization || coach.role} photo={coach.photo} note={coach.experience} text={coach.description} points={coach.achievements} />)}
            </div>
          </div>}
        </div>
      </section>

      {/* Plans: one block, the year-by-year part is folded */}
      <section data-plans className="bg-neutral-900 text-white">
        <div className="club-wrap strip">
          <h2>{t('about.plans.title')}</h2>
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <h3 className="type-card mb-5">{strategyData?.goals?.title || t('about.strategy.goals.title')}</h3>
              <ul className="bullets text-white/85">{list(strategyData?.goals?.items, 'about.strategy.goals.items').map((goal) => <li key={goal}>{goal}</li>)}</ul>
            </div>
            <div>
              <h3 className="type-card mb-5">{strategyData?.results?.title || t('about.strategy.results.title')}</h3>
              <ul className="bullets text-white/85">{list(strategyData?.results?.points, 'about.strategy.results.points').map((point) => <li key={point}>{point}</li>)}</ul>
            </div>
          </div>
          {!!roadmap.length && <details className="mt-10 border-t border-white/25 pt-6">
            <summary className="cursor-pointer font-semibold text-lg w-fit">{t('about.plans.byYear')}</summary>
            <div className="club-grid mt-8 !gap-10">
              {roadmap.map((stage) => <div key={stage.tag + stage.title}>
                <p className="text-sm text-white/70 mb-2">{stage.tag} · {t(STATUS[stage.status || ''] || 'about.roadmap.planned')}</p>
                <h4 className="type-card mb-4">{stage.title}</h4>
                {stage.points?.length ? <ul className="bullets text-white/85">{stage.points.map((point) => <li key={point}>{point}</li>)}</ul> : <p className="text-white/85">{stage.description}</p>}
              </div>)}
            </div>
          </details>}
        </div>
      </section>
    </div>
  );
};

export default About;
