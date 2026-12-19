export const AI_CRAWLERS: string[]
export function isSafeSlug(slug: unknown): slug is string
export function plainText(value: unknown, maxLength?: number): string
export function listingPrice(listing: unknown): { amount: number; currency: string }
export function listingMetaDescription(listing: unknown, siteName?: string): string
export function productSchema(listing: unknown, options?: { origin?: string }): Record<string, unknown>
export function siteSchemas(origin: string, siteName: string): Record<string, unknown>[]
