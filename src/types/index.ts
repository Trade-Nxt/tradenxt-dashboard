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
  profileImage?: string | null
  phone?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Customer {
  _id: string
  companyName: string
  customerType: 'main_admin' | 'branch'
  parentCustomerId?: { _id: string; companyName: string } | string | null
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
  orderType?: 'catalogue' | 'adhoc'
  adhocDetails?: {
    itemName: string
    itemDescription: string
    quantity: number
    unit: string
    estimatedPrice?: number | null
    targetPrice?: number | null
    quotedPrice?: number | null
    referenceImageUrl?: string | null
    justification: string
    urgency: 'normal' | 'urgent'
  }
  customerId: { companyName: string; name?: string } | string
  customer?: Customer
  items: OrderItem[]
  subtotal: number
  gstAmount: number
  total: number
  totals?: { subtotal: number; gstTotal: number; grandTotal: number }
  status: 'pending' | 'pending_approval' | 'approved' | 'rejected' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  approvalStatus: 'pending' | 'approved' | 'rejected' | 'not_required'
  approvedBy?: string
  rejectionReason?: string
  vendorId?: string
  vendors?: { _id: string; vendorId: string; vendorName: string; assignedItems: string[]; status: string }[]
  placedBy?: { firstName: string; lastName: string; role?: string; userType?: string }
  branchId?: { branchName: string }
  createdAt: string
  updatedAt: string
}

export interface OrderItem {
  _id?: string
  productId: string | { _id: string; name: string }
  product?: Product
  name?: string
  sku?: string
  quantity: number
  unitPrice: number
  total: number
  totalAmount?: number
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