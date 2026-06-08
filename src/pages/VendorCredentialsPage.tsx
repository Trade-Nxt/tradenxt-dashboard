import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, KeyRound, User, Clock, Eye, EyeOff, ShieldAlert, Unlock } from 'lucide-react'
import { vendorsApi, api } from '@/services/api'

export default function VendorCredentialsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [vendor, setVendor] = useState<any>(null)
  const [creds, setCreds] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [canRetry, setCanRetry] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [unlocking, setUnlocking] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')

  const loadData = async () => {
    try {
      const vRes = await vendorsApi.getById(id!)
      setVendor(vRes.data.data)
      try {
        const cRes = await vendorsApi.getCredentials(id!)
        setCreds(cRes.data.data)
        setCanRetry(false)
      } catch (ce: any) {
        if (ce.response?.data?.canRetryUserCreation) {
          setCanRetry(true)
        } else {
          setLoadError(ce.response?.data?.error || 'Failed to load credentials')
        }
      }
    } catch (e: any) {
      setLoadError(e.response?.data?.error || 'Failed to load vendor')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [id])

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError('')
    setSaveSuccess('')
    if (password !== confirm) { setSaveError('Passwords do not match'); return }
    if (password.length < 6) { setSaveError('Password must be at least 6 characters'); return }
    setSaving(true)
    try {
      await vendorsApi.setPassword(id!, password)
      setSaveSuccess('Password set successfully')
      setPassword('')
      setConfirm('')
      const cRes = await vendorsApi.getCredentials(id!)
      setCreds(cRes.data.data)
    } catch (e: any) {
      setSaveError(e.response?.data?.error || 'Failed to set password')
    } finally {
      setSaving(false)
    }
  }

  const handleUnlock = async () => {
    setUnlocking(true)
    setSaveError('')
    setSaveSuccess('')
    try {
      await vendorsApi.unlockAccount(id!)
      setSaveSuccess('Account unlocked successfully')
      const cRes = await vendorsApi.getCredentials(id!)
      setCreds(cRes.data.data)
    } catch (e: any) {
      setSaveError(e.response?.data?.error || 'Failed to unlock account')
    } finally {
      setUnlocking(false)
    }
  }

  const handleRetryUser = async () => {
    setRetrying(true)
    setSaveError('')
    setSaveSuccess('')
    try {
      const res = await api.post(`/vendors/${id}/retry-user`)
      setSaveSuccess(res.data?.message || 'User account created')
      setCanRetry(false)
      const cRes = await vendorsApi.getCredentials(id!)
      setCreds(cRes.data.data)
    } catch (e: any) {
      setSaveError(e.response?.data?.error || 'Failed to create user account')
    } finally {
      setRetrying(false)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
  if (loadError) return <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{loadError}</div>

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <button onClick={() => navigate('/vendors')} className="flex items-center text-gray-600 hover:text-gray-900 text-sm">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Vendors
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vendor Configurations</h1>
        <p className="text-gray-500 text-sm">{vendor?.companyName} — {vendor?.vendorCode}</p>
      </div>

      {/* User account missing — show retry */}
      {canRetry && !creds && (
        <div className="card p-6 space-y-3">
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg text-sm">
            <Clock className="w-4 h-4 flex-shrink-0" />
            Vendor user account was not created during onboarding. Click below to create it now.
          </div>
          {saveSuccess && <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded text-sm">{saveSuccess}</div>}
          {saveError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{saveError}</div>}
          <button onClick={handleRetryUser} disabled={retrying} className="btn-primary w-full disabled:opacity-50">
            {retrying ? 'Creating...' : 'Create User Account'}
          </button>
        </div>
      )}

      {/* Credentials loaded */}
      {creds && (
        <>
          <div className="card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Vendor Username</p>
                <p className="text-lg font-mono font-semibold text-gray-900">{creds.username || '—'}</p>
              </div>
            </div>

            {creds.passwordPending ? (
              <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg text-sm">
                <Clock className="w-4 h-4 flex-shrink-0" />
                Credential creation pending — no password has been set yet.
              </div>
            ) : (
              <div className="text-sm text-gray-500">
                Password last set: <span className="font-medium text-gray-700">{new Date(creds.passwordSetAt).toLocaleDateString()}</span>
                {!creds.canChangePassword && (
                  <span className="ml-2 text-amber-600">· Locked for {creds.daysUntilChangeable} more day(s)</span>
                )}
              </div>
            )}

            {creds.isLocked && (
              <div className="flex items-center justify-between bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded-lg text-sm">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                  Account is temporarily locked due to too many failed login attempts.
                </div>
                <button
                  onClick={handleUnlock}
                  disabled={unlocking}
                  className="ml-3 flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-900 disabled:opacity-50"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  {unlocking ? 'Unlocking...' : 'Unlock'}
                </button>
              </div>
            )}

            {saveSuccess && <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded text-sm">{saveSuccess}</div>}
            {saveError && !saving && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{saveError}</div>}
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <KeyRound className="w-5 h-5 text-gray-400" />
              <h2 className="text-base font-semibold text-gray-900">
                {creds.passwordPending ? 'Set Password' : 'Change Password'}
              </h2>
            </div>

            {!creds.canChangePassword && !creds.passwordPending ? (
              <p className="text-sm text-gray-500">Password cannot be changed for another {creds.daysUntilChangeable} day(s) (90-day lock policy).</p>
            ) : (
              <form onSubmit={handleSetPassword} className="space-y-4">
                {saveError && saving && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{saveError}</div>}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      minLength={6}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 text-sm focus:ring-2 focus:ring-primary-500"
                      placeholder="Min. 6 characters"
                    />
                    <button type="button" onClick={() => setShowPassword(p => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={confirm}
                      onChange={e => setConfirm(e.target.value)}
                      required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 text-sm focus:ring-2 focus:ring-primary-500"
                      placeholder="Re-enter password"
                    />
                    <button type="button" onClick={() => setShowConfirm(p => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-400">Once set, the password cannot be changed for 90 days.</p>
                <button type="submit" disabled={saving} className="btn-primary w-full disabled:opacity-50">
                  {saving ? 'Saving...' : 'Set Password'}
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  )
}
