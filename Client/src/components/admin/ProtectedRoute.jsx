import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
export default function ProtectedRoute({ children, role = 'recruiter' }) {
  const user = useSelector((state) => state.auth.user);
  const location = useLocation();
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (user.role !== role)
    return <Navigate to={user.role === 'recruiter' ? '/admin/jobs' : '/jobs'} replace />;
  return children;
}
