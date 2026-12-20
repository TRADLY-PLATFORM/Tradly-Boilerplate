import { useEffect } from 'react'
import type { Listing } from '@/types/listing.types'
import { applyPageMeta, siteName, siteOrigin } from '@/src/lib/pageMeta'
import { listingMetaDescription, productSchema } from '@/src/lib/seo.mjs'

/**
 * Title, description, canonical, share image and Product data for the open listing, written into the head once it has loaded.
 * `build` writes the same tags into the prerendered /l/<slug> page, so crawlers that do not run JavaScript get them too.
 * A listing that could not be loaded is marked noindex so a dead address does not stay in an index.
 */
export function useListingSeo(listing: Listing | undefined, failed: boolean) {
  useEffect(() => {
    if (failed) return applyPageMeta({ noindex: true })
    if (!listing?.slug) return
    const name = siteName()
    const origin = siteOrigin()
    const image = listing.images?.find(src => /^https?:\/\//.test(src))
    return applyPageMeta({
      title: name ? `${listing.title} | ${name}` : listing.title,
      description: listingMetaDescription(listing, name),
      canonical: `${origin}/l/${encodeURIComponent(listing.slug)}`,
      image,
      schema: productSchema(listing, { origin }),
    })
  }, [listing, failed])
}
