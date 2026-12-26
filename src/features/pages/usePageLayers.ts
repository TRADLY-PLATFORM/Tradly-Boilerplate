import { useEffect, useState } from 'react'
import { listPageLayers, type PageLayer } from '@/api/layers'

// One request per visit, shared by the header and footer.
let cache: Promise<PageLayer[]> | null = null

/** The store's pages (About us, Careers, Resources ...); empty while loading or when it has none. */
export function usePageLayers(): PageLayer[] {
  const [pages, setPages] = useState<PageLayer[]>([])
  useEffect(() => {
    let live = true
    cache ??= listPageLayers().catch(() => {
      cache = null
      return []
    })
    cache.then((found) => live && setPages(found))
    return () => {
      live = false
    }
  }, [])
  return pages
}
