import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'

/**
 * Equivale ao auth-guard.js do sistema anterior, que era um script síncrono
 * dando throw para travar a página. Aqui a rota simplesmente não renderiza, e
 * a tela pretendida é guardada para voltar depois do login.
 */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
