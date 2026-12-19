// Per-page head tags set from the browser, for pages whose content comes from the API. The build writes the same tags into the
// prerendered listing pages (scripts/generate-seo-files.mjs), so crawlers that do not run JavaScript still see them.

export type PageMeta = {
  title?: string
  description?: string
  canonical?: string
  image?: string
  noindex?: boolean
  schema?: Record<string, unknown>
}

const SCHEMA_ID = 'page-schema'

/** The public website address: VITE_SITE_URL when set, else the address the page is being viewed on. */
export function siteOrigin(): string {
  const configured = String(import.meta.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '')
  return configured && /^https?:\/\//.test(configured) && !/yourdomain|example\.com/i.test(configured) ? configured : window.location.origin
}

export function siteName(): string {
  return String(import.meta.env.VITE_SITE_NAME || '').trim()
}

/** Apply the tags and return a function that puts every one of them back as it was, for use as an effect cleanup. */
export function applyPageMeta(meta: PageMeta): () => void {
  const restore: Array<() => void> = []
  // A prerendered page records the app shell's own title and description on <html> and marks the tags that belong to that one page, so
  // leaving it client-side puts the shell's values back instead of leaving the first page's canonical and title behind.
  const shell = document.documentElement.dataset
  const setAttr = (selector: string, make: () => HTMLMetaElement | HTMLLinkElement, attr: string, value: string | undefined, shellValue?: string) => {
    if (!value) return
    let element = document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector)
    const created = !element
    if (!element) { element = make(); document.head.appendChild(element) }
    const previous = shellValue ?? element.getAttribute(attr)
    const perPage = element.hasAttribute('data-prerendered')
    element.setAttribute(attr, value)
    const target = element
    restore.push(() => { if (created || perPage) target.remove(); else if (previous !== null) target.setAttribute(attr, previous); else target.removeAttribute(attr) })
  }
  const meta_ = (key: 'name' | 'property', name: string) => () => { const el = document.createElement('meta'); el.setAttribute(key, name); return el }

  if (meta.title) { const previous = shell.shellTitle ?? document.title; document.title = meta.title; restore.push(() => { document.title = previous }) }
  setAttr('meta[name="description"]', meta_('name', 'description'), 'content', meta.description, shell.shellDescription)
  setAttr('meta[property="og:title"]', meta_('property', 'og:title'), 'content', meta.title, shell.shellTitle)
  setAttr('meta[property="og:description"]', meta_('property', 'og:description'), 'content', meta.description, shell.shellDescription)
  setAttr('meta[property="og:url"]', meta_('property', 'og:url'), 'content', meta.canonical)
  setAttr('meta[property="og:image"]', meta_('property', 'og:image'), 'content', meta.image)
  setAttr('meta[name="twitter:image"]', meta_('name', 'twitter:image'), 'content', meta.image)
  setAttr('link[rel="canonical"]', () => { const el = document.createElement('link'); el.rel = 'canonical'; return el }, 'href', meta.canonical)
  if (meta.noindex) setAttr('meta[name="robots"]', meta_('name', 'robots'), 'content', 'noindex, nofollow')
  if (meta.schema) {
    const script = document.createElement('script')
    script.id = SCHEMA_ID
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(meta.schema).replaceAll('<', '\\u003c')
    // a prerendered copy of the same data is replaced, not duplicated
    const earlier = document.getElementById(SCHEMA_ID)
    earlier?.remove()
    document.head.appendChild(script)
    restore.push(() => { script.remove() })
  }
  return () => restore.reverse().forEach(undo => undo())
}
