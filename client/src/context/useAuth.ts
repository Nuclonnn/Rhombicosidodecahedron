import { createContext, useContext } from 'react';
import type { AuthUser, GuestMigrationSummary } from '../types/shop';

export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  lastMigration: GuestMigrationSummary | null;
  enter: (email: string, password: string) => Promise<{ isNewUser: boolean }>;
  logout: () => Promise<void>;
  clearMigrationNotice: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth должен вызываться внутри AuthProvider');
  }
  return ctx;
}
