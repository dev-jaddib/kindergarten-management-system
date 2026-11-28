import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './ui/LoadingSpinner';

export function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen text="جاري التحقق من الجلسة..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirectTarget = user.role === 'admin' ? '/admin' : '/parent';
    return <Navigate to={redirectTarget} replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen text="جاري التحميل..." />;
  }

  if (isAuthenticated && user) {
    const redirectTarget = user.role === 'admin' ? '/admin' : '/parent';
    return <Navigate to={redirectTarget} replace />;
  }

  return <Outlet />;
}

export function RoleHomeRedirect() {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen text="جاري التوجيه..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={user.role === 'admin' ? '/admin' : '/parent'} replace />;
}
