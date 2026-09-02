import { create } from 'zustand'
import { User } from '@/types'
import { signIn, signOut, fetchAuthSession, confirmSignIn } from 'aws-amplify/auth'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  isInitialized: boolean
  login: (credentials: { email: string; password: string }) => Promise<void>
  confirmNewPassword: (newPassword: string) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
}

const buildUserFromSession = async (): Promise<{ user: User; token: string }> => {
  const session = await fetchAuthSession()
  const token = session.tokens?.accessToken?.toString()
  const idToken = session.tokens?.idToken?.payload
  if (!token) throw new Error('No token received from Cognito')
  const user: User = {
    _id: idToken?.sub as string,
    email: idToken?.email as string,
    firstName: idToken?.given_name as string ?? '',
    lastName: idToken?.family_name as string ?? '',
    role: 'super_admin',
    isActive: true,
    createdAt: '',
    updatedAt: '',
  }
  return { user, token }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('adminToken'),
  isLoading: false,
  isInitialized: false,

  login: async ({ email, password }) => {
    set({ isLoading: true })
    try {
      await signOut().catch(() => {})
      const result = await signIn({ username: email, password })
      console.log('[Cognito signIn result]', JSON.stringify(result))
      if (result.nextStep?.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
        set({ isLoading: false })
        throw Object.assign(new Error('NEW_PASSWORD_REQUIRED'), { code: 'NEW_PASSWORD_REQUIRED' })
      }
      const { user, token } = await buildUserFromSession()
      localStorage.setItem('adminToken', token)
      set({ user, isAuthenticated: true, isLoading: false, isInitialized: true })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  confirmNewPassword: async (newPassword: string) => {
    set({ isLoading: true })
    try {
      await confirmSignIn({ challengeResponse: newPassword })
      const { user, token } = await buildUserFromSession()
      localStorage.setItem('adminToken', token)
      set({ user, isAuthenticated: true, isLoading: false, isInitialized: true })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  logout: async () => {
    await signOut()
    localStorage.removeItem('adminToken')
    set({ user: null, isAuthenticated: false })
  },

  checkAuth: async () => {
    if (get().isInitialized) return
    const token = localStorage.getItem('adminToken')
    if (!token) {
      set({ user: null, isAuthenticated: false, isInitialized: true })
      return
    }
    if (get().user) {
      set({ isInitialized: true })
      return
    }
    try {
      const { user, token: freshToken } = await buildUserFromSession()
      localStorage.setItem('adminToken', freshToken)
      set({ user, isAuthenticated: true, isInitialized: true })
    } catch {
      localStorage.removeItem('adminToken')
      set({ user: null, isAuthenticated: false, isInitialized: true })
    }
  },
}))
