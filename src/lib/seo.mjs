// Shared by the browser app (listing page, not-found page) and the build (scripts/generate-seo-files.mjs), so the
// structured data a crawler reads in the prerendered listing page is the same data the app writes once it loads.
// Plain ESM with a .d.mts beside it so both Node and TypeScript can import it.

/**
 * OpenAI's crawlers, named in robots.txt so the intent is on record. OAI-SearchBot indexes pages for ChatGPT search,
 * ChatGPT-User fetches a page when a person asks ChatGPT about it, GPTBot is the training crawler.
 */
export const AI_CRAWLERS = ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot']

/** A listing slug is safe to use as a file name and URL segment only if it is plain; anything else is skipped, never written to disk. */
export const isSafeSlug = (slug) => typeof slug === 'string' && /^[A-Za-z0-9][A-Za-z0-9._~-]{0,199}$/.test(slug) && !slug.includes('..')

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }

/** Merchant descriptions may contain HTML: reduce to plain text for meta tags and prerendered copy. */
export function plainText(value, maxLength = 0) {
  const text = String(value ?? '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#?\w+);/g, (match, name) => ENTITIES[name] ?? match)
    .replace(/\s+/g, ' ')
    .trim()
  if (!maxLength || text.length <= maxLength) return text
  const cut = text.slice(0, maxLength - 1)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), maxLength - 30)).trimEnd() + '…'
}

const amountOf = (price) => {
  if (typeof price === 'number') return { amount: price, currency: '' }
  if (price && typeof price === 'object' && typeof price.amount === 'number') return { amount: price.amount, currency: typeof price.currency === 'string' ? price.currency : '' }
  return { amount: 0, currency: '' }
}

/** The price a shopper pays: the offer price when there is one, else the list price. */
export function listingPrice(listing) {
  const offer = amountOf(listing?.offer_price)
  return offer.amount > 0 ? offer : amountOf(listing?.list_price)
}

export function listingMetaDescription(listing, siteName = '') {
  const text = plainText(listing?.description, 160)
  if (text) return text
  const price = listing?.offer_price?.formatted || listing?.list_price?.formatted
  return [listing?.title, price, siteName && `at ${siteName}`].filter(Boolean).join(' · ')
}

/** Product data an answer engine or search engine can read. Only fields the listing really has are written. */
export function productSchema(listing, { origin = '' } = {}) {
  const url = origin && listing?.slug ? `${origin}/l/${encodeURIComponent(listing.slug)}` : undefined
  const schema = { '@context': 'https://schema.org', '@type': 'Product', name: plainText(listing?.title, 200) }
  const description = plainText(listing?.description, 5000)
  if (description) schema.description = description
  const images = (Array.isArray(listing?.images) ? listing.images : []).filter(src => typeof src === 'string' && /^https?:\/\//.test(src)).slice(0, 6)
  if (images.length) schema.image = images
  for (const [key, field] of [['sku', 'sku'], ['gtin', 'gtin'], ['mpn', 'mpn']]) if (listing?.[field]) schema[key] = String(listing[field])
  if (url) schema.url = url
  const seller = listing?.account?.name
  if (seller) schema.brand = { '@type': 'Brand', name: seller }
  const { amount, currency } = listingPrice(listing)
  if (amount > 0 && currency) {
    const offer = { '@type': 'Offer', price: String(amount), priceCurrency: currency }
    if (url) offer.url = url
    if (listing.sold === true || (listing.stock === 0 && listing.order_type === 'listings')) offer.availability = 'https://schema.org/OutOfStock'
    else if (typeof listing.stock === 'number' && listing.stock > 0) offer.availability = 'https://schema.org/InStock'
    if (seller) offer.seller = { '@type': 'Organization', name: seller }
    schema.offers = offer
  }
  return schema
}

/** Site-level data, written once into the app shell so every page carries it. */
export function siteSchemas(origin, siteName) {
  if (!origin || !siteName) return []
  return [
    { '@context': 'https://schema.org', '@type': 'Organization', '@id': `${origin}/#organization`, name: siteName, url: origin },
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${origin}/#website`, name: siteName, url: origin, publisher: { '@id': `${origin}/#organization` } },
  ]
}
