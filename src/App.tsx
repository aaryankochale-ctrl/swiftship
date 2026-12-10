import { HashRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import {
  BranchesPage,
  ComplaintsPage,
  CouriersPage,
  CustomersPage,
  DeliveriesPage,
  DeliveryStaffPage,
  EmployeesPage,
  FeedbackPage,
  InsurancePage,
  PaymentsPage,
  RoutesPage,
  ShipmentsPage,
  VehiclesPage,
} from './pages/EntityPage';
import { TrackingPage } from './pages/TrackingPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedRoutes() {
  const { auth } = useApp();
  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

function PublicAuthRoute() {
  const { auth } = useApp();
  if (auth.isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <AuthPage />;
}

function HomeGate() {
  const { auth } = useApp();
  if (!auth.isAuthenticated) {
    return <LandingPage />;
  }
  return <AppLayout />;
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route path="/landing" element={<LandingPage />} />
          <Route path="/login" element={<PublicAuthRoute />} />
          <Route path="/signup" element={<PublicAuthRoute />} />

          <Route path="/" element={<HomeGate />}>
            <Route index element={<DashboardPage />} />
          </Route>

          <Route element={<ProtectedRoutes />}>
            <Route element={<AppLayout />}>
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/branches" element={<BranchesPage />} />
              <Route path="/couriers" element={<CouriersPage />} />
              <Route path="/shipments" element={<ShipmentsPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/vehicles" element={<VehiclesPage />} />
              <Route path="/delivery-staff" element={<DeliveryStaffPage />} />
              <Route path="/tracking" element={<TrackingPage />} />
              <Route path="/deliveries" element={<DeliveriesPage />} />
              <Route path="/complaints" element={<ComplaintsPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/routes" element={<RoutesPage />} />
              <Route path="/insurance" element={<InsurancePage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </HashRouter>
    </AppProvider>
  );
}
