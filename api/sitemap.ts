import type { VercelRequest, VercelResponse } from '@vercel/node'
import { buildSitemapXml, fetchSeoContent } from '../scripts/seo-core.mjs'
import { FALLBACK_GYM_SLUGS, STATIC_ROUTES } from '../scripts/seo-routes.mjs'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')

  try {
    const { posts, gyms } = await fetchSeoContent()

    const gymRoutes = (gyms.length ? gyms : FALLBACK_GYM_SLUGS.map((slug) => ({ slug })))
      .filter((gym: any) => gym.slug)
      .map((gym: any) => ({
        path: `/gyms/${gym.slug}`,
        priority: '0.8',
        changefreq: 'weekly',
        lastmod: gym._updatedAt,
      }))

    const postRoutes = posts
      .filter((post: any) => post.slug)
      .map((post: any) => ({
        path: `/blog/${post.slug}`,
        priority: '0.7',
        changefreq: 'weekly',
        lastmod: post._updatedAt || post.date,
      }))

    res.status(200).send(buildSitemapXml([...STATIC_ROUTES, ...gymRoutes, ...postRoutes]))
  } catch {
    // Never make the sitemap a hard 500 because a CMS/API dependency is down.
    res.status(200).send(buildSitemapXml([
      ...STATIC_ROUTES,
      ...FALLBACK_GYM_SLUGS.map((slug) => ({
        path: `/gyms/${slug}`,
        priority: '0.8',
        changefreq: 'weekly',
      })),
    ]))
  }
}
