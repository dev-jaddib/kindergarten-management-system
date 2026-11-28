import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RoleHomeRedirect,
} from './components/ProtectedRoute';
import ToastContainer from './components/ui/ToastContainer';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminOverview from './pages/admin/AdminOverview';
import AttendanceManagement from './pages/admin/AttendanceManagement';
import ChildrenManagement from './pages/admin/ChildrenManagement';
import ClassroomsManagement from './pages/admin/ClassroomsManagement';
import GradesManagement from './pages/admin/GradesManagement';
import UsersManagement from './pages/admin/UsersManagement';
import ParentAttendance from './pages/parent/ParentAttendance';
import ParentDashboard from './pages/parent/ParentDashboard';
import ParentGrades from './pages/parent/ParentGrades';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Root redirect based on auth & role */}
            <Route path="/" element={<RoleHomeRedirect />} />

            {/* Public Auth Routes */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Admin Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<DashboardLayout />}>
                <Route index element={<AdminOverview />} />
                <Route path="users" element={<UsersManagement />} />
                <Route path="classrooms" element={<ClassroomsManagement />} />
                <Route path="children" element={<ChildrenManagement />} />
                <Route path="attendance" element={<AttendanceManagement />} />
                <Route path="grades" element={<GradesManagement />} />
              </Route>
            </Route>

            {/* Parent Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['parent']} />}>
              <Route path="/parent" element={<DashboardLayout />}>
                <Route index element={<ParentDashboard />} />
                <Route path="attendance" element={<ParentAttendance />} />
                <Route path="grades" element={<ParentGrades />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastContainer />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
