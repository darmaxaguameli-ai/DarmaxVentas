import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getFirstAccessibleGestionRoute } from '../config/modulesConfig';

const GestionRouteGuard = ({ permission, children }) => {
  const { isAdmin, activeModules, hasPermission, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Superusuario ADMIN siempre tiene acceso universal
  if (isAdmin) return children;

  const hasAccess = hasPermission(permission);

  if (!hasAccess) {
    console.warn(
      `[GestionRouteGuard] Acceso denegado: el usuario no cuenta con el permiso requerido [${
        Array.isArray(permission) ? permission.join(', ') : permission
      }]`
    );
    const fallbackRoute = getFirstAccessibleGestionRoute(activeModules, hasPermission, isAdmin);
    // Evitar bucles infinitos si la ruta de respaldo es la misma en la que estamos
    const safeTarget = fallbackRoute === location.pathname ? '/role-selector' : fallbackRoute;
    return <Navigate to={safeTarget} replace />;
  }

  return children;
};

export default GestionRouteGuard;
