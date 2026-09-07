import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '@/stores/authStore'
import { Eye, EyeOff, ArrowRight, UserPlus, X } from 'lucide-react'
import procuraiLogo from '@/assets/procurai-logo.png'
import { adminUsersApi } from '@/services/api'

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
})

const createUserSchema = z.object({
  email: z.string().email('Valid email is required'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
})

type LoginForm = z.infer<typeof loginSchema>
type CreateUserForm = z.infer<typeof createUserSchema>

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [accessCode, setAccessCode] = useState('')
  const [accessCodeError, setAccessCodeError] = useState('')
  const [accessCodeVerified, setAccessCodeVerified] = useState(false)
  const [isVerifyingCode, setIsVerifyingCode] = useState(false)
  const [createSuccess, setCreateSuccess] = useState('')
  const [createError, setCreateError] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [newPasswordRequired, setNewPasswordRequired] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [newPasswordError, setNewPasswordError] = useState('')
  const [isSettingPassword, setIsSettingPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteCode, setDeleteCode] = useState('')
  const [deleteCodeError, setDeleteCodeError] = useState('')
  const [deleteCodeVerified, setDeleteCodeVerified] = useState(false)
  const [isVerifyingDeleteCode, setIsVerifyingDeleteCode] = useState(false)
  const [adminUsers, setAdminUsers] = useState<any[]>([])
  const [deletingEmail, setDeletingEmail] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState('')

  const [showMongoModal, setShowMongoModal] = useState(false)
  const [mongoCode, setMongoCode] = useState('')
  const [mongoCodeError, setMongoCodeError] = useState('')
  const [mongoCodeVerified, setMongoCodeVerified] = useState(false)
  const [isVerifyingMongoCode, setIsVerifyingMongoCode] = useState(false)
  const [mongoUsers, setMongoUsers] = useState<any[]>([])
  const [deletingMongoEmail, setDeletingMongoEmail] = useState<string | null>(null)
  const [mongoError, setMongoError] = useState('')

  const { login, confirmNewPassword, isLoading } = useAuthStore()
  const navigate = useNavigate()

  const loginForm = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })
  const createForm = useForm<CreateUserForm>({ resolver: zodResolver(createUserSchema) })

  const onLogin = async (data: LoginForm) => {
    setLoginError('')
    try {
      await login(data)
      navigate('/', { replace: true })
    } catch (error: any) {
      if (error.code === 'NEW_PASSWORD_REQUIRED') {
        setNewPasswordRequired(true)
        return
      }
      const msg = error.message || ''
      if (msg.includes('Incorrect username or password') || msg.includes('NotAuthorizedException')) {
        setLoginError('Incorrect email or password.')
      } else if (msg.includes('User is not confirmed')) {
        setLoginError('Account not confirmed. Check your email.')
      } else {
        setLoginError('Login failed. Check your credentials.')
      }
    }
  }

  const onCreateUser = async (data: CreateUserForm) => {
    setCreateError('')
    setCreateSuccess('')
    setIsCreating(true)
    try {
      const res = await adminUsersApi.create(data)
      setCreateSuccess(res.data.message || `User created. A temporary password has been sent to ${data.email}.`)
      createForm.reset()
    } catch (error: any) {
      setCreateError(error.response?.data?.error || 'Failed to create user.')
    } finally {
      setIsCreating(false)
    }
  }

  const onSetNewPassword = async () => {
    setNewPasswordError('')
    if (newPassword.length < 8) {
      setNewPasswordError('Password must be at least 8 characters')
      return
    }
    setIsSettingPassword(true)
    try {
      await confirmNewPassword(newPassword)
      navigate('/', { replace: true })
    } catch (error: any) {
      setNewPasswordError(error.message || 'Failed to set new password.')
    } finally {
      setIsSettingPassword(false)
    }
  }

  const closeModal = () => {
    setShowCreateModal(false)
    setAccessCode('')
    setAccessCodeError('')
    setAccessCodeVerified(false)
    setCreateError('')
    setCreateSuccess('')
    createForm.reset()
  }

  const closeDeleteModal = () => {
    setShowDeleteModal(false)
    setDeleteCode('')
    setDeleteCodeError('')
    setDeleteCodeVerified(false)
    setAdminUsers([])
    setDeleteError('')
  }

  const closeMongoModal = () => {
    setShowMongoModal(false)
    setMongoCode('')
    setMongoCodeError('')
    setMongoCodeVerified(false)
    setMongoUsers([])
    setMongoError('')
  }

  const verifyMongoCode = async () => {
    if (!mongoCode) return
    setIsVerifyingMongoCode(true)
    setMongoCodeError('')
    try {
      const res = await adminUsersApi.verifyAccessCode(mongoCode)
      if (res.data.valid) {
        setMongoCodeVerified(true)
        const listRes = await adminUsersApi.listMongoUsers(mongoCode)
        setMongoUsers(listRes.data.users || [])
      } else {
        setMongoCodeError('Invalid access code.')
      }
    } catch {
      setMongoCodeError('Invalid access code.')
    } finally {
      setIsVerifyingMongoCode(false)
    }
  }

  const handleDeleteMongoUser = async (email: string) => {
    setDeletingMongoEmail(email)
    setMongoError('')
    try {
      await adminUsersApi.deleteMongoUser(email, mongoCode)
      setMongoUsers(prev => prev.filter(u => u.email !== email))
    } catch {
      setMongoError(`Failed to delete ${email}.`)
    } finally {
      setDeletingMongoEmail(null)
    }
  }

  const verifyDeleteCode = async () => {
    if (!deleteCode) return
    setIsVerifyingDeleteCode(true)
    setDeleteCodeError('')
    try {
      const res = await adminUsersApi.verifyAccessCode(deleteCode)
      if (res.data.valid) {
        setDeleteCodeVerified(true)
        const listRes = await adminUsersApi.list(deleteCode)
        setAdminUsers(listRes.data.users || [])
      } else {
        setDeleteCodeError('Invalid access code.')
      }
    } catch {
      setDeleteCodeError('Invalid access code.')
    } finally {
      setIsVerifyingDeleteCode(false)
    }
  }

  const handleDeleteUser = async (email: string) => {
    setDeletingEmail(email)
    setDeleteError('')
    try {
      await adminUsersApi.deleteUser(email, deleteCode)
      setAdminUsers(prev => prev.filter(u => u.email !== email))
    } catch {
      setDeleteError(`Failed to delete ${email}.`)
    } finally {
      setDeletingEmail(null)
    }
  }

  const verifyAccessCode = async () => {
    if (!accessCode) return
    setIsVerifyingCode(true)
    setAccessCodeError('')
    try {
      const res = await adminUsersApi.verifyAccessCode(accessCode)
      if (res.data.valid) {
        setAccessCodeVerified(true)
      } else {
        setAccessCodeError('Invalid access code.')
      }
    } catch {
      setAccessCodeError('Invalid access code.')
    } finally {
      setIsVerifyingCode(false)
    }
  }

  const inputClass = 'w-full px-4 py-3 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white placeholder-white/25 text-sm outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/30 transition-all'

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(160deg, #0c4a6e 0%, #155e75 25%, #4c1d95 70%, #5b21b6 100%)' }}
    >
      {/* Decorative orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #06b6d4, transparent 70%)' }} />
        <div className="absolute -bottom-48 -left-32 w-[550px] h-[550px] rounded-full opacity-15" style={{ background: 'radial-gradient(circle, #8b5cf6, transparent 70%)' }} />
        <div className="absolute top-1/2 right-1/3 w-72 h-72 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #22d3ee, transparent 70%)' }} />
      </div>

      <div className="relative z-10 w-full max-w-[420px]">
        {/* Logos */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-4">
            <img src="/logo.png" alt="TradeNXT ™" className="h-12 object-contain drop-shadow-lg" />
            <div className="w-px h-8 bg-white/20" />
            <img src={procuraiLogo} alt="ProcurAI" className="h-10 object-contain drop-shadow-lg" />
          </div>
          <p className="text-cyan-200/60 text-sm font-medium">Admin Control Panel</p>
        </div>

        {/* Card */}
        <div className="bg-white/[0.07] backdrop-blur-xl border border-white/[0.12] rounded-3xl p-8 shadow-2xl shadow-black/20">

          {newPasswordRequired ? (
            /* ── Set New Password ── */
            <>
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-white">Set New Password</h2>
                <p className="text-sm text-white/40 mt-0.5">Your temporary password has expired. Please set a new one.</p>
              </div>
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">New Password</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className={inputClass + ' pr-11'}
                    />
                    <button type="button" className="absolute inset-y-0 right-0 pr-3.5 flex items-center" onClick={() => setShowNewPassword(!showNewPassword)}>
                      {showNewPassword ? <EyeOff className="w-4 h-4 text-white/40" /> : <Eye className="w-4 h-4 text-white/40" />}
                    </button>
                  </div>
                  {newPasswordError && <p className="mt-1.5 text-xs text-red-400">{newPasswordError}</p>}
                </div>
                <button
                  onClick={onSetNewPassword}
                  disabled={isSettingPassword}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #0891b2 0%, #7c3aed 100%)', boxShadow: '0 4px 16px rgba(8,145,178,0.3)' }}
                >
                  {isSettingPassword
                    ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <><span>Set Password & Sign In</span><ArrowRight className="w-4 h-4" /></>
                  }
                </button>
              </div>
            </>
          ) : (
            /* ── Normal Login ── */
            <>
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-white">Welcome back</h2>
                <p className="text-sm text-white/40 mt-0.5">Sign in to access the dashboard</p>
              </div>

              <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">Email</label>
                  <input {...loginForm.register('email')} type="email" placeholder="admin@company.com" className={inputClass} />
                  {loginForm.formState.errors.email && <p className="mt-1.5 text-xs text-red-400">{loginForm.formState.errors.email.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">Password</label>
                  <div className="relative">
                    <input {...loginForm.register('password')} type={showPassword ? 'text' : 'password'} placeholder="••••••••" className={inputClass + ' pr-11'} />
                    <button type="button" className="absolute inset-y-0 right-0 pr-3.5 flex items-center" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff className="w-4 h-4 text-white/40" /> : <Eye className="w-4 h-4 text-white/40" />}
                    </button>
                  </div>
                  {loginForm.formState.errors.password && <p className="mt-1.5 text-xs text-red-400">{loginForm.formState.errors.password.message}</p>}
                </div>

                {loginError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-300 px-4 py-3 rounded-xl text-sm">{loginError}</div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #0891b2 0%, #7c3aed 100%)', boxShadow: '0 4px 16px rgba(8,145,178,0.3)' }}
                >
                  {isLoading
                    ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Signing in…</span></>
                    : <><span>Sign In</span><ArrowRight className="w-4 h-4" /></>
                  }
                </button>
              </form>

              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-xs text-white/25">or</span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium text-white/60 border border-white/10 hover:border-white/20 hover:text-white/80 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                Create User (Cognito)
              </button>

              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium text-white/60 border border-white/10 hover:border-red-500/30 hover:text-red-400 transition-all"
              >
                <X className="w-4 h-4" />
                Manage Cognito Users
              </button>

              <button
                type="button"
                onClick={() => setShowMongoModal(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium text-white/60 border border-white/10 hover:border-orange-500/30 hover:text-orange-400 transition-all"
              >
                <X className="w-4 h-4" />
                Manage MongoDB Users
              </button>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center gap-2 mt-6">
          <p className="text-sm text-white/50">Powered by</p>
          <img src={procuraiLogo} alt="ProcurAI" className="h-6 brightness-0 invert opacity-80" />
        </div>
      </div>

      {/* Create Admin User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative w-full max-w-md bg-[#0f172a] border border-white/[0.12] rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-white">Create Admin User</h3>
                <p className="text-xs text-white/40 mt-0.5">{accessCodeVerified ? 'Cognito will email a temporary password' : 'Enter access code to continue'}</p>
              </div>
              <button onClick={closeModal} className="text-white/40 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!accessCodeVerified ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">Access Code</label>
                  <input
                    type="password"
                    value={accessCode}
                    onChange={e => setAccessCode(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && verifyAccessCode()}
                    placeholder="Enter access code"
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white placeholder-white/25 text-sm outline-none focus:ring-2 focus:ring-cyan-400/30 transition-all"
                  />
                  {accessCodeError && <p className="mt-1 text-xs text-red-400">{accessCodeError}</p>}
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={closeModal} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white/50 border border-white/10 hover:border-white/20 hover:text-white/70 transition-all">Cancel</button>
                  <button type="button" onClick={verifyAccessCode} disabled={isVerifyingCode} className="flex-1 flex items-center justify-center py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all" style={{ background: 'linear-gradient(135deg, #0891b2 0%, #7c3aed 100%)' }}>
                    {isVerifyingCode ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Verify'}
                  </button>
                </div>
              </div>
            ) : (
            <form onSubmit={createForm.handleSubmit(onCreateUser)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">Email</label>
                <input {...createForm.register('email')} type="email" placeholder="user@company.com" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white placeholder-white/25 text-sm outline-none focus:ring-2 focus:ring-cyan-400/30 transition-all" />
                {createForm.formState.errors.email && <p className="mt-1 text-xs text-red-400">{createForm.formState.errors.email.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">First Name</label>
                  <input {...createForm.register('firstName')} placeholder="John" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white placeholder-white/25 text-sm outline-none focus:ring-2 focus:ring-cyan-400/30 transition-all" />
                  {createForm.formState.errors.firstName && <p className="mt-1 text-xs text-red-400">{createForm.formState.errors.firstName.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">Last Name</label>
                  <input {...createForm.register('lastName')} placeholder="Doe" className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white placeholder-white/25 text-sm outline-none focus:ring-2 focus:ring-cyan-400/30 transition-all" />
                  {createForm.formState.errors.lastName && <p className="mt-1 text-xs text-red-400">{createForm.formState.errors.lastName.message}</p>}
                </div>
              </div>

              {createError && <div className="bg-red-500/10 border border-red-500/20 text-red-300 px-4 py-3 rounded-xl text-sm">{createError}</div>}
              {createSuccess && <div className="bg-green-500/10 border border-green-500/20 text-green-300 px-4 py-3 rounded-xl text-sm">{createSuccess}</div>}

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={closeModal} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white/50 border border-white/10 hover:border-white/20 hover:text-white/70 transition-all">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-all"
                  style={{ background: 'linear-gradient(135deg, #0891b2 0%, #7c3aed 100%)' }}
                >
                  {isCreating
                    ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <><UserPlus className="w-4 h-4" /><span>Create</span></>
                  }
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* Delete Admin User Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeDeleteModal} />
          <div className="relative w-full max-w-md bg-[#0f172a] border border-white/[0.12] rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-white">Manage Cognito Users</h3>
                <p className="text-xs text-white/40 mt-0.5">{deleteCodeVerified ? 'All users in Cognito pool' : 'Enter access code to continue'}</p>
              </div>
              <button onClick={closeDeleteModal} className="text-white/40 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!deleteCodeVerified ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">Access Code</label>
                  <input
                    type="password"
                    value={deleteCode}
                    onChange={e => setDeleteCode(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && verifyDeleteCode()}
                    placeholder="Enter access code"
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white placeholder-white/25 text-sm outline-none focus:ring-2 focus:ring-cyan-400/30 transition-all"
                  />
                  {deleteCodeError && <p className="mt-1 text-xs text-red-400">{deleteCodeError}</p>}
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={closeDeleteModal} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white/50 border border-white/10 hover:border-white/20 hover:text-white/70 transition-all">Cancel</button>
                  <button type="button" onClick={verifyDeleteCode} disabled={isVerifyingDeleteCode} className="flex-1 flex items-center justify-center py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all" style={{ background: 'linear-gradient(135deg, #0891b2 0%, #7c3aed 100%)' }}>
                    {isVerifyingDeleteCode ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Verify'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {deleteError && <div className="bg-red-500/10 border border-red-500/20 text-red-300 px-4 py-3 rounded-xl text-sm">{deleteError}</div>}
                {adminUsers.length === 0 ? (
                  <p className="text-sm text-white/40 text-center py-4">No Cognito users found.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {adminUsers.map(u => (
                      <div key={u.email} className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                        <div>
                          <p className="text-sm text-white">{u.firstName} {u.lastName}</p>
                          <p className="text-xs text-white/40">{u.email}</p>
                          <p className="text-xs text-cyan-400/60">{u.status} {u.enabled === false ? '· disabled' : ''}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteUser(u.email)}
                          disabled={deletingEmail === u.email}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 border border-red-500/20 hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                          {deletingEmail === u.email
                            ? <div className="w-3 h-3 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                            : <X className="w-3 h-3" />}
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <button type="button" onClick={closeDeleteModal} className="w-full mt-2 py-2.5 rounded-xl text-sm font-medium text-white/50 border border-white/10 hover:border-white/20 hover:text-white/70 transition-all">Close</button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* MongoDB Users Modal */}
      {showMongoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeMongoModal} />
          <div className="relative w-full max-w-md bg-[#0f172a] border border-white/[0.12] rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-white">MongoDB Admin Users</h3>
                <p className="text-xs text-white/40 mt-0.5">{mongoCodeVerified ? 'All users in MongoDB' : 'Enter access code to continue'}</p>
              </div>
              <button onClick={closeMongoModal} className="text-white/40 hover:text-white transition-colors"><X className="w-5 h-5" /></button>
            </div>

            {!mongoCodeVerified ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-cyan-100/60 uppercase tracking-wider mb-1.5">Access Code</label>
                  <input
                    type="password"
                    value={mongoCode}
                    onChange={e => setMongoCode(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && verifyMongoCode()}
                    placeholder="Enter access code"
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white placeholder-white/25 text-sm outline-none focus:ring-2 focus:ring-cyan-400/30 transition-all"
                  />
                  {mongoCodeError && <p className="mt-1 text-xs text-red-400">{mongoCodeError}</p>}
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={closeMongoModal} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white/50 border border-white/10 hover:border-white/20 hover:text-white/70 transition-all">Cancel</button>
                  <button type="button" onClick={verifyMongoCode} disabled={isVerifyingMongoCode} className="flex-1 flex items-center justify-center py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all" style={{ background: 'linear-gradient(135deg, #0891b2 0%, #7c3aed 100%)' }}>
                    {isVerifyingMongoCode ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Verify'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {mongoError && <div className="bg-red-500/10 border border-red-500/20 text-red-300 px-4 py-3 rounded-xl text-sm">{mongoError}</div>}
                {mongoUsers.length === 0 ? (
                  <p className="text-sm text-white/40 text-center py-4">No MongoDB users found.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {mongoUsers.map(u => (
                      <div key={u.email} className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                        <div>
                          <p className="text-sm text-white">{u.firstName} {u.lastName}</p>
                          <p className="text-xs text-white/40">{u.email}</p>
                          <p className="text-xs text-orange-400/60">{u.userType}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteMongoUser(u.email)}
                          disabled={deletingMongoEmail === u.email}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 border border-red-500/20 hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                          {deletingMongoEmail === u.email
                            ? <div className="w-3 h-3 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                            : <X className="w-3 h-3" />}
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <button type="button" onClick={closeMongoModal} className="w-full mt-2 py-2.5 rounded-xl text-sm font-medium text-white/50 border border-white/10 hover:border-white/20 hover:text-white/70 transition-all">Close</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
