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
import ProductBulkVisibilityPage from './pages/ProductBulkVisibilityPage'
import CustomerCatalogPage from './pages/CustomerCatalogPage'
import ProductsPage from './pages/ProductsPage'
import CreateProductPage from './pages/CreateProductPage'
import OrdersPage from './pages/OrdersPage'
import OrderDetailPage from './pages/OrderDetailPage'
import InvoicesPage from './pages/InvoicesPage'
import InvoiceDetailPage from './pages/InvoiceDetailPage'
import InvoicePrintPage from './pages/InvoicePrintPage'
import ReportsPage from './pages/ReportsPage'
import ChallansPage from './pages/ChallansPage'
import DeliveryChallanPage from './pages/DeliveryChallanPage'
import VendorRateCardsPage from './pages/VendorRateCardsPage'
import CreateVendorRateCardPage from './pages/CreateVendorRateCardPage'
import ClientRateCardsPage from './pages/ClientRateCardsPage'
import CreateClientRateCardPage from './pages/CreateClientRateCardPage'
import RateAgreementsPage from './pages/RateAgreementsPage'
import VendorComparisonPage from './pages/VendorComparisonPage'
import VendorPriorityPage from './pages/VendorPriorityPage'
import VendorsListPage from './pages/VendorsListPage'
import CreateVendorPage from './pages/CreateVendorPage'
import VendorBulkUploadPage from './pages/VendorBulkUploadPage'
import VendorCredentialsPage from './pages/VendorCredentialsPage'
import VendorMappingPage from './pages/VendorMappingPage'
import VendorRequestsPage from './pages/VendorRequestsPage'
import VendorRequestDetailPage from './pages/VendorRequestDetailPage'
import VendorCatalogUploadsPage from './pages/VendorCatalogUploadsPage'
import InvoiceSettingsPage from './pages/InvoiceSettingsPage'
import PaymentsPage from './pages/PaymentsPage'
import PaymentReceiptPage from './pages/PaymentReceiptPage'
import MarginsPage from './pages/MarginsPage'
import BulkImageUploadPage from './pages/BulkImageUploadPage'
import WalletPage from './pages/WalletPage'
import TransactionsPage from './pages/TransactionsPage'
import AuditLogPage from './pages/AuditLogPage'
import ChallanBrandingPage from './pages/ChallanBrandingPage'
// Zoho Books
import ZohoClientMasterPage from './pages/zoho/ZohoClientMasterPage'
import ZohoVendorMasterPage from './pages/zoho/ZohoVendorMasterPage'
import ZohoItemMasterPage from './pages/zoho/ZohoItemMasterPage'
import ZohoClientMappingPage from './pages/zoho/ZohoClientMappingPage'
import ZohoVendorMappingPage from './pages/zoho/ZohoVendorMappingPage'
import ZohoProductMappingPage from './pages/zoho/ZohoProductMappingPage'
import ZohoInvoiceSyncPage from './pages/zoho/ZohoInvoiceSyncPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore((state) => ({ isAuthenticated: state.isAuthenticated, user: state.user }))
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  if (user && user.role !== 'super_admin') {
    useAuthStore.getState().logout()
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />} />

      {/* Standalone print page — NO layout */}
      <Route path="/invoices/:id/print" element={<InvoicePrintPage />} />

      {/* Protected — all wrapped in DashboardLayout */}
      <Route path="/*" element={
        <ProtectedRoute>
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
              <Route path="/products/bulk-images" element={<BulkImageUploadPage />} />
              <Route path="/products/bulk-visibility" element={<ProductBulkVisibilityPage />} />
              <Route path="/products/create" element={<CreateProductPage />} />
              <Route path="/products/edit/:id" element={<CreateProductPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />
              <Route path="/invoices" element={<InvoicesPage />} />
              <Route path="/invoices/:id" element={<InvoiceDetailPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/challans" element={<ChallansPage />} />
              <Route path="/challans/:id" element={<DeliveryChallanPage />} />
              <Route path="/challan-branding" element={<ChallanBrandingPage />} />
              <Route path="/orders/:orderId/challan" element={<DeliveryChallanPage />} />
              <Route path="/vendor-rate-cards" element={<VendorRateCardsPage />} />
              <Route path="/vendor-rate-cards/create" element={<CreateVendorRateCardPage />} />
              <Route path="/vendor-rate-cards/edit/:id" element={<CreateVendorRateCardPage />} />
              <Route path="/client-rate-cards" element={<ClientRateCardsPage />} />
              <Route path="/client-rate-cards/create" element={<CreateClientRateCardPage />} />
              <Route path="/client-rate-cards/edit/:id" element={<CreateClientRateCardPage />} />
              <Route path="/vendor-rate-contracts" element={<RateAgreementsPage />} />
              <Route path="/vendor-comparison" element={<VendorComparisonPage />} />
              <Route path="/vendor-priority" element={<VendorPriorityPage />} />
              <Route path="/vendors" element={<VendorsListPage />} />
              <Route path="/vendors/bulk-upload" element={<VendorBulkUploadPage />} />
              <Route path="/vendors/create" element={<CreateVendorPage />} />
              <Route path="/vendors/edit/:id" element={<CreateVendorPage />} />
              <Route path="/vendors/:id/credentials" element={<VendorCredentialsPage />} />
              <Route path="/vendors/:id/mapping" element={<VendorMappingPage />} />
              <Route path="/vendor-requests" element={<VendorRequestsPage />} />
              <Route path="/vendor-requests/:id" element={<VendorRequestDetailPage />} />
              <Route path="/vendor-catalog-uploads" element={<VendorCatalogUploadsPage />} />
              <Route path="/invoice-settings" element={<InvoiceSettingsPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/payments/:id" element={<PaymentReceiptPage />} />
              <Route path="/margins" element={<MarginsPage />} />
              <Route path="/wallet" element={<WalletPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/audit-log" element={<AuditLogPage />} />
              {/* Zoho Books */}
              <Route path="/zoho/clients" element={<ZohoClientMasterPage />} />
              <Route path="/zoho/vendors" element={<ZohoVendorMasterPage />} />
              <Route path="/zoho/items" element={<ZohoItemMasterPage />} />
              <Route path="/zoho/client-mapping" element={<ZohoClientMappingPage />} />
              <Route path="/zoho/vendor-mapping" element={<ZohoVendorMappingPage />} />
              <Route path="/zoho/product-mapping" element={<ZohoProductMappingPage />} />
              <Route path="/zoho/invoice-sync" element={<ZohoInvoiceSyncPage />} />
            </Routes>
          </DashboardLayout>
        </ProtectedRoute>
      } />
    </Routes>
  )
}

export default App
