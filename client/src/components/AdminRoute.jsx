import ProtectedRoute from './ProtectedRoute';

/**
 * Route guard restricting access to authenticated admin users.
 */
export default function AdminRoute({ children }) {
  return <ProtectedRoute requireAdmin>{children}</ProtectedRoute>;
}
