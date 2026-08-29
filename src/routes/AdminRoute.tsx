import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { FullScreenLoader } from "../components/common/FullScreenLoader";

/**
 * Bloquea el acceso a rutas /admin/* a usuarios con rol distinto de admin.
 * Se asume que ya pasó por <ProtectedRoute> (hay sesión); aquí solo se valida el rol.
 */
export function AdminRoute() {
  const { profile, loading } = useAuth();

  if (loading) {
    return <FullScreenLoader label="Verificando permisos…" />;
  }

  if (!profile || profile.role !== "admin") {
    return <Navigate to="/flight-watch" replace />;
  }

  return <Outlet />;
}
