import { useMemo } from 'react'
import { useWebMCP } from 'use-webmcp-tool'
import type { Listing } from '@/types/listing.types'
import type { ListingVariant } from '@/types/variant.types'

const EMPTY_INPUT_SCHEMA = { type: 'object', properties: {}, additionalProperties: false }
const SUPPORTED_ORDER_TYPES = new Set(['listings', 'digital', 'membership', 'donation'])

const toPrice = (price: unknown) => {
  if (typeof price === 'number') return { amount: price, currency: null, formatted: null }
  if (!price || typeof price !== 'object') return { amount: null, currency: null, formatted: null }
  const value = price as Record<string, unknown>
  return {
    amount: typeof value.amount === 'number' ? value.amount : null,
    currency: typeof value.currency === 'string' ? value.currency : null,
    formatted: typeof value.formatted === 'string' ? value.formatted : null,
  }
}

const toVariant = (variant: ListingVariant) => ({
  id: variant.id,
  title: variant.title,
  stock: typeof variant.stock === 'number' ? variant.stock : null,
  price: toPrice(variant.offer_price ?? variant.list_price),
  attributes: (variant.variant_values ?? []).map(value => ({
    name: value.variant_type?.name ?? null,
    value: value.variant_type_value?.name ?? null,
  })),
})

export default function ProductWebMcpTools({ listing, variants = [] }: {
  listing: Listing
  variants?: ListingVariant[]
}) {
  const product = useMemo(() => ({
    id: listing.id,
    slug: listing.slug,
    url: typeof window === 'undefined' ? null : window.location.href,
    title: listing.title,
    description: listing.description,
    images: listing.images ?? [],
    price: toPrice(listing.offer_price ?? listing.list_price),
    categories: (listing.categories ?? []).map(category => ({ id: category.id, name: category.name, slug: category.slug })),
    seller: listing.account?.name ?? null,
    orderType: listing.order_type,
  }), [listing])

  const publicVariants = useMemo(() => variants.filter(variant => variant.active !== false).map(toVariant), [variants])
  const availability = useMemo(() => {
    const stock = typeof listing.stock === 'number' ? listing.stock : null
    const hasVariants = publicVariants.length > 0
    const inStock = listing.sold
      ? false
      : hasVariants
        ? publicVariants.some(variant => variant.stock != null && variant.stock > 0)
          ? true
          : publicVariants.every(variant => variant.stock === 0) ? false : null
        : stock == null ? null : stock > 0
    return {
      listingId: listing.id,
      orderType: listing.order_type,
      stock,
      sold: listing.sold,
      inStock,
      variants: publicVariants.map(({ id, title, stock: variantStock }) => ({ id, title, stock: variantStock })),
      availabilityIsSnapshot: true,
    }
  }, [listing.id, listing.order_type, listing.sold, listing.stock, publicVariants])

  const enabled = Boolean(listing.id && SUPPORTED_ORDER_TYPES.has(listing.order_type))

  useWebMCP({
    name: 'tradly_get_current_product',
    description: 'Returns public details and current pricing for the listing displayed on this page.',
    inputSchema: EMPTY_INPUT_SCHEMA,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    enabled,
    execute: async () => product,
  })

  useWebMCP({
    name: 'tradly_get_current_product_variants',
    description: 'Returns the public options and prices for the listing displayed on this page.',
    inputSchema: EMPTY_INPUT_SCHEMA,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    enabled,
    execute: async () => ({ listingId: listing.id, variants: publicVariants }),
  })

  useWebMCP({
    name: 'tradly_get_current_product_availability',
    description: 'Returns a current stock snapshot for the listing displayed on this page.',
    inputSchema: EMPTY_INPUT_SCHEMA,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    enabled,
    execute: async () => availability,
  })

  return null
}
