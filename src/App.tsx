import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { AdminGuard } from './components/AdminGuard';
import { AdminLayout } from './components/AdminLayout';
import { ToastContainer } from './components/ToastContainer';
import { LandingPage } from './pages/LandingPage';
import { ServicesPage } from './pages/ServicesPage';
import { JoinQueuePage } from './pages/JoinQueuePage';
import { DigitalTicketPage } from './pages/DigitalTicketPage';
import { TrackTicketPage } from './pages/TrackTicketPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminQueueManagementPage } from './pages/AdminQueueManagementPage';
import { AdminServiceManagementPage } from './pages/AdminServiceManagementPage';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route element={<Layout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/join/:serviceId" element={<JoinQueuePage />} />
                <Route path="/ticket/:trackingRef" element={<DigitalTicketPage />} />
                <Route path="/track" element={<TrackTicketPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
              </Route>

              {/* Protected Administrator Routes */}
              <Route element={<AdminGuard />}>
                <Route element={<AdminLayout />}>
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="/admin/queues" element={<AdminQueueManagementPage />} />
                  <Route path="/admin/queues/:serviceId" element={<AdminQueueManagementPage />} />
                  <Route path="/admin/services" element={<AdminServiceManagementPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ToastContainer />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
