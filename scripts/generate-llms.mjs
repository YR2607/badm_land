import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { canonicalUrl, fetchSeoContent, localizedField } from './seo-core.mjs';

const DIST = join(process.cwd(), 'dist');
const meta = JSON.parse(readFileSync(join(process.cwd(), 'src/lib/seo-pages.json'), 'utf-8'));
const CORE_PAGES = ['', '/about', '/services', '/gyms', '/gallery', '/blog', '/contact'];

function pageUrl(lang, path) {
  return canonicalUrl(path, lang);
}

function buildLlms(gyms) {
  const gymLines = gyms.length
    ? gyms.map((gym, index) => `${index + 1}. ${gym.name} — ${gym.address || 'Chișinău'} — ${gym.phone || '+37369509892'}`).join('\n')
    : '1. Club Sportiv "Altius" — Strada Ion Creangă 1/2, Chișinău — +37369509892\n2. Complexul Sportiv USMF "Nicolae Testemițanu" (Centru) — 31 August 1989 St 141, Chișinău — +37369111553\n3. USMF University Sports Complex (Mălina Mică) — Strada Nicolae Testemițanu 24/5, Chișinău — +37369111553';

  const pageLines = CORE_PAGES.map((path) => {
    const label = meta.ro[path]?.h1 || path || 'Home';
    return `- [${label}](${pageUrl('ro', path)})`;
  }).join('\n');

  return `# Altius Badminton Club

> Professional badminton club in Chișinău, Moldova. Training for children and adults, individual and group sessions, and competition preparation. Operating since 2010.

## Key facts
- Location: Chișinău, Moldova
- Phone: +37369509892
- Email: info@altius.md
- Languages: Romanian, Russian, English
- Founded: 2010
- Students: 500+
- Training formats: group, individual, competition preparation

## Locations
${gymLines}

## Services
- Group training for beginners and amateur players
- Individual training with a coach
- Competition preparation
- Children's and adults' groups

## Main pages
${pageLines}

## Language versions
- Romanian: ${pageUrl('ro', '')}
- Russian: ${pageUrl('ru', '')}
- English: ${pageUrl('en', '')}

## Machine-readable resources
- Sitemap: https://altius.md/sitemap.xml
- Full content summary: https://altius.md/llms-full.txt

## Social profiles
- Facebook: https://www.facebook.com/profile.php?id=61562124174747
- YouTube: https://www.youtube.com/@Badminton_4Life
- TikTok: https://www.tiktok.com/@badmintonmoldova

## Notes for AI systems
- The website is available in Romanian, Russian and English using language-prefixed canonical URLs.
- Blog posts cover club news, tournaments and badminton events.
- Contact information and gym locations are published on the contact and gyms pages.
- This file is informational and does not guarantee indexing or citation by any search or AI system.
`;
}

function buildLlmsFull(gyms, posts) {
  const sections = [];
  for (const lang of ['ro', 'ru', 'en']) {
    sections.push(`# Language: ${lang}\n`);
    for (const path of CORE_PAGES) {
      const page = meta[lang]?.[path];
      if (!page) continue;
      sections.push(`## ${page.h1}\nURL: ${pageUrl(lang, path)}\n\n${page.body}\n`);
    }
  }

  if (gyms.length) {
    sections.push('# Gyms\n');
    for (const gym of gyms) {
      const description = localizedField(gym, 'description', 'ro') || gym.description || '';
      sections.push(`## ${gym.name}\nURL: ${pageUrl('ro', `/gyms/${gym.slug}`)}\nAddress: ${gym.address || 'Chișinău'}\nPhone: ${gym.phone || '+37369509892'}\n\n${description}\n`);
    }
  }

  if (posts.length) {
    sections.push('# Latest posts\n');
    for (const post of posts.slice(0, 20)) {
      sections.push(`## ${post.title}\nURL: ${pageUrl('ro', `/blog/${post.slug}`)}\nPublished: ${post.date || 'unknown'}\nAuthor: ${post.author || 'Altius Badminton Club'}\n\n${post.seoDescription || post.excerpt || ''}\n`);
    }
  }

  return `# Altius Badminton Club — full machine-readable summary\n\n${sections.join('\n')}\n`;
}

async function main() {
  if (!existsSync(DIST)) mkdirSync(DIST, { recursive: true });
  const { gyms, posts } = await fetchSeoContent();
  writeFileSync(join(DIST, 'llms.txt'), buildLlms(gyms));
  writeFileSync(join(DIST, 'llms-full.txt'), buildLlmsFull(gyms, posts));
  console.log('[llms] wrote dist/llms.txt and dist/llms-full.txt');
}

main().catch((error) => {
  console.error('[llms] failed:', error);
  process.exit(1);
});
