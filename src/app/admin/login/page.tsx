'use client'

import { Suspense, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, Lock, AlertCircle, Fingerprint } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export const dynamic = 'force-dynamic'

function AdminLoginContent() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const email = (formData.get('email') as string).trim()
    const password = formData.get('password') as string

    try {
      const { data, error: signInError } = await authClient.signIn.email({
        email,
        password,
      })

      if (signInError) {
        if (signInError.status === 429) {
          setError('Too many login attempts. Please wait a moment and try again.')
        } else {
          setError(signInError.message || 'Invalid email or password')
        }
        return
      }

      if (data && 'twoFactorRedirect' in data && data.twoFactorRedirect) {
        router.push('/admin/verify-2fa')
        return
      }

      router.push('/admin')
      router.refresh()
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  async function handlePasskeySignIn() {
    setIsPasskeyLoading(true)
    setError(null)

    try {
      const { error: passkeyError } = await authClient.signIn.passkey()

      if (passkeyError) {
        setError(passkeyError.message || 'Passkey sign-in failed.')
        return
      }

      router.push('/admin')
      router.refresh()
    } catch {
      setError('Passkey sign-in was cancelled or failed.')
    } finally {
      setIsPasskeyLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark-950 mesh-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">Admin Login</h1>
          <p className="text-gray-400">Sign in to manage your content</p>
        </div>

        <div className="glass-card p-8 space-y-6">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-400">
              <AlertCircle size={20} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <label htmlFor="login-email" className="sr-only">
                Email
              </label>
              <Mail aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
              <Input
                id="login-email"
                name="email"
                type="email"
                placeholder="Email"
                autoComplete="email webauthn"
                required
                className="pl-10"
              />
            </div>

            <div className="relative">
              <label htmlFor="login-password" className="sr-only">
                Password
              </label>
              <Lock aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
              <Input
                id="login-password"
                name="password"
                type="password"
                placeholder="Password"
                autoComplete="current-password"
                required
                className="pl-10"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isLoading}
            >
              {isLoading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-dark-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-dark-800/50 px-2 text-gray-500">or</span>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            isLoading={isPasskeyLoading}
            onClick={handlePasskeySignIn}
            iconLeft={<Fingerprint className="w-5 h-5" />}
          >
            Sign in with Passkey
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-dark-950 mesh-background flex items-center justify-center">
          <div className="text-white">Loading...</div>
        </div>
      }
    >
      <AdminLoginContent />
    </Suspense>
  )
}
