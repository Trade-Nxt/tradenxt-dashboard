import { create } from 'zustand'
import { User } from '@/types'
import { authApi, api } from '@/services/api'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (credentials: { email: string; password: string }) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('adminToken'),
  isLoading: false,

  login: async (credentials) => {
    set({ isLoading: true })
    try {
      const response = await authApi.login(credentials)
      const data = response.data.data || response.data
      const user = data.user || data.admin
      const token = data.accessToken || data.token

      if (user && token) {
        localStorage.setItem('adminToken', token)
        set({ user, isAuthenticated: true, isLoading: false })
      } else {
        throw new Error('Invalid response structure')
      }
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  logout: async () => {
    const token = localStorage.getItem('adminToken')
    try {
      if (token) {
        await api.post('/auth/logout')
      }
    } catch (err) {
      console.error('[logout] API call failed:', err)
    } finally {
      localStorage.removeItem('adminToken')
      set({ user: null, isAuthenticated: false })
    }
  },

  checkAuth: async () => {
    const token = localStorage.getItem('adminToken')
    if (!token) {
      set({ user: null, isAuthenticated: false })
      return
    }

    // If we already have a user in state, no need to re-fetch
    if (get().user) return

    try {
      const response = await authApi.getProfile()
      if (response.data.user) {
        set({ user: response.data.user, isAuthenticated: true })
      }
    } catch (error: any) {
      // Only clear session on 401 (invalid token), not on network/server errors
      if (error?.response?.status === 401) {
        localStorage.removeItem('adminToken')
        set({ user: null, isAuthenticated: false })
      }
    }
  },
}))