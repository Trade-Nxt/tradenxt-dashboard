import { create } from 'zustand'
import { User } from '@/types'
import { authApi } from '@/services/api'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (credentials: { email: string; password: string }) => Promise<void>
  logout: () => void
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('adminToken'),
  isLoading: false,

  login: async (credentials) => {
    console.log('Login attempt with:', credentials)
    set({ isLoading: true })
    try {
      const response = await authApi.login(credentials)
      console.log('Full response:', response)
      console.log('Response data:', response.data)
      console.log('Response status:', response.status)
      
      const data = response.data.data || response.data
      const user = data.user || data.admin
      const token = data.accessToken || data.token
      
      console.log('Extracted data:', { data, user, token })
      
      if (user && token) {
        localStorage.setItem('adminToken', token)
        set({ user, isAuthenticated: true, isLoading: false })
        console.log('Login successful, auth state updated')
      } else {
        console.error('Missing user or token in response')
        throw new Error('Invalid response structure')
      }
    } catch (error) {
      console.error('Login error:', error)
      set({ isLoading: false })
      throw error
    }
  },

  logout: () => {
    localStorage.removeItem('adminToken')
    set({ user: null, isAuthenticated: false })
  },

  checkAuth: async () => {
    const token = localStorage.getItem('adminToken')
    if (!token) {
      set({ user: null, isAuthenticated: false })
      return
    }

    try {
      const response = await authApi.getProfile()
      if (response.data.user) {
        set({ user: response.data.user, isAuthenticated: true })
      }
    } catch (error) {
      localStorage.removeItem('adminToken')
      set({ user: null, isAuthenticated: false })
    }
  },
}))