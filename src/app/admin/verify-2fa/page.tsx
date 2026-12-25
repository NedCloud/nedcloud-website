'use client'

import { Suspense, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Shield } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export const dynamic = 'force-dynamic'

function Verify2FAContent() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [useBackupCode, setUseBackupCode] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const trimmed = code.trim()
    if (!useBackupCode && trimmed.length !== 6) {
      setError('Please enter a 6-digit code')
      return
    }

    if (useBackupCode && trimmed.length < 6) {
      setError('Please enter a valid backup code')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = useBackupCode
        ? await authClient.twoFactor.verifyBackupCode({ code: trimmed })
        : await authClient.twoFactor.verifyTotp({ code: trimmed })

      if (result.error) {
        if (result.error.status === 429) {
          setError('Too many attempts. Please wait a moment and try again.')
        } else {
          setError(result.error.message || 'Invalid verification code')
        }
        setCode('')
        return
      }

      router.push('/admin')
      router.refresh()
    } catch {
      setError('Failed to verify code')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark-950 mesh-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-neon-blue/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-neon-blue" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Two-Factor Authentication</h1>
          <p className="text-gray-400">
            {useBackupCode
              ? 'Enter one of your backup recovery codes'
              : 'Enter the 6-digit code from your authenticator app'}
          </p>
        </div>

        <div className="glass-card p-8 space-y-4">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-400">
              <AlertCircle size={20} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
            <label htmlFor="verify-2fa-code" className="sr-only">
              {useBackupCode ? 'Backup code' : '6-digit verification code'}
            </label>
            <Input
              id="verify-2fa-code"
              type="text"
              value={code}
              onChange={(e) =>
                setCode(
                  useBackupCode
                    ? e.target.value.trim()
                    : e.target.value.replace(/\D/g, '').slice(0, 6)
                )
              }
              placeholder={useBackupCode ? 'Backup code' : '000000'}
              className="text-center text-2xl tracking-widest"
              maxLength={useBackupCode ? 32 : 6}
              autoFocus
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isLoading}
            >
              Verify
            </Button>

            <button
              type="button"
              onClick={() => {
                setUseBackupCode((prev) => !prev)
                setCode('')
                setError(null)
              }}
              className="w-full text-gray-400 hover:text-white text-xs"
            >
              {useBackupCode ? 'Use authenticator app code' : 'Use a backup code'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => router.push('/admin/login')}
            className="w-full text-gray-400 hover:text-white text-sm"
          >
            Use a different account
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Verify2FAPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-dark-950 mesh-background flex items-center justify-center">
          <div className="text-white">Loading...</div>
        </div>
      }
    >
      <Verify2FAContent />
    </Suspense>
  )
}
