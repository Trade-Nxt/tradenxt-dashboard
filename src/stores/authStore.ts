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
  try {
    const session = await fetchAuthSession()
    return session.tokens?.accessToken?.toString() ?? null
  } catch {
    return null
  }
}

const buildUserFromSession = async (): Promise<User> => {
  const session = await fetchAuthSession()
  const idToken = session.tokens?.idToken?.payload
  if (!session.tokens?.accessToken) throw new Error('No token received from Cognito')
  return {
    _id: idToken?.sub as string,
    email: idToken?.email as string,
    firstName: idToken?.given_name as string ?? '',
    lastName: idToken?.family_name as string ?? '',
    role: 'super_admin',
    isActive: true,
    createdAt: '',
    updatedAt: '',
  }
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
      const user = await buildUserFromSession()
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
      const user = await buildUserFromSession()
      set({ user, isAuthenticated: true, isLoading: false, isInitialized: true })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  logout: async () => {
    await signOut().catch(() => {})
    set({ user: null, isAuthenticated: false, isInitialized: true })
  },

  checkAuth: async () => {
    if (get().isInitialized) return
    if (get().user) {
      set({ isInitialized: true })
      return
    }
    try {
      const user = await buildUserFromSession()
      set({ user, isAuthenticated: true, isInitialized: true })
    } catch {
      set({ user: null, isAuthenticated: false, isInitialized: true })
    }
  },
}))
