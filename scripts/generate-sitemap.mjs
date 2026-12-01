import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { buildSitemapXml, fetchSeoContent } from './seo-core.mjs';
import { FALLBACK_GYM_SLUGS, STATIC_ROUTES } from './seo-routes.mjs';

const DIST = join(process.cwd(), 'dist');




async function main() {
  if (!existsSync(DIST)) mkdirSync(DIST, { recursive: true });
  const { posts, gyms, cmsEnabled } = await fetchSeoContent();

  const gymRoutes = (gyms.length ? gyms : FALLBACK_GYM_SLUGS.map((slug) => ({ slug })))
    .filter((gym) => gym.slug)
    .map((gym) => ({
      path: `/gyms/${gym.slug}`,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: gym._updatedAt,
    }));

  const postRoutes = posts
    .filter((post) => post.slug)
    .map((post) => ({
      path: `/blog/${post.slug}`,
      priority: '0.7',
      changefreq: 'weekly',
      lastmod: post._updatedAt || post.date,
    }));

  const xml = buildSitemapXml([...STATIC_ROUTES, ...gymRoutes, ...postRoutes]);
  writeFileSync(join(DIST, 'sitemap.xml'), xml);
  console.log(`[sitemap] wrote dist/sitemap.xml (${STATIC_ROUTES.length} static routes, ${gymRoutes.length} gyms, ${postRoutes.length} posts; cms=${cmsEnabled})`);
}

main().catch((error) => {
  console.error('[sitemap] failed:', error);
  process.exit(1);
});
