import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api } from '../api.ts';

interface AuthContextType {
  isAuthenticated: boolean;
  username: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, password: string, adminPassword: string) => Promise<string | null>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState<string | null>(null);

  const checkAuth = async () => {
    try {
      const status = await api.auth.me();
      setIsAuthenticated(status.authenticated);
      setUsername(status.username ?? null);
    } catch {
      setIsAuthenticated(false);
      setUsername(null);
    }
  };

  useEffect(() => { checkAuth(); }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const status = await api.auth.login(username, password);
      setIsAuthenticated(status.authenticated);
      setUsername(status.username ?? null);
      return status.authenticated;
    } catch {
      return false;
    }
  };

  const register = async (username: string, password: string, adminPassword: string): Promise<string | null> => {
    try {
      await api.auth.register(username, password, adminPassword);
      return null;
    } catch (err: any) {
      return err.message;
    }
  };

  const logout = async () => {
    await api.auth.logout();
    setIsAuthenticated(false);
    setUsername(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, username, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
