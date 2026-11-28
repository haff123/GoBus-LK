import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedDriverRoute({ children }) {
  const { isCloudMode, user, loading } = useAuth();

  if (!isCloudMode) {
    return children;
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm font-semibold text-[#64748B]">
        Verifying driver session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/driver/login" replace />;
  }

  return children;
}

