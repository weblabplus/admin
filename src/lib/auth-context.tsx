'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AdminUser,
  adminLogin,
  adminLogout,
  clearAdminSession,
  getAdminToken,
  onAdminAuthChange,
  updateStoredAdmin,
  ADMIN_API_BASE,
} from '@/lib/auth';

interface AdminAuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AdminUser>;
  logout: () => Promise<void>;
  getToken: () => string | null;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({
  user: null,
  loading: true,
  isAuthenticated: false,
  login: async () => {
    throw new Error('AdminAuthProvider missing');
  },
  logout: async () => {},
  getToken: () => null,
});

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const verifySession = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setUser(null);
      return;
    }

    try {
      const res = await fetch(`${ADMIN_API_BASE}/auth/admin/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = (await res.json()) as { user: AdminUser };
        updateStoredAdmin({ ...data.user, role: 'admin' });
        return;
      }

      // 401 = έληξε το token, 403 = ο χρήστης δεν είναι πλέον admin.
      if (res.status === 401 || res.status === 403) {
        clearAdminSession();
        setUser(null);
      }
    } catch {
      // Διατηρούμε τον cached χρήστη σε προσωρινό σφάλμα δικτύου.
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAdminAuthChange(stored => {
      setUser(stored);
      setLoading(false);
    });

    // Ο έλεγχος του session γίνεται μία φορά στην εκκίνηση, όχι σε κάθε
    // μεταβολή του storage (θα προκαλούσε επανάληψη των κλήσεων).
    void verifySession();

    return unsubscribe;
  }, [verifySession]);

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await adminLogin(email, password);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    await adminLogout();
    setUser(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        getToken: getAdminToken,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
