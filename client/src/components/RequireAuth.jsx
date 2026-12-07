import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../lib/session'

export default function RequireAuth() {
  const { user } = useSession()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}
