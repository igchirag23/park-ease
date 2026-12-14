import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminQrVerifyPage } from './pages/admin/AdminQrVerifyPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminSlotsPage } from './pages/admin/AdminSlotsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { BookingConfirmationPage } from './pages/user/BookingConfirmationPage';
import { BookingPage } from './pages/user/BookingPage';
import { MyBookingsPage } from './pages/user/MyBookingsPage';
import { MyVehiclesPage } from './pages/user/MyVehiclesPage';
import { ParkingAvailabilityPage } from './pages/user/ParkingAvailabilityPage';
import { ProfilePage } from './pages/user/ProfilePage';
import { UserDashboardPage } from './pages/user/UserDashboardPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '12px',
              fontSize: '13px',
            },
          }}
        />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* User Routes (accessible by USER and ADMIN) */}
          <Route element={<ProtectedRoute allowedRoles={['USER', 'ADMIN']} />}>
            <Route element={<DashboardLayout mode="USER" />}>
              <Route path="/dashboard" element={<UserDashboardPage />} />
              <Route path="/availability" element={<ParkingAvailabilityPage />} />
              <Route path="/book" element={<BookingPage />} />
              <Route
                path="/bookings/:id/confirmation"
                element={<BookingConfirmationPage />}
              />
              <Route path="/bookings" element={<MyBookingsPage />} />
              <Route path="/vehicles" element={<MyVehiclesPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<DashboardLayout mode="ADMIN" />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="slots" element={<AdminSlotsPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="verify" element={<AdminQrVerifyPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
