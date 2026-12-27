import { AppConfig } from '../config/app.config.ts'

/** The store's login setting from the Tradly admin: 1 email, 3 phone number. */
export const getAuthType = async (): Promise<number> => {
  const reply = await fetch(`${AppConfig.apiBaseUrl}/v1/configs?key_group=general`, {
    headers: { Authorization: `Bearer ${AppConfig.pkKey}` },
  })
  if (!reply.ok) throw new Error(`Store settings: ${reply.status}`)
  const body = await reply.json()
  return Number(body?.data?.configs?.auth_type ?? 1)
}
