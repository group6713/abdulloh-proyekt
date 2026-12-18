import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getToken } from '../lib/api.js';
import { PageLoader } from './ui.jsx';

export default function ProtectedRoute() {
  const { admin, checking, logout } = useAuth();
  const location = useLocation();
  const token = getToken();

  useEffect(() => {
    if (!checking && !token && admin) logout();
  }, [checking, token, admin, logout]);

  if (checking) return <PageLoader />;
  if (!token || !admin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
