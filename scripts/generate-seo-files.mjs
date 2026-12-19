import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { loadEnv } from 'vite'
import { buildAgentsGuide, buildLlmsTxt, buildRobotsTxt, buildSitemapXml, normalizeSiteOrigin } from './seo-files.mjs'

const mode = process.env.NODE_ENV || 'production'
const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
const origin = normalizeSiteOrigin(env.VITE_SITE_URL || env.VITE_TRADLY_DOMAIN || '')
const siteName = String(env.VITE_SITE_NAME || (origin ? new URL(origin).hostname : 'Tradly storefront')).trim()
const apiBaseUrl = String(env.VITE_TRADLY_BASE_URL || 'https://api.tradly.app').replace(/\/+$/, '')
const publicKey = String(env.VITE_TRADLY_PK_KEY || env.VITE_TRADLY_PUBLISHABLE_KEY || env.VITE_TRADLY_PUBLIC_KEY || '').trim()
const currency = String(env.VITE_DEFAULT_CURRENCY || 'USD')
const language = String(env.VITE_DEFAULT_LANGUAGE || 'en')
const outputDir = path.resolve(process.cwd(), 'dist')

const listingsFrom = (response) => {
  const data = response?.data ?? response
  const nested = data?.data ?? data
  return {
    listings: Array.isArray(nested?.listings) ? nested.listings : [],
    total: Number(nested?.total_records ?? nested?.total ?? 0),
  }
}

async function fetchPublicListings() {
  if (!publicKey || /your[- ]?(public|publishable)[- ]?key/i.test(publicKey)) return []

  try {
    const module = await import('tradly')
    const sdk = module.default
    const all = []
    const perPage = 100
    const maxPages = 500

    for (let page = 1; page <= maxPages; page += 1) {
      const response = await sdk.app.getListings({
        bodyParam: { page, per_page: perPage },
        pkKey: publicKey,
        authKey: '',
        currency,
        language,
        baseURL: apiBaseUrl,
      })
      if (!response || response.status === false || response.error) {
        throw new Error('Tradly did not return a successful public listings response')
      }

      const { listings, total } = listingsFrom(response)
      all.push(...listings)
      if (!listings.length || listings.length < perPage || (total > 0 && all.length >= total)) break
    }
    return all
  } catch (error) {
    console.warn(`SEO generation: could not fetch public Tradly listings (${error instanceof Error ? error.message : 'request failed'}). Building the sitemap with public static routes only.`)
    return []
  }
}

const listings = await fetchPublicListings()
await mkdir(outputDir, { recursive: true })
await Promise.all([
  writeFile(path.join(outputDir, 'robots.txt'), buildRobotsTxt(origin), 'utf8'),
  writeFile(path.join(outputDir, 'sitemap.xml'), buildSitemapXml(origin, listings), 'utf8'),
  writeFile(path.join(outputDir, 'llms.txt'), buildLlmsTxt({ origin, siteName }), 'utf8'),
  writeFile(path.join(outputDir, 'agents.md'), buildAgentsGuide({ origin, siteName }), 'utf8'),
])

if (!origin) console.warn('SEO generation: set VITE_SITE_URL (recommended) or VITE_TRADLY_DOMAIN to publish canonical absolute links.')
console.info(`SEO discovery files generated in dist/ (${listings.length} public listings included).`)
