const STORAGE_KEY = 'tradly_form_attribution_v1'

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const

type UTMKey = typeof UTM_KEYS[number]
type StoredAttribution = Partial<Record<UTMKey, string>> & {
  referrer?: string
  source?: string
  landing_page_url?: string
}

const readStoredAttribution = (): StoredAttribution => {
  try {
    const value = window.sessionStorage.getItem(STORAGE_KEY)
    return value ? JSON.parse(value) as StoredAttribution : {}
  } catch {
    return {}
  }
}

/** Keep the first ad/referrer touch for this browser tab while the visitor navigates to a form. */
export const captureFormAttribution = (search: string, pageUrl: string, referrer: string): void => {
  if (typeof window === 'undefined') return

  const previous = readStoredAttribution()
  const params = new URLSearchParams(search)
  const incoming: Partial<Record<UTMKey, string>> = {}
  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim()
    if (value) incoming[key] = value
  }

  const incomingSource = params.get('source')?.trim() || incoming.utm_source
  const initialReferrer = previous.referrer || referrer
  let referrerSource = ''
  try {
    referrerSource = initialReferrer ? new URL(initialReferrer).hostname : ''
  } catch {
    referrerSource = ''
  }

  const next: StoredAttribution = {
    ...incoming,
    ...previous,
    referrer: initialReferrer,
    source: previous.source || incomingSource || referrerSource || 'direct',
    landing_page_url: previous.landing_page_url || pageUrl,
  }

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Attribution is optional; blocked storage must never prevent form submissions.
  }
}

/** Build the optional metadata supported by Tradly's public form-submission endpoint. */
export const getFormSubmissionMetadata = (pageUrl: string): Record<string, string> => {
  const stored = readStoredAttribution()
  const metadata: Record<string, string> = {
    referrer: stored.referrer ?? '',
    page_url: pageUrl,
    source: stored.source ?? 'direct',
    capture_time: new Date().toISOString(),
  }

  for (const key of UTM_KEYS) {
    if (stored[key]) metadata[key] = stored[key]!
  }
  if (stored.landing_page_url) metadata.landing_page_url = stored.landing_page_url
  return metadata
}
