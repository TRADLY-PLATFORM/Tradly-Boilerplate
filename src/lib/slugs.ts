/**
 * Link addresses for categories and listings. Tradly sends an empty string as the slug for items that have none (the sample
 * data does), and `slug ?? fallback` keeps an empty string, which made links go to `/lc/` and `/l/` and React warn about
 * duplicate keys. An empty slug falls back here.
 */
type Named = { id: string | number; name?: string; slug?: string | null }

export function categorySlug(category: Named): string {
  const slug = String(category.slug ?? '').trim()
  if (slug) return slug
  const name = String(category.name ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  return name ? `${category.id}-${name}` : String(category.id)
}

export function listingSlug(listing: { id: string | number; slug?: string | null }): string {
  const slug = String(listing.slug ?? '').trim()
  return slug || String(listing.id)
}
