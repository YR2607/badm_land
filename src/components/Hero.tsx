import { useEffect, useRef, useState } from 'react';
import Booking from './Booking';
import LocalizedLink from './LocalizedLink';
import {useClub} from '../lib/club';
import { ArrowDownRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { fetchFooter, isCmsEnabled } from '../lib/cms';
import JsonLd from './JsonLd';
import pages from '../lib/seo-pages.json';

const VIDEO_SEO: Record<string, { name: string; description: string }> = {
  ro: {
    name: 'Antrenament de badminton — clubul Altius',
    description: 'Video: antrenament de badminton în sala clubului Altius din Chișinău.',
  },
  ru: {
    name: 'Тренировка по бадминтону — клуб Altius',
    description: 'Видео: тренировка по бадминтону в зале клуба Altius в Кишиневе.',
  },
  en: {
    name: 'Badminton training at Altius club',
    description: 'Video: badminton training session at the Altius club gym in Chisinau.',
  },
};

const Hero = () => {
  const {i18n}=useTranslation();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const finishedRef = useRef<boolean>(false);
  const [heroVideo, setHeroVideo] = useState<string | null>(null);

  useEffect(() => {
    if (!isCmsEnabled) return;
    fetchFooter().then(data => {
      if (data?.heroVideo) setHeroVideo(data.heroVideo);
    });
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    const vid = videoRef.current;
    if (!node || !vid || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const onMeta = () => {
      try { vid.playbackRate = 0.5; } catch { }
    };
    vid.addEventListener('loadedmetadata', onMeta);

    const onEnded = () => {
      finishedRef.current = true;
      vid.pause();
    };
    vid.addEventListener('ended', onEnded);

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!vid) return;
        if (finishedRef.current) return;
        if (entry.isIntersecting && entry.intersectionRatio > 0.25) {
          vid.play().then(() => { try { vid.playbackRate = 0.5; } catch { } }).catch(() => undefined);
        } else {
          vid.pause();
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] }
    );
    io.observe(node);

    return () => {
      io.disconnect();
      vid.removeEventListener('ended', onEnded);
      vid.removeEventListener('loadedmetadata', onMeta);
    };
  }, [heroVideo]);

  const videoSeo = VIDEO_SEO[i18n.language] || VIDEO_SEO.en;
  const videoUrl = heroVideo || '/jump.MP4';
  const videoSchema = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: videoSeo.name,
    description: videoSeo.description,
    thumbnailUrl: 'https://altius.md/jump-poster.jpg',
    uploadDate: '2026-09-04',
    duration: 'PT2S',
    contentUrl: videoUrl.startsWith('http') ? videoUrl : `https://altius.md${videoUrl}`,
  };

  const c=useClub();
  return <section ref={sectionRef} className="court-hero">
    <JsonLd data={videoSchema}/>
    <video ref={videoRef} src={videoUrl} poster="/jump-poster.jpg" muted playsInline aria-hidden="true"/>
    <div className="club-wrap relative">
      <h1><span className="court-label">{pages[c.lang][''].h1}</span> {c.lead}<br/><em>{c.sport}</em></h1>
      <p>{c.description}</p>
      <div className="flex gap-3 flex-wrap"><Booking/><LocalizedLink className="action secondary" to="/gyms">{c.choose}<ArrowDownRight size={18}/></LocalizedLink></div>
    </div>
  </section>
};
export default Hero;
