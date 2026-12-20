import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { loadEnv } from 'vite'
import { buildAgentsGuide, buildLlmsTxt, buildRobotsTxt, buildShellHtml, buildSitemapXml, normalizeSiteOrigin, writeListingPages } from './seo-files.mjs'

const mode = process.env.NODE_ENV || 'production'
const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
const origin = normalizeSiteOrigin(env.VITE_SITE_URL || env.VITE_TRADLY_DOMAIN || '')
const siteName = String(env.VITE_SITE_NAME || (origin ? new URL(origin).hostname : 'Tradly storefront')).trim()
const apiBaseUrl = String(env.VITE_TRADLY_BASE_URL || 'https://api.tradly.app').replace(/\/+$/, '')
const publicKey = String(env.VITE_TRADLY_PK_KEY || env.VITE_TRADLY_PUBLISHABLE_KEY || env.VITE_TRADLY_PUBLIC_KEY || '').trim()
const currency = String(env.VITE_DEFAULT_CURRENCY || 'USD')
const language = String(env.VITE_DEFAULT_LANGUAGE || 'en')
const siteDescription = String(env.VITE_SITE_DESCRIPTION || '').trim()
const siteImage = String(env.VITE_SITE_IMAGE || '').trim()
const maxListingPages = Math.max(0, Number(env.SEO_MAX_LISTING_PAGES ?? 1000) || 0)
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
  writeFile(path.join(outputDir, 'llms.txt'), buildLlmsTxt({ origin, siteName, listings }), 'utf8'),
  writeFile(path.join(outputDir, 'agents.md'), buildAgentsGuide({ origin, siteName }), 'utf8'),
])

// The app shell gets the site-level tags; every public listing then gets its own static page built from that shell, so a crawler that does not
// run JavaScript (ChatGPT's search and browsing crawlers among them) reads the title, price, image and Product data of /l/<slug>.
const shellPath = path.join(outputDir, 'index.html')
const siteNameConfigured = String(env.VITE_SITE_NAME || '').trim()
let prerendered = 0
try {
  const shell = buildShellHtml(await readFile(shellPath, 'utf8'), { origin, siteName: siteNameConfigured, siteDescription, siteImage })
  await writeFile(shellPath, shell, 'utf8')
  await writeFile(path.join(outputDir, '404.html'), shell.replace('</head>', '  <meta name="robots" content="noindex, nofollow" />\n  </head>'), 'utf8')
  prerendered = await writeListingPages(outputDir, shell, listings, { origin, siteName: siteNameConfigured, limit: maxListingPages })
} catch (error) {
  console.warn(`SEO generation: could not write the app shell or listing pages (${error instanceof Error ? error.message : 'failed'}).`)
}

if (!origin) console.warn('SEO generation: set VITE_SITE_URL (recommended) or VITE_TRADLY_DOMAIN to publish canonical absolute links.')
console.info(`SEO discovery files generated in dist/ (${listings.length} public listings in the sitemap, ${prerendered} listing pages prerendered).`)
