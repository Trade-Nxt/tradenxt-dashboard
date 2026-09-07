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

export const getCognitoToken = async (): Promise<string | null> => {
  // Use server JWT stored after cognitoLogin exchange
  return localStorage.getItem('dashboard_token') ?? null
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,

  login: async ({ email, password }) => {
    set({ isLoading: true })
    try {
      await signOut().catch(() => {})
      const result = await signIn({ username: email, password })
      if (result.nextStep?.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
        set({ isLoading: false })
        throw Object.assign(new Error('NEW_PASSWORD_REQUIRED'), { code: 'NEW_PASSWORD_REQUIRED' })
      }
      const session = await fetchAuthSession()
      const cognitoToken = session.tokens?.accessToken?.toString() ?? ''
      if (!cognitoToken) throw new Error('No token received from Cognito')

      // Exchange Cognito token for server JWT
      const apiUrl = import.meta.env.VITE_API_URL || '/api/v1'
      const res = await fetch(`${apiUrl}/auth/cognito-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${cognitoToken}` },
        body: JSON.stringify({ email, source: 'dashboard' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')

      // Store server JWT for API calls
      localStorage.setItem('dashboard_token', data.accessToken)
      const idToken = session.tokens?.idToken?.payload
      const user: User = {
        _id: data.user.id || idToken?.sub as string,
        email: data.user.email,
        firstName: data.user.firstName || idToken?.given_name as string ?? '',
        lastName: data.user.lastName || idToken?.family_name as string ?? '',
        role: 'super_admin',
        isActive: true,
        createdAt: '',
        updatedAt: '',
      }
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
      const session = await fetchAuthSession()
      const cognitoToken = session.tokens?.accessToken?.toString() ?? ''
      const apiUrl = import.meta.env.VITE_API_URL || '/api/v1'
      const idToken = session.tokens?.idToken?.payload
      const email = idToken?.email as string
      const res = await fetch(`${apiUrl}/auth/cognito-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${cognitoToken}` },
        body: JSON.stringify({ email, source: 'dashboard' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      localStorage.setItem('dashboard_token', data.accessToken)
      const user: User = {
        _id: data.user.id || idToken?.sub as string,
        email: data.user.email,
        firstName: data.user.firstName || idToken?.given_name as string ?? '',
        lastName: data.user.lastName || idToken?.family_name as string ?? '',
        role: 'super_admin',
        isActive: true,
        createdAt: '',
        updatedAt: '',
      }
      set({ user, isAuthenticated: true, isLoading: false, isInitialized: true })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  logout: async () => {
    await signOut().catch(() => {})
    localStorage.removeItem('dashboard_token')
    set({ user: null, isAuthenticated: false, isInitialized: true })
  },

  checkAuth: async () => {
    if (get().isInitialized) return
    if (get().user) { set({ isInitialized: true }); return }
    const token = localStorage.getItem('dashboard_token')
    if (token) {
      // Validate stored token is still good by checking if it decodes
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        if (payload.exp && payload.exp * 1000 > Date.now()) {
          // Token still valid — restore session from Cognito
          const session = await fetchAuthSession()
          const idToken = session.tokens?.idToken?.payload
          if (idToken) {
            const user: User = {
              _id: idToken.sub as string,
              email: idToken.email as string,
              firstName: idToken.given_name as string ?? '',
              lastName: idToken.family_name as string ?? '',
              role: 'super_admin',
              isActive: true,
              createdAt: '',
              updatedAt: '',
            }
            set({ user, isAuthenticated: true, isInitialized: true })
            return
          }
        }
      } catch { /* fall through */ }
    }
    set({ user: null, isAuthenticated: false, isInitialized: true })
  },
}))
