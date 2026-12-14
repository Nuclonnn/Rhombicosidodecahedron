import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '../lib/api';
import { clearGuestFavourites, loadGuestFavourites } from '../lib/guestStorage';
import type { AuthUser, GuestMigrationSummary } from '../types/shop';
import { AuthContext } from './useAuth';

interface EnterResponse {
  user: AuthUser;
  isNewUser: boolean;
  migrated: GuestMigrationSummary;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastMigration, setLastMigration] = useState<GuestMigrationSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ user: AuthUser }>('/api/auth/me')
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const enter = useCallback(async (email: string, password: string) => {
    const guestFavourites = loadGuestFavourites();
    const data = await apiFetch<EnterResponse>('/api/auth/enter', {
      method: 'POST',
      body: JSON.stringify({ email, password, guestFavourites }),
    });

    setUser(data.user);
    if (guestFavourites.length > 0) {
      clearGuestFavourites();
    }

    const totalMigrated =
      data.migrated.orders + data.migrated.customRequests + data.migrated.favourites;
    setLastMigration(totalMigrated > 0 ? data.migrated : null);

    return { isNewUser: data.isNewUser };
  }, []);

  const logout = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setLastMigration(null);
  }, []);

  const clearMigrationNotice = useCallback(() => {
    setLastMigration(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, lastMigration, enter, logout, clearMigrationNotice }}
    >
      {children}
    </AuthContext.Provider>
  );
}
