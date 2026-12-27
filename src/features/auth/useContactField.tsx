import React, { useEffect, useState } from 'react'
import { getAuthType } from '@/api/auth-config'
import { Input } from '@/src/components/ui/input'
import { Label } from '@/src/components/ui/label'

let phoneLogin: Promise<boolean> | null = null

/** True when the store is set to phone login. Email is assumed until the store says otherwise. */
export function usePhoneLogin(): boolean {
  const [byPhone, setByPhone] = useState(false)
  useEffect(() => {
    let cancelled = false
    phoneLogin ??= getAuthType()
      .then((type) => type === 3)
      .catch(() => {
        phoneLogin = null
        return false
      })
    void phoneLogin.then((value) => {
      if (!cancelled) setByPhone(value)
    })
    return () => {
      cancelled = true
    }
  }, [])
  return byPhone
}

/** The field a customer identifies with (email or phone, as the store is set up) and its value for the API. */
export function useContactField() {
  const byPhone = usePhoneLogin()
  const [email, setEmail] = useState('')
  const [dialCode, setDialCode] = useState('')
  const [mobile, setMobile] = useState('')

  const field = byPhone ? (
    <div className="space-y-1.5">
      <Label htmlFor="mobile">Phone number</Label>
      <div className="flex gap-2">
        <Input
          aria-label="Country code"
          type="tel"
          className="w-20"
          value={dialCode}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 4)
            setDialCode(digits ? `+${digits}` : '')
          }}
          placeholder="+91"
          required
        />
        <Input
          id="mobile"
          type="tel"
          autoComplete="tel-national"
          className="flex-1"
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 14))}
          placeholder="Phone number"
          minLength={6}
          required
        />
      </div>
    </div>
  ) : (
    <div className="space-y-1.5">
      <Label htmlFor="email">Email</Label>
      <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
    </div>
  )

  const contact = byPhone ? { mobile, dial_code: dialCode } : { email }
  return { byPhone, field, contact }
}
