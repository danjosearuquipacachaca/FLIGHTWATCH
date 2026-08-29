import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { FullScreenLoader } from "../components/common/FullScreenLoader";

/**
 * Bloquea el acceso a rutas que requieren sesión iniciada.
 * Mientras se determina si hay sesión/perfil, muestra un loader
 * en lugar de redirigir prematuramente (evita flashes y redirecciones incorrectas).
 */
export function ProtectedRoute() {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullScreenLoader label="Verificando sesión…" />;
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
