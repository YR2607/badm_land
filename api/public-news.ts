import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@sanity/client'

const projectId = process.env.VITE_SANITY_PROJECT_ID || process.env.SANITY_PROJECT_ID
const dataset = process.env.VITE_SANITY_DATASET || process.env.SANITY_DATASET || 'production'
const apiVersion = process.env.VITE_SANITY_API_VERSION || process.env.SANITY_API_VERSION || '2024-01-01'
const BASE_URL = 'https://altius.md'

const client = projectId
  ? createClient({ projectId, dataset, apiVersion, useCdn: true })
  : null

type PublicNewsItem = {
  id: string
  source: 'altius' | 'bwf'
  sourceType: 'cms_post' | 'club_embed' | 'world_news'
  title: string
  excerpt?: string
  content?: unknown
  image?: string
  imageAlt?: string
  publishedAt: string
  updatedAt?: string
  category: string
  author?: string
  featured: boolean
  originalUrl?: string
  slug?: string
  language: string
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

function safeDate(v: unknown): string | null {
  const s = asString(v)
  if (!s) return null
  const t = Date.parse(s)
  return Number.isNaN(t) ? null : new Date(t).toISOString()
}

function safeHttpUrl(v: unknown): string | undefined {
  const s = asString(v)
  if (!s) return undefined
  try {
    const u = new URL(s)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : undefined
  } catch {
    return undefined
  }
}

// clubEmbed.url may contain a plain URL or raw <iframe> embed HTML.
function extractEmbedUrl(raw: string, origin: string): string | undefined {
  const s = asString(raw)
  if (!s) return undefined
  if (!/<\s*iframe[\s\S]*?>/i.test(s)) return safeHttpUrl(s)
  const m = s.match(/<iframe[^>]*\s+src=["']([^"']+)["'][^>]*>/i)
  const src = m?.[1]
  if (!src) return undefined
  try {
    const u = new URL(src, origin)
    const hrefParam = u.searchParams.get('href')
    if (hrefParam) {
      try {
        return safeHttpUrl(decodeURIComponent(hrefParam))
      } catch {
        return undefined
      }
    }
    return safeHttpUrl(u.toString())
  } catch {
    return undefined
  }
}

function normalizeUrlKey(url: string): string {
  try {
    const u = new URL(url)
    return (u.hostname + u.pathname).replace(/\/+$/, '').toLowerCase()
  } catch {
    return url.toLowerCase()
  }
}

async function fetchPosts(): Promise<PublicNewsItem[]> {
  if (!client) return []
  const groq = String.raw
  const posts = await client.fetch(groq`
    *[_type == "post" && !(_id in path("drafts.**")) && defined(slug.current)]
      | order(coalesce(date, _createdAt) desc) {
      _id,
      _updatedAt,
      title,
      "slug": slug.current,
      excerpt,
      "image": image.asset->url,
      "imageAlt": image.alt,
      date,
      featured,
      "author": author->name,
      "category": select(defined(category->slug.current) => category->slug.current, "news")
    }
  `)
  const out: PublicNewsItem[] = []
  for (const p of Array.isArray(posts) ? posts : []) {
    const title = asString(p?.title)
    const slug = asString(p?.slug)
    const publishedAt = safeDate(p?.date)
    if (!title || !slug || !publishedAt) continue
    out.push({
      id: asString(p._id) || `post-${slug}`,
      source: 'altius',
      sourceType: 'cms_post',
      title,
      excerpt: asString(p.excerpt) || undefined,
      image: safeHttpUrl(p.image),
      imageAlt: asString(p.imageAlt) || undefined,
      publishedAt,
      updatedAt: safeDate(p._updatedAt) || undefined,
      category: asString(p.category) || 'news',
      author: asString(p.author) || undefined,
      featured: p.featured === true,
      originalUrl: `${BASE_URL}/ro/blog/${slug}`,
      slug,
      language: 'ru',
    })
  }
  return out
}

async function fetchEmbeds(origin: string): Promise<PublicNewsItem[]> {
  if (!client) return []
  const groq = String.raw
  const embeds = await client.fetch(groq`
    *[_type == "clubEmbed" && !(_id in path("drafts.**"))]
      | order(publishedAt desc) {
      _id, _updatedAt, title, kind, publishedAt, url, description, coverAlt, coverUrl,
      "cover": cover.asset->url
    }
  `)
  const out: PublicNewsItem[] = []
  for (const e of Array.isArray(embeds) ? embeds : []) {
    const title = asString(e?.title)
    const publishedAt = safeDate(e?.publishedAt)
    if (!title || !publishedAt) continue
    const kind = asString(e.kind) === 'event' ? 'event' : 'news'
    out.push({
      id: asString(e._id) || `embed-${publishedAt}`,
      source: 'altius',
      sourceType: 'club_embed',
      title,
      excerpt: asString(e.description) || undefined,
      image: safeHttpUrl(e.cover) || safeHttpUrl(e.coverUrl),
      imageAlt: asString(e.coverAlt) || undefined,
      publishedAt,
      updatedAt: safeDate(e._updatedAt) || undefined,
      category: kind,
      featured: false,
      originalUrl: extractEmbedUrl(asString(e.url), origin),
      language: 'ru',
    })
  }
  return out
}

async function fetchBwf(origin: string): Promise<PublicNewsItem[]> {
  const res = await fetch(`${origin}/data/bwf_news.json`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) return []
  const data = await res.json()
  const items = Array.isArray(data?.items) ? data.items : []
  const out: PublicNewsItem[] = []
  for (const [idx, it] of items.entries()) {
    const title = asString(it?.title)
    const href = safeHttpUrl(it?.href)
    const publishedAt = safeDate(it?.date)
    if (!title || !href || !publishedAt) continue
    out.push({
      id: `bwf-${normalizeUrlKey(href)}` || `bwf-${idx}`,
      source: 'bwf',
      sourceType: 'world_news',
      title,
      excerpt: asString(it.preview) || undefined,
      image: safeHttpUrl(it.img),
      publishedAt,
      category: 'world',
      featured: false,
      originalUrl: href,
      language: 'en',
    })
  }
  return out
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET')
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const proto = (req.headers['x-forwarded-proto'] as string) || 'https'
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'altius.md'
  const origin = `${proto}://${host}`

  const settled = await Promise.allSettled([
    fetchPosts(),
    fetchEmbeds(origin),
    fetchBwf(origin),
  ])

  const all: PublicNewsItem[] = []
  const errors: string[] = []
  const names = ['cms_post', 'club_embed', 'world_news']
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') all.push(...r.value)
    else errors.push(names[i])
  })

  // Dedupe: stable id, then normalized canonical URL.
  const seen = new Set<string>()
  const items: PublicNewsItem[] = []
  for (const it of all) {
    const keys = [`id:${it.id}`]
    if (it.originalUrl) keys.push(`url:${normalizeUrlKey(it.originalUrl)}`)
    if (keys.some((k) => seen.has(k))) continue
    keys.forEach((k) => seen.add(k))
    items.push(it)
  }

  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))

  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
  res.status(200).json({
    version: 1,
    source: 'altius.md',
    generatedAt: new Date().toISOString(),
    partial: errors.length > 0 ? errors : undefined,
    items,
  })
}
