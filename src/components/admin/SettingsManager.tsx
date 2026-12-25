'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Key, User, Save, Shield, ShieldCheck, ShieldOff, Copy, Check, Trash2, Globe, Palette } from 'lucide-react'
import QRCode from 'qrcode'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { PublicSiteSettings } from '@/lib/site-settings'
import { DEFAULT_THEME, THEMES, type Theme } from '@/lib/themes'

interface PasskeyItem {
  id: string
  name?: string | null
  credentialID: string
  deviceType: string
  backedUp: boolean
  transports?: string | null
  createdAt?: Date | string | null
}

export function SettingsManager({
  initialUser,
  initialTwoFactorEnabled,
  initialSiteSettings,
}: {
  initialUser: { name: string | null; email: string }
  initialTwoFactorEnabled: boolean
  initialSiteSettings?: PublicSiteSettings | null
}) {
  const router = useRouter()
  const [user, setUser] = useState(initialUser)
  const initialTheme: Theme = initialSiteSettings?.theme ?? DEFAULT_THEME
  const savedThemeRef = useRef<Theme>(initialTheme)
  const [siteSettings, setSiteSettings] = useState({
    siteName: initialSiteSettings?.siteName ?? '',
    siteTagline: initialSiteSettings?.siteTagline ?? '',
    siteDescription: initialSiteSettings?.siteDescription ?? '',
    email: initialSiteSettings?.email ?? '',
    phone: initialSiteSettings?.phone ?? '',
    address: initialSiteSettings?.address ?? '',
    linkedin: initialSiteSettings?.socialLinks?.linkedin ?? '',
    github: initialSiteSettings?.socialLinks?.github ?? '',
    twitter: initialSiteSettings?.socialLinks?.twitter ?? '',
    theme: initialTheme,
  })
  const [isSavingSite, setIsSavingSite] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(initialTwoFactorEnabled)
  const [twoFactorPassword, setTwoFactorPassword] = useState('')
  const [showSetup, setShowSetup] = useState(false)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [totpSecret, setTotpSecret] = useState<string | null>(null)
  const [setupToken, setSetupToken] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [copiedCode, setCopiedCode] = useState(false)

  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([])
  const [passkeyName, setPasskeyName] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const isRegisteringRef = useRef(false)
  const [deletingPasskeyId, setDeletingPasskeyId] = useState<string | null>(null)

  const fetchPasskeys = async () => {
    try {
      const { data } = await authClient.passkey.listUserPasskeys()
      if (Array.isArray(data)) {
        setPasskeys(data as PasskeyItem[])
      }
    } catch (error) {
      console.error('Failed to fetch passkeys:', error)
    }
  }

  useEffect(() => {
    fetchPasskeys() // eslint-disable-line react-hooks/set-state-in-effect
  }, [])

  useEffect(() => {
    if (!initialSiteSettings) return
    document.documentElement.setAttribute('data-theme', siteSettings.theme)
  }, [initialSiteSettings, siteSettings.theme])

  useEffect(() => {
    if (!initialSiteSettings) return
    return () => {
      document.documentElement.setAttribute('data-theme', savedThemeRef.current)
    }
  }, [initialSiteSettings])

  const handleSelectTheme = (nextTheme: Theme) => {
    setSiteSettings((prev) => ({ ...prev, theme: nextTheme }))
  }

  const extractTotpSecret = (uri: string): string | null => {
    try {
      return new URL(uri).searchParams.get('secret')
    } catch {
      return null
    }
  }

  const handleStart2FASetup = async () => {
    if (!twoFactorPassword) {
      setMessage({ type: 'error', text: 'Enter your current password to enable 2FA.' })
      return
    }

    setIsSaving(true)
    setMessage(null)

    try {
      const { data, error } = await authClient.twoFactor.enable({
        password: twoFactorPassword,
      })

      if (error || !data || !('totpURI' in data) || !data.totpURI) {
        setMessage({ type: 'error', text: error?.message || 'Failed to start 2FA setup' })
        return
      }

      const qrDataUrl = await QRCode.toDataURL(data.totpURI)
      setQrCode(qrDataUrl)
      setTotpSecret(extractTotpSecret(data.totpURI))
      setBackupCodes(data.backupCodes ?? [])
      setTwoFactorPassword('')
      setShowSetup(true)
    } catch {
      setMessage({ type: 'error', text: 'Failed to start 2FA setup' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleVerify2FA = async () => {
    if (!setupToken || setupToken.length !== 6) {
      setMessage({ type: 'error', text: 'Please enter a 6-digit code' })
      return
    }

    setIsSaving(true)
    setMessage(null)

    try {
      const { error } = await authClient.twoFactor.verifyTotp({
        code: setupToken,
      })

      if (error) {
        setMessage({ type: 'error', text: error.message || 'Invalid verification code' })
        return
      }

      setTwoFactorEnabled(true)
      setShowSetup(false)
      setSetupToken('')
      setMessage({ type: 'success', text: '2FA enabled successfully! Save your backup codes.' })
    } catch {
      setMessage({ type: 'error', text: 'Failed to verify 2FA' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDisable2FA = async () => {
    if (!twoFactorPassword) {
      setMessage({ type: 'error', text: 'Enter your current password to disable 2FA.' })
      return
    }

    setIsSaving(true)
    setMessage(null)

    try {
      const { error } = await authClient.twoFactor.disable({
        password: twoFactorPassword,
      })

      if (error) {
        setMessage({ type: 'error', text: error.message || 'Failed to disable 2FA' })
        return
      }

      setTwoFactorEnabled(false)
      setTwoFactorPassword('')
      setBackupCodes([])
      setMessage({ type: 'success', text: '2FA disabled successfully' })
    } catch {
      setMessage({ type: 'error', text: 'Failed to disable 2FA' })
    } finally {
      setIsSaving(false)
    }
  }

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'))
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  const handleUpdateName = async () => {
    if (!user.name?.trim()) return

    setIsSaving(true)
    setMessage(null)

    try {
      const { error } = await authClient.updateUser({
        name: user.name.trim(),
      })

      if (error) {
        setMessage({ type: 'error', text: error.message || 'Failed to update name' })
      } else {
        setMessage({ type: 'success', text: 'Name updated successfully!' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to update name' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match' })
      return
    }

    if (newPassword.length < 8) {
      setMessage({ type: 'error', text: 'Password must be at least 8 characters' })
      return
    }

    setIsSaving(true)

    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      })

      if (error) {
        setMessage({ type: 'error', text: error.message || 'Failed to change password' })
      } else {
        setMessage({ type: 'success', text: 'Password changed successfully!' })
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to change password' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddPasskey = async () => {
    if (isRegisteringRef.current) return
    isRegisteringRef.current = true

    setIsRegistering(true)
    setMessage(null)

    try {
      const { error } = await authClient.passkey.addPasskey({
        name: passkeyName.trim() || undefined,
      })

      if (error) {
        setMessage({ type: 'error', text: error.message || 'Failed to register passkey' })
        return
      }

      setPasskeyName('')
      await fetchPasskeys()
      setMessage({ type: 'success', text: 'Passkey registered successfully!' })
    } catch {
      setMessage({ type: 'error', text: 'Passkey registration was cancelled or failed.' })
    } finally {
      setIsRegistering(false)
      isRegisteringRef.current = false
    }
  }

  const handleDeletePasskey = async (id: string) => {
    setDeletingPasskeyId(id)
    setMessage(null)

    try {
      const { error } = await authClient.passkey.deletePasskey({ id })

      if (error) {
        setMessage({ type: 'error', text: error.message || 'Failed to remove passkey' })
      } else {
        await fetchPasskeys()
        setMessage({ type: 'success', text: 'Passkey removed' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to remove passkey' })
    } finally {
      setDeletingPasskeyId(null)
    }
  }

  const formatDate = (dateValue?: Date | string | null) => {
    if (!dateValue) return 'Unknown'
    return new Date(dateValue).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSavingSite(true)
    setMessage(null)

    const submittedTheme = siteSettings.theme

    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteName: siteSettings.siteName,
          siteTagline: siteSettings.siteTagline || null,
          siteDescription: siteSettings.siteDescription || null,
          email: siteSettings.email || null,
          phone: siteSettings.phone || null,
          address: siteSettings.address || null,
          socialLinks: {
            linkedin: siteSettings.linkedin || null,
            github: siteSettings.github || null,
            twitter: siteSettings.twitter || null,
          },
          theme: submittedTheme,
        }),
      })

      if (response.ok) {
        savedThemeRef.current = submittedTheme
        router.refresh()
        setMessage({ type: 'success', text: 'Site settings saved! Public pages updated.' })
      } else {
        const data = await response.json().catch(() => ({}))
        setMessage({ type: 'error', text: data.error || 'Failed to save site settings' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to save site settings' })
    } finally {
      setIsSavingSite(false)
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-white">Settings</h1>

      {message && (
        <div
          className={`p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-neon-green/10 text-neon-green'
              : 'bg-red-500/10 text-red-400'
          }`}
        >
          {message.text}
        </div>
      )}

      {initialSiteSettings && (
        <div className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-dark-700/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Globe size={20} />
            Site Settings
          </h2>

          <form onSubmit={handleSaveSiteSettings} className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Site Name"
                value={siteSettings.siteName}
                onChange={(e) => setSiteSettings({ ...siteSettings, siteName: e.target.value })}
                placeholder="Nedcloud Solutions"
                required
              />
              <Input
                label="Tagline"
                value={siteSettings.siteTagline}
                onChange={(e) => setSiteSettings({ ...siteSettings, siteTagline: e.target.value })}
                placeholder="Agentic AI & Infrastructure Consulting"
              />
            </div>

            <div>
              <label htmlFor="site-description" className="block text-sm font-medium text-gray-300 mb-2">
                Site Description
              </label>
              <textarea
                id="site-description"
                value={siteSettings.siteDescription}
                onChange={(e) =>
                  setSiteSettings({ ...siteSettings, siteDescription: e.target.value })
                }
                rows={3}
                className="w-full px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-lg text-gray-100 placeholder:text-gray-500 focus:outline-none focus:border-neon-blue focus:ring-1 focus:ring-neon-blue/50 transition-all resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Contact Email"
                type="email"
                value={siteSettings.email}
                onChange={(e) => setSiteSettings({ ...siteSettings, email: e.target.value })}
                placeholder="info@nedcloudsolutions.nl"
              />
              <Input
                label="Phone"
                value={siteSettings.phone}
                onChange={(e) => setSiteSettings({ ...siteSettings, phone: e.target.value })}
                placeholder="+31 ..."
              />
              <Input
                label="Location"
                value={siteSettings.address}
                onChange={(e) => setSiteSettings({ ...siteSettings, address: e.target.value })}
                placeholder="Netherlands"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="LinkedIn URL"
                value={siteSettings.linkedin}
                onChange={(e) => setSiteSettings({ ...siteSettings, linkedin: e.target.value })}
                placeholder="https://www.linkedin.com/in/..."
              />
              <Input
                label="GitHub URL"
                value={siteSettings.github}
                onChange={(e) => setSiteSettings({ ...siteSettings, github: e.target.value })}
                placeholder="https://github.com/..."
              />
              <Input
                label="Twitter / X URL"
                value={siteSettings.twitter}
                onChange={(e) => setSiteSettings({ ...siteSettings, twitter: e.target.value })}
                placeholder="https://x.com/..."
              />
            </div>

            <fieldset>
              <legend className="block text-sm font-medium text-gray-300 mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Palette size={15} className="text-neon-blue" aria-hidden="true" />
                  Site Theme
                </span>
              </legend>
              <p className="text-xs text-gray-400 mb-3">
                Click a theme to preview it live. Click Save Site Settings to apply it across the site.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {THEMES.map((preset) => {
                  const isSelected = siteSettings.theme === preset.id
                  return (
                    <label
                      key={preset.id}
                      className={`block ${isSavingSite ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
                    >
                      <input
                        type="radio"
                        name="site-theme"
                        value={preset.id}
                        checked={isSelected}
                        disabled={isSavingSite}
                        onChange={() => handleSelectTheme(preset.id)}
                        className="sr-only peer"
                      />
                      <span
                        className={`block text-left rounded-xl p-3.5 border transition-all peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-neon-blue peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-dark-950 ${
                          isSelected
                            ? 'bg-neon-blue/10 border-neon-blue ring-1 ring-neon-blue/50'
                            : 'bg-dark-900/60 border-dark-700 hover:border-dark-500'
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-sm font-semibold text-white">{preset.label}</span>
                          {isSelected && <Check size={15} className="text-neon-blue shrink-0" aria-hidden="true" />}
                        </span>
                        <span className="block text-xs text-gray-400 mb-2.5">{preset.description}</span>
                        <span className="flex items-center gap-1.5">
                          {preset.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-4 h-4 rounded-full border border-white/20"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <Button type="submit" variant="primary" isLoading={isSavingSite}>
              <Save size={16} className="mr-2" />
              Save Site Settings
            </Button>
          </form>
        </div>
      )}

      <div className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-dark-700/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <User size={20} />
          Profile
        </h2>

        <div className="space-y-4 max-w-md">
          <div>
            <label htmlFor="profile-email" className="block text-sm font-medium text-gray-300 mb-2">Email</label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              disabled
              className="w-full px-4 py-3 bg-dark-700/30 border border-dark-600 rounded-lg text-gray-400 cursor-not-allowed"
            />
            <p className="text-gray-500 text-sm mt-1">Email cannot be changed</p>
          </div>

          <Input
            label="Name"
            value={user.name || ''}
            onChange={(e) => setUser({ ...user, name: e.target.value })}
            placeholder="Your name"
          />

          <Button variant="primary" onClick={handleUpdateName} isLoading={isSaving}>
            <Save size={16} className="mr-2" />
            Save Name
          </Button>
        </div>
      </div>

      <div className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-dark-700/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Key size={20} />
          Change Password
        </h2>

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          <Input
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            required
          />

          <Input
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
            required
          />

          <Input
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            required
          />

          <Button type="submit" variant="primary" isLoading={isSaving}>
            <Key size={16} className="mr-2" />
            Change Password
          </Button>
        </form>
      </div>

      <div className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-dark-700/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          {twoFactorEnabled ? <ShieldCheck size={20} className="text-neon-green" /> : <Shield size={20} />}
          Two-Factor Authentication (TOTP)
        </h2>

        <div className="space-y-4 max-w-md">
          {twoFactorEnabled ? (
            <>
              <p className="text-neon-green flex items-center gap-2">
                <ShieldCheck size={18} />
                2FA is enabled on your account
              </p>
              <p className="text-gray-400 text-sm">
                You will need a TOTP code or backup code when signing in with your password.
              </p>

              {backupCodes.length > 0 && (
                <div className="bg-dark-700/50 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-medium text-white">Backup Codes</p>
                    <button
                      onClick={copyBackupCodes}
                      className="text-neon-blue hover:text-neon-green text-sm flex items-center gap-1"
                    >
                      {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                      {copiedCode ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                    {backupCodes.map((code, i) => (
                      <div key={i} className="text-gray-300 bg-dark-800 rounded px-2 py-1">
                        {code}
                      </div>
                    ))}
                  </div>
                  <p className="text-yellow-500 text-xs mt-2">
                    Save these codes securely. They can be used if you lose your authenticator.
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-dark-700 space-y-2">
                <p className="text-sm text-gray-400">Confirm password to disable 2FA</p>
                <div className="flex gap-2">
                  <Input
                    type="password"
                    value={twoFactorPassword}
                    onChange={(e) => setTwoFactorPassword(e.target.value)}
                    placeholder="Current password"
                    className="flex-1"
                  />
                  <Button variant="danger" onClick={handleDisable2FA} isLoading={isSaving}>
                    <ShieldOff size={16} className="mr-2" />
                    Disable
                  </Button>
                </div>
              </div>
            </>
          ) : showSetup ? (
            <div className="space-y-4">
              <p className="text-gray-400">
                Scan this QR code with your authenticator app (Google Authenticator, 1Password, Authy, etc.)
              </p>

              {qrCode && (
                <div className="bg-white p-4 rounded-lg inline-block">
                  {/* eslint-disable-next-line @next/next/no-img-element -- QR code is a dynamic data URL */}
                  <img src={qrCode} alt="2FA QR Code" className="w-48 h-48" />
                </div>
              )}

              {totpSecret && (
                <p className="text-gray-500 text-sm">
                  Manual entry key: <code className="text-neon-blue break-all">{totpSecret}</code>
                </p>
              )}

              <div className="pt-4 border-t border-dark-700">
                <p className="text-sm text-gray-400 mb-2">Enter the 6-digit code from your app</p>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={setupToken}
                    onChange={(e) => setSetupToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-32"
                    maxLength={6}
                  />
                  <Button variant="primary" onClick={handleVerify2FA} isLoading={isSaving}>
                    Verify & Enable
                  </Button>
                  <Button variant="secondary" onClick={() => setShowSetup(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <p className="text-gray-400">
                Add an extra layer of security to your password sign-in with an authenticator app.
              </p>
              <Input
                label="Confirm Current Password"
                type="password"
                value={twoFactorPassword}
                onChange={(e) => setTwoFactorPassword(e.target.value)}
                placeholder="Enter current password"
              />
              <Button variant="primary" onClick={handleStart2FASetup} isLoading={isSaving}>
                <Shield size={16} className="mr-2" />
                Enable 2FA
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-dark-700/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          {passkeys.length > 0 ? <ShieldCheck size={20} className="text-neon-green" /> : <Key size={20} />}
          Passkeys (WebAuthn)
        </h2>

        <div className="space-y-4 max-w-2xl">
          <p className="text-gray-400">
            Register hardware security keys or platform passkeys (YubiKey, Touch ID, Windows Hello) for phishing-resistant passwordless sign-in.
          </p>

          {passkeys.length > 0 && (
            <div className="space-y-3">
              {passkeys.map((pk) => (
                <div
                  key={pk.id}
                  className="bg-dark-700/50 rounded-lg p-4 flex items-center justify-between"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">
                      {pk.name || `Passkey ${pk.credentialID.slice(0, 8)}...`}
                    </p>
                    <p className="text-sm text-gray-400">
                      Added {formatDate(pk.createdAt)} • {pk.deviceType}
                      {pk.backedUp && ' • Backed up'}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => handleDeletePasskey(pk.id)}
                    isLoading={deletingPasskeyId === pk.id}
                    className="ml-4 shrink-0"
                  >
                    <Trash2 size={18} className="text-red-400" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={passkeyName}
              onChange={(e) => setPasskeyName(e.target.value)}
              placeholder="Key name (e.g., YubiKey 5C)"
              className="flex-1"
            />
            <Button
              variant="primary"
              onClick={handleAddPasskey}
              isLoading={isRegistering}
              disabled={isRegistering}
            >
              <Key size={16} className="mr-2" />
              Add Passkey
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
