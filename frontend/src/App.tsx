import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';

import { useAuth } from '@/contexts/AuthContext';
import Layout from '@/components/Layout/Layout';
import ProtectedRoute from '@/components/Auth/ProtectedRoute';

// Auth pages
import LoginPage from '@/pages/Auth/LoginPage';
import RegisterPage from '@/pages/Auth/RegisterPage';

// Dashboard
import DashboardPage from '@/pages/Dashboard/DashboardPage';

// Order Management
import OrdersListPage from '@/pages/Orders/OrdersListPage';
import OrderDetailsPage from '@/pages/Orders/OrderDetailsPage';
import CreateOrderPage from '@/pages/Orders/CreateOrderPage';

// Production Management
import ProductionDashboardPage from '@/pages/Production/ProductionDashboardPage';
import ProductionTasksPage from '@/pages/Production/ProductionTasksPage';
import ProductionStagesPage from '@/pages/Production/ProductionStagesPage';

// Material Management
import MaterialsListPage from '@/pages/Materials/MaterialsListPage';
import MaterialDetailsPage from '@/pages/Materials/MaterialDetailsPage';
import MaterialConsumptionPage from '@/pages/Materials/MaterialConsumptionPage';
import BillOfMaterialsPage from '@/pages/Materials/BillOfMaterialsPage';

// Inventory Management
import InventoryPage from '@/pages/Inventory/InventoryPage';
import StockTransfersPage from '@/pages/Inventory/StockTransfersPage';
import FinishedProductsPage from '@/pages/Inventory/FinishedProductsPage';

// Sales Management
import POSPage from '@/pages/Sales/POSPage';
import SalesHistoryPage from '@/pages/Sales/SalesHistoryPage';
import SalesReportsPage from '@/pages/Sales/SalesReportsPage';

// Customer Management
import CustomersListPage from '@/pages/Customers/CustomersListPage';
import CustomerDetailsPage from '@/pages/Customers/CustomerDetailsPage';

// User Management
import UsersListPage from '@/pages/Users/UsersListPage';
import UserProfilePage from '@/pages/Users/UserProfilePage';

// Location Management
import LocationsListPage from '@/pages/Locations/LocationsListPage';
import LocationDetailsPage from '@/pages/Locations/LocationDetailsPage';

// Reports
import ReportsPage from '@/pages/Reports/ReportsPage';

// Settings
import SettingsPage from '@/pages/Settings/SettingsPage';

// 404 Page
import NotFoundPage from '@/pages/NotFound/NotFoundPage';

const App: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        {/* Dashboard */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* Order Management */}
        <Route path="/orders" element={<OrdersListPage />} />
        <Route path="/orders/new" element={<CreateOrderPage />} />
        <Route path="/orders/:id" element={<OrderDetailsPage />} />

        {/* Production Management */}
        <Route path="/production" element={<ProductionDashboardPage />} />
        <Route path="/production/tasks" element={<ProductionTasksPage />} />
        <Route path="/production/stages" element={<ProductionStagesPage />} />

        {/* Material Management */}
        <Route path="/materials" element={<MaterialsListPage />} />
        <Route path="/materials/:id" element={<MaterialDetailsPage />} />
        <Route path="/materials/consumption" element={<MaterialConsumptionPage />} />
        <Route path="/materials/bom" element={<BillOfMaterialsPage />} />

        {/* Inventory Management */}
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/inventory/transfers" element={<StockTransfersPage />} />
        <Route path="/inventory/products" element={<FinishedProductsPage />} />

        {/* Sales Management */}
        <Route path="/pos" element={<POSPage />} />
        <Route path="/sales/history" element={<SalesHistoryPage />} />
        <Route path="/sales/reports" element={<SalesReportsPage />} />

        {/* Customer Management */}
        <Route path="/customers" element={<CustomersListPage />} />
        <Route path="/customers/:id" element={<CustomerDetailsPage />} />

        {/* User Management */}
        <Route
          path="/users"
          element={
            <ProtectedRoute roles={['SUPER_ADMIN', 'PRODUCTION_ADMIN', 'STORE_MANAGER']}>
              <UsersListPage />
            </ProtectedRoute>
          }
        />
        <Route path="/profile" element={<UserProfilePage />} />

        {/* Location Management */}
        <Route
          path="/locations"
          element={
            <ProtectedRoute roles={['SUPER_ADMIN', 'PRODUCTION_ADMIN']}>
              <LocationsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/locations/:id"
          element={
            <ProtectedRoute roles={['SUPER_ADMIN', 'PRODUCTION_ADMIN']}>
              <LocationDetailsPage />
            </ProtectedRoute>
          }
        />

        {/* Reports */}
        <Route path="/reports" element={<ReportsPage />} />

        {/* Settings */}
        <Route path="/settings" element={<SettingsPage />} />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
};

export default App;