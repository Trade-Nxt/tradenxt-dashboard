export interface User {
  _id: string
  id?: string
  username?: string
  firstName?: string
  lastName?: string
  email: string
  role: 'super_admin' | 'central_admin' | 'branch_admin'
  displayRole?: string
  userType?: 'central_admin' | 'branch_admin'
  customerId?: string
  branchId?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Customer {
  _id: string
  companyName: string
  gstNumber: string
  panNumber: string
  contactDetails: {
    primaryContact: string
    email: string
    phone: string
  }
  addresses: {
    billing: {
      street: string
      city: string
      state: string
      pincode: string
    }
  }
  isActive: boolean
  createdAt: string
  updatedAt: string
  // Legacy fields for backward compatibility
  name?: string
  email?: string
  phone?: string
  address?: {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
  }
}

export interface Product {
  _id: string
  name: string
  description: string
  sku: string
  category: string
  basePrice: number
  unit: string
  specifications: Record<string, any>
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Order {
  _id: string
  orderNumber: string
  customerId: string
  customer?: Customer
  items: OrderItem[]
  subtotal: number
  gstAmount: number
  total: number
  status: 'pending' | 'approved' | 'rejected' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  approvalStatus: 'pending' | 'approved' | 'rejected'
  approvedBy?: string
  rejectionReason?: string
  vendorId?: string
  createdAt: string
  updatedAt: string
}

export interface OrderItem {
  productId: string
  product?: Product
  quantity: number
  unitPrice: number
  total: number
}

export interface DashboardStats {
  totalCustomers: number
  totalProducts: number
  totalOrders: number
  pendingOrders: number
  totalRevenue: number
  monthlyRevenue: number
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
  error?: string
}