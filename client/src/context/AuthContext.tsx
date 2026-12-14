import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { PortalMode, User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  portal: PortalMode;
  isLoading: boolean;
  login: (email: string, password: string, portal?: PortalMode) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = sessionStorage.getItem('parkease_user');
    if (!saved) return null;
    try {
      return JSON.parse(saved) as User;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() =>
    sessionStorage.getItem('parkease_token')
  );
  const [portal, setPortal] = useState<PortalMode>(() => {
    const saved = sessionStorage.getItem('parkease_portal');
    return saved === 'admin' ? 'admin' : 'driver';
  });
  const [isLoading, setIsLoading] = useState<boolean>(
    !!sessionStorage.getItem('parkease_token')
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem('parkease_token');
    sessionStorage.removeItem('parkease_user');
    sessionStorage.removeItem('parkease_portal');
    setToken(null);
    setUser(null);
    setPortal('driver');
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = sessionStorage.getItem('parkease_token');
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.get<{ success: boolean; data: { user: User } }>('/auth/me');
      const fetched = res.data.data.user;
      setUser(fetched);
      sessionStorage.setItem('parkease_user', JSON.stringify(fetched));
    } catch {
      logout();
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (
    email: string,
    password: string,
    selectedPortal?: PortalMode
  ): Promise<User> => {
    const res = await api.post<{
      success: boolean;
      data: { token: string; user: User };
    }>('/auth/login', { email, password });

    const { token: newToken, user: loggedInUser } = res.data.data;

    if (selectedPortal === 'admin' && loggedInUser.role !== 'ADMIN') {
      throw new Error(
        'This account does not have Admin & Gate Control privileges. Switch to Driver Portal.'
      );
    }

    const activePortal: PortalMode =
      selectedPortal ?? (loggedInUser.role === 'ADMIN' ? 'admin' : 'driver');

    sessionStorage.setItem('parkease_token', newToken);
    sessionStorage.setItem('parkease_user', JSON.stringify(loggedInUser));
    sessionStorage.setItem('parkease_portal', activePortal);

    setToken(newToken);
    setUser(loggedInUser);
    setPortal(activePortal);
    return loggedInUser;
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<User> => {
    const res = await api.post<{
      success: boolean;
      data: { token: string; user: User };
    }>('/auth/register', payload);

    const { token: newToken, user: createdUser } = res.data.data;
    sessionStorage.setItem('parkease_token', newToken);
    sessionStorage.setItem('parkease_user', JSON.stringify(createdUser));
    sessionStorage.setItem('parkease_portal', 'driver');
    setToken(newToken);
    setUser(createdUser);
    setPortal('driver');
    return createdUser;
  };

  return (
    <AuthContext.Provider
      value={{ user, token, portal, isLoading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
