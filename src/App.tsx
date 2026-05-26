import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import LoginPage from './pages/LoginPage'
import DashboardLayout from './components/layout/DashboardLayout'
import DashboardPage from './pages/DashboardPage'
import CustomersPage from './pages/CustomersPage'
import CreateCustomerPage from './pages/CreateCustomerPage'
import BulkUploadPage from './pages/BulkUploadPage'
import CustomerUsersPage from './pages/CustomerUsersPage'
import CategoriesPage from './pages/CategoriesPage'
import CreateCategoryPage from './pages/CreateCategoryPage'
import CategoryDetailPage from './pages/CategoryDetailPage'
import CategoryBulkUploadPage from './pages/CategoryBulkUploadPage'
import ProductBulkUploadPage from './pages/ProductBulkUploadPage'
import CombinedBulkUploadPage from './pages/CombinedBulkUploadPage'
import CustomerCatalogPage from './pages/CustomerCatalogPage'
import ProductsPage from './pages/ProductsPage'
import CreateProductPage from './pages/CreateProductPage'
import OrdersPage from './pages/OrdersPage'
import OrderDetailPage from './pages/OrderDetailPage'
import InvoicesPage from './pages/InvoicesPage'
import InvoiceDetailPage from './pages/InvoiceDetailPage'
import ReportsPage from './pages/ReportsPage'
import HSNManagementPage from './pages/HSNManagementPage'
import ChallansPage from './pages/ChallansPage'
import DeliveryChallanPage from './pages/DeliveryChallanPage'
import VendorRateCardsPage from './pages/VendorRateCardsPage'
import CreateVendorRateCardPage from './pages/CreateVendorRateCardPage'
import VendorRateContractsPage from './pages/VendorRateContractsPage'
import CreateVendorRateContractPage from './pages/CreateVendorRateContractPage'
import VendorRateContractDetailPage from './pages/VendorRateContractDetailPage'
import VendorComparisonPage from './pages/VendorComparisonPage'
import VendorsListPage from './pages/VendorsListPage'
import CreateVendorPage from './pages/CreateVendorPage'
import VendorCredentialsPage from './pages/VendorCredentialsPage'
import VendorRequestsPage from './pages/VendorRequestsPage'
import VendorRequestDetailPage from './pages/VendorRequestDetailPage'
import VendorCatalogUploadsPage from './pages/VendorCatalogUploadsPage'
import ClientRateCardsPage from './pages/ClientRateCardsPage'
import CreateClientRateCardPage from './pages/CreateClientRateCardPage'

function App() {
  const { isAuthenticated, user } = useAuthStore()
  
  // Debug: Log auth state
  console.log('App render - isAuthenticated:', isAuthenticated, 'user:', user)
  console.log('localStorage token:', localStorage.getItem('adminToken'))

  // If no token, show login immediately
  if (!localStorage.getItem('adminToken')) {
    return <LoginPage />
  }

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={
          <DashboardLayout>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/customers/create" element={<CreateCustomerPage />} />
              <Route path="/customers/bulk-upload" element={<BulkUploadPage />} />
              <Route path="/customers/edit/:id" element={<CreateCustomerPage />} />
              <Route path="/customers/:customerId/users" element={<CustomerUsersPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/categories/upload" element={<CategoryBulkUploadPage />} />
              <Route path="/categories/create" element={<CreateCategoryPage />} />
              <Route path="/categories/edit/:id" element={<CreateCategoryPage />} />
              <Route path="/categories/:id" element={<CategoryDetailPage />} />
              <Route path="/customers/:customerId/catalog" element={<CustomerCatalogPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/upload" element={<ProductBulkUploadPage />} />
              <Route path="/combined-upload" element={<CombinedBulkUploadPage />} />
              <Route path="/products/create" element={<CreateProductPage />} />
              <Route path="/products/edit/:id" element={<CreateProductPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />
              <Route path="/invoices" element={<InvoicesPage />} />
              <Route path="/invoices/:id" element={<InvoiceDetailPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/hsn" element={<HSNManagementPage />} />
              <Route path="/challans" element={<ChallansPage />} />
              <Route path="/challans/:id" element={<DeliveryChallanPage />} />
              <Route path="/orders/:orderId/challan" element={<DeliveryChallanPage />} />
              <Route path="/vendor-rate-cards" element={<VendorRateCardsPage />} />
              <Route path="/vendor-rate-cards/create" element={<CreateVendorRateCardPage />} />
              <Route path="/vendor-rate-cards/edit/:id" element={<CreateVendorRateCardPage />} />
              <Route path="/vendor-rate-contracts" element={<VendorRateContractsPage />} />
              <Route path="/vendor-rate-contracts/create" element={<CreateVendorRateContractPage />} />
              <Route path="/vendor-rate-contracts/edit/:id" element={<CreateVendorRateContractPage />} />
              <Route path="/vendor-rate-contracts/revise/:id" element={<CreateVendorRateContractPage />} />
              <Route path="/vendor-rate-contracts/:id" element={<VendorRateContractDetailPage />} />
              <Route path="/vendor-comparison" element={<VendorComparisonPage />} />
              <Route path="/vendors" element={<VendorsListPage />} />
              <Route path="/vendors/create" element={<CreateVendorPage />} />
              <Route path="/vendors/edit/:id" element={<CreateVendorPage />} />
              <Route path="/vendors/:id/credentials" element={<VendorCredentialsPage />} />
              <Route path="/vendor-requests" element={<VendorRequestsPage />} />
              <Route path="/vendor-requests/:id" element={<VendorRequestDetailPage />} />
              <Route path="/vendor-catalog-uploads" element={<VendorCatalogUploadsPage />} />
              <Route path="/client-rate-cards" element={<ClientRateCardsPage />} />
              <Route path="/client-rate-cards/create" element={<CreateClientRateCardPage />} />
              <Route path="/client-rate-cards/edit/:id" element={<CreateClientRateCardPage />} />
            </Routes>
          </DashboardLayout>
        } />
      </Routes>
    </>
  )
}

export default App