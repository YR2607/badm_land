import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ClubNews from '../components/ClubNews';
import ClubUpdates from "../components/ClubUpdates";
import Hero from '../components/Hero';
import BusinessNewsSection from '../components/BusinessNewsSection';
import ServicesSection from '../components/ServicesSection';
import ClubOverview from '../components/ClubOverview';
import ClubSocial from '../components/ClubSocial';
import FirstVisit from '../components/FirstVisit';
import SEO from '../components/SEO';
import JsonLd from '../components/JsonLd';
import { fetchHomePage, CmsHomePage } from '../lib/cms';
import { organizationSchema } from '../lib/seo';

const Home: FC = () => {
  const { t, i18n } = useTranslation();
  const [cmsData, setCmsData] = useState<CmsHomePage | null>(null);
  useEffect(()=>{
    let active=true;
    fetchHomePage(i18n.language).then(data=>{if(active)setCmsData(data)}).catch(()=>{if(active)setCmsData(null)});
    return ()=>{active=false};
  },[i18n.language]);
  return <div>
      <SEO 
        title={cmsData?.seo?.metaTitle || "Altius - Бадминтонный клуб в Кишиневе | Профессиональные тренировки"}
        description={cmsData?.seo?.metaDescription || "Профессиональный бадминтонный клуб Altius в Кишиневе. Тренировки для детей и взрослых, индивидуальные и групповые занятия, участие в турнирах. С 2023 года."}
        keywords={cmsData?.seo?.keywords || "бадминтон Кишинев, badminton Chisinau, спортивный клуб, тренировки бадминтон, детский бадминтон, взрослый бадминтон, Altius"}
        image="https://altius.md/og-home.jpg"
      />
      <JsonLd data={organizationSchema()} />
      <Hero/><FirstVisit/>
      <ServicesSection cmsData={cmsData?.servicesSection}/>
      <ClubOverview/><ClubUpdates home={cmsData}/>
      <ClubNews/>
      <BusinessNewsSection/>
      <ClubSocial/>
    </div>
};
export default Home;
