import { slotsFromGym, type Slot } from './schedule';
import { cmsCache } from './cache';
import { addCmsDevMarkers } from '../utils/cmsDevMarker';

const groq = String.raw;

const projectId = import.meta.env.VITE_SANITY_PROJECT_ID as string | undefined;
const dataset = import.meta.env.VITE_SANITY_DATASET as string | undefined;
const apiVersion = import.meta.env.VITE_SANITY_API_VERSION || '2024-01-01';
const useCdn = true; // Sanity purges its CDN on publish

// Sanity serves originals unless asked: cap the width and let it pick WebP/AVIF.
function optimizeImages(value: any): any {
  if (typeof value === 'string') {
    return value.startsWith('https://cdn.sanity.io/images/') && !value.includes('?')
      ? `${value}?w=1600&fit=max&auto=format&q=75`
      : value;
  }
  if (Array.isArray(value)) return value.map(optimizeImages);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, optimizeImages(v)]));
  }
  return value;
}

/** Smaller variant of an optimized Sanity image, for cards and thumbnails. */
export const sized = (url: string, width: number) => url.replace('?w=1600&', `?w=${width}&`);

// Lazy-load @sanity/client to keep it out of the initial bundle
let _client: any = null;
async function getClient() {
  if (_client) return _client;
  const { createClient } = await import('@sanity/client');
  const client = createClient({ projectId, dataset, apiVersion, useCdn });
  _client = {
    fetch: async (query: string, params: Record<string, unknown> = {}) =>
      optimizeImages(await client.fetch(query, params)),
  };
  return _client;
}

export const isCmsEnabled = Boolean(projectId && dataset && apiVersion);

export type CmsImage = { url: string; alt?: string };
export type CmsMedia = { type: 'image' | 'video'; url: string; alt?: string };

export type CmsContactInfo = {
  title?: string;
  description?: string;
  contacts: Array<{ type: 'phone' | 'email' | 'address' | 'social'; label: string; value: string; icon?: string }>;
};

export async function fetchContactInfo(): Promise<CmsContactInfo | null> {
  const cacheKey = 'contactInfo';
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsContactInfo>(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await (await getClient()).fetch(groq`*[_type == "contactInfo"][0]{ title, description, contacts[]{ type, label, value, icon } }`);
    if (data && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, data);
    return applyCmsDevMarkers(data || null);
  } catch {
    return null;
  }
}

export type CmsContactGymCard = {
  id: string;
  name: string;
  badge?: string;
  badgeColor?: string;
  address?: string;
  description?: string;
  phone?: string;
  contactName?: string;
  email?: string;
  location?: {lat:number;lng:number};
  mapUrl?: string;
  features?: string[];
  schedule?: CmsGym['schedule'];
  hasChildren?: boolean;
  hasAdults?: boolean;
};

export async function fetchContactGymsCards(lang: string = 'ru'): Promise<CmsContactGymCard[]> {
  const cacheKey = `contactGymsCards-${lang}`;
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsContactGymCard[]>(cacheKey);
    if (cached) return cached;
  }
  try {
    const gyms = await fetchGyms(lang);
    const list: CmsContactGymCard[] = (gyms || []).map((g) => ({
      id: g.id,
      name: g.name,
      badge: g.badge,
      badgeColor: g.badgeColor,
      address: g.address,
      description: g.description,
      phone: g.phone,
      contactName: g.contactName,
      email: g.email,
      location:g.location,
      mapUrl: g.mapUrl,
      features: g.features,
      schedule: g.schedule,
      hasChildren: g.hasChildren,
      hasAdults: g.hasAdults,
    }));
    if (list.length && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, list);
    return applyCmsDevMarkers(list || []);
  } catch {
    return [];
  }
}

export async function fetchGymsHero(lang: string = 'ru'): Promise<CmsHero | null> {
  const cacheKey = `gymsHero-${lang}`;
  if (process.env.NODE_ENV === 'development') {
    cmsCache.delete(cacheKey);
  } else {
    const cached = cmsCache.get<CmsHero>(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await (await getClient()).fetch(
      groq`*[_type == "gymsHero"][0]{
        content{
          badge{icon, "text": select($lang=="en" && defined(text_en)=>text_en, $lang=="ro" && defined(text_ro)=>text_ro, text)},
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          statistics[]{ number, "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description) }
        }
      }`,
      { lang }
    );
    const hero: CmsHero | null = applyCmsDevMarkers(data?.content || null);
    if (hero && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, hero);
    return hero;
  } catch (e) {
    return null;
  }
}

export async function fetchContactHero(lang: string = 'ru'): Promise<CmsHero | null> {
  const cacheKey = `contactHero-${lang}`;
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsHero>(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await (await getClient()).fetch(
      groq`*[_type == "contactHero"][0]{
        content{
          badge{icon, "text": select($lang=="en" && defined(text_en)=>text_en, $lang=="ro" && defined(text_ro)=>text_ro, text)},
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          statistics[]{ number, "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description) }
        }
      }`,
      { lang }
    );
    const hero: CmsHero | null = data?.content || null;
    if (hero && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, hero);
    return hero;
  } catch (e) {
    return null;
  }
}

export type TournamentCategoryCms = {
  id: string;
  name: string;
  photos: string[];
  videos: string[];
  year?: number;
  /** Which kind of event: at home, abroad or a training camp. */
  kind?: 'home' | 'abroad' | 'camp';
  /** Slug of the news story about the event. */
  post?: string;
  /** That story has a table of winners. */
  hasResults?: boolean;
  cover?: string;
};

export async function fetchTournamentCategories(): Promise<TournamentCategoryCms[]> {
  if (!isCmsEnabled) return [];
  const query = groq`*[_type == "tournamentCategory"] | order(coalesce(year, 0) desc, coalesce(date, "") desc, _createdAt desc){
    "id": slug.current,
    name,
    year,
    kind,
    "post": post->slug.current,
    "hasResults": count(post->results) > 0,
    "cover": coalesce(cover.asset->url, photos[0].asset->url),
    "photos": photos[].asset->url,
    "videos": videos[].asset->url
  }`;
  const list = await (await getClient()).fetch(query);
  return (list || []).map((i: any) => ({
    id: i.id,
    name: i.name,
    year: i.year ?? undefined,
    kind: i.kind ?? undefined,
    post: i.post ?? undefined,
    hasResults: i.hasResults === true,
    cover: i.cover ?? undefined,
    photos: i.photos || [],
    videos: i.videos || [],
  }));
}

export type ClubPost = { slug: string; title: string; excerpt?: string; date: string; image?: string; category: string; pinned?: boolean; hasResults?: boolean };

/** One event of a tournament: "MS" in category "OPEN". A place may be open, like "1–2". */
export type ResultEvent = { category: string; event: string; places: { place: string; names: string }[] };

// Russian is the base field; the other languages fall back to it.
const postText = (field: string) =>
  `"${field}": select($lang == "ro" => coalesce(${field}_ro, ${field}), $lang == "en" => coalesce(${field}_en, ${field}), ${field})`;

export async function fetchPosts(lang: string = 'ru'): Promise<ClubPost[]> {
  if (!isCmsEnabled) return [];
  const list = await (await getClient()).fetch(
    `*[_type == "post" && defined(slug.current)] | order(date desc) {
      "slug": slug.current,
      ${postText('title')},
      ${postText('excerpt')},
      date,
      "image": image.asset->url,
      "category": coalesce(category->slug.current, "news"),
      "pinned": featured == true,
      "hasResults": count(results) > 0
    }`,
    { lang },
  );
  return list || [];
}

export async function fetchPostBySlug(slug: string, lang: string = 'ru'): Promise<any | null> {
  const cacheKey = `post-${slug}-${lang}`;

  // В development режиме пропускаем кэш для получения свежих данных
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<any>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  try {
    const post = await (await getClient()).fetch(`
      *[_type == "post" && slug.current == $slug][0] {
        _id,
        _updatedAt,
        ${postText('title')},
        "seoTitle": select($lang == "ru" => seoTitle),
        "seoDescription": select($lang == "ru" => seoDescription),
        slug,
        ${postText('excerpt')},
        ${postText('content')},
        "photos": photos[].asset->url,
        "results": results[]{ category, event, "places": places[]{ place, names } },
        resultsUrl,
        date,
        featured,
        "image": image.asset->url,
        "imageAlt": image.alt,
        "author": author->name,
        "category": select(defined(category->slug.current) => category->slug.current, defined(category) => category, "news")
      }
    `, { slug, lang });

    // Кэшируем только в production
    if (post && process.env.NODE_ENV !== 'development') {
      cmsCache.set(cacheKey, post);
    }

    return post;
  } catch (error) {
    // silence console in dev
    return null;
  }
}

export interface CmsHomePage {
  reviews?:Array<{author:string;text:string}>;
  events?:Array<{title:string;venue?:string;start:string}>;
  title?: string;
  hero?: {
    badge?: { icon: string; text: string };
    title: string;
    subtitle: string;
    description?: string;
    statistics?: Array<{ number: string; description: string }>;
  };
  achievementsSection?: {
    title: string;
    subtitle?: string;
    achievements: Array<{ title: string; count: string; description: string; icon: string; color: string }>;
  };
  servicesSection?: {
    title: string;
    subtitle?: string;
    buttonText?: string;
    services: Array<{ title: string; description: string; features?: string[]; price: string; icon: string; color: string }>;
  };
  seo?: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
  };
};

export const applyCmsDevMarkers = <T>(data: T): T => {
  if (process.env.NODE_ENV === 'development') {
    return addCmsDevMarkers(data);
  }
  return data;
};

export const fetchHomePage = async (lang: string = 'ru'): Promise<CmsHomePage | null> => {
  const cacheKey = `homePage-${lang}`;

  // В development режиме пропускаем кэш для получения свежих данных
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsHomePage>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  try {
    const data = await (await getClient()).fetch(`
      *[_type == "homePage"][0] {
        title,
        "reviews":reviews[approved==true]{author,"text":select($lang=="ro"=>ro,$lang=="en"=>en,ru)},
        "events":events[]{start,venue,"title":select($lang=="ro"=>ro,$lang=="en"=>en,ru)},
        hero {
          badge { icon, "text": select($lang == "en" && defined(text_en) => text_en, $lang == "ro" && defined(text_ro) => text_ro, text) },
          "title": select($lang == "en" && defined(title_en) => title_en, $lang == "ro" && defined(title_ro) => title_ro, title),
          "subtitle": select($lang == "en" && defined(subtitle_en) => subtitle_en, $lang == "ro" && defined(subtitle_ro) => subtitle_ro, subtitle),
          "description": select($lang == "en" && defined(description_en) => description_en, $lang == "ro" && defined(description_ro) => description_ro, description),
          statistics[] { number, "description": select($lang == "en" && defined(description_en) => description_en, $lang == "ro" && defined(description_ro) => description_ro, description) }
        },
        servicesSection {
          "title": select($lang == "en" && defined(title_en) => title_en, $lang == "ro" && defined(title_ro) => title_ro, title),
          "subtitle": select($lang == "en" && defined(subtitle_en) => subtitle_en, $lang == "ro" && defined(subtitle_ro) => subtitle_ro, subtitle),
          "buttonText": select($lang == "en" && defined(buttonText_en) => buttonText_en, $lang == "ro" && defined(buttonText_ro) => buttonText_ro, buttonText),
          services[] {
            "title": select($lang == "en" && defined(title_en) => title_en, $lang == "ro" && defined(title_ro) => title_ro, title),
            "description": select($lang == "en" && defined(description_en) => description_en, $lang == "ro" && defined(description_ro) => description_ro, description),
            icon,
            "features": select($lang == "en" && defined(features_en) => features_en, $lang == "ro" && defined(features_ro) => features_ro, features),
            color
          }
        },
        achievementsSection {
          // Localized fields with RU default
          "title": select($lang == "en" && defined(title_en) => title_en, $lang == "ro" && defined(title_ro) => title_ro, title),
          "subtitle": select($lang == "en" && defined(subtitle_en) => subtitle_en, $lang == "ro" && defined(subtitle_ro) => subtitle_ro, subtitle),
          achievements[] {
            "title": select($lang == "en" && defined(title_en) => title_en, $lang == "ro" && defined(title_ro) => title_ro, title),
            count,
            "description": select($lang == "en" && defined(description_en) => description_en, $lang == "ro" && defined(description_ro) => description_ro, description),
            icon,
            color
          }
        }
      }
    `, { lang });

    // Кэшируем только в production
    if (data && process.env.NODE_ENV !== 'development') {
      cmsCache.set(cacheKey, data);
    }

    return applyCmsDevMarkers(data);
  } catch (error) {
    // silence console in dev
    return null;
  }
};

export type CmsFounder = {
  name: string;
  role: string;
  experience?: string;
  achievements?: string[];
  description?: any[];
  quote?: string;
  stats?: Array<{ label: string; value: string }>;
  photo?: string;
};

export type CmsTrainer = {
  id?: string;
  name: string;
  gyms?: Array<{ slug: string; name: string }>;
  role: string;
  experience?: string;
  specialization?: string;
  achievements?: string[];
  description?: string;
  photo?: string;
};

export type CmsMember = {
  name: string;
  role: string;
  experience?: string;
  achievements?: string[];
  description?: any[];
  quote?: string;
  stats?: Array<{ label: string; value: string }>;
  photo?: string;
};

export type CmsAboutPage = {
  title: string;
  hero: {
    badge?: { icon: string; text: string };
    title: string;
    subtitle: string;
    statistics?: Array<{ number: string; description: string }>;
  };
  teamSection?: {
    title: string;
    subtitle: string;
    founder?: CmsFounder;
    leaders?: CmsMember[];
    coaches?: CmsTrainer[];
  };
  statsSection?: {
    title: string;
    stats: Array<{
      number: string;
      label: string;
      description: string;
      icon: string;
      color: string;
    }>;
  };
  tabsSection?: {
    title: string;
    subtitle: string;
    tabs: Array<any>;
  };
  historySection?: {
    title: string;
    subtitle: string;
    showAllByDefault: boolean;
    timeline: Array<{
      year: string;
      title: string;
      text: string;
    }>;
  };
  roadmapSection?: {
    title: string;
    subtitle: string;
    roadmapItems: Array<{
      tag: string;
      title: string;
      description: string;
      status: 'done' | 'progress' | 'planned';
    }>;
  };
  seo?: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
  };
};

export const fetchAboutPage = async (lang: string = 'ru'): Promise<CmsAboutPage | null> => {
  const cacheKey = `aboutPage-${lang}`;

  // В development режиме пропускаем кэш для получения свежих данных
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsAboutPage>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  try {
    const data = await (await getClient()).fetch(`
      *[_type == "aboutPage"][0] {
        title,
        hero {
          badge {
            icon,
            "text": select($lang=="en" && defined(text_en)=>text_en, $lang=="ro" && defined(text_ro)=>text_ro, text)
          },
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          statistics[] {
            number,
            "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description)
          }
        },
        teamSection {
          title,
          subtitle,
          founder-> {
            "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
            "role": select($lang=="en" && defined(role_en)=>role_en, $lang=="ro" && defined(role_ro)=>role_ro, role),
            experience,
            "achievements": select($lang=="en" && defined(achievements_en)=>achievements_en, $lang=="ro" && defined(achievements_ro)=>achievements_ro, achievements),
            "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
            "quote": select($lang=="en" && defined(quote_en)=>quote_en, $lang=="ro" && defined(quote_ro)=>quote_ro, quote),
            stats[] {
              "label": select($lang=="en" && defined(label_en)=>label_en, $lang=="ro" && defined(label_ro)=>label_ro, label),
              value
            },
            "photo": photo.asset->url
          },
          leaders[]-> {
            "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
            "role": select($lang=="en" && defined(role_en)=>role_en, $lang=="ro" && defined(role_ro)=>role_ro, role),
            experience,
            "achievements": select($lang=="en" && defined(achievements_en)=>achievements_en, $lang=="ro" && defined(achievements_ro)=>achievements_ro, achievements),
            "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
            "quote": select($lang=="en" && defined(quote_en)=>quote_en, $lang=="ro" && defined(quote_ro)=>quote_ro, quote),
            stats[] {
              "label": select($lang=="en" && defined(label_en)=>label_en, $lang=="ro" && defined(label_ro)=>label_ro, label),
              value
            },
            "photo": photo.asset->url
          },
          coaches[]-> {
            "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
            role,
            "experience": select($lang=="en" && defined(experience_en)=>experience_en, $lang=="ro" && defined(experience_ro)=>experience_ro, experience),
            "specialization": select($lang=="en" && defined(specialization_en)=>specialization_en, $lang=="ro" && defined(specialization_ro)=>specialization_ro, specialization),
            "achievements": select($lang=="en" && defined(achievements_en)=>achievements_en, $lang=="ro" && defined(achievements_ro)=>achievements_ro, achievements),
            "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
            "photo": photo.asset->url
          }
        },
        statsSection {
          "title": title,
          stats[] {
            number,
            label,
            description,
            icon,
            color
          }
        },
        historySection {
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          showAllByDefault,
          timeline[] {
            year,
            "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
            "text": select($lang=="en" && defined(text_en)=>text_en, $lang=="ro" && defined(text_ro)=>text_ro, text)
          }
        },
        roadmapSection {
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          roadmapItems[] {
            tag,
            "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
            "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
            status
          }
        },
        seo {
          metaTitle,
          metaDescription,
          keywords
        }
      }
    `, { lang });

    // Кэшируем только в production
    if (data && process.env.NODE_ENV !== 'development') {
      cmsCache.set(cacheKey, data);
    }

    return applyCmsDevMarkers(data);
  } catch (error) {
    // silence console in dev
    return null;
  }
};

export interface CmsServicesPage {
  title: string;
  hero: {
    badge?: { icon?: string; text?: string };
    title: string;
    subtitle: string;
    description?: string;
    backgroundImage?: { asset?: { _id: string; url: string }; alt?: string };
    statistics?: Array<{ number: string; description: string }>;
  };
  servicesSection?: {
    title: string;
    subtitle: string;
    services: Array<{
      title: string;
      description: string;
      icon?: string;
      features?: string[];
      pricing?: {
        monthly?: string;
        perSession?: string;
      };
    }>;
  };
  seo?: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
  };
}

export const fetchServicesPage = async (lang: string = 'ru'): Promise<CmsServicesPage | null> => {
  const cacheKey = `servicesPage-${lang}`;

  // В development режиме пропускаем кэш для получения свежих данных
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsServicesPage>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  try {
    const data = await (await getClient()).fetch(`
      *[_type == "servicesPage"][0] {
        hero {
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
          backgroundImage { asset->{ _id, url }, alt }
        },
        servicesSection {
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          services[] {
            "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
            "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
            icon,
            "features": select($lang=="en" && defined(features_en)=>features_en, $lang=="ro" && defined(features_ro)=>features_ro, features),
          }
        }
      }
    `, { lang });

    // Кэшируем только в production
    if (data && process.env.NODE_ENV !== 'development') {
      cmsCache.set(cacheKey, data);
    }

    return data;
  } catch (error) {
    // silence console in dev
    return null;
  }
}

export type CmsGym = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  detailedDescription?: any[];
  heroImage?: string;
  badge?: string;
  badgeColor?: string;
  address?: string;
  phone?: string;
  telegram?: string;
  contactName?: string;
  email?: string;
  location?: {lat:number;lng:number};
  mapUrl?: string;
  gallery?: string[];
  features?: string[];
  hasChildren?: boolean;
  hasAdults?: boolean;
  slots?: Slot[];
  schedule?: {
    children?: {
      title: string;
      times: string;
      details: string;
    };
    adults?: {
      title: string;
      times: string;
      details: string;
    };
  };
  pricing?: {
    children?: {
      monthly: string;
      single: string;
      trial: string;
    };
    adults?: {
      monthly: string;
      single: string;
      trial: string;
    };
  };
  trainers?: Array<{
    name: string;
    experience: string;
    specialization: string;
    photo?: string;
  }>;
};

export const fetchGyms = async (lang: string = 'ru'): Promise<CmsGym[]> => {
  const cacheKey = `gyms-${lang}`;

  // В development режиме принудительно очищаем кэш для получения свежих данных
  if (process.env.NODE_ENV === 'development') {
    cmsCache.delete(cacheKey);
  } else {
    const cached = cmsCache.get<CmsGym[]>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  if (!isCmsEnabled) return [];

  try {
    const query = groq`*[_type == "gym"] | order(_createdAt asc) {
      "id": _id,
      "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
      "slug": slug.current,
      "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
      detailedDescription,
      "heroImage": heroImage.asset->url,
      "badge": select($lang=="en" && defined(badge_en)=>badge_en, $lang=="ro" && defined(badge_ro)=>badge_ro, badge),
      badgeColor,
      address,
      phone,
      telegram,
      contactName,
      email,
      mapUrl,location,
      "gallery": gallery[].asset->url,
      "features": select($lang=="en" && defined(features_en)=>features_en, $lang=="ro" && defined(features_ro)=>features_ro, features),
      hasChildren,
      hasAdults,
      slots[]{
        audience,
        days,
        start,
        end,
        "group": select($lang=="en" && defined(group_en)=>group_en, $lang=="ro" && defined(group_ro)=>group_ro, group)
      },
      schedule {
        children {
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "times": select($lang=="en" && defined(times_en)=>times_en, $lang=="ro" && defined(times_ro)=>times_ro, times),
          "details": select($lang=="en" && defined(details_en)=>details_en, $lang=="ro" && defined(details_ro)=>details_ro, details)
        },
        adults {
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "times": select($lang=="en" && defined(times_en)=>times_en, $lang=="ro" && defined(times_ro)=>times_ro, times),
          "details": select($lang=="en" && defined(details_en)=>details_en, $lang=="ro" && defined(details_ro)=>details_ro, details)
        }
      },
      trainers[]-> {
        "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
        "experience": select($lang=="en" && defined(experience_en)=>experience_en, $lang=="ro" && defined(experience_ro)=>experience_ro, experience),
        "specialization": select($lang=="en" && defined(specialization_en)=>specialization_en, $lang=="ro" && defined(specialization_ro)=>specialization_ro, specialization),
        "photo": photo.asset->url
      }
    }`;
    const gyms = await (await getClient()).fetch(query, { lang });
    const result = applyCmsDevMarkers(((gyms || []) as CmsGym[]).map((g) => ({ ...g, slots: slotsFromGym(g), trainers: g.trainers?.filter(Boolean) })));

    // Кэшируем только в production
    if (process.env.NODE_ENV !== 'development') {
      cmsCache.set(cacheKey, result);
    }

    return result;
  } catch (error) {
    // silence console in dev
    return [];
  }
};

export const fetchGymBySlug = async (slug: string, lang: string = 'ru'): Promise<CmsGym | null> => {
  const cacheKey = `gym-${slug}-${lang}`;

  // В development режиме пропускаем кэш для получения свежих данных
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsGym>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  if (!isCmsEnabled) return null;

  try {
    const query = groq`*[_type == "gym" && slug.current == $slug][0] {
      "id": _id,
      "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
      "slug": slug.current,
      "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
      detailedDescription,
      "heroImage": heroImage.asset->url,
      "badge": select($lang=="en" && defined(badge_en)=>badge_en, $lang=="ro" && defined(badge_ro)=>badge_ro, badge),
      badgeColor,
      address,
      phone,
      telegram,
      contactName,
      email,
      mapUrl,location,
      "gallery": gallery[].asset->url,
      "features": select($lang=="en" && defined(features_en)=>features_en, $lang=="ro" && defined(features_ro)=>features_ro, features),
      hasChildren,
      hasAdults,
      slots[]{
        audience,
        days,
        start,
        end,
        "group": select($lang=="en" && defined(group_en)=>group_en, $lang=="ro" && defined(group_ro)=>group_ro, group)
      },
      schedule {
        children {
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "times": select($lang=="en" && defined(times_en)=>times_en, $lang=="ro" && defined(times_ro)=>times_ro, times),
          "details": select($lang=="en" && defined(details_en)=>details_en, $lang=="ro" && defined(details_ro)=>details_ro, details)
        },
        adults {
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "times": select($lang=="en" && defined(times_en)=>times_en, $lang=="ro" && defined(times_ro)=>times_ro, times),
          "details": select($lang=="en" && defined(details_en)=>details_en, $lang=="ro" && defined(details_ro)=>details_ro, details)
        }
      },
      trainers[]-> {
        "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
        "experience": select($lang=="en" && defined(experience_en)=>experience_en, $lang=="ro" && defined(experience_ro)=>experience_ro, experience),
        "specialization": select($lang=="en" && defined(specialization_en)=>specialization_en, $lang=="ro" && defined(specialization_ro)=>specialization_ro, specialization),
        "photo": photo.asset->url
      }
    }`;
    const raw = await (await getClient()).fetch(query, { slug, lang });
    const gym: CmsGym | null = raw ? { ...raw, slots: slotsFromGym(raw), trainers: raw.trainers?.filter(Boolean) } : null;

    // Кэшируем только в production
    if (gym && process.env.NODE_ENV !== 'development') {
      cmsCache.set(cacheKey, gym);
    }

    return gym;
  } catch (error) {
    // silence console in dev
    return null;
  }
};

// --- Standalone fetchers for fallback usage ---
export async function fetchTrainers(lang: string = 'ru'): Promise<CmsTrainer[]> {
  try {
    const list = await (await getClient()).fetch(
      groq`*[_type == "trainer"] | order(coalesce(order, 9999) asc, _createdAt asc) {
        "id": _id,
        "gyms": *[_type == "gym" && references(^._id)] | order(_createdAt asc) {
          "slug": slug.current,
          "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name)
        },
        "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
        role,
        "experience": select($lang=="en" && defined(experience_en)=>experience_en, $lang=="ro" && defined(experience_ro)=>experience_ro, experience),
        "specialization": select($lang=="en" && defined(specialization_en)=>specialization_en, $lang=="ro" && defined(specialization_ro)=>specialization_ro, specialization),
        "achievements": select($lang=="en" && defined(achievements_en)=>achievements_en, $lang=="ro" && defined(achievements_ro)=>achievements_ro, achievements),
        "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
        "photo": photo.asset->url
      }`,
      { lang }
    );
    return list || [];
  } catch {
    return [];
  }
}

export async function fetchAllFounders(lang: string = 'ru'): Promise<CmsFounder[]> {
  try {
    const data = await (await getClient()).fetch(
      groq`*[_type == "founder"] | order(sortOrder asc, _createdAt asc) {
        "name": select($lang=="en" && defined(name_en)=>name_en, $lang=="ro" && defined(name_ro)=>name_ro, name),
        "role": select($lang=="en" && defined(role_en)=>role_en, $lang=="ro" && defined(role_ro)=>role_ro, role),
        experience,
        "achievements": select($lang=="en" && defined(achievements_en)=>achievements_en, $lang=="ro" && defined(achievements_ro)=>achievements_ro, achievements),
        "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
        "quote": select($lang=="en" && defined(quote_en)=>quote_en, $lang=="ro" && defined(quote_ro)=>quote_ro, quote),
        stats[]{
          "label": select($lang=="en" && defined(label_en)=>label_en, $lang=="ro" && defined(label_ro)=>label_ro, label),
          value
        },
        "photo": photo.asset->url
      }`,
      { lang }
    );
    return data || [];
  } catch {
    return [];
  }
}

export async function fetchClubEmbeds(): Promise<any[]> {
  const cacheKey = 'clubEmbeds';

  // В development режиме пропускаем кэш для получения свежих данных
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<any[]>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  if (!isCmsEnabled) return [];

  try {
    const query = groq`*[_type == "clubEmbed" && hidden != true] | order(publishedAt desc) {
      title, 
      url, 
      description,
      kind,
      publishedAt,
      "cover": cover.asset->url,
      coverUrl
    }`;
    const embeds = await (await getClient()).fetch(query);
    const result = applyCmsDevMarkers(embeds || []);

    // Кэшируем только в production
    if (process.env.NODE_ENV !== 'development') {
      cmsCache.set(cacheKey, result);
    }

    return result;
  } catch (error) {
    // silence console in dev
    return [];
  }
}

// --- Singletons: ABOUT & SERVICES HERO ---
export type CmsHero = {
  badge?: { icon?: string; text?: string };
  title: string;
  subtitle: string;
  statistics?: Array<{ number: string; description: string }>;
};

export async function fetchAboutHero(lang: string = 'ru'): Promise<CmsHero | null> {
  const cacheKey = `aboutHero-${lang}`;
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsHero>(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await (await getClient()).fetch(
      groq`*[_type == "aboutHero"][0]{
        content{
          badge{icon, "text": select($lang=="en" && defined(text_en)=>text_en, $lang=="ro" && defined(text_ro)=>text_ro, text)},
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          statistics[]{ number, "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description) }
        }
      }`,
      { lang }
    );
    const hero: CmsHero | null = data?.content || null;
    if (hero && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, hero);
    return hero;
  } catch (e) {
    return null;
  }
}

export async function fetchAboutTabs(lang: string = 'ru'): Promise<any> {
  const cacheKey = `aboutTabs-${lang}`;
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<any>(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await (await getClient()).fetch(
      groq`*[_type == "aboutTabs"][0]{
        "title": title,
        "subtitle": subtitle,
        tabs[]{
          key,
          label,
          icon,
          title,
          "content": select($lang=="en" && defined(content_en)=>content_en, $lang=="ro" && defined(content_ro)=>content_ro, content)
        }
      }`,
      { lang }
    );
    if (data && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, data);
    return data || null;
  } catch {
    return null;
  }
}

export async function fetchFooter(lang: string = 'ru'): Promise<any> {
  const cacheKey = `footer-${lang}`;
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<any>(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await (await getClient()).fetch(
      groq`*[_type == "footer"][0]{
        brandName,
        "logo": logo.asset->url,
        heroVideo,
        "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description),
        quickLinks[]{
          "label": select($lang=="en" && defined(label_en)=>label_en, $lang=="ro" && defined(label_ro)=>label_ro, label),
          path
        },
        socialMedia,
        contact{
          address,
          phone,
          email,
          "workingHours": select($lang=="en" && defined(workingHours_en)=>workingHours_en, $lang=="ro" && defined(workingHours_ro)=>workingHours_ro, workingHours)
        }
      }`,
      { lang }
    );
    if (data && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, data);
    return data || null;
  } catch {
    return null;
  }
}

export async function fetchServicesHero(lang: string = 'ru'): Promise<CmsHero | null> {
  const cacheKey = `servicesHero-${lang}`;
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsHero>(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await (await getClient()).fetch(
      groq`*[_type == "servicesHero"][0]{
        content{
          badge{icon, "text": select($lang=="en" && defined(text_en)=>text_en, $lang=="ro" && defined(text_ro)=>text_ro, text)},
          "title": select($lang=="en" && defined(title_en)=>title_en, $lang=="ro" && defined(title_ro)=>title_ro, title),
          "subtitle": select($lang=="en" && defined(subtitle_en)=>subtitle_en, $lang=="ro" && defined(subtitle_ro)=>subtitle_ro, subtitle),
          statistics[]{ number, "description": select($lang=="en" && defined(description_en)=>description_en, $lang=="ro" && defined(description_ro)=>description_ro, description) }
        }
      }`,
      { lang }
    );
    const hero: CmsHero | null = data?.content || null;
    if (hero && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, hero);
    return hero;
  } catch (e) {
    return null;
  }
}

export type CmsGymsPageLabels = {
  signUpButton: string;
  openMapButton: string;
  trainersTitle: string;
  galleryTitle: string;
  contactTitle: string;
};

export async function fetchGymsPageLabels(lang: string = 'ru'): Promise<CmsGymsPageLabels | null> {
  const cacheKey = `gymsPageLabels-${lang}`;
  if (process.env.NODE_ENV === 'development') {
    cmsCache.delete(cacheKey);
  } else {
    const cached = cmsCache.get<CmsGymsPageLabels>(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await (await getClient()).fetch(
      groq`*[_type == "gymsPage"][0]{
        labels{
          "signUpButton": select($lang=="en" && defined(signUpButton_en)=>signUpButton_en, $lang=="ro" && defined(signUpButton_ro)=>signUpButton_ro, signUpButton),
          "openMapButton": select($lang=="en" && defined(openMapButton_en)=>openMapButton_en, $lang=="ro" && defined(openMapButton_ro)=>openMapButton_ro, openMapButton),
          "trainersTitle": select($lang=="en" && defined(trainersTitle_en)=>trainersTitle_en, $lang=="ro" && defined(trainersTitle_ro)=>trainersTitle_ro, trainersTitle),
          "galleryTitle": select($lang=="en" && defined(galleryTitle_en)=>galleryTitle_en, $lang=="ro" && defined(galleryTitle_ro)=>galleryTitle_ro, galleryTitle),
          "contactTitle": select($lang=="en" && defined(contactTitle_en)=>contactTitle_en, $lang=="ro" && defined(contactTitle_ro)=>contactTitle_ro, contactTitle)
        }
      }`,
      { lang }
    );
    const labels: CmsGymsPageLabels | null = data?.labels || null;
    if (labels && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, labels);
    return labels;
  } catch (e) {
    return null;
  }
}

// About Strategy
export type CmsAboutStrategy = {
  mission: {
    title: string;
    text1: string;
    text2: string;
  };
  currentState: {
    title: string;
    intro: string;
    points: string[];
    conclusion: string;
  };
  goals: {
    title: string;
    items: string[];
  };
  results: {
    title: string;
    points: string[];
    closing: string;
  };
};

export async function fetchAboutStrategy(lang: string = 'ru'): Promise<CmsAboutStrategy | null> {
  const cacheKey = `aboutStrategy-${lang}`;
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsAboutStrategy>(cacheKey);
    if (cached) return cached;
  }
  try {
    const suffix = lang === 'ru' ? '' : `_${lang}`;
    const data = await (await getClient()).fetch(
      groq`*[_type == "aboutStrategy"][0]{
        "mission": {
          "title": mission_title${suffix},
          "text1": mission_text1${suffix},
          "text2": mission_text2${suffix}
        },
        "currentState": {
          "title": currentState_title${suffix},
          "intro": currentState_intro${suffix},
          "points": currentState_points${suffix},
          "conclusion": currentState_conclusion${suffix}
        },
        "goals": {
          "title": goals_title${suffix},
          "items": goals_items${suffix}
        },
        "results": {
          "title": results_title${suffix},
          "points": results_points${suffix},
          "closing": results_closing${suffix}
        }
      }`
    );
    if (data && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, data);
    return data;
  } catch (e) {
    return null;
  }
}

// About Roadmap
export type CmsRoadmapItem = {
  year: string;
  tag: string;
  title: string;
  description: string;
  points: string[];
  status: 'done' | 'progress' | 'planned';
};

export type CmsAboutRoadmap = {
  title: string;
  subtitle: string;
  items: CmsRoadmapItem[];
};

export async function fetchAboutRoadmap(lang: string = 'ru'): Promise<CmsAboutRoadmap | null> {
  const cacheKey = `aboutRoadmap-${lang}`;
  if (process.env.NODE_ENV !== 'development') {
    const cached = cmsCache.get<CmsAboutRoadmap>(cacheKey);
    if (cached) return cached;
  }
  try {
    const suffix = lang === 'ru' ? '' : `_${lang}`;
    const data = await (await getClient()).fetch(
      groq`*[_type == "aboutRoadmap"][0]{
        "title": title${suffix},
        "subtitle": subtitle${suffix},
        "items": roadmapItems[]{
          year,
          tag,
          "title": title${suffix},
          "description": description${suffix},
          "points": points${suffix},
          status
        }
      }`
    );
    if (data && process.env.NODE_ENV !== 'development') cmsCache.set(cacheKey, data);
    return data;
  } catch (e) {
    return null;
  }
}
