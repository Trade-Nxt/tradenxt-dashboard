import { api } from './api'

export interface CustomerUser {
  _id: string
  name: string
  email: string
  phone: string
  role: string
  customerId: string
  branchIds: string[]
  isActive: boolean
  createdAt: string
}

export const userService = {
  getCustomerUsers: async (customerId: string) => {
    const response = await api.get(`/customers/${customerId}/users`)
    return response.data
  },

  createCustomerUser: async (customerId: string, userData: Partial<CustomerUser>) => {
    const response = await api.post(`/customers/${customerId}/users`, userData)
    return response.data
  },

  updateCustomerUser: async (customerId: string, userId: string, userData: Partial<CustomerUser>) => {
    const response = await api.put(`/customers/${customerId}/users/${userId}`, userData)
    return response.data
  },

  deleteCustomerUser: async (customerId: string, userId: string) => {
    const response = await api.delete(`/customers/${customerId}/users/${userId}`)
    return response.data
  }
}