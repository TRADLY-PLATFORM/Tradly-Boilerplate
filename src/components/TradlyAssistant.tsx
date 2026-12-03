import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAddToCartMutation } from '@/state/cart/api'

const SCRIPT_ID = 'tradly-ai-search-widget'
const WIDGET_URL = 'https://api-eu-aisearch.tradly.app/v1/integrations/tradly/widget.js'

// The live template demos are built with these (templates/demo.sh in Sky); their addresses are not Tradly domains, so there
// is nothing for the assistant to find. A customer's site has neither variable.
const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {}
const IS_DEMO = Boolean((env.VITE_TRADLY_ANALYTICS_PROJECT ?? '').trim())

type WidgetProduct = { id?: number | string; listing_id?: number | string; slug?: string; name?: string; title?: string }

// A listing address the storefront understands: its slug, or "<id>-<name>" like the Tradly storefront builds it.
export function listingPathFor(product: WidgetProduct | null | undefined): string | null {
  if (!product) return null
  const id = product.id ?? product.listing_id
  const name = String(product.name ?? product.title ?? '')
  const slug = product.slug || (id !== undefined && id !== '' ? `${id}${name ? '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : ''}` : '')
  return slug ? `/l/${slug}` : null
}

/**
 * The Tradly AI shopping assistant: the same one-line loader Barrow uses. The widget service finds the store by the address
 * the visitor is on (a domain registered with Tradly; Sky registers each site's haifa.my address when it builds the site) and
 * draws a floating chat button for it. Until the store is connected on the AI side the script answers with an empty comment
 * and the page shows nothing, so it is safe to leave on. The widget reports clicks and "add to cart" as window messages;
 * they open the listing and fill the cart here.
 */
export default function TradlyAssistant() {
  const navigate = useNavigate()
  const [addToCart] = useAddToCartMutation()

  useEffect(() => {
    if (IS_DEMO || typeof document === 'undefined') return
    const host = window.location.hostname
    if (!host || host === 'localhost' || host === '127.0.0.1' || document.getElementById(SCRIPT_ID)) return
    try {
      const script = document.createElement('script')
      script.id = SCRIPT_ID
      script.async = true
      script.src = `${WIDGET_URL}?domain=${encodeURIComponent(host)}`
      // If it fails to load (ad blocker, network), remove the tag so a later mount can try again.
      script.onerror = () => script.remove()
      document.body.appendChild(script)
    } catch {
      /* the assistant must never break the page */
    }
  }, [])

  useEffect(() => {
    if (IS_DEMO) return
    const onMessage = (event: MessageEvent) => {
      const message = event.data as { source?: string; type?: string; data?: { product?: WidgetProduct } & WidgetProduct } | null
      if (!message || message.source !== 'tradly-chat-widget') return
      const product = message.data?.product ?? message.data
      const path = listingPathFor(product)
      if (message.type === 'product_click' && path) {
        navigate(path)
      } else if (message.type === 'product_add_to_cart' && product) {
        const id = product.id ?? product.listing_id
        if (id === undefined || id === '') return
        // A cart that cannot take the item (another seller, another kind of listing) is sorted out on the listing page.
        addToCart({ listing_id: Number(id), quantity: 1 }).then((result) => {
          if ('error' in result && path) navigate(path)
        })
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [navigate, addToCart])

  return null
}
