import { create } from 'zustand'
import { User } from '@/types'
import { signIn, signOut, confirmSignIn } from 'aws-amplify/auth'
import axios from 'axios'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  isInitialized: boolean
  pendingCredentials: { email: string; password: string } | null
  login: (credentials: { email: string; password: string }) => Promise<void>
  confirmNewPassword: (newPassword: string) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
}

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

const fetchServerToken = async (email: string, password: string): Promise<{ user: User; token: string }> => {
  const res = await axios.post(`${API_BASE}/auth/admin/login`, { email, password })
  const { accessToken, user: u } = res.data
  const user: User = {
    _id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    role: u.role,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  }
  return { user, token: accessToken }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('adminToken'),
  isLoading: false,
  isInitialized: false,
  pendingCredentials: null,

  login: async ({ email, password }) => {
    set({ isLoading: true })
    try {
      await signOut().catch(() => {})
      const result = await signIn({ username: email, password })
      if (result.nextStep?.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
        set({ isLoading: false, pendingCredentials: { email, password } })
        throw Object.assign(new Error('NEW_PASSWORD_REQUIRED'), { code: 'NEW_PASSWORD_REQUIRED' })
      }
      const { user, token } = await fetchServerToken(email, password)
      localStorage.setItem('adminToken', token)
      set({ user, isAuthenticated: true, isLoading: false, isInitialized: true, pendingCredentials: null })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  confirmNewPassword: async (newPassword: string) => {
    set({ isLoading: true })
    try {
      await confirmSignIn({ challengeResponse: newPassword })
      const { email, password } = get().pendingCredentials!
      const { user, token } = await fetchServerToken(email, password)
      localStorage.setItem('adminToken', token)
      set({ user, isAuthenticated: true, isLoading: false, isInitialized: true, pendingCredentials: null })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  logout: async () => {
    await signOut().catch(() => {})
    localStorage.removeItem('adminToken')
    set({ user: null, isAuthenticated: false, isInitialized: true, pendingCredentials: null })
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
      const res = await axios.get(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      const u = res.data.user
      const user: User = {
        _id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        isActive: true,
        createdAt: '',
        updatedAt: '',
      }
      set({ user, isAuthenticated: true, isInitialized: true })
    } catch {
      localStorage.removeItem('adminToken')
      set({ user: null, isAuthenticated: false, isInitialized: true })
    }
  },
}))
