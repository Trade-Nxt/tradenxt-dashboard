// Isolated API service for Admin's Test Users feature.
// Import only this file for test user operations — no coupling to other API modules.
import { api } from '@/services/api'

export interface TestUser {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: 'central_admin' | 'branch_admin'
  customerId: string
  branchId?: string | null
  isActive: boolean
  tag: 'test_user'
  lastLogin: string | null
  createdAt: string
}

export interface CreateTestUserPayload {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  role: 'central_admin' | 'branch_admin'
  branchId?: string | null
}

export interface UpdateTestUserPayload {
  firstName?: string
  lastName?: string
  phone?: string
  password?: string
  isActive?: boolean
}

export const testUsersApi = {
  getAll: (customerId: string) =>
    api.get<{ testUsers: TestUser[] }>(`/customers/${customerId}/test-users`),

  create: (customerId: string, data: CreateTestUserPayload) =>
    api.post<{ message: string; testUser: TestUser }>(`/customers/${customerId}/test-users`, data),

  update: (customerId: string, id: string, data: UpdateTestUserPayload) =>
    api.put<{ message: string; testUser: TestUser }>(`/customers/${customerId}/test-users/${id}`, data),

  delete: (customerId: string, id: string) =>
    api.delete<{ message: string }>(`/customers/${customerId}/test-users/${id}`),
}
