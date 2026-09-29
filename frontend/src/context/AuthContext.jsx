import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../api/services';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('sw_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    // Default demo profile for instant preview if not logged in
    return null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const token = localStorage.getItem('token');
    const isAuth = localStorage.getItem('sw_is_authenticated');
    return !!token || isAuth === 'true';
  });

  const [loading, setLoading] = useState(true);

  // Verify backend session on mount if token exists
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await authService.getMe();
          const backendUser = res.data || res.user;
          if (backendUser) {
            const formatted = {
              id: backendUser._id || backendUser.id,
              name: backendUser.name || 'User',
              email: backendUser.email,
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(backendUser.name || 'User')}`,
              accountType: 'Personal',
              emailNotifications: true,
              pushNotifications: true,
              reminderDaysBefore: 30,
            };
            setUser(formatted);
            setIsAuthenticated(true);
            localStorage.setItem('sw_user', JSON.stringify(formatted));
            localStorage.setItem('sw_is_authenticated', 'true');
          }
        } catch {
          // If token verification fails, clear session
          localStorage.removeItem('token');
          localStorage.removeItem('sw_user');
          localStorage.removeItem('sw_is_authenticated');
          setUser(null);
          setIsAuthenticated(false);
        }
      } else {
        // Check if there is a saved demo user
        const saved = localStorage.getItem('sw_user');
        if (saved) {
          try {
            setUser(JSON.parse(saved));
            setIsAuthenticated(localStorage.getItem('sw_is_authenticated') === 'true');
          } catch {
            setUser(null);
            setIsAuthenticated(false);
          }
        }
      }
      setLoading(false);
    };

    verifySession();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await authService.login({ email, password });
      const backendUser = res.data?.user || res.user || res.data;
      const loggedUser = {
        id: backendUser?._id || backendUser?.id || 'usr-' + Date.now(),
        name: backendUser?.name || email.split('@')[0],
        email: backendUser?.email || email,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(backendUser?.name || email)}`,
        accountType: 'Personal',
        emailNotifications: true,
        pushNotifications: true,
        reminderDaysBefore: 30,
      };

      setUser(loggedUser);
      setIsAuthenticated(true);
      localStorage.setItem('sw_user', JSON.stringify(loggedUser));
      localStorage.setItem('sw_is_authenticated', 'true');
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'Login failed. Please check your credentials.' };
    }
  };

  const register = async (name, email, password, accountType = 'Personal') => {
    try {
      const res = await authService.register({ name, email, password });
      const backendUser = res.data?.user || res.user || res.data;
      const newProfile = {
        id: backendUser?._id || backendUser?.id || 'usr-' + Date.now(),
        name: backendUser?.name || name || 'User',
        email: backendUser?.email || email,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name || 'User')}`,
        accountType: accountType || 'Personal',
        emailNotifications: true,
        pushNotifications: true,
        reminderDaysBefore: 30,
      };

      setUser(newProfile);
      setIsAuthenticated(true);
      localStorage.setItem('sw_user', JSON.stringify(newProfile));
      localStorage.setItem('sw_is_authenticated', 'true');
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed. Please try again.' };
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('sw_user');
    localStorage.removeItem('sw_is_authenticated');
    setUser(null);
    setIsAuthenticated(false);
  };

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
        isAuthenticated,
        loading,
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
