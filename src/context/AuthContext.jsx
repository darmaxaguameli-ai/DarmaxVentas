import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import apiClient from '../api/apiClient';
import {
  PERMISSIONS,
  LEGACY_PERMISSION_ALIASES,
  MANAGEMENT_PERMISSION_CODES,
  resolveUserPermissions,
} from '../constants/permissions';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [activeModules, setActiveModules] = useState(() => {
    try {
      const saved = localStorage.getItem('activeModules');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAdmin = useMemo(() => {
    if (!user) return false;
    return (
      user.role === 'ADMIN' ||
      (Array.isArray(user.roles) && user.roles.some((r) => r.name?.toUpperCase() === 'ADMIN'))
    );
  }, [user]);

  // Set plano de permisos efectivos del usuario (permisos directos + roles + aliases legacy)
  const permissionsSet = useMemo(() => resolveUserPermissions(user), [user]);

  // Verifica uno o varios permisos de forma exacta y sin adivinar por nombres de rol
  const hasPermission = useCallback(
    (permissionName) => {
      if (!user) return false;
      if (isAdmin) return true;
      if (!permissionName) return true;

      const list = Array.isArray(permissionName) ? permissionName : [permissionName];
      return list.some((code) => {
        if (!code) return false;
        if (permissionsSet.has(code)) return true;

        // Compatibilidad si algún componente consulta un código legacy
        const aliases = LEGACY_PERMISSION_ALIASES[code];
        if (aliases && aliases.some((a) => permissionsSet.has(a))) {
          return true;
        }
        return false;
      });
    },
    [user, isAdmin, permissionsSet]
  );

  // Helper rápido para permisos CRUD: can('ingenieria.inventario', 'crear' | 'editar' | 'eliminar' | 'acceso')
  const can = useCallback(
    (resourceBase, action = 'acceso') => {
      if (!user) return false;
      if (isAdmin) return true;
      return hasPermission(`${resourceBase}.${action}`);
    },
    [user, isAdmin, hasPermission]
  );

  // Verifica acceso a los 4 entornos principales (management, pos, delivery, orders)
  const hasModuleAccess = useCallback(
    (moduleName) => {
      if (!user) return false;
      if (isAdmin) return true;

      switch (moduleName) {
        case 'management':
          // Tiene acceso al Panel de Gestión si cuenta con cualquier permiso de gestión
          if (MANAGEMENT_PERMISSION_CODES.some((code) => permissionsSet.has(code))) {
            return true;
          }
          // También soporta permisos personalizados creados en BD fuera de entornos.*
          for (const code of permissionsSet) {
            if (
              code &&
              !code.startsWith('entornos.') &&
              !code.includes('pos') &&
              !code.includes('delivery') &&
              !code.includes('repartidor') &&
              code !== 'acceso.pedidos'
            ) {
              return true;
            }
          }
          return false;

        case 'pos':
          return hasPermission(PERMISSIONS.ENTORNOS.POS);

        case 'delivery':
          return hasPermission(PERMISSIONS.ENTORNOS.REPARTIDOR);

        case 'orders':
          return hasPermission(PERMISSIONS.ENTORNOS.PEDIDOS) || user.type === 'CLIENTE';

        default:
          return false;
      }
    },
    [user, isAdmin, permissionsSet, hasPermission]
  );

  const logout = useCallback(() => {
    setUser(null);
    setActiveModules([]);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('activeModules');
    localStorage.removeItem('token');
    delete apiClient.defaults.headers.common['Authorization'];
    localStorage.setItem('logout', Date.now());
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const storedToken = localStorage.getItem('token');
      if (!storedToken) return null;
      const res = await apiClient.get('/users/me');
      if (res.data) {
        const { activeModules: freshModules, ...userData } = res.data;
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));

        if (Array.isArray(freshModules)) {
          setActiveModules(freshModules);
          localStorage.setItem('activeModules', JSON.stringify(freshModules));
        }
        return userData;
      }
    } catch (e) {
      console.warn('No se pudo refrescar la sesión del usuario en vivo:', e);
    }
    return null;
  }, []);

  useEffect(() => {
    const initSession = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        const storedToken = localStorage.getItem('token');
        const storedModules = localStorage.getItem('activeModules');

        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          setToken(storedToken);
          if (storedModules) {
            try {
              setActiveModules(JSON.parse(storedModules));
            } catch {
              setActiveModules([]);
            }
          }
          apiClient.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
          // Sincronizar permisos y módulos activos actualizados desde BD en tiempo real
          await refreshUser();
        }
      } catch (error) {
        console.error('No se pudo cargar la sesión:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('activeModules');
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    initSession();
  }, [refreshUser]);

  useEffect(() => {
    const handleAuthError = (event) => {
      console.warn('Error de autenticación (401/403) detectado, cerrando sesión...', event.detail?.message);
      logout();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login?expired=true';
      }
    };

    window.addEventListener('auth-error', handleAuthError);
    return () => window.removeEventListener('auth-error', handleAuthError);
  }, [logout]);

  useEffect(() => {
    const syncLogout = (event) => {
      if (event.key === 'logout' || event.key === 'force-logout') {
        logout();
        if (event.key === 'force-logout') {
          window.location.reload();
        }
      } else if (event.key === 'token' && event.newValue) {
        try {
          const storedUser = localStorage.getItem('user');
          const storedToken = localStorage.getItem('token');
          const storedModules = localStorage.getItem('activeModules');
          if (storedToken && storedUser) {
            setUser(JSON.parse(storedUser));
            setToken(storedToken);
            if (storedModules) setActiveModules(JSON.parse(storedModules));
            apiClient.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
          }
        } catch (e) {
          console.error('Error al sincronizar la sesión de login:', e);
          logout();
        }
      }
    };

    window.addEventListener('storage', syncLogout);

    const checkForceLogout = () => {
      if (localStorage.getItem('force-logout')) {
        logout();
        localStorage.removeItem('force-logout');
        window.location.reload();
      }
    };
    const interval = setInterval(checkForceLogout, 10000);

    return () => {
      window.removeEventListener('storage', syncLogout);
      clearInterval(interval);
    };
  }, [logout]);

  const login = async (identifier, password) => {
    try {
      const response = await apiClient.post('/login', { email: identifier, password });
      const { user: loggedInUser, token: receivedToken, activeModules: loginModules } = response.data;

      setUser(loggedInUser);
      setToken(receivedToken);

      localStorage.setItem('user', JSON.stringify(loggedInUser));
      localStorage.setItem('token', receivedToken);

      if (Array.isArray(loginModules)) {
        setActiveModules(loginModules);
        localStorage.setItem('activeModules', JSON.stringify(loginModules));
      }

      apiClient.defaults.headers.common['Authorization'] = `Bearer ${receivedToken}`;

      return loggedInUser;
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || 'Error al iniciar sesión';
      console.error('Error en el login:', errorMessage);
      throw new Error(errorMessage);
    }
  };

  const updateUser = (newUserData, newToken = null) => {
    setUser(newUserData);
    if (localStorage.getItem('user')) {
      localStorage.setItem('user', JSON.stringify(newUserData));
    }

    if (newToken) {
      setToken(newToken);
      localStorage.setItem('token', newToken);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    }
  };

  const value = {
    user,
    isAdmin,
    activeModules,
    permissions: permissionsSet,
    token,
    isAuthenticated: !!token,
    loading,
    login,
    logout,
    updateUser,
    refreshUser,
    hasPermission,
    can,
    hasModuleAccess,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
