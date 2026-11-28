import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../api/services';

const AuthContext = createContext(null);

const DEFAULT_USER = {
  id: 'local-user',
  name: 'Dhruvil',
  email: 'user@smartwarranty.app',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dhruvil',
  accountType: 'Personal',
  emailNotifications: true,
  pushNotifications: true,
  reminderDaysBefore: 30,
};

const formatUser = (backendUser, fallbackAccountType = 'Personal') => ({
  id: backendUser?._id || backendUser?.id || 'local-user',
  name: backendUser?.name || 'User',
  email: backendUser?.email || '',
  avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(backendUser?.name || 'User')}`,
  accountType: fallbackAccountType,
  emailNotifications: true,
  pushNotifications: true,
  reminderDaysBefore: 30,
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('sw_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_USER;
      }
    }
    return DEFAULT_USER;
  });

  const [isBackendConnected, setIsBackendConnected] = useState(() =>
    Boolean(localStorage.getItem('token'))
  );
  const [authLoading, setAuthLoading] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);

  // Verify existing JWT session on mount if token is present
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setIsBackendConnected(false);
      return;
    }

    let cancelled = false;
    setAuthLoading(true);
    authService
      .getMe()
      .then((res) => {
        if (cancelled) return;
        const backendUser = res?.data || res?.user;
        if (backendUser) {
          const formatted = formatUser(backendUser);
          setUser(formatted);
          setIsBackendConnected(true);
          localStorage.setItem('sw_user', JSON.stringify(formatted));
        }
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsBackendConnected(false);
        setUser(DEFAULT_USER);
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    setAuthLoading(true);
    try {
      const res = await authService.login({ email, password });
      const backendUser = res?.data?.user || res?.user || res?.data;
      const formatted = formatUser(backendUser);
      setUser(formatted);
      setIsBackendConnected(true);
      localStorage.setItem('sw_user', JSON.stringify(formatted));
      setAuthVersion((v) => v + 1);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'Login failed. Check your credentials.' };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const register = useCallback(async (name, email, password) => {
    setAuthLoading(true);
    try {
      const res = await authService.register({ name, email, password });
      const backendUser = res?.data?.user || res?.user || res?.data;
      const formatted = formatUser(backendUser);
      setUser(formatted);
      setIsBackendConnected(true);
      localStorage.setItem('sw_user', JSON.stringify(formatted));
      setAuthVersion((v) => v + 1);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed. Please try again.' };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // ignore network error during logout
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('sw_user');
    setUser(DEFAULT_USER);
    setIsBackendConnected(false);
    setAuthVersion((v) => v + 1);
  }, []);

  const updateUserProfile = (updatedFields) => {
    setUser((prev) => {
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem('sw_user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: true,
        isBackendConnected,
        authLoading,
        authVersion,
        loading: authLoading,
        login,
        register,
        logout,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
