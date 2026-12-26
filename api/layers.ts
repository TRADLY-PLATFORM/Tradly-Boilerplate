import TradlySDK from 'tradly'
import { AppConfig } from '../config/app.config.ts'
import { buildAppQueryPayload } from './sdk-context.ts'

/** A Tradly content layer used as a site page: its text is HTML the store owner edits. */
export interface PageLayer {
  id: string | number
  slug: string
  title: string
  content?: string
  active?: boolean
}

export const listPageLayers = async (): Promise<PageLayer[]> => {
  const reply = await (TradlySDK as any).app.getLayer(
    buildAppQueryPayload({ type: 'page', page: 1, per_page: 30 }, '', '', 'en'),
  )
  return ((reply?.data?.layers ?? []) as PageLayer[]).filter((page) => page.slug && page.active !== false)
}

export const getPageLayer = async (slug: string): Promise<PageLayer | null> => {
  const reply = await (TradlySDK as any).app.getLayerDetailBySlug({
    id: encodeURIComponent(slug),
    pkKey: AppConfig.pkKey,
    authKey: '',
    language: 'en',
  })
  const layer = reply?.data?.layer ?? reply?.data
  return layer?.title && layer.active !== false ? (layer as PageLayer) : null
}
