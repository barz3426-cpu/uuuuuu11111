import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { apiRequest, setAuthToken, getApiUrl } from '@/lib/query-client';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'store' | 'driver' | 'admin';
  status: 'active' | 'blocked';
  phone?: string;
  avatar?: string;
  storeId?: string;
}

interface AuthContextValue {
  currentUser: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithReplit: () => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export interface RegisterData {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: 'customer' | 'store' | 'driver';
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const savedToken = await AsyncStorage.getItem('auth_token');
        if (savedToken) {
          setAuthToken(savedToken);
          setToken(savedToken);
          try {
            const response = await apiRequest('GET', '/api/auth/me');
            const data = await response.json();
            if (data.id) {
              setCurrentUser(data);
            } else {
              await AsyncStorage.removeItem('auth_token');
              setAuthToken(null);
              setToken(null);
            }
          } catch {
            await AsyncStorage.removeItem('auth_token');
            setAuthToken(null);
            setToken(null);
          }
        }
      } catch (error) {
        console.error('Auth init error:', error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await apiRequest('POST', '/api/auth/login', { email, password });
    const data = await response.json();
    if (data.token && data.user) {
      setAuthToken(data.token);
      setToken(data.token);
      setCurrentUser(data.user);
      await AsyncStorage.setItem('auth_token', data.token);
    } else {
      throw new Error(data.message || 'فشل تسجيل الدخول');
    }
  };

  const register = async (userData: RegisterData) => {
    const response = await apiRequest('POST', '/api/auth/register', userData);
    const data = await response.json();
    if (data.token && data.user) {
      setAuthToken(data.token);
      setToken(data.token);
      setCurrentUser(data.user);
      await AsyncStorage.setItem('auth_token', data.token);
    } else {
      throw new Error(data.message || 'فشل إنشاء الحساب');
    }
  };

  const loginWithReplit = async () => {
    const apiBase = getApiUrl();
    const redirectUrl = 'khadamati://auth-callback';
    const authUrl = `${apiBase}/auth/replit?redirect=${encodeURIComponent(redirectUrl)}`;

    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);

    if (result.type !== 'success') {
      throw new Error('تم إلغاء تسجيل الدخول');
    }

    const url = new URL(result.url);
    const token = url.searchParams.get('token');
    if (!token) throw new Error('لم يتم استلام رمز المصادقة');

    setAuthToken(token);
    setToken(token);
    await AsyncStorage.setItem('auth_token', token);

    const meResponse = await apiRequest('GET', '/api/auth/me');
    const user = await meResponse.json();
    if (!user.id) throw new Error('فشل جلب بيانات المستخدم');
    setCurrentUser(user);
  };

  const logout = async () => {
    setAuthToken(null);
    setToken(null);
    setCurrentUser(null);
    await AsyncStorage.removeItem('auth_token');
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!currentUser) return;
    const response = await apiRequest('PUT', `/api/users/${currentUser.id}`, data);
    const updated = await response.json();
    setCurrentUser(prev => prev ? { ...prev, ...updated } : prev);
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      token,
      login,
      loginWithReplit,
      register,
      logout,
      updateProfile,
      isLoading,
      isAuthenticated: !!token && !!currentUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
