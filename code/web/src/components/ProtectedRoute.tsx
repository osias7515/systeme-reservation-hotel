import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/ui';

export function ProtectedRoute() {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <Spinner className="text-brass" />
      </div>
    );
  }
  if (!user) return <Navigate to="/hotel" replace state={{ from: location }} />;
  return <Outlet />;
}
