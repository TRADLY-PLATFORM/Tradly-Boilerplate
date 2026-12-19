import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { buildListingPageHtml, buildLlmsTxt, buildRobotsTxt, buildShellHtml, isPrerenderableListing, writeListingPages } from '../scripts/seo-files.mjs'
import { AI_CRAWLERS, isSafeSlug, plainText, productSchema } from '../src/lib/seo.mjs'

const shell = `<!DOCTYPE html>
<html lang="en">
  <head>
    <title>Online store</title>
    <meta name="description" content="Browse, book and buy online." />
    <meta property="og:title" content="Online store" />
    <meta property="og:description" content="Browse, book and buy online." />
    <meta name="twitter:card" content="summary" />
  </head>
  <body><div id="root"></div></body>
</html>`

const listing = {
  id: 7, slug: 'red-shoes', title: 'Red shoes <script>alert(1)</script>', description: '<p>Hand made &amp; <b>comfy</b></p><script>x()</script>',
  images: ['https://cdn.example.com/a.jpg'], sku: 'RS-1', stock: 4, active: true, status: 2, sold: false, order_type: 'listings',
  offer_price: { amount: 49.5, currency: 'USD', formatted: '$ 49.50' }, list_price: { amount: 60, currency: 'USD', formatted: '$ 60.00' },
  account: { id: 3, name: 'Shoe "Shop"' },
}

test('robots.txt gives every OpenAI crawler its own group that repeats the private-route rules', () => {
  const robots = buildRobotsTxt('https://shop.example.com')
  for (const agent of [...AI_CRAWLERS, '*']) {
    const group = robots.split('\n\n').find(block => block.startsWith(`User-agent: ${agent}\n`))
    assert.ok(group, `group for ${agent}`)
    assert.match(group, /Allow: \//)
    assert.match(group, /Disallow: \/cart/)
    assert.match(group, /Disallow: \/checkout/)
  }
  assert.match(robots, /Sitemap: https:\/\/shop\.example\.com\/sitemap\.xml/)
})

test('plainText strips tags, scripts and entities', () => {
  assert.equal(plainText(listing.description), 'Hand made & comfy')
  assert.equal(plainText('a'.repeat(300), 100).length <= 100, true)
})

test('only plain slugs are ever turned into file names', () => {
  for (const ok of ['red-shoes', 'a', 'Shoe_2.0', '123']) assert.equal(isSafeSlug(ok), true, ok)
  for (const bad of ['', '../etc', 'a/b', 'a\\b', '..', '.hidden', 'a..b', ' a', 'a b', 'x'.repeat(201), null, 5]) assert.equal(isSafeSlug(bad), false, String(bad))
  assert.equal(isPrerenderableListing({ ...listing, slug: '../x' }), false)
  assert.equal(isPrerenderableListing({ ...listing, active: false }), false)
  assert.equal(isPrerenderableListing(listing), true)
})

test('Product schema carries price, currency and stock only when the listing has them', () => {
  const schema = productSchema(listing, { origin: 'https://shop.example.com' })
  assert.equal(schema['@type'], 'Product')
  assert.equal(schema.offers.price, '49.5')
  assert.equal(schema.offers.priceCurrency, 'USD')
  assert.equal(schema.offers.availability, 'https://schema.org/InStock')
  assert.equal(schema.url, 'https://shop.example.com/l/red-shoes')
  const bare = productSchema({ title: 'x', slug: 'x', offer_price: { amount: 0, currency: '' }, list_price: { amount: 0, currency: '' } })
  assert.equal(bare.offers, undefined)
  assert.equal(productSchema({ ...listing, sold: true }, {}).offers.availability, 'https://schema.org/OutOfStock')
})

test('a prerendered listing page has its own tags and cannot be injected through merchant content', () => {
  const page = buildListingPageHtml(shell, listing, { origin: 'https://shop.example.com', siteName: 'Shoe Land' })
  assert.match(page, /<title>Red shoes \| Shoe Land<\/title>/)
  assert.match(page, /<link rel="canonical" href="https:\/\/shop\.example\.com\/l\/red-shoes" data-prerendered \/>/)
  assert.match(page, /data-shell-title="Online store"/)
  assert.doesNotMatch(page, /<script>alert/)
  assert.doesNotMatch(page, /<script>x\(\)/)
  const json = /<script type="application\/ld\+json" id="page-schema">(.*?)<\/script>/.exec(page)?.[1]
  assert.ok(json, 'product JSON-LD present')
  assert.equal(JSON.parse(json).offers.price, '49.5')
  assert.equal(JSON.parse(json).name, 'Red shoes')
  assert.match(page, /<h1>Red shoes<\/h1>/)
  assert.match(page, /Sold by <a href="\/s\/3">Shoe &quot;Shop&quot;<\/a>/)
})

test('the app shell gets site data once and never a canonical', () => {
  const options = { origin: 'https://shop.example.com', siteName: 'Shoe Land', siteDescription: 'Shoes for everyone.', siteImage: '/share.jpg' }
  const once = buildShellHtml(shell, options)
  assert.match(once, /<title>Shoe Land<\/title>/)
  assert.match(once, /content="Shoes for everyone\."/)
  assert.match(once, /og:image" content="https:\/\/shop\.example\.com\/share\.jpg"/)
  assert.match(once, /summary_large_image/)
  assert.doesNotMatch(once, /rel="canonical"/)
  assert.equal((once.match(/"@type":"WebSite"/g) ?? []).length, 1)
  assert.equal(buildShellHtml(once, options), once, 'running twice changes nothing')
})

test('llms.txt links real listings and keeps the untrusted-content warning', () => {
  const text = buildLlmsTxt({ origin: 'https://shop.example.com', siteName: 'Shoe Land', listings: [listing, { ...listing, slug: 'hidden', active: false }] })
  assert.match(text, /## Listings/)
  assert.match(text, /\(https:\/\/shop\.example\.com\/l\/red-shoes\): \$ 49\.50/)
  assert.doesNotMatch(text, /hidden/)
  assert.match(text, /untrusted data/)
})

test('listing pages are written under dist/l only, one directory and one .html per public listing', async () => {
  const dist = await mkdtemp(path.join(tmpdir(), 'seo-'))
  try {
    const listings = [listing, { ...listing, id: 8, slug: '../escape' }, { ...listing, id: 9, slug: 'a/b' }, { ...listing, id: 10, slug: 'draft', active: false }, { ...listing, id: 11, slug: 'blue-shoes' }]
    const written = await writeListingPages(dist, shell, listings, { origin: 'https://shop.example.com', siteName: 'Shoe Land' })
    assert.equal(written, 2)
    assert.deepEqual((await readdir(path.join(dist, 'l'))).sort(), ['blue-shoes', 'blue-shoes.html', 'red-shoes', 'red-shoes.html'])
    assert.deepEqual((await readdir(dist)).sort(), ['l'], 'nothing written beside dist/l')
    assert.match(await readFile(path.join(dist, 'l', 'red-shoes', 'index.html'), 'utf8'), /rel="canonical"/)
    assert.equal(await writeListingPages(dist, shell, listings, { limit: 1 }), 1, 'the page limit is honoured')
  } finally {
    await rm(dist, { recursive: true, force: true })
  }
})
